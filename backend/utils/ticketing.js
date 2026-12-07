import webpush from "web-push";
import Ticket from "../models/Ticket.js";
import User from "../models/User.js";
import PushSubscription from "../models/PushSubscription.js";

export const RESPONSE_WINDOW_MS = 15 * 60 * 1000;

/**
 * Called from saveAnalysis once a row has been written.
 * ORANGE -> volunteer queue. RED -> escalated, never enters the queue.
 */
export async function createTicket({ entry, riskLevel, lang, surface }) {
  if (riskLevel !== "ORANGE" && riskLevel !== "RED") return null;

  const ticket = await Ticket.create({
    entryId: entry._id,
    studentId: entry.userId || null,
    riskLevel,
    lang: lang || "en",
    surface: surface || "checkin",
    status: riskLevel === "RED" ? "ESCALATED" : "OPEN",
    audit: [{ action: "CREATE", detail: riskLevel }],
  });

  if (riskLevel === "ORANGE") {
    notifyVolunteers(ticket).catch((e) =>
      console.error("[ticketing] volunteer push failed:", e.message)
    );
  } else {
    notifyAdult(ticket).catch((e) =>
      console.error("[ticketing] adult escalation failed:", e.message)
    );
  }

  return ticket;
}

async function notifyVolunteers(ticket) {
  const volunteers = await User.find({ role: "volunteer" }).select("_id").lean();
  if (!volunteers.length) return;

  const ids = volunteers.map((v) => v._id);
  const subs = await PushSubscription.find({ userId: { $in: ids } }).lean();
  if (!subs.length) return;

  const payload = JSON.stringify({
    title: "New orange ticket",
    body: `${String(ticket.lang).toUpperCase()} · respond within 15 minutes`,
    data: { url: "/", ticketId: String(ticket._id) },
  });

  await Promise.allSettled(
    subs.map((s) =>
      webpush.sendNotification({ endpoint: s.endpoint, keys: s.keys }, payload)
    )
  );
}

/**
 * RED path. Until ESCALATION_EMAIL is set, this only logs.
 * Do NOT tell the student anyone was alerted while this is a no-op.
 */
async function notifyAdult(ticket) {
  const to = process.env.ESCALATION_EMAIL;
  if (!to) {
    console.warn(
      `[ticketing] RED ${ticket._id} has no ESCALATION_EMAIL set. Nobody was notified.`
    );
    return;
  }

  try {
    const mailer = await import("./mailer.js");
    const send = mailer.sendMail || mailer.default;
    await send({
      to,
      subject: `Emovra RED ${ticket._id}`,
      text: [
        `Ticket: ${ticket._id}`,
        `Raised: ${new Date(ticket.createdAt).toISOString()}`,
        `Language: ${ticket.lang}`,
        `Surface: ${ticket.surface}`,
        ``,
        `No disclosure text is included by design. Open the admin panel to act.`,
      ].join("\n"),
    });
    await Ticket.updateOne(
      { _id: ticket._id },
      { $push: { audit: { action: "ADULT_NOTIFIED", detail: to } } }
    );
  } catch (e) {
    console.error("[ticketing] mailer:", e.message);
  }
}

/**
 * Expire accepted tickets nobody acted on, and re-open them once.
 * Call from server.js: setInterval(sweepTickets, 60_000)
 */
export async function sweepTickets() {
  const now = new Date();

  const stale = await Ticket.find({
    status: "ACCEPTED",
    dueAt: { $lt: now },
  }).select("_id handBacks");

  for (const t of stale) {
    const reopen = t.handBacks < 1;
    await Ticket.updateOne(
      { _id: t._id, status: "ACCEPTED" },
      {
        $set: {
          status: reopen ? "OPEN" : "EXPIRED",
          acceptedBy: null,
          acceptedAt: null,
          dueAt: null,
        },
        $inc: { handBacks: 1 },
        $push: { audit: { action: reopen ? "TIMEOUT_REOPEN" : "TIMEOUT_EXPIRE" } },
      }
    );
  }

  // Anything still OPEN after 30 minutes is a coordinator problem.
  const cutoff = new Date(now.getTime() - 30 * 60 * 1000);
  const abandoned = await Ticket.find({
    status: "OPEN",
    riskLevel: "ORANGE",
    createdAt: { $lt: cutoff },
  }).select("_id");

  for (const t of abandoned) {
    await Ticket.updateOne(
      { _id: t._id, status: "OPEN" },
      { $set: { status: "ESCALATED" }, $push: { audit: { action: "UNCLAIMED_ESCALATED" } } }
    );
    const full = await Ticket.findById(t._id);
    if (full) await notifyAdult(full);
  }
}

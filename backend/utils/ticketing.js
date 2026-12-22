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
    // RED now sits in the queue like ORANGE so a volunteer can reach the
    // person quickly. It is ALSO escalated below. Both, never one instead
    // of the other.
    status: "OPEN",
    audit: [{ action: "CREATE", detail: riskLevel }],
  });

  notifyVolunteers(ticket).catch((e) =>
    console.error("[ticketing] volunteer push failed:", e.message)
  );

  if (riskLevel === "RED") {
    notifyEscalation(ticket).catch((e) =>
      console.error("[ticketing] escalation failed:", e.message)
    );
  }

  return ticket;
}

let vapidReady = false;
function ensureVapid() {
  if (vapidReady) return true;
  if (!process.env.VAPID_PUBLIC_KEY || !process.env.VAPID_PRIVATE_KEY) return false;
  webpush.setVapidDetails(
    `mailto:${process.env.VAPID_CONTACT_EMAIL || process.env.ADMIN_ALERT_EMAIL || "projectemovra@gmail.com"}`,
    process.env.VAPID_PUBLIC_KEY,
    process.env.VAPID_PRIVATE_KEY
  );
  vapidReady = true;
  return true;
}

/**
 * Phone / browser alert to volunteers who are ON SHIFT, on the volunteer
 * website only. Without VAPID keys this does nothing; the volunteer site
 * still alerts anyone who has it open.
 */
async function notifyVolunteers(ticket) {
  if (!ensureVapid()) return;
  const volunteers = await User.find({
    role: { $in: ["volunteer", "admin"] },
    "volunteer.onShift": true,
    "volunteer.shiftSince": { $gt: new Date(Date.now() - 12 * 60 * 60 * 1000) },
  }).select("_id").lean();
  if (!volunteers.length) return;

  const ids = volunteers.map((v) => v._id);
  const subs = await PushSubscription.find({ userId: { $in: ids }, app: "volunteer" }).lean();
  if (!subs.length) return;

  const title =
    ticket.riskLevel === "RED"
      ? "RED — someone needs help now"
      : ticket.origin === "student"
      ? "Someone asked to talk"
      : "New orange ticket";

  const payload = JSON.stringify({
    title,
    body: `${String(ticket.lang).toUpperCase()} · respond within ${
      ticket.riskLevel === "RED" ? "5" : "15"
    } minutes`,
    url: "/",
    tag: "emovra-ticket",
  });

  const results = await Promise.allSettled(
    subs.map((s) =>
      webpush.sendNotification({ endpoint: s.endpoint, keys: s.keys }, payload)
    )
  );
  // Browsers that unsubscribed answer 404/410: forget them.
  const gone = subs.filter((s, i) => [404, 410].includes(results[i].reason?.statusCode));
  if (gone.length) {
    await PushSubscription.deleteMany({ endpoint: { $in: gone.map((g) => g.endpoint) } });
  }
}

/**
 * The escalation path. Goes to whoever is in ESCALATION_EMAIL.
 * Until that env var is set, this only logs, which is the honest state.
 */
async function notifyEscalation(ticket) {
  const to = process.env.ESCALATION_EMAIL;
  if (!to) {
    console.warn(
      `[ticketing] Ticket ${ticket._id} escalated but ESCALATION_EMAIL is not set. Nobody was notified.`
    );
    return;
  }

  try {
    const mailer = await import("./mailer.js");
    const send = mailer.sendEmail || mailer.sendMail || mailer.default;
    await send({
      to,
      subject: `Emovra escalation ${ticket._id}`,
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
      { $push: { audit: { action: "ESCALATION_NOTIFIED", detail: to } } }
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

  // Anything still OPEN after 30 minutes nobody has claimed.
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
    if (full) await notifyEscalation(full);
  }
}

export {
  notifyEscalation as notifyEscalationForTicket,
  notifyVolunteers as notifyVolunteersForTicket,
};

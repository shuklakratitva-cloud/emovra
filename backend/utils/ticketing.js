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
  } else {
    // ORANGE: a heads-up email too, so the team knows a ticket is waiting.
    notifyNewTicket(ticket).catch((e) =>
      console.error("[ticketing] orange email failed:", e.message)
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
 * Phone / browser alert to EVERY volunteer (on shift or not) who has turned
 * alerts on for the volunteer website, which is now required. Paused
 * volunteers are skipped. If a phone is offline, the push service holds the
 * alert and delivers it when the phone comes back (see TTL below).
 */
async function notifyVolunteers(ticket) {
  if (!ensureVapid()) return;
  const volunteers = await User.find({
    role: { $in: ["volunteer", "admin"] },
    "volunteer.paused": { $ne: true },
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

  // Held for a phone that is off or offline: 1 hour for RED, 6 hours for
  // ORANGE, then dropped (an alert days later would only confuse).
  const options = {
    TTL: ticket.riskLevel === "RED" ? 60 * 60 : 6 * 60 * 60,
    urgency: "high",
  };
  const results = await Promise.allSettled(
    subs.map((s) =>
      webpush.sendNotification({ endpoint: s.endpoint, keys: s.keys }, payload, options)
    )
  );
  // Browsers that unsubscribed answer 404/410: forget them.
  const gone = subs.filter((s, i) => [404, 410].includes(results[i].reason?.statusCode));
  if (gone.length) {
    await PushSubscription.deleteMany({ endpoint: { $in: gone.map((g) => g.endpoint) } });
  }
}

const SURFACE_LABEL = {
  request: "the student pressed \"Talk to a volunteer\"",
  checkin: "a mood check-in",
  journal: "the journal",
  chatbot: "the AI chat",
  voice: "a voice note",
};
const LANG_LABEL = { en: "English", hi: "Hindi", hinglish: "Hinglish" };

/**
 * ORANGE heads-up to ESCALATION_EMAIL when a new orange ticket is raised
 * (flagged by the app, or a student asking to talk). No student text, ever.
 */
async function notifyNewTicket(ticket) {
  const to = process.env.ESCALATION_EMAIL;
  if (!to) return;
  const mailer = await import("./mailer.js");
  const send = mailer.sendEmail || mailer.sendMail || mailer.default;
  const asked = ticket.origin === "student";
  await send({
    to,
    subject: asked
      ? "Emovra ORANGE: a student asked to talk to a volunteer"
      : "Emovra ORANGE: a new ticket was raised",
    text: [
      `Level: ORANGE${asked ? " (student asked to talk)" : ""}`,
      `From: ${SURFACE_LABEL[ticket.surface] || ticket.surface}`,
      `Language: ${LANG_LABEL[ticket.lang] || ticket.lang}`,
      `Raised: ${new Date(ticket.createdAt).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })}`,
      `Ticket: ${ticket._id}`,
      ``,
      `It is in the volunteer queue now. If nobody takes it within 30 minutes it is escalated and you get another email.`,
      ``,
      `Volunteer queue: https://emovravolunteers.pages.dev`,
      `Admin panel: https://emovra.pages.dev/admin`,
      ``,
      `No disclosure text is included by design.`,
    ].join("\n"),
  });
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
      subject: `Emovra ${ticket.riskLevel === "RED" ? "RED — URGENT" : "ESCALATION"}: a student may need help now`,
      text: [
        `Level: ${ticket.riskLevel}${ticket.status === "ESCALATED" ? " (escalated)" : ""}`,
        `From: ${SURFACE_LABEL[ticket.surface] || ticket.surface}`,
        `Language: ${LANG_LABEL[ticket.lang] || ticket.lang}`,
        `Raised: ${new Date(ticket.createdAt).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })}`,
        `Ticket: ${ticket._id}`,
        ``,
        `Open the admin panel to act: https://emovra.pages.dev/admin`,
        ``,
        `No disclosure text is included by design.`,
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
  notifyNewTicket as notifyNewTicketForTicket,
  notifyEscalation as notifyEscalationForTicket,
  notifyVolunteers as notifyVolunteersForTicket,
};

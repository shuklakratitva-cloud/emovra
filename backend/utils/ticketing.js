import webpush from "web-push";
import Ticket from "../models/Ticket.js";
import User from "../models/User.js";
import PushSubscription from "../models/PushSubscription.js";
import Message from "../models/Message.js";

export const RESPONSE_WINDOW_MS = 15 * 60 * 1000;
/** How long a chat stays open while the STUDENT is the one who hasn't replied. */
export const QUIET_WINDOW_MS = 60 * 60 * 1000;

/** The fields that put a taken ticket back in the queue. */
export const reopenFields = () => ({
  status: "OPEN",
  acceptedBy: null,
  acceptedAt: null,
  dueAt: null,
  waitingOn: "volunteer",
  openedAt: new Date(),
});

/** Lines the app itself adds to a chat, in the student's language. */
const SYSTEM_LINES = {
  handover: {
    en: "Your volunteer had to step away. Your chat is safe, and we're finding someone else.",
    hi: "आपके वॉलंटियर को जाना पड़ा। आपकी चैट सुरक्षित है, हम किसी और को ढूँढ रहे हैं।",
    hinglish: "Aapke volunteer ko jaana pada. Aapki chat safe hai, hum kisi aur ko dhoondh rahe hain.",
  },
  quiet: {
    en: "This chat closed because it was quiet for an hour. You can ask to talk again any time.",
    hi: "एक घंटे तक कोई संदेश नहीं आया, इसलिए यह चैट बंद हो गई। आप कभी भी फिर से बात करने के लिए कह सकते हैं।",
    hinglish: "Ek ghante tak koi message nahi aaya, isliye yeh chat band ho gayi. Aap kabhi bhi phir se baat karne ke liye keh sakte ho.",
  },
};
export async function addSystemLine(ticket, line) {
  await Message.create({
    ticketId: ticket._id,
    from: "system",
    text: SYSTEM_LINES[line][ticket.lang] || SYSTEM_LINES[line].en,
  });
}

/**
 * Keep a live chat alive. Called after every message that goes through.
 * Volunteer wrote: the student has an hour. Student wrote: the volunteer has
 * 15 minutes, counted from the FIRST unanswered message, so a student who
 * keeps writing to someone who has left still gets a new volunteer.
 */
export async function touchChat(ticketId, side) {
  const now = Date.now();
  if (side === "volunteer") {
    await Ticket.updateOne(
      { _id: ticketId, status: "ACCEPTED" },
      { $set: { waitingOn: "student", dueAt: new Date(now + QUIET_WINDOW_MS) } }
    );
  } else {
    await Ticket.updateOne(
      { _id: ticketId, status: "ACCEPTED", waitingOn: "student" },
      { $set: { waitingOn: "volunteer", dueAt: new Date(now + RESPONSE_WINDOW_MS) } }
    );
  }
}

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
 * Tidy up tickets that ran out of time.
 * Call from server.js: setInterval(sweepTickets, 60_000)
 */
export async function sweepTickets() {
  const now = new Date();

  const stale = await Ticket.find({
    status: "ACCEPTED",
    dueAt: { $lt: now },
  }).select("_id handBacks waitingOn origin lang");

  for (const t of stale) {
    // Re-checked inside the update: a message may have arrived just now.
    const still = { _id: t._id, status: "ACCEPTED", dueAt: { $lt: now } };

    // The volunteer answered and the student went quiet. Nobody is late.
    if (t.waitingOn === "student") {
      const r = await Ticket.updateOne(still, {
        $set: { status: "CLOSED", dueAt: null },
        $push: { audit: { action: "CHAT_WENT_QUIET" } },
      });
      if (r.modifiedCount) await addSystemLine(t, "quiet");
      continue;
    }

    // The volunteer didn't act. First time: back to the queue. Second time:
    // to the team, rather than quietly dropping it.
    const reopen = t.handBacks < 1;
    const r = await Ticket.updateOne(still, {
      $set: reopen ? reopenFields() : { status: "ESCALATED", acceptedBy: null, dueAt: null },
      $inc: { handBacks: 1 },
      $push: { audit: { action: reopen ? "TIMEOUT_REOPEN" : "TIMEOUT_ESCALATED" } },
    });
    if (!r.modifiedCount) continue;
    const full = await Ticket.findById(t._id);
    if (reopen) {
      if (t.origin === "student") await addSystemLine(t, "handover");
      await notifyVolunteers(full).catch((e) => console.error("[ticketing] reopen push failed:", e.message));
    } else {
      await notifyEscalation(full);
    }
  }

  // Anything still OPEN after 30 minutes nobody has claimed.
  const cutoff = new Date(now.getTime() - 30 * 60 * 1000);
  const abandoned = await Ticket.find({
    status: "OPEN",
    riskLevel: "ORANGE",
    $or: [{ openedAt: { $lt: cutoff } }, { openedAt: null, createdAt: { $lt: cutoff } }],
  }).select("_id");

  for (const t of abandoned) {
    const r = await Ticket.updateOne(
      { _id: t._id, status: "OPEN" },
      { $set: { status: "ESCALATED" }, $push: { audit: { action: "UNCLAIMED_ESCALATED" } } }
    );
    if (!r.modifiedCount) continue;
    const full = await Ticket.findById(t._id);
    if (full) await notifyEscalation(full);
  }
}

export {
  notifyNewTicket as notifyNewTicketForTicket,
  notifyEscalation as notifyEscalationForTicket,
  notifyVolunteers as notifyVolunteersForTicket,
};

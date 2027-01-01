import express from "express";
import protect from "../middleware/auth.js";
import Ticket from "../models/Ticket.js";
import Message from "../models/Message.js";
import TEMPLATES from "../data/responseTemplates.js";

const router = express.Router();
router.use(protect);

/**
 * The student's own side of the queue.
 * This is what "Talk to a volunteer" talks to.
 */

// How long a finished ticket keeps showing if the student never presses Done.
const RESULT_MS = 7 * 24 * 60 * 60 * 1000;

/**
 * The newest finished thing the student hasn't dismissed yet:
 *   "chat"      a conversation that ended (its last message is the resource)
 *   "resource"  sent to them after a check-in, without them asking
 *   "missed"    they asked, and nobody was free
 */
async function latestResult(studentId) {
  const t = await Ticket.findOne({
    studentId,
    seenAt: null,
    updatedAt: { $gt: new Date(Date.now() - RESULT_MS) },
    $or: [
      { status: "SENT" },
      { origin: "student", status: "ESCALATED" },
      { origin: "student", status: "CLOSED", acceptedBy: { $ne: null } }, // not ones they cancelled
    ],
  })
    .sort({ updatedAt: -1 })
    .select("status origin lang templateKey acceptedBy")
    .lean();
  if (!t) return null;
  if (t.origin === "student") return { _id: t._id, kind: t.acceptedBy ? "chat" : "missed" };
  const body = TEMPLATES[t.templateKey]?.body;
  return body ? { _id: t._id, kind: "resource", text: body[t.lang] || body.en } : null;
}

// After this long with nobody joining, the bubble says so and offers 14416.
// The request stays in the queue the whole time.
const SLOW_MS = 2 * 60 * 1000;

const LANGS = ["en", "hi", "hinglish"];

/**
 * GET /api/support/mine
 * What is happening with my request, if anything.
 */
router.get("/mine", async (req, res) => {
  const ticket = await Ticket.findOne({
    studentId: req.userId,
    origin: "student", // a flagged check-in has no chat, so never show it as one
    status: { $in: ["OPEN", "ACCEPTED"] },
  })
    .sort({ createdAt: -1 })
    .select("status origin lang createdAt openedAt acceptedAt")
    .lean();

  if (!ticket) return res.json({ ticket: null, result: await latestResult(req.userId) });

  // How many people are ahead of them. Honest, not a fake "2 minutes".
  let ahead = 0;
  if (ticket.status === "OPEN") {
    ahead = await Ticket.countDocuments({
      status: "OPEN",
      createdAt: { $lt: ticket.createdAt },
    });
  }

  // The newest line written TO the student, so the red dot can tell a new
  // message from one they have already seen. Handover notes never count.
  let latest = null;
  if (ticket.status === "ACCEPTED") {
    const m = await Message.findOne({ ticketId: ticket._id, from: { $in: ["volunteer", "system"] } })
      .sort({ createdAt: -1 })
      .select("_id")
      .lean();
    latest = m?._id || null;
  }

  // openedAt is set when a chat goes back in the queue, so the wait restarts.
  const waitedMs = Date.now() - new Date(ticket.openedAt || ticket.createdAt).getTime();

  res.json({
    ticket: {
      _id: ticket._id,
      status: ticket.status,
      waiting: ticket.status === "OPEN",
      connected: ticket.status === "ACCEPTED",
      slow: ticket.status === "OPEN" && waitedMs >= SLOW_MS,
      latest,
      ahead,
      createdAt: ticket.createdAt,
    },
  });
});

/**
 * POST /api/support/request   { lang }
 * Student asks to talk to a volunteer. No AI involved, no reason required.
 */
router.post("/request", async (req, res) => {
  const lang = LANGS.includes(req.body?.lang) ? req.body.lang : "en";

  // One at a time. Stops a double tap creating two tickets, and stops
  // anyone filling the queue on their own.
  const existing = await Ticket.findOne({
    studentId: req.userId,
    origin: "student", // a flagged check-in has no chat, so never show it as one
    status: { $in: ["OPEN", "ACCEPTED"] },
  }).lean();

  if (existing) {
    return res.status(200).json({
      ticket: {
        _id: existing._id,
        status: existing.status,
        waiting: existing.status === "OPEN",
        connected: existing.status === "ACCEPTED",
      },
      existing: true,
    });
  }

  const ticket = await Ticket.create({
    entryId: null,
    studentId: req.userId,
    origin: "student",
    riskLevel: "ORANGE",
    lang,
    surface: "request",
    status: "OPEN",
    audit: [{ action: "STUDENT_REQUESTED" }],
  });

  // Buzz the volunteers. Never let a notification failure break the request.
  try {
    const mod = await import("../utils/ticketing.js");
    if (mod.notifyVolunteersForTicket) await mod.notifyVolunteersForTicket(ticket);
  } catch (e) {
    console.error("[support] volunteer notify failed:", e.message);
  }
  // And an ORANGE heads-up email to the team (does nothing without ESCALATION_EMAIL).
  import("../utils/ticketing.js")
    .then((mod) => mod.notifyNewTicketForTicket && mod.notifyNewTicketForTicket(ticket))
    .catch((e) => console.error("[support] orange email failed:", e.message));

  res.status(201).json({
    ticket: {
      _id: ticket._id,
      status: ticket.status,
      waiting: true,
      connected: false,
    },
  });
});

/**
 * POST /api/support/:ticketId/cancel
 * The student changed their mind. Only while nobody has picked it up.
 */
router.post("/:ticketId/cancel", async (req, res) => {
  const ticket = await Ticket.findOneAndUpdate(
    { _id: req.params.ticketId, studentId: req.userId, origin: "student", status: "OPEN" },
    {
      $set: { status: "CLOSED" },
      $push: { audit: { actor: req.userId, action: "STUDENT_CANCELLED" } },
    },
    { returnDocument: "after" }
  );
  if (!ticket) {
    return res.status(409).json({ msg: "A volunteer has already picked this up." });
  }
  res.json({ ok: true });
});

/** POST /api/support/:ticketId/seen — the student pressed Done */
router.post("/:ticketId/seen", async (req, res) => {
  await Ticket.updateOne(
    { _id: req.params.ticketId, studentId: req.userId, status: { $in: ["SENT", "ESCALATED", "CLOSED"] } },
    { $set: { seenAt: new Date() } }
  );
  res.json({ ok: true });
});

export default router;

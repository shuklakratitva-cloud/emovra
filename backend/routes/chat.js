import express from "express";
import protect from "../middleware/auth.js";
import Ticket from "../models/Ticket.js";
import Message from "../models/Message.js";
import User from "../models/User.js";
import {
  checkVolunteerMessage,
  checkStudentMessage,
} from "../utils/messageFilter.js";
import { touchChat } from "../utils/ticketing.js";

const router = express.Router();
router.use(protect);

const MAX_LEN = 2000;

/** Work out this caller's side of a ticket, or null if they have no business here. */
async function sideFor(ticket, userId, role) {
  if (!ticket) return null;
  if (ticket.studentId && String(ticket.studentId) === String(userId)) return "student";
  if (ticket.acceptedBy && String(ticket.acceptedBy) === String(userId)) return "volunteer";
  if (role === "admin") return "admin";
  return null;
}

/** GET /api/chat/:ticketId */
router.get("/:ticketId", async (req, res) => {
  const ticket = await Ticket.findById(req.params.ticketId);
  const side = await sideFor(ticket, req.userId, req.user.role);
  if (!side) return res.status(403).json({ msg: "Not your conversation" });

  const all = await Message.find({ ticketId: ticket._id })
    .sort({ createdAt: 1 })
    .limit(300)
    .lean();
  // Handover notes are between volunteers. The student never gets them.
  const messages = all.filter((m) => m.from !== "handover");
  const handover =
    side === "student"
      ? undefined
      : all.filter((m) => m.from === "handover").map((m) => ({ _id: m._id, text: m.text, createdAt: m.createdAt }));

  let volunteerName = "A volunteer";
  if (ticket.acceptedBy) {
    const v = await User.findById(ticket.acceptedBy).select("name").lean();
    if (v?.name) volunteerName = v.name.trim().split(/\s+/)[0];
  }

  // Only the volunteer is told. The student never sees this.
  const flagged =
    side !== "student" &&
    ticket.audit?.some((a) => a.action === "CRISIS_LANGUAGE");

  res.json({
    side,
    status: ticket.status,
    closed: ["SENT", "ESCALATED", "CLOSED"].includes(ticket.status),
    handover,
    flagged: Boolean(flagged),
    volunteerName,
    rated: side === "student" ? ticket.rating || null : undefined,
    messages: messages.map((m) => ({
      _id: m._id,
      from: m.from,
      text: m.text,
      createdAt: m.createdAt,
      mine: m.from === side,
    })),
  });
});

/** POST /api/chat/:ticketId  { text } */
router.post("/:ticketId", async (req, res) => {
  const text = String(req.body?.text || "").trim();
  if (!text) return res.status(400).json({ msg: "Empty message" });
  if (text.length > MAX_LEN) {
    return res.status(400).json({ msg: `Keep it under ${MAX_LEN} characters` });
  }

  const ticket = await Ticket.findById(req.params.ticketId);
  const side = await sideFor(ticket, req.userId, req.user.role);
  if (!side || side === "admin") {
    return res.status(403).json({ msg: "Not your conversation" });
  }
  if (ticket.status === "ESCALATED") {
    return res.status(409).json({ msg: "This conversation has been passed to the Emovra team." });
  }
  if (ticket.status !== "ACCEPTED") {
    return res.status(409).json({ msg: "This conversation is not open." });
  }

  // ---------------------------------------------------------- screening
  if (side === "volunteer") {
    const check = checkVolunteerMessage(text);
    if (check.blocked) {
      // Record the attempt. Repeated blocks are how you find a volunteer
      // who should not be doing this. The text itself is not stored.
      ticket.audit.push({
        at: new Date(),
        actor: req.userId,
        action: "MESSAGE_BLOCKED",
        detail: check.category,
      });
      await ticket.save();
      return res.status(422).json({ msg: check.reason, category: check.category });
    }
  } else {
    const check = checkStudentMessage(text);

    if (check.crisis) {
      // Flag it, but the message still goes through.
      ticket.audit.push({
        at: new Date(),
        actor: req.userId,
        action: "CRISIS_LANGUAGE",
        detail: check.matched || "",
      });
      await ticket.save();
    }

    if (check.blocked) {
      return res.status(422).json({ msg: check.reason, gentle: true });
    }
  }
  // -----------------------------------------------------------------

  const msg = await Message.create({
    ticketId: ticket._id,
    from: side,
    senderId: req.userId,
    text,
  });
  await touchChat(ticket._id, side);

  res.status(201).json({
    _id: msg._id,
    from: msg.from,
    text: msg.text,
    createdAt: msg.createdAt,
    mine: true,
  });
});

/**
 * POST /api/messages/:ticketId/rate  { value: "up" | "down" }
 * The student, once, after the conversation has ended.
 */
router.post("/:ticketId/rate", async (req, res) => {
  const raw = req.body?.value;
  const value = raw === "up" ? "up" : raw === "down" ? "down" : null;
  if (!value) return res.status(400).json({ msg: "Pick 👍 or 👎" });

  const ticket = await Ticket.findById(req.params.ticketId);
  const side = await sideFor(ticket, req.userId, req.user.role);
  if (side !== "student") return res.status(403).json({ msg: "Not your conversation" });
  if (!["SENT", "ESCALATED", "CLOSED"].includes(ticket.status)) {
    return res.status(409).json({ msg: "You can rate once the chat has ended." });
  }
  const r = await Ticket.updateOne(
    { _id: ticket._id, rating: null },
    { $set: { rating: value, ratedAt: new Date() } }
  );
  if (r.modifiedCount !== 1) return res.status(409).json({ msg: "Already rated. Thank you!" });
  res.json({ ok: true, rated: value });
});

/**
 * POST /api/messages/:ticketId/report  { reason, note }
 * The student reports the volunteer. Goes to admin; never shown to the volunteer.
 */
const REPORT_REASONS = ["personal", "uncomfortable", "rude", "other"];
router.post("/:ticketId/report", async (req, res) => {
  const reason = REPORT_REASONS.find((r) => r === req.body?.reason);
  if (!reason) return res.status(400).json({ msg: "Pick a reason" });
  const note = String(req.body?.note || "").trim().slice(0, 500);

  const ticket = await Ticket.findById(req.params.ticketId);
  const side = await sideFor(ticket, req.userId, req.user.role);
  if (side !== "student") return res.status(403).json({ msg: "Not your conversation" });
  if ((ticket.reports || []).length >= 3) return res.status(409).json({ msg: "We already have your report. Thank you." });

  ticket.reports.push({ at: new Date(), volunteerId: ticket.acceptedBy || null, reason, note });
  ticket.audit.push({ at: new Date(), actor: req.userId, action: "REPORTED", detail: reason });
  await ticket.save();

  if (process.env.ESCALATION_EMAIL) {
    try {
      const v = ticket.acceptedBy ? await User.findById(ticket.acceptedBy).select("name email").lean() : null;
      const { sendEmail } = await import("../utils/mailer.js");
      await sendEmail({
        to: process.env.ESCALATION_EMAIL,
        subject: "A student reported an Emovra volunteer",
        text: [
          `Volunteer: ${v?.name || "unknown"} (${v?.email || "-"})`,
          `Reason: ${reason}`,
          note ? `Student's note: ${note}` : "No note.",
          "",
          "Read the chat under Reports in https://emovra.pages.dev/admin",
        ].join("\n"),
      });
    } catch (e) {
      console.error("[chat] report email failed:", e.message);
    }
  }
  res.status(201).json({ ok: true });
});

/** POST /api/chat/:ticketId/escalate  { reason } */
router.post("/:ticketId/escalate", async (req, res) => {
  const reason = String(req.body?.reason || "").trim().slice(0, 300);

  const ticket = await Ticket.findById(req.params.ticketId);
  const side = await sideFor(ticket, req.userId, req.user.role);
  if (side !== "volunteer" && side !== "admin") {
    return res.status(403).json({ msg: "Not your conversation" });
  }

  await Message.create({
    ticketId: ticket._id,
    from: "system",
    senderId: null,
    text:
      "This conversation has been passed to the Emovra team. Someone will be in touch.",
  });

  ticket.status = "ESCALATED";
  ticket.audit.push({
    at: new Date(),
    actor: req.userId,
    action: "CHAT_ESCALATED",
    detail: reason || "no reason given",
  });
  await ticket.save();
  if (side === "volunteer") {
    // Passing a chat on safely counts as finishing it, for the certificate.
    await User.updateOne({ _id: req.userId }, { $inc: { "volunteer.helped": 1 } });
  }

  try {
    const mod = await import("../utils/ticketing.js");
    if (mod.notifyEscalationForTicket) await mod.notifyEscalationForTicket(ticket);
  } catch (e) {
    console.error("[chat] escalation notify failed:", e.message);
  }

  res.json({ ok: true, status: "ESCALATED" });
});

export default router;

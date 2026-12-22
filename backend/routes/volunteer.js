import express from "express";
import mongoose from "mongoose";
import protect from "../middleware/auth.js";
import isVolunteer from "../middleware/isVolunteer.js";
import Ticket from "../models/Ticket.js";
import TEMPLATES from "../data/responseTemplates.js";
import { RESPONSE_WINDOW_MS } from "../utils/ticketing.js";
import User from "../models/User.js";
import VolunteerCheckin from "../models/VolunteerCheckin.js";
import Message from "../models/Message.js";
import { LESSONS, QUESTIONS, LESSONS_HI, QUESTIONS_HI, PASS_MARK, TRAINING_POINTS, ON_TIME_POINTS, CERT_HELPED } from "../data/volunteerTraining.js";

const router = express.Router();

// A shift ends by itself after 12 hours, so a forgotten switch doesn't leave
// someone "on shift" for days.
const SHIFT_MAX_MS = 12 * 60 * 60 * 1000;
const onShiftQuery = () => ({
  role: { $in: ["volunteer", "admin"] },
  "volunteer.onShift": true,
  "volunteer.shiftSince": { $gt: new Date(Date.now() - SHIFT_MAX_MS) },
});

router.use(protect, isVolunteer);

/**
 * Your auth middleware sets req.userId from the JWT payload's `id`.
 * req.user is the raw decoded token, so req.user._id does NOT exist.
 * Everything below uses req.userId.
 */

/** Fields a volunteer may see. No entryId, no studentId, no text. */
const VIEW =
  "riskLevel origin lang surface status acceptedBy acceptedAt dueAt templateKey createdAt";

/** GET /api/volunteer/templates */
router.get("/templates", (req, res) => {
  res.json(
    Object.entries(TEMPLATES).map(([key, t]) => ({
      key,
      label: t.label,
      lang: t.lang,
    }))
  );
});

/** GET /api/volunteer/queue */
router.get("/queue", async (req, res) => {
  // RED first, then oldest first. A red waiting two minutes outranks an
  // orange waiting twenty.
  const open = await Ticket.find({ status: "OPEN" })
    .select(VIEW)
    .sort({ riskLevel: 1, createdAt: 1 }) // "RED" < "ORANGE" alphabetically
    .limit(50)
    .lean();

  const redCount = open.filter((t) => t.riskLevel === "RED").length;
  const onShift = await User.countDocuments(onShiftQuery());
  res.json({ open, redCount, onShift });
});

/** GET /api/volunteer/mine */
router.get("/mine", async (req, res) => {
  const mine = await Ticket.find({
    acceptedBy: req.userId,
    status: { $in: ["ACCEPTED", "SENT"] },
  })
    .select(VIEW)
    .sort({ acceptedAt: -1 })
    .limit(50)
    .lean();
  res.json(mine);
});

/**
 * POST /api/volunteer/tickets/:id/accept
 * Atomic. Two volunteers tapping at once: one wins, one gets 409.
 */
router.post("/tickets/:id/accept", async (req, res) => {
  const now = new Date();
  // Training comes first. Admins are trusted to know the rules.
  if (req.user.role !== "admin") {
    const me = await User.findById(req.userId).select("volunteer.trainingPassedAt").lean();
    if (!me?.volunteer?.trainingPassedAt) {
      return res.status(403).json({ error: "Finish the training before taking tickets.", needsTraining: true });
    }
  }

  // Reds get a 5 minute window, not 15.
  const target = await Ticket.findById(req.params.id).select("riskLevel").lean();
  const windowMs = target?.riskLevel === "RED" ? 5 * 60 * 1000 : RESPONSE_WINDOW_MS;

  const ticket = await Ticket.findOneAndUpdate(
    { _id: req.params.id, status: "OPEN" },
    {
      $set: {
        status: "ACCEPTED",
        acceptedBy: req.userId,
        acceptedAt: now,
        dueAt: new Date(now.getTime() + windowMs),
      },
      $push: { audit: { at: now, actor: req.userId, action: "ACCEPT" } },
    },
    { returnDocument: "after", projection: VIEW }
  );

  if (!ticket) {
    return res.status(409).json({ error: "Already taken or no longer open" });
  }

  // A volunteer taking a RED does NOT replace the escalation. It fires too,
  // every time, so the ticket is never sitting with a student alone.
  if (ticket.riskLevel === "RED") {
    (async () => {
      try {
        const mod = await import("../utils/ticketing.js");
        if (mod.notifyEscalationForTicket) {
          await mod.notifyEscalationForTicket(ticket);
        }
      } catch (e) {
        console.error("[volunteer] red accept follow-up failed:", e.message);
      }
    })();
  }

  res.json(ticket);
});

/** POST /api/volunteer/tickets/:id/handback — never penalised */
router.post("/tickets/:id/handback", async (req, res) => {
  const ticket = await Ticket.findOneAndUpdate(
    { _id: req.params.id, status: "ACCEPTED", acceptedBy: req.userId },
    {
      $set: { status: "OPEN", acceptedBy: null, acceptedAt: null, dueAt: null },
      $inc: { handBacks: 1 },
      $push: { audit: { actor: req.userId, action: "HANDBACK" } },
    },
    { returnDocument: "after", projection: VIEW }
  );
  if (!ticket) return res.status(404).json({ error: "Not yours or not accepted" });
  res.json(ticket);
});

/** POST /api/volunteer/tickets/:id/send   { templateKey } */
router.post("/tickets/:id/send", async (req, res) => {
  const { templateKey } = req.body || {};
  if (!TEMPLATES[templateKey]) {
    return res.status(400).json({ error: "Unknown template" });
  }

  const now = new Date();
  const ticket = await Ticket.findOneAndUpdate(
    { _id: req.params.id, status: "ACCEPTED", acceptedBy: req.userId },
    {
      $set: { status: "SENT", sentAt: now, templateKey },
      $push: {
        audit: { at: now, actor: req.userId, action: "SEND", detail: templateKey },
      },
    },
    { returnDocument: "after" }
  );
  if (!ticket) return res.status(404).json({ error: "Not yours or not accepted" });

  // Student delivery goes here. Built in a later section.

  await User.updateOne({ _id: req.userId }, { $inc: { "volunteer.helped": 1 } });
  const inWindow = Boolean(ticket.dueAt && now <= ticket.dueAt);
  if (inWindow) await addPoints(req.userId, ON_TIME_POINTS, "Resource sent in time");
  res.json({ ok: true, inWindow, points: inWindow ? ON_TIME_POINTS : 0 });
});

// ------------------------------------------------------------------ points

async function addPoints(userId, points, reason) {
  await User.updateOne(
    { _id: userId },
    {
      $inc: { "volunteer.points": points },
      $push: { "volunteer.pointLog": { $each: [{ at: new Date(), points, reason }], $position: 0, $slice: 50 } },
    }
  );
}

// ---------------------------------------------------------- me, shift, points

/** GET /api/volunteer/me — shift, training and points for the signed-in volunteer only */
router.get("/me", async (req, res) => {
  const me = await User.findById(req.userId).select("name role volunteer").lean();
  const v = me?.volunteer || {};
  const helped = v.helped || 0;
  res.json({
    helped,
    certificate: {
      needed: CERT_HELPED,
      trained: Boolean(v.trainingPassedAt),
      eligible: Boolean(v.trainingPassedAt) && helped >= CERT_HELPED,
      id: "EMV-" + String(me?._id || "").slice(-8).toUpperCase(),
    },
    name: me?.name || "",
    role: me?.role,
    onShift: Boolean(v.onShift && v.shiftSince && Date.now() - new Date(v.shiftSince).getTime() < SHIFT_MAX_MS),
    shiftSince: v.shiftSince || null,
    trainingPassedAt: v.trainingPassedAt || null,
    trainingNeeded: me?.role !== "admin" && !v.trainingPassedAt,
    points: v.points || 0,
    pointLog: (v.pointLog || []).slice(0, 30),
  });
});

/** POST /api/volunteer/shift  { on: boolean } */
router.post("/shift", async (req, res) => {
  const on = req.body?.on === true;
  await User.updateOne(
    { _id: req.userId },
    { $set: { "volunteer.onShift": on, "volunteer.shiftSince": on ? new Date() : null } }
  );
  res.json({ onShift: on });
});

// ---------------------------------------------------------------- training

/** GET /api/volunteer/training — lessons and quiz, without the answers */
router.get("/training", (req, res) => {
  const hi = req.query.lang === "hi";
  res.json({
    lessons: hi ? LESSONS_HI : LESSONS,
    questions: (hi ? QUESTIONS_HI : QUESTIONS).map(({ q, options }) => ({ q, options })),
    passMark: PASS_MARK,
  });
});

/** POST /api/volunteer/training/submit  { answers: number[] } */
router.post("/training/submit", async (req, res) => {
  const answers = Array.isArray(req.body?.answers) ? req.body.answers : [];
  const wrong = [];
  QUESTIONS.forEach((question, i) => {
    if (Number(answers[i]) !== question.answer) wrong.push(i);
  });
  const score = QUESTIONS.length - wrong.length;
  const passed = score >= PASS_MARK;

  let firstPass = false;
  if (passed) {
    const r = await User.updateOne(
      { _id: req.userId, "volunteer.trainingPassedAt": null },
      { $set: { "volunteer.trainingPassedAt": new Date() } }
    );
    firstPass = r.modifiedCount === 1;
    if (firstPass) await addPoints(req.userId, TRAINING_POINTS, "Finished volunteer training");
  }
  res.json({ score, total: QUESTIONS.length, passed, wrong, pointsEarned: firstPass ? TRAINING_POINTS : 0 });
});

// ---------------------------------------------------------- after a hard chat

/** POST /api/volunteer/checkin  { feeling: "ok"|"break"|"talk", note } */
router.post("/checkin", async (req, res) => {
  const feeling = ["ok", "break", "talk"].includes(req.body?.feeling) ? req.body.feeling : null;
  if (!feeling) return res.status(400).json({ error: "Pick how you're feeling" });
  const note = String(req.body?.note || "").trim().slice(0, 500);

  const checkin = await VolunteerCheckin.create({ userId: req.userId, feeling, note, handled: feeling !== "talk" });

  if (feeling === "break") {
    await User.updateOne({ _id: req.userId }, { $set: { "volunteer.onShift": false, "volunteer.shiftSince": null } });
  }
  if (feeling === "talk" && process.env.ESCALATION_EMAIL) {
    try {
      const me = await User.findById(req.userId).select("name email").lean();
      const { sendEmail } = await import("../utils/mailer.js");
      await sendEmail({
        to: process.env.ESCALATION_EMAIL,
        subject: "An Emovra volunteer would like to talk",
        text: [
          `${me?.name || "A volunteer"} (${me?.email || "no email"}) asked to talk after a conversation.`,
          note ? `Their note: ${note}` : "No note.",
          "",
          "Please reach out to them. You can mark it done in the admin panel.",
        ].join("\n"),
      });
    } catch (e) {
      console.error("[volunteer] checkin email failed:", e.message);
    }
  }
  res.status(201).json({ ok: true, id: checkin._id, wentOffShift: feeling === "break" });
});

// ------------------------------------------------------------------- admin

function adminOnly(req, res, next) {
  if (req.user.role !== "admin") return res.status(403).json({ error: "Admin only" });
  next();
}

/** GET /api/volunteer/admin/overview — who is on shift, and check-ins */
router.get("/admin/overview", adminOnly, async (req, res) => {
  const [onShift, volunteers, checkins] = await Promise.all([
    User.find(onShiftQuery())
      .select("name volunteer.shiftSince").lean(),
    User.countDocuments({ role: "volunteer" }),
    VolunteerCheckin.find({}).sort({ handled: 1, createdAt: -1 }).limit(40)
      .populate("userId", "name email").lean(),
  ]);
  res.json({
    volunteers,
    onShift: onShift.map((u) => ({ name: u.name, since: u.volunteer?.shiftSince || null })),
    checkins: checkins.map((c) => ({
      _id: c._id,
      name: c.userId?.name || "Unknown",
      email: c.userId?.email || "",
      feeling: c.feeling,
      note: c.note,
      handled: c.handled,
      createdAt: c.createdAt,
    })),
  });
});

/**
 * GET /api/volunteer/admin/activity
 * Per volunteer, from the ticket audit trail (tickets live 30 days):
 * taken, finished, handed back, passed to the team, messages the safety
 * filter blocked, and the students' 👍/👎. Blocked messages are the number
 * to watch: a volunteer who keeps trying to share contact details or meet
 * up should not be doing this.
 */
router.get("/admin/activity", adminOnly, async (req, res) => {
  const [byAction, ratings, people] = await Promise.all([
    Ticket.aggregate([
      { $unwind: "$audit" },
      { $match: { "audit.actor": { $ne: null }, "audit.action": { $in: ["ACCEPT", "SEND", "HANDBACK", "CHAT_ESCALATED", "MESSAGE_BLOCKED"] } } },
      { $group: { _id: { who: "$audit.actor", what: "$audit.action" }, n: { $sum: 1 }, last: { $max: "$audit.at" } } },
    ]),
    Ticket.aggregate([
      { $match: { rating: { $in: ["up", "down"] }, acceptedBy: { $ne: null } } },
      { $group: { _id: { who: "$acceptedBy", r: "$rating" }, n: { $sum: 1 } } },
    ]),
    User.find({ role: { $in: ["volunteer", "admin"] } }).select("name email role volunteer.points volunteer.trainingPassedAt").lean(),
  ]);

  const rows = new Map();
  const row = (id) => {
    const k = String(id);
    if (!rows.has(k)) rows.set(k, { id: k, taken: 0, finished: 0, handedBack: 0, passedOn: 0, blocked: 0, up: 0, down: 0, lastActive: null });
    return rows.get(k);
  };
  const FIELD = { ACCEPT: "taken", SEND: "finished", HANDBACK: "handedBack", CHAT_ESCALATED: "passedOn", MESSAGE_BLOCKED: "blocked" };
  for (const a of byAction) {
    const r = row(a._id.who);
    r[FIELD[a._id.what]] += a.n;
    if (!r.lastActive || a.last > r.lastActive) r.lastActive = a.last;
  }
  for (const a of ratings) row(a._id.who)[a._id.r] += a.n;

  const out = people.map((p) => {
    const r = rows.get(String(p._id)) || row(p._id);
    return {
      ...r,
      name: p.name || "Unknown",
      email: p.email || "",
      role: p.role,
      points: p.volunteer?.points || 0,
      trained: Boolean(p.volunteer?.trainingPassedAt) || p.role === "admin",
    };
  });
  // Admins with no volunteer activity are noise here.
  const list = out
    .filter((r) => r.role === "volunteer" || r.taken > 0)
    .sort((a, b) => b.blocked - a.blocked || b.taken - a.taken);
  res.json({ volunteers: list });
});

/**
 * GET /api/volunteer/admin/live — chats happening right now.
 * The admin reads one with GET /api/messages/:ticketId (admins may read, not write).
 */
router.get("/admin/live", adminOnly, async (req, res) => {
  const live = await Ticket.find({ status: "ACCEPTED" })
    .select("riskLevel lang acceptedBy acceptedAt audit.action")
    .sort({ riskLevel: -1, acceptedAt: 1 })
    .limit(50)
    .populate("acceptedBy", "name")
    .lean();
  const counts = await Message.aggregate([
    { $match: { ticketId: { $in: live.map((t) => t._id) } } },
    { $group: { _id: "$ticketId", n: { $sum: 1 }, last: { $max: "$createdAt" } } },
  ]);
  const byId = new Map(counts.map((c) => [String(c._id), c]));
  res.json({
    chats: live.map((t) => ({
      _id: t._id,
      riskLevel: t.riskLevel,
      lang: t.lang,
      volunteer: t.acceptedBy?.name || "Unknown",
      acceptedAt: t.acceptedAt,
      messages: byId.get(String(t._id))?.n || 0,
      lastMessageAt: byId.get(String(t._id))?.last || null,
      crisisWords: (t.audit || []).some((a) => a.action === "CRISIS_LANGUAGE"),
      blocked: (t.audit || []).filter((a) => a.action === "MESSAGE_BLOCKED").length,
    })),
  });
});

/** POST /api/volunteer/admin/checkins/:id/done */
router.post("/admin/checkins/:id/done", adminOnly, async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ error: "Not found" });
  const r = await VolunteerCheckin.findByIdAndUpdate(
    req.params.id,
    { $set: { handled: true, handledBy: req.userId } },
    { returnDocument: "after" }
  ).lean();
  if (!r) return res.status(404).json({ error: "Not found" });
  res.json({ ok: true });
});

export default router;

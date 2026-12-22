import express from "express";
import mongoose from "mongoose";
import protect from "../middleware/auth.js";
import isVolunteer from "../middleware/isVolunteer.js";
import Ticket from "../models/Ticket.js";
import TEMPLATES from "../data/responseTemplates.js";
import { RESPONSE_WINDOW_MS } from "../utils/ticketing.js";
import User from "../models/User.js";
import VolunteerCheckin from "../models/VolunteerCheckin.js";
import { LESSONS, QUESTIONS, PASS_MARK, TRAINING_POINTS, ON_TIME_POINTS } from "../data/volunteerTraining.js";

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
  res.json({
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
  res.json({
    lessons: LESSONS,
    questions: QUESTIONS.map(({ q, options }) => ({ q, options })),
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

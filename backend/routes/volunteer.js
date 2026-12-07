import express from "express";
import protect from "../middleware/auth.js";
import isVolunteer from "../middleware/isVolunteer.js";
import Ticket from "../models/Ticket.js";
import TEMPLATES from "../data/responseTemplates.js";
import { RESPONSE_WINDOW_MS } from "../utils/ticketing.js";

// If your auth.js exports a NAMED export instead of a default, change the
// import above to:   import { protect } from "../middleware/auth.js";

const router = express.Router();

router.use(protect, isVolunteer);

/** Fields a volunteer may see. No entryId, no studentId, no text. */
const VIEW =
  "riskLevel lang surface status acceptedBy acceptedAt dueAt templateKey createdAt";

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
  const open = await Ticket.find({ status: "OPEN", riskLevel: "ORANGE" })
    .select(VIEW)
    .sort({ createdAt: 1 })
    .limit(50)
    .lean();

  const redCount = await Ticket.countDocuments({
    riskLevel: "RED",
    status: "ESCALATED",
    createdAt: { $gt: new Date(Date.now() - 24 * 60 * 60 * 1000) },
  });

  res.json({ open, redCount });
});

/** GET /api/volunteer/mine */
router.get("/mine", async (req, res) => {
  const mine = await Ticket.find({
    acceptedBy: req.user._id,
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
  const ticket = await Ticket.findOneAndUpdate(
    { _id: req.params.id, status: "OPEN", riskLevel: "ORANGE" },
    {
      $set: {
        status: "ACCEPTED",
        acceptedBy: req.user._id,
        acceptedAt: now,
        dueAt: new Date(now.getTime() + RESPONSE_WINDOW_MS),
      },
      $push: { audit: { at: now, actor: req.user._id, action: "ACCEPT" } },
    },
    { new: true, projection: VIEW }
  );

  if (!ticket) {
    return res.status(409).json({ error: "Already taken or no longer open" });
  }
  res.json(ticket);
});

/** POST /api/volunteer/tickets/:id/handback — never penalised */
router.post("/tickets/:id/handback", async (req, res) => {
  const ticket = await Ticket.findOneAndUpdate(
    { _id: req.params.id, status: "ACCEPTED", acceptedBy: req.user._id },
    {
      $set: { status: "OPEN", acceptedBy: null, acceptedAt: null, dueAt: null },
      $inc: { handBacks: 1 },
      $push: { audit: { actor: req.user._id, action: "HANDBACK" } },
    },
    { new: true, projection: VIEW }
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
    { _id: req.params.id, status: "ACCEPTED", acceptedBy: req.user._id },
    {
      $set: { status: "SENT", sentAt: now, templateKey },
      $push: {
        audit: { at: now, actor: req.user._id, action: "SEND", detail: templateKey },
      },
    },
    { new: true }
  );
  if (!ticket) return res.status(404).json({ error: "Not yours or not accepted" });

  // Student delivery goes here. Built in a later section.
  // await deliverToStudent(ticket.studentId, TEMPLATES[templateKey].body[ticket.lang]);

  const inWindow = ticket.dueAt && now <= ticket.dueAt;
  res.json({ ok: true, inWindow, points: inWindow ? 5 : 0 });
});

export default router;

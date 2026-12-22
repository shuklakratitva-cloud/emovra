import express from "express";
import protect from "../middleware/auth.js";
import isVolunteer from "../middleware/isVolunteer.js";
import Ticket from "../models/Ticket.js";
import TEMPLATES from "../data/responseTemplates.js";
import { RESPONSE_WINDOW_MS } from "../utils/ticketing.js";

const router = express.Router();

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

  res.json({ open, redCount });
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

  const inWindow = ticket.dueAt && now <= ticket.dueAt;
  res.json({ ok: true, inWindow, points: inWindow ? 5 : 0 });
});

export default router;

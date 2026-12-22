import express from "express";
import rateLimit from "express-rate-limit";
import User from "../models/User.js";

/**
 * Public: check that an Emovra volunteering certificate is real.
 *   GET /api/volunteer-cert/EMV-1A2B3C4D
 * Shows only what is printed on the certificate itself.
 */
const router = express.Router();
router.use(rateLimit({ windowMs: 60 * 1000, max: 20, standardHeaders: true, legacyHeaders: false }));

router.get("/:id", async (req, res) => {
  const m = /^EMV-([0-9A-F]{8})$/.exec(String(req.params.id || "").trim().toUpperCase());
  if (!m) return res.status(400).json({ valid: false, msg: "That doesn't look like a certificate ID (EMV- and 8 letters/numbers)." });
  const certId = `EMV-${m[1]}`; // rebuilt from the matched characters only
  const u = await User.findOne({ "volunteer.certId": certId })
    .select("name volunteer.certIssuedAt volunteer.helped volunteer.trainingPassedAt")
    .lean();
  if (!u) return res.status(404).json({ valid: false, msg: "No certificate with this ID." });
  res.json({
    valid: true,
    id: certId,
    name: u.name || "",
    issuedAt: u.volunteer?.certIssuedAt || null,
    helped: u.volunteer?.helped || 0,
    trainedAt: u.volunteer?.trainingPassedAt || null,
  });
});

export default router;

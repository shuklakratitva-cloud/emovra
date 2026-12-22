import express from "express";
import multer from "multer";
import jwt from "jsonwebtoken";
import mongoose from "mongoose";
import { protect } from "../middleware/auth.js";
import { isAdmin } from "../middleware/isAdmin.js";
import VolunteerApplication from "../models/VolunteerApplication.js";
import User from "../models/User.js";

/**
 * Becoming a volunteer.
 *
 *   POST /api/volunteer-apply            student applies (form + one certificate file)
 *   GET  /api/volunteer-apply/mine       where my application stands
 *   GET  /api/volunteer-apply/admin               admin: list (no file bytes)
 *   GET  /api/volunteer-apply/admin/:id/certificate  admin: open the file
 *   POST /api/volunteer-apply/admin/:id/approve      admin: make them a volunteer
 *   POST /api/volunteer-apply/admin/:id/reject       admin: say no, with a note
 */
const router = express.Router();

const MAX_FILE = 5 * 1024 * 1024;
const ALLOWED = {
  "application/pdf": "pdf",
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_FILE, files: 1 },
  fileFilter: (req, file, cb) => cb(null, Boolean(ALLOWED[file.mimetype])),
});

// The browser's mimetype is only a claim. Check the file's first bytes too.
function looksLike(mime, buf) {
  if (!buf || buf.length < 12) return false;
  const hex = buf.subarray(0, 12).toString("hex");
  if (mime === "application/pdf") return buf.subarray(0, 4).toString() === "%PDF";
  if (mime === "image/jpeg") return hex.startsWith("ffd8ff");
  if (mime === "image/png") return hex.startsWith("89504e47");
  if (mime === "image/webp")
    return buf.subarray(0, 4).toString() === "RIFF" && buf.subarray(8, 12).toString() === "WEBP";
  return false;
}

function signToken(user) {
  return jwt.sign({ id: user._id, role: user.role }, process.env.JWT_SECRET, { expiresIn: "20d" });
}

const clean = (v, max) => String(v ?? "").trim().slice(0, max);

/** Public view of an application. Never includes the file bytes. */
function view(a) {
  return {
    _id: a._id,
    name: a.name,
    email: a.email,
    phone: a.phone,
    city: a.city,
    qualification: a.qualification,
    qualificationTitle: a.qualificationTitle,
    issuedBy: a.issuedBy,
    about: a.about,
    whyJoin: a.whyJoin,
    languages: a.languages,
    hoursPerWeek: a.hoursPerWeek,
    certificate: {
      fileName: a.certificate?.fileName || "",
      mime: a.certificate?.mime || "",
      size: a.certificate?.size || 0,
    },
    status: a.status,
    reviewNote: a.reviewNote,
    reviewedAt: a.reviewedAt,
    createdAt: a.createdAt,
    updatedAt: a.updatedAt,
  };
}

// ------------------------------------------------------------ applicant side

router.post("/", protect, (req, res, next) => {
  upload.single("certificate")(req, res, (err) => {
    if (err?.code === "LIMIT_FILE_SIZE") return res.status(413).json({ msg: "File is too big. Keep it under 5 MB." });
    if (err) return res.status(400).json({ msg: "Could not read the file. Try a PDF, JPG or PNG." });
    next();
  });
}, async (req, res) => {
  try {
    const user = await User.findById(req.userId).select("name email role").lean();
    if (!user) return res.status(404).json({ msg: "Account not found" });
    if (user.role === "volunteer" || user.role === "admin") {
      return res.status(409).json({ msg: "You are already a volunteer." });
    }

    const existing = await VolunteerApplication.findOne({ userId: req.userId }).select("status").lean();
    if (existing?.status === "PENDING") {
      return res.status(409).json({ msg: "Your application is already being reviewed." });
    }
    if (existing?.status === "APPROVED") {
      return res.status(409).json({ msg: "You are already approved." });
    }

    const b = req.body || {};
    const qualification = clean(b.qualification, 20);
    const qualificationTitle = clean(b.qualificationTitle, 200);
    if (!["degree", "course", "counselling", "first-aid", "other"].includes(qualification)) {
      return res.status(400).json({ msg: "Pick what kind of certificate this is." });
    }
    if (!qualificationTitle) return res.status(400).json({ msg: "Add the name of the course or degree." });
    // The site sends the version of the volunteer agreement the person ticked.
    const agreementVersion = /^\d{4}-\d{2}-\d{2}$/.test(String(b.agreementVersion || "")) ? String(b.agreementVersion) : "";
    if (!agreementVersion) return res.status(400).json({ msg: "Please read and accept the volunteer agreement." });
    if (!req.file) return res.status(400).json({ msg: "Upload your certificate (PDF, JPG or PNG, under 5 MB)." });
    if (!looksLike(req.file.mimetype, req.file.buffer)) {
      return res.status(400).json({ msg: "That file doesn't look like a real PDF or image." });
    }

    let languages = b.languages;
    if (typeof languages === "string") languages = languages.split(",");
    languages = (Array.isArray(languages) ? languages : [])
      .map((l) => String(l).trim())
      .filter((l) => ["en", "hi", "hinglish"].includes(l));

    const doc = {
      userId: req.userId,
      name: clean(b.name, 120) || user.name,
      email: user.email,
      phone: clean(b.phone, 30),
      city: clean(b.city, 80),
      qualification,
      qualificationTitle,
      issuedBy: clean(b.issuedBy, 200),
      about: clean(b.about, 1500),
      whyJoin: clean(b.whyJoin, 1500),
      languages: [...new Set(languages)],
      hoursPerWeek: Math.max(0, Math.min(40, Number(b.hoursPerWeek) || 0)),
      certificate: {
        data: req.file.buffer,
        mime: req.file.mimetype,
        fileName: clean(req.file.originalname, 120) || `certificate.${ALLOWED[req.file.mimetype]}`,
        size: req.file.size,
      },
      status: "PENDING",
      reviewedBy: null,
      reviewedAt: null,
      reviewNote: "",
      agreementVersion,
      agreementAcceptedAt: new Date(),
    };

    // A rejected applicant may apply again; the new form replaces the old one.
    const saved = await VolunteerApplication.findOneAndUpdate(
      { userId: req.userId },
      { $set: doc },
      { upsert: true, returnDocument: "after", runValidators: true }
    );
    res.status(201).json({ application: view(saved) });
  } catch (err) {
    console.error("[volunteer-apply] submit failed:", err.message);
    res.status(500).json({ msg: "Could not save your application. Try again." });
  }
});

/**
 * Where my application stands. If an admin has approved it since this
 * person logged in, their token still says "user", so hand them a fresh one.
 */
router.get("/mine", protect, async (req, res) => {
  const user = await User.findById(req.userId).select("name email role").lean();
  if (!user) return res.status(404).json({ msg: "Account not found" });
  const app = await VolunteerApplication.findOne({ userId: req.userId }).lean();

  const out = { role: user.role, application: app ? view(app) : null };
  if ((user.role === "volunteer" || user.role === "admin") && req.user.role !== user.role) {
    out.token = signToken(user);
  }
  res.json(out);
});

// ---------------------------------------------------------------- admin side

router.get("/admin", protect, isAdmin, async (req, res) => {
  // Only ever one of three fixed strings, never the raw query value.
  const q = String(req.query.status || "");
  const status = q === "PENDING" ? "PENDING" : q === "APPROVED" ? "APPROVED" : q === "REJECTED" ? "REJECTED" : null;
  const apps = await VolunteerApplication.find(status ? { status } : {})
    .sort({ status: 1, createdAt: -1 })
    .limit(200)
    .lean();
  const counts = await VolunteerApplication.aggregate([{ $group: { _id: "$status", n: { $sum: 1 } } }]);
  res.json({
    applications: apps.map(view),
    counts: Object.fromEntries(counts.map((c) => [c._id, c.n])),
  });
});

router.get("/admin/:id/certificate", protect, isAdmin, async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).end();
  const app = await VolunteerApplication.findById(req.params.id).select("+certificate.data certificate").lean();
  if (!app?.certificate?.data) return res.status(404).json({ msg: "No file" });
  const buf = Buffer.from(app.certificate.data.buffer || app.certificate.data);
  res.set({
    "Content-Type": app.certificate.mime || "application/octet-stream",
    "Content-Length": buf.length,
    "Content-Disposition": `inline; filename="${(app.certificate.fileName || "certificate").replace(/[^\w.\- ]/g, "_")}"`,
    "X-Content-Type-Options": "nosniff",
    "Cache-Control": "private, no-store",
  });
  res.send(buf);
});

router.post("/admin/:id/approve", protect, isAdmin, async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).end();
  const app = await VolunteerApplication.findById(req.params.id);
  if (!app) return res.status(404).json({ msg: "Application not found" });

  const user = await User.findById(app.userId);
  if (!user) return res.status(404).json({ msg: "That account no longer exists" });
  if (user.role !== "admin") user.role = "volunteer";
  await user.save();

  app.status = "APPROVED";
  app.reviewedBy = req.userId;
  app.reviewedAt = new Date();
  app.reviewNote = clean(req.body?.note, 500);
  await app.save();
  res.json({ application: view(app) });
});

router.post("/admin/:id/reject", protect, isAdmin, async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).end();
  const note = clean(req.body?.note, 500);
  if (!note) return res.status(400).json({ msg: "Add a short reason so they know what to fix." });
  const app = await VolunteerApplication.findById(req.params.id);
  if (!app) return res.status(404).json({ msg: "Application not found" });

  // Rejecting someone who was approved takes the volunteer role away again.
  const user = await User.findById(app.userId);
  if (user && user.role === "volunteer") {
    user.role = "user";
    await user.save();
  }

  app.status = "REJECTED";
  app.reviewedBy = req.userId;
  app.reviewedAt = new Date();
  app.reviewNote = note;
  await app.save();
  res.json({ application: view(app) });
});

export default router;

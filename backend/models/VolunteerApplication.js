import mongoose from "mongoose";

/**
 * Someone asking to become an Emovra volunteer.
 *
 * Anyone with an account can apply. They describe their background in
 * psychology / counselling and upload one certificate as proof. An admin
 * opens the certificate, then approves (the account becomes a volunteer)
 * or rejects with a short note. Interviews are not part of this yet.
 *
 * The certificate is kept in Mongo as bytes (max 5 MB) so nothing depends
 * on Render's disk, which is wiped on every deploy.
 */
const volunteerApplicationSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
    },
    name: { type: String, required: true, trim: true, maxlength: 120 },
    email: { type: String, required: true, trim: true, lowercase: true },
    phone: { type: String, default: "", trim: true, maxlength: 30 },
    city: { type: String, default: "", trim: true, maxlength: 80 },

    // What the certificate is
    qualification: {
      type: String,
      enum: ["degree", "course", "counselling", "first-aid", "other"],
      required: true,
    },
    qualificationTitle: { type: String, required: true, trim: true, maxlength: 200 },
    issuedBy: { type: String, default: "", trim: true, maxlength: 200 },
    about: { type: String, default: "", trim: true, maxlength: 1500 },
    whyJoin: { type: String, default: "", trim: true, maxlength: 1500 },
    languages: [{ type: String, enum: ["en", "hi", "hinglish"] }],
    hoursPerWeek: { type: Number, default: 0, min: 0, max: 40 },

    certificate: {
      data: { type: Buffer, select: false },
      mime: { type: String, default: "" },
      fileName: { type: String, default: "" },
      size: { type: Number, default: 0 },
    },

    status: {
      type: String,
      enum: ["PENDING", "APPROVED", "REJECTED"],
      default: "PENDING",
      index: true,
    },
    reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
    reviewedAt: { type: Date, default: null },
    reviewNote: { type: String, default: "", trim: true, maxlength: 500 },
    // Which volunteer agreement they accepted, and when.
    agreementVersion: { type: String, default: "" },
    agreementAcceptedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

const VolunteerApplication =
  mongoose.models.VolunteerApplication ||
  mongoose.model("VolunteerApplication", volunteerApplicationSchema);
export default VolunteerApplication;

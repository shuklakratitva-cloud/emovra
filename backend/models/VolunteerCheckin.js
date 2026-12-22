import mongoose from "mongoose";

/**
 * "How are you after that?" — asked of a volunteer after a hard ticket.
 * Only "I'd like to talk to someone" needs the team to act; the rest are
 * kept so the team can notice a volunteer who keeps saying they're not okay.
 */
const volunteerCheckinSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    feeling: { type: String, enum: ["ok", "break", "talk"], required: true },
    note: { type: String, default: "", trim: true, maxlength: 500 },
    handled: { type: Boolean, default: false, index: true },
    handledBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
  },
  { timestamps: true }
);

// Kept 90 days.
volunteerCheckinSchema.index({ createdAt: 1 }, { expireAfterSeconds: 60 * 60 * 24 * 90 });

const VolunteerCheckin =
  mongoose.models.VolunteerCheckin || mongoose.model("VolunteerCheckin", volunteerCheckinSchema);
export default VolunteerCheckin;

import mongoose from "mongoose";

/**
 * A dispatch ticket. Deliberately holds NO disclosure text.
 * The student's words stay encrypted on the Entry; a ticket only points at it.
 */
const ticketSchema = new mongoose.Schema(
  {
    entryId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Entry",
      required: true,
      index: true,
    },
    studentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null, // null for anonymous (optionalAuth) entries
    },

    riskLevel: { type: String, enum: ["ORANGE", "RED"], required: true },
    lang: { type: String, enum: ["en", "hi", "hinglish"], default: "en" },
    surface: {
      type: String,
      enum: ["journal", "checkin", "chatbot", "voice"],
      default: "checkin",
    },

    status: {
      type: String,
      enum: ["OPEN", "ACCEPTED", "SENT", "EXPIRED", "ESCALATED"],
      default: "OPEN",
      index: true,
    },

    acceptedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
    acceptedAt: { type: Date, default: null },
    dueAt: { type: Date, default: null },
    sentAt: { type: Date, default: null },
    templateKey: { type: String, default: null },
    handBacks: { type: Number, default: 0 },

    audit: [
      {
        at: { type: Date, default: Date.now },
        actor: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
        action: String,
        detail: String,
        _id: false,
      },
    ],
  },
  { timestamps: true }
);

ticketSchema.index({ status: 1, riskLevel: 1, createdAt: 1 });
ticketSchema.index({ acceptedBy: 1, status: 1 });
// Matches the 30-day TTL already on Entry and Alert.
ticketSchema.index({ createdAt: 1 }, { expireAfterSeconds: 60 * 60 * 24 * 30 });

const Ticket = mongoose.models.Ticket || mongoose.model("Ticket", ticketSchema);
export default Ticket;

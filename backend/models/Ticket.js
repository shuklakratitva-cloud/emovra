import mongoose from "mongoose";

/**
 * A dispatch ticket. Deliberately holds NO disclosure text.
 *
 * Two ways one is born:
 *   origin "classifier"  the AI flagged something the student wrote
 *   origin "student"     the student pressed "Talk to a volunteer"
 *
 * The second kind has no Entry behind it, which is why entryId is optional.
 */
const ticketSchema = new mongoose.Schema(
  {
    entryId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Entry",
      default: null, // null when the student asked directly
      index: true,
    },
    studentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },

    origin: {
      type: String,
      enum: ["classifier", "student"],
      default: "classifier",
    },

    riskLevel: { type: String, enum: ["ORANGE", "RED"], required: true },
    lang: { type: String, enum: ["en", "hi", "hinglish"], default: "en" },
    surface: {
      type: String,
      enum: ["journal", "checkin", "chatbot", "voice", "request"],
      default: "checkin",
    },

    status: {
      type: String,
      enum: ["OPEN", "ACCEPTED", "SENT", "EXPIRED", "ESCALATED", "CLOSED"],
      default: "OPEN",
      index: true,
    },

    acceptedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
    acceptedAt: { type: Date, default: null },
    dueAt: { type: Date, default: null },
    // Whose turn it is in the chat. dueAt is 15 min when the volunteer owes a
    // reply, and an hour when the student does (see touchChat in ticketing.js).
    waitingOn: { type: String, enum: ["volunteer", "student"], default: "volunteer" },
    // When it last went BACK into the queue, so a long chat that is handed
    // over gets its own 30 minutes instead of escalating at once.
    openedAt: { type: Date, default: null },
    sentAt: { type: Date, default: null },
    templateKey: { type: String, default: null },
    // The student has read the result (resource, or "chat ended") and pressed Done.
    seenAt: { type: Date, default: null },
    handBacks: { type: Number, default: 0 },

    // The student's answer to "Did this help?" after the chat ends. Only
    // admins see it, to spot volunteers who need more training.
    rating: { type: String, enum: ["up", "down", null], default: null },
    ratedAt: { type: Date, default: null },

    // A student reporting the volunteer from the chat. volunteerId is kept
    // because a hand-back clears acceptedBy.
    reports: [
      {
        at: { type: Date, default: Date.now },
        volunteerId: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
        reason: { type: String, enum: ["personal", "uncomfortable", "rude", "other"] },
        note: { type: String, default: "", maxlength: 500 },
        handled: { type: Boolean, default: false },

      },
    ],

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
ticketSchema.index({ studentId: 1, status: 1 });
ticketSchema.index({ createdAt: 1 }, { expireAfterSeconds: 60 * 60 * 24 * 30 });

const Ticket = mongoose.models.Ticket || mongoose.model("Ticket", ticketSchema);
export default Ticket;

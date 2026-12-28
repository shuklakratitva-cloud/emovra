import mongoose from "mongoose";

/**
 * One message in a ticket's conversation.
 *
 * Stored, not ephemeral. That is deliberate: it is the only thing that protects
 * the volunteer if a student later says something happened, and the only thing
 * that protects the student if a volunteer behaves badly. Nobody is anonymous
 * to the system, even though they are to each other.
 */
const messageSchema = new mongoose.Schema(
  {
    ticketId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Ticket",
      required: true,
      index: true,
    },
    // "student" | "volunteer" | "system" | "handover"
    // "handover" is a note from one volunteer to the next. NEVER sent to the
    // student: GET /api/messages/:ticketId keeps it out of `messages`.
    from: { type: String, enum: ["student", "volunteer", "system", "handover"], required: true },
    // who actually sent it, for the audit trail. Never sent to the other side.
    senderId: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },

    text: { type: String, required: true, maxlength: 2000 },

    readAt: { type: Date, default: null },
  },
  { timestamps: true }
);

messageSchema.index({ ticketId: 1, createdAt: 1 });
// Same 30-day TTL as Entry, Alert and Ticket. Nothing outlives its source.
messageSchema.index({ createdAt: 1 }, { expireAfterSeconds: 60 * 60 * 24 * 30 });

const Message = mongoose.models.Message || mongoose.model("Message", messageSchema);
export default Message;

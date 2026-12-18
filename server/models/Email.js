import mongoose from "mongoose";

const emailSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    // What the user entered
    input: {
      senderName: String,
      senderRole: String,
      product: { type: String, required: true },
      purpose: String,
      salutation: String,
      recipientName: String,
      recipientRole: String,
      recipientCompany: String,
      goal: String,
      tone: String,
      length: String,
      extraContext: String,
    },
    // What the AI produced
    subject: { type: String, required: true },
    body: { type: String, required: true },
  },
  { timestamps: true },
);

export default mongoose.model("Email", emailSchema);

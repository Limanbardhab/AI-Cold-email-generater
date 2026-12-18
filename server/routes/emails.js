import { Router } from "express";
import Groq from "groq-sdk";
import Email from "../models/Email.js";
import { requireAuth } from "../middleware/auth.js";

const router = Router();
router.use(requireAuth);
const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });
const MODEL = process.env.GROQ_MODEL || "llama-3.3-70b-versatile";

const LENGTH_GUIDE = {
  short: "60-90 words",
  medium: "100-150 words",
  long: "160-220 words",
};

// const SYSTEM_PROMPT = `You are an expert B2B copywriter who writes cold emails that get replies.
// Rules:
// - Open with something specific to the recipient, never "I hope this email finds you well".
// - One idea, one clear call to action (a low-friction ask, like a short call or a reply).
// - No buzzwords, no hype, no fake flattery, no invented facts or statistics.
// - Plain language, short paragraphs, sound like a real person.
// - Only use details the user provided. If something is missing, write around it instead of making it up.
// - Sign off with the sender's name if given.
// Respond ONLY with a JSON object: {"subject": string, "body": string}.
// The body uses \\n for line breaks. The subject is under 8 words.`;

// function buildUserPrompt(d) {
//   return `Write a cold email.

// Sender: ${d.senderName || "(not given)"}${d.senderRole ? `, ${d.senderRole}` : ""}
// What I'm offering: ${d.product}
// Recipient: ${d.recipientName || "(not given)"}${d.recipientRole ? `, ${d.recipientRole}` : ""}${d.recipientCompany ? ` at ${d.recipientCompany}` : ""}
// Goal of the email: ${d.goal || "Get a reply and book a short call"}
// Tone: ${d.tone || "friendly"}
// Length: ${LENGTH_GUIDE[d.length] || LENGTH_GUIDE.medium}
// Extra context: ${d.extraContext || "none"}`;
// }

const SYSTEM_PROMPT = `You write emails on behalf of the sender, who is writing to someone they do not know well (such as an HR manager, recruiter, or business contact).

TONE AND ETIQUETTE
- Be respectful, polite, and formal from the recipient's point of view. The sender is the one asking for something, so write humbly and professionally, never casually or demanding.
- Start with a formal salutation. Use the salutation the sender chose (for example "Dear Sir," or "Dear Mr. Milan,"). If none is given, use "Dear [Name]," or "Dear Sir/Madam,". Never use "Hi", "Hey" or "Hello".
- Close with a courteous line and "Yours sincerely," or "Best regards," followed by the sender's name.
- Do not demand a call or a reply. Make polite, low-pressure requests, such as asking to be considered for the role.

CONTENT
- Base the email ONLY on the details the sender provided. Never invent facts, numbers, tools, achievements, or claims about the recipient's company.
- When the sender describes their work or experience, elaborate on it in professional language: explain what they built, the technologies used, and the value or skills it shows. Use clear, industry-standard wording, but add nothing that goes beyond what they told you.
- If the sender mentions an attached resume or links, refer to them politely.
- Keep it to one clear purpose and one clear next step.

OUTPUT
Respond ONLY with a JSON object: {"subject": string, "body": string}.
The body uses \\n for line breaks. The subject is clear and under 10 words.`;

function buildUserPrompt(d) {
  return `Write an email.

Purpose: ${d.purpose || "Cold outreach"}
Salutation to use: ${d.salutation || "Dear Sir/Madam,"}

Sender: ${d.senderName || "(not given)"}${d.senderRole ? `, ${d.senderRole}` : ""}
Sender's background / work to describe (elaborate professionally, no invented facts):
${d.product}

Recipient: ${d.recipientName || "(not given)"}${d.recipientRole ? `, ${d.recipientRole}` : ""}${d.recipientCompany ? ` at ${d.recipientCompany}` : ""}
What the sender wants: ${d.goal || "To be considered and receive a reply"}
Tone: ${d.tone || "professional"}
Length: ${LENGTH_GUIDE[d.length] || LENGTH_GUIDE.medium}
Extra context: ${d.extraContext || "none"}`;
}

// Generate (and save) an email
router.post("/generate", async (req, res, next) => {
  try {
    const data = req.body || {};
    if (!data.product || !data.product.trim()) {
      return res.status(400).json({ error: "Tell us what you're offering first." });
    }

    // const completion = await groq.chat.completions.create({
    //   model: MODEL,
    //   temperature: 0.8,
    //   max_tokens: 700,
    //   response_format: { type: "json_object" },
    //   messages: [
    //     { role: "system", content: SYSTEM_PROMPT },
    //     { role: "user", content: buildUserPrompt(data) },
    //   ],
    // });

    const completion = await groq.chat.completions.create({
  model: MODEL,
  temperature: 0.8,
  max_completion_tokens: 2000,
  reasoning_effort: "low",
  response_format: { type: "json_object" },
  messages: [
    { role: "system", content: SYSTEM_PROMPT },
    { role: "user", content: buildUserPrompt(data) },
  ],
});

    let parsed;
    try {
      parsed = JSON.parse(completion.choices[0].message.content);
    } catch {
      return res.status(502).json({ error: "The AI returned an unreadable reply. Try again." });
    }

    if (!parsed.subject || !parsed.body) {
      return res.status(502).json({ error: "The AI reply was incomplete. Try again." });
    }

    const saved = await Email.create({
      user:req.userId,
      input: data,
      subject: String(parsed.subject).trim(),
      body: String(parsed.body).trim(),
    });

    res.status(201).json(saved);
  } catch (err) {
    if (err?.status === 401) {
      return res.status(500).json({ error: "Invalid GROQ_API_KEY on the server." });
    }
    if (err?.status === 429) {
      return res.status(429).json({ error: "Groq rate limit reached. Wait a moment and retry." });
    }
    next(err);
  }
});

// History
router.get("/", async (req, res, next) => {
  try {
    const emails = await Email.find({user:req.userId}).sort({ createdAt: -1 }).limit(30);
    res.json(emails);
  } catch (err) {
    next(err);
  }
});

// Edit a saved draft
router.patch("/:id", async (req, res, next) => {
  try {
    const { subject, body } = req.body;
    const updated = await Email.findByIdAndUpdate(
      { _id: req.params.id, user: req.userId },
      { subject, body },
      { new: true, runValidators: true }
    );
    if (!updated) return res.status(404).json({ error: "Draft not found." });
    res.json(updated);
  } catch (err) {
    next(err);
  }
});

// Delete
router.delete("/:id", async (req, res, next) => {
  try {
    // DELETE /:id
    await Email.deleteOne({ _id: req.params.id, user: req.userId });
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

export default router;

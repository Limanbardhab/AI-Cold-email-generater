import { useEffect, useState } from "react";
import {
  generateEmail,
  fetchHistory,
  saveEdit,
  deleteEmail,
  getToken,
  getUser,
  clearSession,
} from "./api";
import Auth from "./Auth";

export default function App() {
  const [user, setUser] = useState(() => (getToken() ? getUser() : null));

  const logout = () => {
    clearSession();
    setUser(null);
  };

  return user ? <Coldwrite user={user} onLogout={logout} /> : <Auth onAuth={setUser} />;
}

const EMPTY_FORM = {
  senderName: "",
  senderRole: "",
  product: "",
  recipientName: "",
  recipientRole: "",
  recipientCompany: "",
  goal: "",
  tone: "friendly",
  length: "medium",
  extraContext: "",
  purpose: "Job application",
  salutation: "Dear Sir,",
};

const TONES = ["friendly", "professional", "casual", "direct", "witty"];
const LENGTHS = [
  { value: "short", label: "Short" },
  { value: "medium", label: "Medium" },
  { value: "long", label: "Long" },
];

function Coldwrite({ user, onLogout }) {
  const [form, setForm] = useState(EMPTY_FORM);
  const [draft, setDraft] = useState(null); // saved email document
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  const [history, setHistory] = useState([]);

  useEffect(() => {
    fetchHistory()
      .then(setHistory)
      .catch(() => {});
  }, []);

  const update = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  const loadDraft = (email) => {
    setDraft(email);
    setSubject(email.subject);
    setBody(email.body);
    setCopied(false);
  };

  async function handleGenerate(e) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const email = await generateEmail(form);
      loadDraft(email);
      setHistory((h) => [email, ...h].slice(0, 30));
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleCopy() {
    const text = `Subject: ${subject}\n\n${body}`;
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  }

  async function handleSaveEdit() {
    if (!draft) return;
    try {
      const updated = await saveEdit(draft._id, { subject, body });
      setDraft(updated);
      setHistory((h) => h.map((x) => (x._id === updated._id ? updated : x)));
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleDelete(id) {
    await deleteEmail(id);
    setHistory((h) => h.filter((x) => x._id !== id));
    if (draft?._id === id) {
      setDraft(null);
      setSubject("");
      setBody("");
    }
  }

  const edited = draft && (subject !== draft.subject || body !== draft.body);
  const wordCount = body.trim() ? body.trim().split(/\s+/).length : 0;

  return (
    <div className="shell">
      <header className="top" style={{ textAlign: "center" }}>
        <div className="topbar">
          <h1>Coldwrite</h1>
          <div className="who">
            <span>{user.name}</span>
            <button className="ghost" onClick={onLogout}>
              Log out
            </button>
          </div>
        </div>
        <p>Tell it who you're writing to. Get an email worth replying to.</p>
      </header>

      <main className="grid">
        {/* ---------- FORM ---------- */}
        <form className="panel form" onSubmit={handleGenerate}>
          <fieldset>
            <legend>About you</legend>
            <div className="row">
              <label>
                Your name
                <input
                  value={form.senderName}
                  onChange={update("senderName")}
                  placeholder="Priya Nair"
                />
              </label>
              <label>
                Your role
                <input
                  value={form.senderRole}
                  onChange={update("senderRole")}
                  placeholder="Founder, Brightlane"
                />
              </label>
            </div>
            <label>
              What you're offering
              <textarea
                required
                rows={3}
                value={form.product}
                onChange={update("product")}
                placeholder="A tool that cuts invoice reconciliation from 3 days to 3 hours for small finance teams."
              />
            </label>
          </fieldset>

          <fieldset>
            <legend>Who you're writing to</legend>
            <div className="row">
              <label>
                Name
                <input
                  value={form.recipientName}
                  onChange={update("recipientName")}
                  placeholder="Daniel Okafor"
                />
              </label>
              <label>
                Role
                <input
                  value={form.recipientRole}
                  onChange={update("recipientRole")}
                  placeholder="Head of Finance"
                />
              </label>
            </div>
            <label>
              Company
              <input
                value={form.recipientCompany}
                onChange={update("recipientCompany")}
                placeholder="Northwind Logistics"
              />
            </label>
            <label>
              Anything specific to mention
              <textarea
                rows={2}
                value={form.extraContext}
                onChange={update("extraContext")}
                placeholder="They just opened a second warehouse in Pune."
              />
            </label>
          </fieldset>

          <fieldset>
            <div className="row">
              <label>
                Purpose
                <select value={form.purpose} onChange={update("purpose")}>
                  <option>Job application</option>
                  <option>Sales outreach</option>
                  <option>Partnership</option>
                  <option>Networking</option>
                </select>
              </label>
              <label>
                Start the email with
                <select value={form.salutation} onChange={update("salutation")}>
                  <option>Dear Sir,</option>
                  <option>Dear Madam,</option>
                  <option>Dear Sir/Madam,</option>
                  <option>
                    Dear Mr. {form.recipientName.split(" ")[0] || "Name"},
                  </option>
                  <option>
                    Dear Ms. {form.recipientName.split(" ")[0] || "Name"},
                  </option>
                </select>
              </label>
            </div>
            <legend>The email</legend>
            <label>
              What should they do next?
              <input
                value={form.goal}
                onChange={update("goal")}
                placeholder="Book a 15-minute call"
              />
            </label>

            <div className="chips" role="radiogroup" aria-label="Tone">
              {TONES.map((t) => (
                <button
                  type="button"
                  key={t}
                  role="radio"
                  aria-checked={form.tone === t}
                  className={form.tone === t ? "chip on" : "chip"}
                  onClick={() => setForm({ ...form, tone: t })}
                >
                  {t}
                </button>
              ))}
            </div>

            <div className="chips" role="radiogroup" aria-label="Length">
              {LENGTHS.map((l) => (
                <button
                  type="button"
                  key={l.value}
                  role="radio"
                  aria-checked={form.length === l.value}
                  className={form.length === l.value ? "chip on" : "chip"}
                  onClick={() => setForm({ ...form, length: l.value })}
                >
                  {l.label}
                </button>
              ))}
            </div>
          </fieldset>

          <button className="primary" disabled={loading}>
            {loading
              ? "Writing…"
              : draft
                ? "Write another version"
                : "Write my email"}
          </button>
          {error && (
            <p className="error" role="alert">
              {error}
            </p>
          )}
        </form>

        {/* ---------- DRAFT ---------- */}
        <section className="panel draft" aria-live="polite">
          {!draft && !loading && (
            <div className="empty">
              <h2>Your draft appears here</h2>
              <p>
                Fill in what you're offering and who it's for, then write your
                first email. You can edit it before copying.
              </p>
            </div>
          )}

          {loading && !draft && (
            <div className="empty">
              <p>Writing your email…</p>
            </div>
          )}

          {draft && (
            <>
              <div className="mailbar">
                <span className="mailkey">To</span>
                <span>
                  {form.recipientName ||
                    draft.input.recipientName ||
                    "Recipient"}
                  {(form.recipientCompany || draft.input.recipientCompany) &&
                    ` · ${draft.input.recipientCompany || form.recipientCompany}`}
                </span>
              </div>
              <div className="mailbar">
                <span className="mailkey">Subject</span>
                <input
                  className="subject"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  aria-label="Subject"
                />
              </div>
              <textarea
                className="bodybox"
                value={body}
                onChange={(e) => setBody(e.target.value)}
                aria-label="Email body"
              />
              <div className="actions">
                <span className="count">{wordCount} words</span>
                <div>
                  {edited && (
                    <button className="ghost" onClick={handleSaveEdit}>
                      Save edits
                    </button>
                  )}
                  <button
                    className="ghost"
                    onClick={handleGenerate}
                    disabled={loading}
                  >
                    Regenerate
                  </button>
                  <button className="primary small" onClick={handleCopy}>
                    {copied ? "Copied" : "Copy email"}
                  </button>
                </div>
              </div>
            </>
          )}
        </section>
      </main>

      {/* ---------- HISTORY ---------- */}
      <section className="history">
        <h2>Saved drafts</h2>
        {history.length === 0 ? (
          <p className="muted">Emails you generate are saved here.</p>
        ) : (
          <ul>
            {history.map((h) => (
              <li key={h._id} className={draft?._id === h._id ? "current" : ""}>
                <button className="hist-open" onClick={() => loadDraft(h)}>
                  <strong>{h.subject}</strong>
                  <span>
                    {h.input?.recipientName || "Unnamed recipient"}
                    {h.input?.recipientCompany
                      ? `, ${h.input.recipientCompany}`
                      : ""}{" "}
                    · {new Date(h.createdAt).toLocaleDateString()}
                  </span>
                </button>
                <button
                  className="ghost danger"
                  onClick={() => handleDelete(h._id)}
                  aria-label={`Delete ${h.subject}`}
                >
                  Delete
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

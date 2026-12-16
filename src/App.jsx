import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import {
  LayoutDashboard, Send, Users, Rows3, FileText, Clock3, ImageIcon, BarChart3,
  Settings as SettingsIcon, LogOut, Plus, Search, X, RefreshCw, Trash2, Edit3,
  Upload, CheckCircle2, AlertCircle, Ban, Save, MoreHorizontal, RotateCcw,
  Eye, EyeOff, Check, ChevronLeft, ChevronRight,
} from "lucide-react";
import "./App.css";

/* ==========================================================
   CONFIG AND HELPERS
   ========================================================== */

const API_URL = (import.meta.env.VITE_API_URL || "http://localhost:5000").replace(/\/$/, "");
const TOKEN_KEY = "energymart_token";
const USER_KEY = "energymart_user";

const store = {
  get: (k) => { try { return window.localStorage.getItem(k); } catch { return null; } },
  set: (k, v) => { try { window.localStorage.setItem(k, v); } catch { /* storage unavailable */ } },
  del: (k) => { try { window.localStorage.removeItem(k); } catch { /* storage unavailable */ } },
};

async function request(path, options = {}, token) {
  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      ...(options.body ? { "Content-Type": "application/json" } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers || {}),
    },
  });

  const raw = await response.text();
  let data = {};

  try { data = raw ? JSON.parse(raw) : {}; }
  catch { throw new Error("Server returned an invalid response. Check backend logs."); }

  if (response.status === 401 && token) {
    const error = new Error(data.message || "Session expired. Please sign in again.");
    error.unauthorized = true;
    throw error;
  }

  if (!response.ok || data.success === false) {
    throw new Error(data.message || data.error || `Request failed (${response.status})`);
  }

  return data;
}

const fmtDate = (value) =>
  value ? new Date(value).toLocaleString([], { dateStyle: "medium", timeStyle: "short" }) : "-";

const todayString = () => {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};

// Same rules as the backend: {name} and {first_name}
const personalizeText = (text, name) => {
  const full = String(name || "").trim();
  return String(text || "")
    .replace(/\{first_name\}/gi, full.split(/\s+/)[0] || "")
    .replace(/\{name\}/gi, full);
};

function parseCsv(input) {
  const text = input.replace(/^\uFEFF/, "");
  const firstLine = text.split(/\r?\n/)[0] || "";
  const delimiter = (firstLine.match(/;/g) || []).length > (firstLine.match(/,/g) || []).length ? ";" : ",";

  const rows = [];
  let row = [];
  let cell = "";
  let quoted = false;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];

    if (quoted) {
      if (ch === '"') {
        if (text[i + 1] === '"') { cell += '"'; i++; }
        else quoted = false;
      } else cell += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === delimiter) { row.push(cell); cell = ""; }
    else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && text[i + 1] === "\n") i++;
      row.push(cell); cell = "";
      if (row.some((c) => c.trim())) rows.push(row);
      row = [];
    } else cell += ch;
  }

  row.push(cell);
  if (row.some((c) => c.trim())) rows.push(row);

  return rows;
}

function insertAtCursor(el, value, text, onChange) {
  if (!el) return onChange(value + text);
  const start = el.selectionStart ?? value.length;
  const end = el.selectionEnd ?? value.length;
  onChange(value.slice(0, start) + text + value.slice(end));
  requestAnimationFrame(() => {
    el.focus();
    const pos = start + text.length;
    el.setSelectionRange(pos, pos);
  });
}

const NAV = [
  { id: "dashboard", label: "Dashboard", short: "Home", icon: LayoutDashboard },
  { id: "campaign", label: "New Campaign", short: "Campaign", icon: Send },
  { id: "contacts", label: "Contacts", short: "Contacts", icon: Users },
  { id: "lists", label: "Lists", short: "Lists", icon: Rows3 },
  { id: "templates", label: "Templates", short: "Templates", icon: FileText },
  { id: "scheduled", label: "Scheduled", short: "Scheduled", icon: Clock3 },
  { id: "reports", label: "Reports", short: "Reports", icon: BarChart3 },
  { id: "media", label: "Media Library", short: "Media", icon: ImageIcon },
  { id: "settings", label: "Settings", short: "Settings", icon: SettingsIcon },
];
const BOTTOM_IDS = ["dashboard", "campaign", "contacts", "lists"];

const AppContext = createContext(null);
const useApp = () => useContext(AppContext);

/* ==========================================================
   SHARED COMPONENTS
   ========================================================== */

function Logo() {
  return (
    <div className="brand">
      <svg width="34" height="46" viewBox="0 0 46 62" aria-hidden="true">
        <polygon points="22,2 4,34 20,34 14,52 26,30" fill="#f47b20" />
        <polygon points="26,22 42,22 18,60 24,36 12,36" fill="#1746c9" />
      </svg>
      <div className="brand-text"><span className="a">Energy</span><span className="b">Mart</span></div>
    </div>
  );
}

function Modal({ title, onClose, wide, children }) {
  useEffect(() => {
    const onKey = (e) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div className="overlay" onMouseDown={onClose}>
      <div className={`modal ${wide ? "wide" : ""}`} role="dialog" aria-modal="true" onMouseDown={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <h3>{title}</h3>
          <button className="icon-btn" onClick={onClose} aria-label="Close"><X size={18} /></button>
        </div>
        {children}
      </div>
    </div>
  );
}

function Field({ label, hint, children }) {
  return (
    <label className="field">
      <span>{label}</span>
      {children}
      {hint && <small>{hint}</small>}
    </label>
  );
}

function PageHead({ title, subtitle, children }) {
  return (
    <div className="page-head">
      <div><h1>{title}</h1>{subtitle && <p>{subtitle}</p>}</div>
      {children && <div className="actions">{children}</div>}
    </div>
  );
}

function StatCard({ icon: Icon, label, value, tone = "" }) {
  return (
    <div className="stat">
      <div className={`stat-icon ${tone}`}><Icon size={22} /></div>
      <div><span>{label}</span><strong>{value ?? 0}</strong></div>
    </div>
  );
}

function Empty({ icon: Icon, title, text, children }) {
  return (
    <div className="empty">
      <div className="stat-icon"><Icon size={24} /></div>
      <h3>{title}</h3>
      <p>{text}</p>
      {children}
    </div>
  );
}

function TableSkeleton() {
  return <div>{[0, 1, 2, 3].map((i) => <div className="skeleton-row" key={i} />)}</div>;
}

function StatusBadge({ value }) {
  const tone =
    ["Sent", "Completed"].includes(value) ? "success"
    : ["Failed", "Partially Failed"].includes(value) ? "danger"
    : value === "Processing" ? "info"
    : ["Pending", "Partial"].includes(value) ? "warning"
    : "";
  return <span className={`badge ${tone}`}>{value || "Unknown"}</span>;
}

function Progress({ sent, failed, total }) {
  const t = Number(total) || 0;
  const s = Number(sent) || 0;
  const f = Number(failed) || 0;
  const pct = (n) => (t ? Math.min(100, (n / t) * 100) : 0);

  return (
    <div className="progress">
      <div className="progress-bar">
        <div className="ok" style={{ width: `${pct(s)}%` }} />
        <div className="bad" style={{ width: `${pct(f)}%` }} />
      </div>
      <small>{s} sent{f ? `, ${f} failed` : ""} of {t}</small>
    </div>
  );
}

function VariableButtons({ onInsert }) {
  return (
    <div className="chips">
      <span>Insert:</span>
      <button type="button" className="chip" onClick={() => onInsert("{name}")}>{"{name}"}</button>
      <button type="button" className="chip" onClick={() => onInsert("{first_name}")}>{"{first_name}"}</button>
    </div>
  );
}

function MessagePreview({ text, name }) {
  const time = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  const shown = personalizeText(text, name);

  return (
    <div className="wa">
      <div className="wa-label">Preview for {name}</div>
      <div className={`bubble ${shown ? "" : "placeholder"}`}>
        {shown || "Your message will appear here as you type."}
        <time>{time}</time>
      </div>
    </div>
  );
}

function CampaignAction({ campaign }) {
  const { runCampaign, sendingId, confirm } = useApp();
  const labels = { Pending: "Send", Partial: "Continue", "Partially Failed": "Retry failed", Failed: "Retry", Processing: "Resume" };
  const label = labels[campaign.status];

  if (!label) return <span className="muted">-</span>;

  const busy = sendingId === campaign.id;

  const onClick = async () => {
    const ok = await confirm(
      `${label} "${campaign.name}"? Real WhatsApp messages will be sent. Contacts who already received it are skipped.`,
      label
    );
    if (ok) runCampaign(campaign.id);
  };

  return (
    <button className="btn btn-outline sm" disabled={Boolean(sendingId)} onClick={onClick}>
      {campaign.status === "Pending" ? <Send size={14} /> : <RotateCcw size={14} />}
      {busy ? "Sending..." : label}
    </button>
  );
}

/* ==========================================================
   LOGIN
   ========================================================== */

function Login({ onLogin }) {
  const [form, setForm] = useState({ username: "", password: "" });
  const [show, setShow] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError("");

    try {
      const data = await request("/api/auth/login", { method: "POST", body: JSON.stringify(form) });
      onLogin(data.token, data.user);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="login-page">
      <form className="login-card" onSubmit={submit}>
        <Logo />
        <h1>Sign in</h1>
        <p>Manage your WhatsApp campaigns.</p>
        {error && <div className="form-error">{error}</div>}
        <Field label="Username">
          <input className="input" autoFocus autoComplete="username" required value={form.username}
            onChange={(e) => setForm({ ...form, username: e.target.value })} />
        </Field>
        <Field label="Password">
          <div className="pw">
            <input className="input" type={show ? "text" : "password"} autoComplete="current-password" required value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })} />
            <button type="button" className="icon-btn" onClick={() => setShow(!show)} aria-label={show ? "Hide password" : "Show password"}>
              {show ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </div>
        </Field>
        <button className="btn btn-primary block" type="submit" disabled={busy}>{busy ? "Signing in..." : "Sign in"}</button>
      </form>
    </div>
  );
}

/* ==========================================================
   DASHBOARD
   ========================================================== */

function DashboardPage() {
  const { auth, contacts, lists, campaigns, reports, loading, setPage } = useApp();

  const steps = [
    { done: contacts.length > 0, label: "Add your contacts", hint: "One by one, or import a CSV file.", go: "contacts" },
    { done: lists.length > 0, label: "Create a list", hint: "Group contacts into an audience.", go: "lists" },
    { done: lists.some((l) => Number(l.count) > 0), label: "Add contacts to a list", hint: "A campaign needs at least one contact.", go: "lists" },
    { done: campaigns.length > 0, label: "Send your first campaign", hint: "Pick a list, write a message, send.", go: "campaign" },
  ];
  const allDone = steps.every((s) => s.done);
  const recent = [...campaigns].reverse().slice(0, 8);

  return (
    <>
      <PageHead title={`Welcome back, ${auth.user}`} subtitle="Here is how your messaging is doing.">
        <button className="btn btn-primary" onClick={() => setPage("campaign")}><Send size={16} /> New Campaign</button>
      </PageHead>

      <div className="stats">
        <StatCard icon={Users} label="Contacts" value={contacts.length} />
        <StatCard icon={Rows3} label="Lists" value={lists.length} tone="orange" />
        <StatCard icon={CheckCircle2} label="Messages sent" value={reports.sent} tone="green" />
        <StatCard icon={AlertCircle} label="Failed" value={reports.failed} tone="red" />
      </div>

      {!allDone && !loading && (
        <div className="card">
          <div className="card-head"><h3>Get started</h3></div>
          <div className="checklist">
            {steps.map((s) => (
              <button key={s.label} className={`check-item ${s.done ? "done" : ""}`} onClick={() => setPage(s.go)}>
                <div className="check-dot">{s.done && <Check size={14} />}</div>
                <div><strong>{s.label}</strong><span>{s.hint}</span></div>
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="card">
        <div className="card-head"><h3>Recent campaigns</h3></div>
        {loading ? <TableSkeleton /> : !recent.length ? (
          <Empty icon={Send} title="No campaigns yet" text="Your campaigns and their delivery progress will show up here.">
            <button className="btn btn-primary" onClick={() => setPage("campaign")}>Create a campaign</button>
          </Empty>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead><tr><th>Campaign</th><th>Audience</th><th>Status</th><th>Progress</th><th>Created</th><th /></tr></thead>
              <tbody>
                {recent.map((c) => (
                  <tr key={c.id}>
                    <td><strong>{c.name}</strong></td>
                    <td>{lists.find((l) => l.id === c.listId)?.name || "-"}</td>
                    <td><StatusBadge value={c.status} /></td>
                    <td><Progress sent={c.sent} failed={c.failed} total={c.total} /></td>
                    <td className="muted">{fmtDate(c.createdAt)}</td>
                    <td><CampaignAction campaign={c} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </>
  );
}

/* ==========================================================
   CAMPAIGN WIZARD
   ========================================================== */

function CampaignWizard() {
  const { api, lists, templates, campaigns, loading, notify, loadAll, runCampaign, sendingId, setPage } = useApp();

  const [step, setStep] = useState(1);
  const [form, setForm] = useState({ name: "", listId: "", message: "", mode: "now", date: "", time: "" });
  const [audience, setAudience] = useState([]);
  const [created, setCreated] = useState(null);
  const [busy, setBusy] = useState(false);
  const textRef = useRef(null);

  const set = (patch) => setForm((old) => ({ ...old, ...patch }));
  const list = lists.find((l) => l.id === form.listId);
  const count = Number(list?.count) || 0;
  const sampleName = audience[0]?.name || "Ahmed Khan";

  useEffect(() => {
    if (!form.listId) { setAudience([]); return undefined; }
    let cancelled = false;

    api(`/api/lists/${form.listId}/contacts`)
      .then((d) => { if (!cancelled) setAudience(d.contacts || []); })
      .catch(() => {});

    return () => { cancelled = true; };
  }, [form.listId, api]);

  const canNext =
    step === 1 ? Boolean(form.listId) && count > 0
    : step === 2 ? Boolean(form.name.trim()) && Boolean(form.message.trim())
    : form.mode === "now" || (Boolean(form.date) && Boolean(form.time));

  const chooseTemplate = (id) => {
    const t = templates.find((x) => x.id === id);
    if (t) set({ message: t.text });
  };

  const submit = async () => {
    setBusy(true);

    try {
      if (form.mode === "later") {
        const scheduledAt = new Date(`${form.date}T${form.time}`).toISOString();
        await api("/api/scheduled-messages", {
          method: "POST",
          body: JSON.stringify({ listId: form.listId, message: form.message, scheduledAt }),
        });
        await loadAll(true);
        notify("Message scheduled");
        setPage("scheduled");
        return;
      }

      const data = await api("/api/campaigns", {
        method: "POST",
        body: JSON.stringify({ name: form.name, listId: form.listId, message: form.message }),
      });

      setCreated(data.campaign);
      setStep(4);
      runCampaign(data.campaign.id);
    } catch (error) {
      notify(error.message, "error");
    } finally {
      setBusy(false);
    }
  };

  const reset = () => {
    setForm({ name: "", listId: "", message: "", mode: "now", date: "", time: "" });
    setCreated(null);
    setStep(1);
  };

  const stepLabels = ["Audience", "Message", "Review"];

  /* ----- Step 4: live progress ----- */
  if (step === 4 && created) {
    const current = campaigns.find((c) => c.id === created.id) || created;
    const sending = sendingId === created.id;
    const total = Number(current.total) || count;
    const needsMore = !sending && ["Partial", "Partially Failed", "Failed"].includes(current.status);

    return (
      <>
        <PageHead title="Sending campaign" subtitle={current.name} />
        <div className="card send-panel">
          <h2>{sending ? "Sending messages..." : current.status === "Completed" ? "Campaign completed" : "Campaign finished"}</h2>
          <p>{sending ? "Keep this page open until sending finishes." : "You can see every message in Reports."}</p>
          <Progress sent={current.sent} failed={current.failed} total={total} />
          <div className="send-nums">
            <div><strong>{current.sent || 0}</strong><span>Sent</span></div>
            <div><strong>{current.failed || 0}</strong><span>Failed</span></div>
            <div><strong>{total}</strong><span>Total</span></div>
          </div>
          <div className="send-actions">
            {needsMore && (
              <button className="btn btn-primary" onClick={() => runCampaign(created.id)}>
                <RotateCcw size={16} /> {current.status === "Partial" ? "Continue sending" : "Retry failed"}
              </button>
            )}
            <button className="btn btn-outline" disabled={sending} onClick={() => setPage("dashboard")}>Go to dashboard</button>
            <button className="btn btn-outline" disabled={sending} onClick={reset}>New campaign</button>
          </div>
        </div>
      </>
    );
  }

  return (
    <>
      <PageHead title="New campaign" subtitle="Choose who gets the message, write it, then send or schedule." />

      <div className="stepper">
        {stepLabels.map((label, i) => (
          <div key={label} className={`step ${step === i + 1 ? "active" : ""} ${step > i + 1 ? "done" : ""}`}>
            <span className="n">{step > i + 1 ? <Check size={13} /> : i + 1}</span>{label}
          </div>
        ))}
      </div>

      {step === 1 && (
        <div className="card">
          <div className="card-head"><h3>Who should receive this?</h3></div>
          {loading ? <TableSkeleton /> : !lists.length ? (
            <Empty icon={Rows3} title="No lists yet" text="Create a list and add contacts to it first.">
              <button className="btn btn-primary" onClick={() => setPage("lists")}>Go to Lists</button>
            </Empty>
          ) : (
            <div className="choices">
              {lists.map((l) => (
                <button key={l.id} className={`choice ${form.listId === l.id ? "selected" : ""}`}
                  disabled={!Number(l.count)} onClick={() => set({ listId: l.id })}>
                  <strong>{l.name}</strong>
                  <span>{l.description || "No description"}</span>
                  <span className="count">{Number(l.count) ? `${l.count} contacts` : "No contacts yet"}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {step === 2 && (
        <div className="wizard-grid">
          <div className="card">
            <Field label="Campaign name" hint="Only for your reference, customers do not see it.">
              <input className="input" placeholder="e.g. December offer" value={form.name} onChange={(e) => set({ name: e.target.value })} />
            </Field>
            {templates.length > 0 && (
              <Field label="Start from a template">
                <select className="select" defaultValue="" onChange={(e) => chooseTemplate(e.target.value)}>
                  <option value="">Write my own message</option>
                  {templates.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
                </select>
              </Field>
            )}
            <Field label="Message">
              <textarea ref={textRef} className="textarea" rows={7} placeholder="Hi {first_name}, ..."
                value={form.message} onChange={(e) => set({ message: e.target.value })} />
            </Field>
            <VariableButtons onInsert={(v) => insertAtCursor(textRef.current, form.message, v, (m) => set({ message: m }))} />
            <small className="muted" style={{ display: "block", marginTop: 10 }}>{form.message.length} characters</small>
          </div>
          <MessagePreview text={form.message} name={sampleName} />
        </div>
      )}

      {step === 3 && (
        <div className="wizard-grid">
          <div className="card">
            <div className="card-head"><h3>Review</h3></div>
            <div className="summary">
              <div><span>Campaign</span><strong>{form.name}</strong></div>
              <div><span>Audience</span><strong>{list?.name} ({count})</strong></div>
              <div><span>First recipients</span><strong>{audience.slice(0, 3).map((c) => c.name).join(", ") || "-"}{count > 3 ? "..." : ""}</strong></div>
            </div>

            <div style={{ marginTop: 20 }}>
              <div className="seg">
                <button className={form.mode === "now" ? "on" : ""} onClick={() => set({ mode: "now" })}>Send now</button>
                <button className={form.mode === "later" ? "on" : ""} onClick={() => set({ mode: "later" })}>Schedule</button>
              </div>
              {form.mode === "later" && (
                <div className="grid-2">
                  <Field label="Date"><input className="input" type="date" min={todayString()} value={form.date} onChange={(e) => set({ date: e.target.value })} /></Field>
                  <Field label="Time"><input className="input" type="time" value={form.time} onChange={(e) => set({ time: e.target.value })} /></Field>
                </div>
              )}
            </div>

            <div className="note">
              This sends real WhatsApp messages to {count} {count === 1 ? "contact" : "contacts"}. Plain text only reaches people who messaged you in the last 24 hours, otherwise WhatsApp requires an approved template.
            </div>
          </div>
          <MessagePreview text={form.message} name={sampleName} />
        </div>
      )}

      <div className="wizard-foot">
        <button className="btn btn-outline" disabled={step === 1 || busy} onClick={() => setStep(step - 1)}><ChevronLeft size={16} /> Back</button>
        {step < 3 ? (
          <button className="btn btn-blue" disabled={!canNext} onClick={() => setStep(step + 1)}>Next <ChevronRight size={16} /></button>
        ) : (
          <button className="btn btn-primary" disabled={!canNext || busy} onClick={submit}>
            <Send size={16} /> {busy ? "Please wait..." : form.mode === "now" ? `Send to ${count} contacts` : "Schedule message"}
          </button>
        )}
      </div>
    </>
  );
}

/* ==========================================================
   CONTACTS
   ========================================================== */

function ContactModal({ contact, onClose }) {
  const { api, notify, loadAll } = useApp();
  const [form, setForm] = useState({ name: contact?.name || "", phone: contact?.phone || "", email: contact?.email || "" });
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);

    try {
      await api(contact ? `/api/contacts/${contact.id}` : "/api/contacts", {
        method: contact ? "PUT" : "POST",
        body: JSON.stringify(form),
      });
      await loadAll(true);
      notify(contact ? "Contact updated" : "Contact added");
      onClose();
    } catch (error) {
      notify(error.message, "error");
      setBusy(false);
    }
  };

  return (
    <Modal title={contact ? "Edit contact" : "Add contact"} onClose={onClose}>
      <form onSubmit={submit}>
        <Field label="Full name"><input className="input" required autoFocus value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></Field>
        <Field label="Phone number" hint="With country code, for example 923001234567. A leading 0 is treated as Pakistan.">
          <input className="input" required type="tel" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
        </Field>
        <Field label="Email (optional)"><input className="input" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></Field>
        <div className="modal-foot">
          <button type="button" className="btn btn-outline" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" disabled={busy}>{busy ? "Saving..." : "Save"}</button>
        </div>
      </form>
    </Modal>
  );
}

function ImportModal({ onClose }) {
  const { api, lists, notify, loadAll } = useApp();
  const [fileName, setFileName] = useState("");
  const [rows, setRows] = useState([]);
  const [hasHeader, setHasHeader] = useState(true);
  const [map, setMap] = useState({ name: 0, phone: 1, email: -1 });
  const [listId, setListId] = useState("");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState(null);

  const onFile = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const parsed = parseCsv(await file.text());

    if (!parsed.length) { notify("That file looks empty", "error"); return; }

    const header = parsed[0].map((h) => String(h).trim().toLowerCase());
    const find = (re) => header.findIndex((h) => re.test(h));
    const phone = find(/phone|mobile|number|whatsapp|cell|contact/);
    const name = find(/name|naam/);
    const email = find(/mail/);

    if (phone >= 0) {
      setHasHeader(true);
      setMap({ name: name >= 0 ? name : 0, phone, email });
    } else {
      setHasHeader(false);
      setMap({ name: 0, phone: Math.min(1, parsed[0].length - 1), email: parsed[0].length > 2 ? 2 : -1 });
    }

    setFileName(file.name);
    setRows(parsed);
  };

  const columns = rows[0] ? rows[0].map((h, i) => (hasHeader && String(h).trim() ? String(h).trim() : `Column ${i + 1}`)) : [];
  const data = hasHeader ? rows.slice(1) : rows;

  const payload = data.map((r) => ({
    name: (r[map.name] || "").trim(),
    phone: (r[map.phone] || "").trim(),
    email: map.email >= 0 ? (r[map.email] || "").trim() : "",
  }));

  const validCount = payload.filter((p) => p.name && p.phone.replace(/\D/g, "").length >= 8).length;

  const submit = async () => {
    setBusy(true);

    try {
      const res = await api("/api/contacts/import", { method: "POST", body: JSON.stringify({ contacts: payload, listId }) });
      setResult(res);
      await loadAll(true);
    } catch (error) {
      notify(error.message, "error");
    } finally {
      setBusy(false);
    }
  };

  if (result) {
    return (
      <Modal title="Import finished" onClose={onClose}>
        <div className="summary">
          <div><span>New contacts added</span><strong>{result.added}</strong></div>
          <div><span>Already existed (skipped)</span><strong>{result.duplicates}</strong></div>
          <div><span>Invalid rows (skipped)</span><strong>{result.invalid}</strong></div>
          {listId && <div><span>Added to the list</span><strong>{result.addedToList}</strong></div>}
        </div>
        <div className="modal-foot" style={{ marginTop: 18 }}><button className="btn btn-primary" onClick={onClose}>Done</button></div>
      </Modal>
    );
  }

  const colSelect = (key, allowNone) => (
    <select className="select" value={map[key]} onChange={(e) => setMap({ ...map, [key]: Number(e.target.value) })}>
      {allowNone && <option value={-1}>Not in file</option>}
      {columns.map((c, i) => <option key={i} value={i}>{c}</option>)}
    </select>
  );

  return (
    <Modal title="Import contacts from CSV" onClose={onClose} wide>
      <label className="dropzone">
        <input type="file" accept=".csv,text/csv,text/plain" onChange={onFile} />
        <Upload size={26} color="#1746c9" />
        <strong>{fileName || "Choose a CSV file"}</strong>
        <span>From Excel or Google Sheets use File, Save as, CSV. Up to 2000 rows.</span>
      </label>

      {rows.length > 0 && (
        <>
          <label className="check-row">
            <input type="checkbox" checked={hasHeader} onChange={(e) => setHasHeader(e.target.checked)} /> First row contains column titles
          </label>
          <div className="grid-2">
            <Field label="Name column">{colSelect("name")}</Field>
            <Field label="Phone column">{colSelect("phone")}</Field>
          </div>
          <div className="grid-2">
            <Field label="Email column">{colSelect("email", true)}</Field>
            <Field label="Also add to list (optional)">
              <select className="select" value={listId} onChange={(e) => setListId(e.target.value)}>
                <option value="">Do not add to a list</option>
                {lists.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
              </select>
            </Field>
          </div>

          <div className="table-wrap">
            <table className="table">
              <thead><tr><th>Name</th><th>Phone</th><th>Email</th></tr></thead>
              <tbody>{payload.slice(0, 5).map((p, i) => <tr key={i}><td>{p.name || "-"}</td><td>{p.phone || "-"}</td><td>{p.email || "-"}</td></tr>)}</tbody>
            </table>
          </div>
          <p className="muted" style={{ margin: "10px 0 4px", fontSize: 13.5 }}>{validCount} of {payload.length} rows look valid. Duplicates are detected automatically.</p>
        </>
      )}

      <div className="modal-foot" style={{ marginTop: 14 }}>
        <button className="btn btn-outline" onClick={onClose}>Cancel</button>
        <button className="btn btn-primary" disabled={!validCount || busy} onClick={submit}>{busy ? "Importing..." : `Import ${validCount} contacts`}</button>
      </div>
    </Modal>
  );
}

function ContactsPage() {
  const { contacts, loading, api, notify, loadAll, confirm } = useApp();
  const [q, setQ] = useState("");
  const [modal, setModal] = useState(null);

  const filtered = useMemo(() => {
    const s = q.toLowerCase();
    return contacts.filter((c) => `${c.name} ${c.phone} ${c.email}`.toLowerCase().includes(s));
  }, [contacts, q]);

  const remove = async (c) => {
    if (!(await confirm(`Delete ${c.name}? They will also be removed from all lists.`, "Delete"))) return;

    try {
      await api(`/api/contacts/${c.id}`, { method: "DELETE" });
      await loadAll(true);
      notify("Contact deleted");
    } catch (error) { notify(error.message, "error"); }
  };

  return (
    <>
      <PageHead title="Contacts" subtitle="Everyone you can message.">
        <button className="btn btn-outline" onClick={() => setModal({ type: "import" })}><Upload size={16} /> Import CSV</button>
        <button className="btn btn-primary" onClick={() => setModal({ type: "contact" })}><Plus size={16} /> Add contact</button>
      </PageHead>

      <div className="card">
        <div className="card-head">
          <div className="search"><Search size={17} /><input className="input" placeholder="Search name, phone or email" value={q} onChange={(e) => setQ(e.target.value)} /></div>
          <span className="muted">{filtered.length} of {contacts.length}</span>
        </div>
        {loading ? <TableSkeleton /> : !filtered.length ? (
          <Empty icon={Users} title={contacts.length ? "No matches" : "No contacts yet"} text={contacts.length ? "Try a different search." : "Add a contact, or import many at once from a CSV file."} />
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead><tr><th>Name</th><th>Phone</th><th>Email</th><th>Added</th><th /></tr></thead>
              <tbody>
                {filtered.map((c) => (
                  <tr key={c.id}>
                    <td><strong>{c.name}</strong></td><td>{c.phone}</td><td>{c.email || "-"}</td><td className="muted">{fmtDate(c.createdAt)}</td>
                    <td><div className="row-actions">
                      <button className="btn btn-outline sm" onClick={() => setModal({ type: "contact", contact: c })}><Edit3 size={14} /> Edit</button>
                      <button className="btn btn-danger sm" onClick={() => remove(c)} aria-label="Delete"><Trash2 size={14} /></button>
                    </div></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {modal?.type === "contact" && <ContactModal contact={modal.contact} onClose={() => setModal(null)} />}
      {modal?.type === "import" && <ImportModal onClose={() => setModal(null)} />}
    </>
  );
}

/* ==========================================================
   LISTS
   ========================================================== */

function ListModal({ list, onClose }) {
  const { api, notify, loadAll } = useApp();
  const [form, setForm] = useState({ name: list?.name || "", description: list?.description || "" });
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);

    try {
      await api(list ? `/api/lists/${list.id}` : "/api/lists", { method: list ? "PUT" : "POST", body: JSON.stringify(form) });
      await loadAll(true);
      notify(list ? "List updated" : "List created");
      onClose();
    } catch (error) { notify(error.message, "error"); setBusy(false); }
  };

  return (
    <Modal title={list ? "Edit list" : "Create list"} onClose={onClose}>
      <form onSubmit={submit}>
        <Field label="List name"><input className="input" required autoFocus placeholder="e.g. Premium customers" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></Field>
        <Field label="Description (optional)"><textarea className="textarea" style={{ minHeight: 80 }} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></Field>
        <div className="modal-foot">
          <button type="button" className="btn btn-outline" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" disabled={busy}>{busy ? "Saving..." : "Save"}</button>
        </div>
      </form>
    </Modal>
  );
}

function MembersModal({ list, onClose }) {
  const { api, contacts, notify, loadAll, confirm } = useApp();
  const [members, setMembers] = useState(null);
  const [pick, setPick] = useState("");

  const load = useCallback(async () => {
    try { setMembers((await api(`/api/lists/${list.id}/contacts`)).contacts || []); }
    catch (error) { notify(error.message, "error"); }
  }, [api, list.id, notify]);

  useEffect(() => { load(); }, [load]);

  const add = async () => {
    if (!pick) return;

    try {
      await api(`/api/lists/${list.id}/contacts`, { method: "POST", body: JSON.stringify({ contactId: pick }) });
      setPick("");
      await load();
      await loadAll(true);
    } catch (error) { notify(error.message, "error"); }
  };

  const remove = async (c) => {
    if (!(await confirm(`Remove ${c.name} from this list?`, "Remove"))) return;

    try {
      await api(`/api/lists/${list.id}/contacts/${c.id}`, { method: "DELETE" });
      await load();
      await loadAll(true);
    } catch (error) { notify(error.message, "error"); }
  };

  const available = members ? contacts.filter((c) => !members.some((m) => m.id === c.id)) : [];

  return (
    <Modal title={`Members of ${list.name}`} onClose={onClose} wide>
      <div className="grid-2" style={{ gridTemplateColumns: "1fr auto", marginBottom: 14 }}>
        <select className="select" value={pick} onChange={(e) => setPick(e.target.value)}>
          <option value="">Select a contact to add</option>
          {available.map((c) => <option key={c.id} value={c.id}>{c.name} - {c.phone}</option>)}
        </select>
        <button className="btn btn-primary" disabled={!pick} onClick={add}><Plus size={16} /> Add</button>
      </div>
      {members === null ? <TableSkeleton /> : !members.length ? <p className="muted">No contacts in this list yet.</p> : (
        <div className="table-wrap">
          <table className="table"><tbody>
            {members.map((c) => (
              <tr key={c.id}><td><strong>{c.name}</strong></td><td className="muted">{c.phone}</td>
                <td><button className="btn btn-danger sm" onClick={() => remove(c)}><Trash2 size={14} /> Remove</button></td></tr>
            ))}
          </tbody></table>
        </div>
      )}
    </Modal>
  );
}

function ListsPage() {
  const { lists, loading, api, notify, loadAll, confirm } = useApp();
  const [modal, setModal] = useState(null);

  const remove = async (l) => {
    if (!(await confirm(`Delete the list "${l.name}"? The contacts themselves are kept.`, "Delete"))) return;

    try { await api(`/api/lists/${l.id}`, { method: "DELETE" }); await loadAll(true); notify("List deleted"); }
    catch (error) { notify(error.message, "error"); }
  };

  return (
    <>
      <PageHead title="Lists" subtitle="Group contacts into audiences for campaigns.">
        <button className="btn btn-primary" onClick={() => setModal({ type: "list" })}><Plus size={16} /> Create list</button>
      </PageHead>
      <div className="card">
        {loading ? <TableSkeleton /> : !lists.length ? (
          <Empty icon={Rows3} title="No lists yet" text="Create your first list, then add contacts to it." />
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead><tr><th>Name</th><th>Description</th><th>Contacts</th><th>Created</th><th /></tr></thead>
              <tbody>
                {lists.map((l) => (
                  <tr key={l.id}>
                    <td><strong>{l.name}</strong></td><td className="wrap muted">{l.description || "-"}</td><td>{l.count || 0}</td><td className="muted">{fmtDate(l.createdAt)}</td>
                    <td><div className="row-actions">
                      <button className="btn btn-outline sm" onClick={() => setModal({ type: "members", list: l })}><Users size={14} /> Members</button>
                      <button className="btn btn-outline sm" onClick={() => setModal({ type: "list", list: l })} aria-label="Edit"><Edit3 size={14} /></button>
                      <button className="btn btn-danger sm" onClick={() => remove(l)} aria-label="Delete"><Trash2 size={14} /></button>
                    </div></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
      {modal?.type === "list" && <ListModal list={modal.list} onClose={() => setModal(null)} />}
      {modal?.type === "members" && <MembersModal list={modal.list} onClose={() => setModal(null)} />}
    </>
  );
}

/* ==========================================================
   TEMPLATES
   ========================================================== */

function TemplateModal({ template, onClose }) {
  const { api, notify, loadAll } = useApp();
  const [form, setForm] = useState({ name: template?.name || "", text: template?.text || "" });
  const [busy, setBusy] = useState(false);
  const textRef = useRef(null);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);

    try {
      await api(template ? `/api/templates/${template.id}` : "/api/templates", { method: template ? "PUT" : "POST", body: JSON.stringify(form) });
      await loadAll(true);
      notify(template ? "Template updated" : "Template created");
      onClose();
    } catch (error) { notify(error.message, "error"); setBusy(false); }
  };

  return (
    <Modal title={template ? "Edit template" : "Create template"} onClose={onClose} wide>
      <form onSubmit={submit}>
        <Field label="Template name"><input className="input" required autoFocus placeholder="e.g. Welcome message" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></Field>
        <Field label="Message">
          <textarea ref={textRef} className="textarea" required rows={6} value={form.text} onChange={(e) => setForm({ ...form, text: e.target.value })} />
        </Field>
        <VariableButtons onInsert={(v) => insertAtCursor(textRef.current, form.text, v, (t) => setForm((f) => ({ ...f, text: t })))} />
        <div style={{ marginTop: 16 }}><MessagePreview text={form.text} name="Ahmed Khan" /></div>
        <div className="modal-foot" style={{ marginTop: 16 }}>
          <button type="button" className="btn btn-outline" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" disabled={busy}>{busy ? "Saving..." : "Save"}</button>
        </div>
      </form>
    </Modal>
  );
}

function TemplatesPage() {
  const { templates, loading, api, notify, loadAll, confirm } = useApp();
  const [modal, setModal] = useState(null);

  const remove = async (t) => {
    if (!(await confirm(`Delete the template "${t.name}"?`, "Delete"))) return;

    try { await api(`/api/templates/${t.id}`, { method: "DELETE" }); await loadAll(true); notify("Template deleted"); }
    catch (error) { notify(error.message, "error"); }
  };

  return (
    <>
      <PageHead title="Templates" subtitle="Reusable messages you can pick when creating a campaign.">
        <button className="btn btn-primary" onClick={() => setModal({})}><Plus size={16} /> Create template</button>
      </PageHead>
      {loading ? <div className="card"><TableSkeleton /></div> : !templates.length ? (
        <div className="card"><Empty icon={FileText} title="No templates yet" text="Save the messages you send often, so you do not retype them." /></div>
      ) : (
        <div className="cards-grid">
          {templates.map((t) => (
            <div className="template-card" key={t.id}>
              <h4>{t.name}</h4>
              <p>{t.text}</p>
              <div className="row-actions">
                <button className="btn btn-outline sm" onClick={() => setModal({ template: t })}><Edit3 size={14} /> Edit</button>
                <button className="btn btn-danger sm" onClick={() => remove(t)} aria-label="Delete"><Trash2 size={14} /></button>
              </div>
            </div>
          ))}
        </div>
      )}
      {modal && <TemplateModal template={modal.template} onClose={() => setModal(null)} />}
    </>
  );
}

/* ==========================================================
   SCHEDULED, REPORTS, MEDIA, SETTINGS
   ========================================================== */

function ScheduledPage() {
  const { scheduled, lists, loading, api, notify, loadAll, confirm, setPage } = useApp();

  const cancel = async (item) => {
    if (!(await confirm("Cancel this scheduled message?", "Cancel message"))) return;

    try { await api(`/api/scheduled-messages/${item.id}`, { method: "DELETE" }); await loadAll(true); notify("Schedule cancelled"); }
    catch (error) { notify(error.message, "error"); }
  };

  return (
    <>
      <PageHead title="Scheduled messages" subtitle="Messages waiting to be sent automatically.">
        <button className="btn btn-primary" onClick={() => setPage("campaign")}><Plus size={16} /> Schedule a message</button>
      </PageHead>
      <div className="card">
        {loading ? <TableSkeleton /> : !scheduled.length ? (
          <Empty icon={Clock3} title="Nothing scheduled" text="Pick Schedule in the last step of a new campaign to send a message later." />
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead><tr><th>Audience</th><th>Message</th><th>Send at</th><th>Status</th><th>Sent at</th><th /></tr></thead>
              <tbody>
                {[...scheduled].reverse().map((s) => (
                  <tr key={s.id}>
                    <td>{lists.find((l) => l.id === s.listId)?.name || "-"}</td>
                    <td className="wrap">{s.message}</td>
                    <td>{fmtDate(s.scheduledAt)}</td>
                    <td><StatusBadge value={s.status} /></td>
                    <td className="muted">{fmtDate(s.sentAt)}</td>
                    <td>{s.status === "Pending" && <button className="btn btn-danger sm" onClick={() => cancel(s)}><Ban size={14} /> Cancel</button>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </>
  );
}

function ReportsPage() {
  const { reports, logs, loading } = useApp();
  const [filter, setFilter] = useState("All");
  const [q, setQ] = useState("");

  const shown = useMemo(() => {
    const s = q.toLowerCase();
    return [...logs].reverse()
      .filter((l) => (filter === "All" || l.status === filter) && `${l.to} ${l.message} ${l.error}`.toLowerCase().includes(s))
      .slice(0, 200);
  }, [logs, filter, q]);

  return (
    <>
      <PageHead title="Reports" subtitle="Delivery results for every message." />
      <div className="stats">
        <StatCard icon={Send} label="Campaigns" value={reports.totalCampaigns} />
        <StatCard icon={FileText} label="Messages" value={reports.totalMessages} tone="orange" />
        <StatCard icon={CheckCircle2} label="Sent" value={reports.sent} tone="green" />
        <StatCard icon={AlertCircle} label="Failed" value={reports.failed} tone="red" />
      </div>
      <div className="card">
        <div className="card-head">
          <div className="search"><Search size={17} /><input className="input" placeholder="Search recipient, message or error" value={q} onChange={(e) => setQ(e.target.value)} /></div>
          <div className="seg" style={{ margin: 0 }}>
            {["All", "Sent", "Failed"].map((f) => <button key={f} className={filter === f ? "on" : ""} onClick={() => setFilter(f)}>{f}</button>)}
          </div>
        </div>
        {loading ? <TableSkeleton /> : !shown.length ? (
          <Empty icon={BarChart3} title="No messages to show" text="Delivery history appears here after your first campaign." />
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead><tr><th>Recipient</th><th>Message</th><th>Status</th><th>Error</th><th>Date</th></tr></thead>
              <tbody>
                {shown.map((l) => (
                  <tr key={l.id}>
                    <td>{l.to}</td><td className="wrap">{l.message}</td><td><StatusBadge value={l.status} /></td>
                    <td className="wrap err">{l.error || "-"}</td><td className="muted">{fmtDate(l.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {logs.length > 200 && <p className="muted" style={{ marginTop: 12, fontSize: 13 }}>Showing the latest 200 matching messages.</p>}
      </div>
    </>
  );
}

function MediaPage() {
  return (
    <>
      <PageHead title="Media library" subtitle="Images and documents to attach to messages." />
      <div className="card"><Empty icon={ImageIcon} title="Coming later" text="Media upload and storage are planned for a later phase." /></div>
    </>
  );
}

function SettingsPage() {
  const { settings, api, notify, loadAll, auth, logout } = useApp();
  const [form, setForm] = useState(settings);
  const [key, setKey] = useState("");
  const [value, setValue] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => { setForm(settings); }, [settings]);

  const addSetting = () => {
    if (!key.trim()) return;
    setForm((f) => ({ ...f, [key.trim()]: value }));
    setKey(""); setValue("");
  };

  const save = async (e) => {
    e.preventDefault();
    setBusy(true);

    try { await api("/api/settings", { method: "PUT", body: JSON.stringify(form) }); await loadAll(true); notify("Settings saved"); }
    catch (error) { notify(error.message, "error"); }
    finally { setBusy(false); }
  };

  return (
    <>
      <PageHead title="Settings" subtitle="Preferences stored in your Google Sheet." />

      <div className="card">
        <div className="card-head"><h3>Account</h3></div>
        <div className="user-chip" style={{ padding: 0 }}>
          <div className="avatar">{auth.user.slice(0, 1).toUpperCase()}</div>
          <div><strong>{auth.user}</strong><span>Owner</span></div>
          <button className="btn btn-outline sm" style={{ marginLeft: "auto" }} onClick={logout}><LogOut size={14} /> Log out</button>
        </div>
      </div>

      <form className="card" onSubmit={save}>
        <div className="card-head"><h3>Application settings</h3></div>
        {Object.keys(form).length ? Object.entries(form).map(([k, v]) => (
          <Field key={k} label={k}><input className="input" value={v ?? ""} onChange={(e) => setForm((f) => ({ ...f, [k]: e.target.value }))} /></Field>
        )) : <p className="muted" style={{ marginBottom: 16 }}>No custom settings yet. Add one below.</p>}

        <div className="grid-2" style={{ gridTemplateColumns: "1fr 1fr auto", alignItems: "end", marginBottom: 18 }}>
          <Field label="New key"><input className="input" value={key} onChange={(e) => setKey(e.target.value)} /></Field>
          <Field label="Value"><input className="input" value={value} onChange={(e) => setValue(e.target.value)} /></Field>
          <button type="button" className="btn btn-outline" style={{ marginBottom: 16 }} onClick={addSetting}><Plus size={16} /> Add</button>
        </div>
        <button className="btn btn-primary" disabled={busy}><Save size={16} /> {busy ? "Saving..." : "Save settings"}</button>
        <p className="muted" style={{ marginTop: 16, fontSize: 12.5 }}>WhatsApp credentials stay in the backend environment variables and are not managed here.</p>
      </form>
    </>
  );
}

/* ==========================================================
   SHELL (state, data loading, layout)
   ========================================================== */

function Shell({ auth, logout }) {
  const [page, setPage] = useState("dashboard");
  const [toast, setToast] = useState(null);
  const [confirmState, setConfirmState] = useState(null);
  const [moreOpen, setMoreOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [sendingId, setSendingId] = useState(null);
  const [data, setData] = useState({ contacts: [], lists: [], templates: [], campaigns: [], scheduled: [], logs: [], reports: {}, settings: {} });
  const toastTimer = useRef(null);

  const notify = useCallback((message, type = "success") => {
    setToast({ message, type });
    window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(null), 3200);
  }, []);

  const api = useCallback(async (path, options) => {
    try { return await request(path, options, auth.token); }
    catch (error) {
      if (error.unauthorized) logout();
      throw error;
    }
  }, [auth.token, logout]);

  const confirm = useCallback((message, confirmLabel = "Confirm") =>
    new Promise((resolve) => setConfirmState({ message, confirmLabel, resolve })), []);

  const loadAll = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);

    try {
      const [c, l, t, cp, s, lg, r, st] = await Promise.all([
        api("/api/contacts"), api("/api/lists"), api("/api/templates"), api("/api/campaigns"),
        api("/api/scheduled-messages"), api("/api/message-logs"), api("/api/reports"), api("/api/settings"),
      ]);

      setData({
        contacts: c.contacts || [], lists: l.lists || [], templates: t.templates || [],
        campaigns: cp.campaigns || [], scheduled: s.messages || [], logs: lg.logs || [],
        reports: r.reports || {}, settings: st.settings || {},
      });
    } catch (error) {
      notify(error.message || "Unable to load data", "error");
    } finally {
      setLoading(false);
    }
  }, [api, notify]);

  useEffect(() => { loadAll(); }, [loadAll]);

  // While a campaign is sending, poll its progress (one cheap request).
  useEffect(() => {
    if (!sendingId) return undefined;

    const timer = window.setInterval(async () => {
      try {
        const res = await api("/api/campaigns");
        setData((old) => ({ ...old, campaigns: res.campaigns || old.campaigns }));
      } catch { /* keep last known progress */ }
    }, 4000);

    return () => window.clearInterval(timer);
  }, [sendingId, api]);

  const runCampaign = useCallback(async (id) => {
    setSendingId(id);

    try {
      const res = await api(`/api/campaigns/${id}/send`, { method: "POST" });
      notify(res.message || "Campaign processed");
    } catch (error) {
      notify(error.message, "error");
    } finally {
      setSendingId(null);
      await loadAll(true);
    }
  }, [api, notify, loadAll]);

  const go = (id) => { setPage(id); setMoreOpen(false); window.scrollTo({ top: 0 }); };

  const ctx = { auth, logout, api, notify, confirm, loadAll, runCampaign, sendingId, loading, page, setPage: go, ...data };

  const pages = {
    dashboard: <DashboardPage />, campaign: <CampaignWizard />, contacts: <ContactsPage />, lists: <ListsPage />,
    templates: <TemplatesPage />, scheduled: <ScheduledPage />, reports: <ReportsPage />, media: <MediaPage />, settings: <SettingsPage />,
  };

  const closeConfirm = (result) => { confirmState.resolve(result); setConfirmState(null); };

  return (
    <AppContext.Provider value={ctx}>
      <div className="app">
        <aside className="sidebar">
          <Logo />
          <nav className="nav">
            {NAV.map(({ id, label, icon: Icon }) => (
              <button key={id} className={`nav-link ${page === id ? "active" : ""}`} onClick={() => go(id)}>
                <Icon size={19} /><span>{label}</span>{id === "media" && <span className="soon">Later</span>}
              </button>
            ))}
          </nav>
          <div className="sidebar-foot">
            <div className="user-chip">
              <div className="avatar">{auth.user.slice(0, 1).toUpperCase()}</div>
              <div><strong>{auth.user}</strong><span>Owner</span></div>
            </div>
            <button className="nav-link" onClick={logout}><LogOut size={19} /><span>Log out</span></button>
          </div>
        </aside>

        <div className="main">
          <header className="topbar">
            <Logo />
            <div className="topbar-title">{NAV.find((n) => n.id === page)?.label}</div>
            <span className="spacer" />
            <button className="icon-btn" onClick={() => loadAll(true).then(() => notify("Data refreshed"))} aria-label="Refresh"><RefreshCw size={18} /></button>
            <div className="avatar">{auth.user.slice(0, 1).toUpperCase()}</div>
          </header>
          <main className="content">{pages[page]}</main>
        </div>

        <nav className="bottom-nav">
          {NAV.filter((n) => BOTTOM_IDS.includes(n.id)).map(({ id, short, icon: Icon }) => (
            <button key={id} className={page === id ? "active" : ""} onClick={() => go(id)}><Icon size={21} />{short}</button>
          ))}
          <button className={!BOTTOM_IDS.includes(page) ? "active" : ""} onClick={() => setMoreOpen(true)}><MoreHorizontal size={21} />More</button>
        </nav>

        {moreOpen && (
          <div className="sheet-overlay" onClick={() => setMoreOpen(false)}>
            <div className="sheet" onClick={(e) => e.stopPropagation()}>
              {NAV.filter((n) => !BOTTOM_IDS.includes(n.id)).map(({ id, label, icon: Icon }) => (
                <button key={id} className={`nav-link ${page === id ? "active" : ""}`} onClick={() => go(id)}><Icon size={20} /><span>{label}</span></button>
              ))}
              <button className="nav-link" onClick={logout}><LogOut size={20} /><span>Log out</span></button>
            </div>
          </div>
        )}

        {toast && <div className={`toast ${toast.type === "error" ? "error" : ""}`} role="status">{toast.message}</div>}

        {confirmState && (
          <Modal title="Please confirm" onClose={() => closeConfirm(false)}>
            <p className="confirm-text">{confirmState.message}</p>
            <div className="modal-foot">
              <button className="btn btn-outline" onClick={() => closeConfirm(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={() => closeConfirm(true)}>{confirmState.confirmLabel}</button>
            </div>
          </Modal>
        )}
      </div>
    </AppContext.Provider>
  );
}

/* ==========================================================
   ROOT
   ========================================================== */

export default function App() {
  const [auth, setAuth] = useState(() => {
    const token = store.get(TOKEN_KEY);
    return token ? { token, user: store.get(USER_KEY) || "Owner" } : null;
  });

  const logout = useCallback(() => {
    store.del(TOKEN_KEY);
    store.del(USER_KEY);
    setAuth(null);
  }, []);

  const login = (token, user) => {
    store.set(TOKEN_KEY, token);
    store.set(USER_KEY, user);
    setAuth({ token, user });
  };

  if (!auth) return <Login onLogin={login} />;

  return <Shell auth={auth} logout={logout} />;
}
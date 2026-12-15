import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Send, Rows3, FileText, Clock3, ImageIcon, BarChart3, Settings,
  LogOut, Users, MessageSquare, ChevronRight, ChevronDown, CalendarDays,
  Calendar, CloudUpload, Pencil, Braces, Plus, MoreVertical, Bell,
  ClipboardList, Search, X, RefreshCw, Trash2, Edit3, Phone, Mail,
  CheckCircle2, AlertCircle, Play, Ban, Save, Eye
} from "lucide-react";
import "./App.css";

const API_URL = (import.meta.env.VITE_API_URL || "http://localhost:5000").replace(/\/$/, "");

const navItems = [
  { name: "WhatsApp Messaging", icon: Send },
  { name: "Lists", icon: Rows3 },
  { name: "Templates", icon: ClipboardList },
  { name: "Scheduled Messages", icon: Clock3 },
  { name: "Media Library", icon: ImageIcon },
  { name: "Reports", icon: BarChart3 },
  { name: "Settings", icon: Settings },
  { name: "Contacts", icon: Users },
];

const emptyContact = { name: "", phone: "", email: "" };
const emptyList = { name: "", description: "" };
const emptyTemplate = { name: "", text: "" };
const emptyCampaign = { name: "", listId: "", message: "" };

function WhatsAppLogo({ size = 70 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" fill="none">
      <path d="M32 6a26 26 0 0 0-22.3 39.4L6 58l12.9-3.4A26 26 0 1 0 32 6z" stroke="#25d366" strokeWidth="5" strokeLinejoin="round" fill="#fff" />
      <g transform="translate(17.5 17.5) scale(1.2)" fill="#25d366">
        <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
      </g>
    </svg>
  );
}

function Logo() {
  return (
    <div className="logo">
      <svg width="46" height="62" viewBox="0 0 46 62">
        <polygon points="22,2 4,34 20,34 14,52 26,30" fill="#f47b20" />
        <polygon points="26,22 42,22 18,60 24,36 12,36" fill="#1746c9" />
      </svg>
      <div className="logo-text"><span className="l1">Energy</span><span className="l2">Mart</span></div>
    </div>
  );
}

function PhoneIllustration() {
  return (
    <svg width="210" height="110" viewBox="0 0 210 110" fill="none">
      <rect x="32" y="4" width="92" height="104" rx="14" fill="#fff" stroke="#0f1f3d" strokeWidth="5" />
      <rect x="68" y="10" width="20" height="4" rx="2" fill="#0f1f3d" />
      <rect x="32" y="96" width="92" height="12" fill="#0f1f3d" />
      <circle cx="78" cy="56" r="19" fill="#25d366" />
      <g transform="translate(66 44) scale(.5)" fill="#fff"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" /></g>
      <path d="M130 84 C 150 92, 160 80, 168 78 C 178 74, 186 60, 192 42" stroke="#1746c9" strokeWidth="1.5" strokeDasharray="3 4" strokeLinecap="round" />
      <polygon points="178,14 204,8 190,34 186,24" fill="#f47b20" />
      <polygon points="186,24 190,34 194,26" fill="#e06a10" />
    </svg>
  );
}

function App() {
  const [active, setActive] = useState("WhatsApp Messaging");
  const [toast, setToast] = useState("");
  const [loading, setLoading] = useState(false);
  const [contacts, setContacts] = useState([]);
  const [lists, setLists] = useState([]);
  const [templates, setTemplates] = useState([]);
  const [campaigns, setCampaigns] = useState([]);
  const [scheduled, setScheduled] = useState([]);
  const [logs, setLogs] = useState([]);
  const [reports, setReports] = useState({});
  const [settings, setSettings] = useState({});
  const [search, setSearch] = useState("");

  const [contactModal, setContactModal] = useState(false);
  const [contactForm, setContactForm] = useState(emptyContact);
  const [editingContact, setEditingContact] = useState(null);

  const [listModal, setListModal] = useState(false);
  const [listForm, setListForm] = useState(emptyList);
  const [editingList, setEditingList] = useState(null);
  const [memberList, setMemberList] = useState(null);
  const [memberContacts, setMemberContacts] = useState([]);
  const [memberContactId, setMemberContactId] = useState("");

  const [templateModal, setTemplateModal] = useState(false);
  const [templateForm, setTemplateForm] = useState(emptyTemplate);
  const [editingTemplate, setEditingTemplate] = useState(null);

  const [campaignForm, setCampaignForm] = useState(emptyCampaign);
  const [scheduleForm, setScheduleForm] = useState({ listId: "", message: "", date: "", time: "" });
  const [selectedTemplate, setSelectedTemplate] = useState("");
  const [settingsForm, setSettingsForm] = useState({});
  const [contactSearch, setContactSearch] = useState("");
  const [fileRef] = [useRef(null)];

  const showToast = (message) => {
    setToast(message);
    window.setTimeout(() => setToast(""), 2600);
  };

  const api = useCallback(async (path, options = {}) => {
    const response = await fetch(`${API_URL}${path}`, {
      ...options,
      headers: {
        ...(options.body ? { "Content-Type": "application/json" } : {}),
        ...(options.headers || {}),
      },
    });
    const raw = await response.text();
    let data = {};
    try { data = raw ? JSON.parse(raw) : {}; }
    catch { throw new Error("Server returned an invalid response. Check backend logs."); }
    if (!response.ok || data.success === false) {
      throw new Error(data.message || data.error || `Request failed (${response.status})`);
    }
    return data;
  }, []);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const results = await Promise.all([
        api("/api/contacts"), api("/api/lists"), api("/api/templates"),
        api("/api/campaigns"), api("/api/scheduled-messages"),
        api("/api/message-logs"), api("/api/reports"), api("/api/settings"),
      ]);
      setContacts(results[0].contacts || []);
      setLists(results[1].lists || []);
      setTemplates(results[2].templates || []);
      setCampaigns(results[3].campaigns || []);
      setScheduled(results[4].messages || []);
      setLogs(results[5].logs || []);
      setReports(results[6].reports || {});
      setSettings(results[7].settings || {});
      setSettingsForm(results[7].settings || {});
    } catch (error) {
      showToast(error.message || "Unable to load dashboard data");
    } finally {
      setLoading(false);
    }
  }, [api]);

  useEffect(() => { loadAll(); }, [loadAll]);

  useEffect(() => {
    if (!["WhatsApp Messaging", "Reports"].includes(active)) return undefined;
    const timer = window.setInterval(async () => {
      try {
        const [c, l, r, s] = await Promise.all([
          api("/api/campaigns"), api("/api/scheduled-messages"),
          api("/api/reports"), api("/api/message-logs"),
        ]);
        setCampaigns(c.campaigns || []);
        setScheduled(l.messages || []);
        setReports(r.reports || {});
        setLogs(s.logs || []);
      } catch { /* keep last successful data */ }
    }, 8000);
    return () => window.clearInterval(timer);
  }, [active, api]);

  const refresh = async () => { await loadAll(); showToast("Data refreshed"); };

  const saveContact = async (e) => {
    e.preventDefault();
    try {
      const path = editingContact ? `/api/contacts/${editingContact.id}` : "/api/contacts";
      await api(path, { method: editingContact ? "PUT" : "POST", body: JSON.stringify(contactForm) });
      setContactModal(false); setContactForm(emptyContact); setEditingContact(null);
      await loadAll(); showToast(editingContact ? "Contact updated" : "Contact added");
    } catch (error) { showToast(error.message); }
  };

  const deleteContact = async (contact) => {
    if (!window.confirm(`Delete ${contact.name}? This also removes them from lists.`)) return;
    try { await api(`/api/contacts/${contact.id}`, { method: "DELETE" }); await loadAll(); showToast("Contact deleted"); }
    catch (error) { showToast(error.message); }
  };

  const saveList = async (e) => {
    e.preventDefault();
    try {
      const path = editingList ? `/api/lists/${editingList.id}` : "/api/lists";
      await api(path, { method: editingList ? "PUT" : "POST", body: JSON.stringify(listForm) });
      setListModal(false); setListForm(emptyList); setEditingList(null);
      await loadAll(); showToast(editingList ? "List updated" : "List created");
    } catch (error) { showToast(error.message); }
  };

  const deleteList = async (list) => {
    if (!window.confirm(`Delete list "${list.name}"? Its membership records will also be removed.`)) return;
    try { await api(`/api/lists/${list.id}`, { method: "DELETE" }); await loadAll(); showToast("List deleted"); }
    catch (error) { showToast(error.message); }
  };

  const openMembers = async (list) => {
    try {
      const data = await api(`/api/lists/${list.id}/contacts`);
      setMemberList(list); setMemberContacts(data.contacts || []); setMemberContactId("");
    } catch (error) { showToast(error.message); }
  };

  const addMember = async () => {
    if (!memberList || !memberContactId) return showToast("Select a contact first");
    try {
      await api(`/api/lists/${memberList.id}/contacts`, { method: "POST", body: JSON.stringify({ contactId: memberContactId }) });
      await openMembers(memberList); await loadAll(); showToast("Contact added to list");
    } catch (error) { showToast(error.message); }
  };

  const removeMember = async (contact) => {
    if (!memberList) return;
    if (!window.confirm(`Remove ${contact.name} from this list?`)) return;
    try {
      await api(`/api/lists/${memberList.id}/contacts/${contact.id}`, { method: "DELETE" });
      await openMembers(memberList); await loadAll(); showToast("Contact removed from list");
    } catch (error) { showToast(error.message); }
  };

  const saveTemplate = async (e) => {
    e.preventDefault();
    try {
      const path = editingTemplate ? `/api/templates/${editingTemplate.id}` : "/api/templates";
      await api(path, { method: editingTemplate ? "PUT" : "POST", body: JSON.stringify(templateForm) });
      setTemplateModal(false); setTemplateForm(emptyTemplate); setEditingTemplate(null);
      await loadAll(); showToast(editingTemplate ? "Template updated" : "Template created");
    } catch (error) { showToast(error.message); }
  };

  const deleteTemplate = async (template) => {
    if (!window.confirm(`Delete template "${template.name}"?`)) return;
    try { await api(`/api/templates/${template.id}`, { method: "DELETE" }); await loadAll(); showToast("Template deleted"); }
    catch (error) { showToast(error.message); }
  };

  const createCampaign = async (e) => {
    e.preventDefault();
    try {
      const data = await api("/api/campaigns", { method: "POST", body: JSON.stringify(campaignForm) });
      setCampaignForm(emptyCampaign); await loadAll();
      showToast(`Campaign created: ${data.campaign?.name || campaignForm.name}`);
    } catch (error) { showToast(error.message); }
  };

  const sendCampaign = async (campaign) => {
    if (!window.confirm(`Send "${campaign.name}" to all contacts in the selected list? This may send real WhatsApp messages.`)) return;
    try {
      await api(`/api/campaigns/${campaign.id}/send`, { method: "POST" });
      showToast("Campaign started. Status will refresh automatically.");
      await loadAll();
    } catch (error) { showToast(error.message); }
  };

  const scheduleMessage = async (e) => {
    e.preventDefault();
    try {
      const scheduledAt = new Date(`${scheduleForm.date}T${scheduleForm.time}`).toISOString();
      await api("/api/scheduled-messages", {
        method: "POST",
        body: JSON.stringify({ listId: scheduleForm.listId, message: scheduleForm.message, scheduledAt }),
      });
      setScheduleForm({ listId: "", message: "", date: "", time: "" });
      await loadAll(); showToast("Message scheduled successfully");
    } catch (error) { showToast(error.message); }
  };

  const cancelSchedule = async (item) => {
    if (!window.confirm("Cancel this scheduled message?")) return;
    try { await api(`/api/scheduled-messages/${item.id}`, { method: "DELETE" }); await loadAll(); showToast("Schedule cancelled"); }
    catch (error) { showToast(error.message); }
  };

  const saveSettings = async (e) => {
    e.preventDefault();
    try { await api("/api/settings", { method: "PUT", body: JSON.stringify(settingsForm) }); await loadAll(); showToast("Settings saved"); }
    catch (error) { showToast(error.message); }
  };

  const chooseTemplate = (id) => {
    setSelectedTemplate(id);
    const item = templates.find((t) => t.id === id);
    if (item) {
      setCampaignForm((old) => ({ ...old, message: item.text }));
      setScheduleForm((old) => ({ ...old, message: item.text }));
    }
  };

  const filteredContacts = useMemo(() => contacts.filter((c) =>
    `${c.name} ${c.phone} ${c.email}`.toLowerCase().includes(contactSearch.toLowerCase())
  ), [contacts, contactSearch]);

  const filteredLists = useMemo(() => lists.filter((l) =>
    `${l.name} ${l.description}`.toLowerCase().includes(search.toLowerCase())
  ), [lists, search]);

  const filteredTemplates = useMemo(() => templates.filter((t) =>
    `${t.name} ${t.text}`.toLowerCase().includes(search.toLowerCase())
  ), [templates, search]);

  const prettyDate = (value) => value ? new Date(value).toLocaleString() : "-";

  const pageHeader = (title, subtitle, icon, action) => (
    <div className="page-head">
      <div className="page-title">
        <div className="stat-icon blue">{icon}</div>
        <div><h1>{title}</h1><p>{subtitle}</p></div>
      </div>
      {action}
    </div>
  );

  const refreshButton = <button className="outline-btn" onClick={refresh} disabled={loading}><RefreshCw size={16} /> Refresh</button>;

  const statCard = (Icon, label, value, cls = "blue") => (
    <div className="stat-card" key={label}>
      <div className={`stat-icon ${cls}`}><Icon size={27} /></div>
      <div className="stat-info"><span>{label}</span><h2>{value ?? 0}</h2></div>
      <ChevronRight size={20} className="chev" />
    </div>
  );

  const tableStyle = { width: "100%", borderCollapse: "collapse", textAlign: "left" };
  const thStyle = { padding: 13, borderBottom: "1px solid #e8edf5", color: "#526078", fontSize: 13, whiteSpace: "nowrap" };
  const tdStyle = { padding: 13, borderBottom: "1px solid #eef1f6", fontSize: 14, verticalAlign: "middle" };
  const actionStyle = { display: "flex", gap: 7, alignItems: "center" };
  const smallBtn = { border: "1px solid #dce3ef", background: "#fff", borderRadius: 8, padding: "7px 9px", cursor: "pointer", display: "inline-flex", alignItems: "center", gap: 5, color: "#1746c9" };
  const dangerBtn = { ...smallBtn, color: "#c0392b" };
  const fieldStyle = { width: "100%", padding: 12, border: "1px solid #dce3ef", borderRadius: 8, marginBottom: 14, boxSizing: "border-box" };
  const labelStyle = { display: "block", marginBottom: 7, fontWeight: 600, fontSize: 14, color: "#26344d" };
  const modalOverlay = { position: "fixed", inset: 0, background: "rgba(0,0,0,.45)", display: "flex", justifyContent: "center", alignItems: "center", zIndex: 1000, padding: 18 };
  const modalPanel = { width: "100%", maxWidth: 520, maxHeight: "90vh", overflowY: "auto", background: "#fff", borderRadius: 14, padding: 24, boxSizing: "border-box" };

  const renderContactModal = () => contactModal && (
    <div style={modalOverlay} onClick={() => setContactModal(false)}>
      <div className="panel" style={modalPanel} onClick={(e) => e.stopPropagation()}>
        <div className="panel-head"><h3>{editingContact ? "Edit Contact" : "Add New Contact"}</h3><button className="dots" onClick={() => setContactModal(false)}><X size={20} /></button></div>
        <form onSubmit={saveContact}>
          <label style={labelStyle}>Full Name *</label><input required style={fieldStyle} value={contactForm.name} onChange={(e) => setContactForm({ ...contactForm, name: e.target.value })} placeholder="Enter full name" />
          <label style={labelStyle}>Phone Number *</label><input required type="tel" style={fieldStyle} value={contactForm.phone} onChange={(e) => setContactForm({ ...contactForm, phone: e.target.value })} placeholder="923001234567" />
          <label style={labelStyle}>Email Address</label><input type="email" style={fieldStyle} value={contactForm.email} onChange={(e) => setContactForm({ ...contactForm, email: e.target.value })} placeholder="example@email.com" />
          <button className="primary-button" type="submit" style={{ width: "100%", justifyContent: "center" }}>{editingContact ? "Update Contact" : "Save Contact"}</button>
        </form>
      </div>
    </div>
  );

  const renderListModal = () => listModal && (
    <div style={modalOverlay} onClick={() => setListModal(false)}>
      <div className="panel" style={modalPanel} onClick={(e) => e.stopPropagation()}>
        <div className="panel-head"><h3>{editingList ? "Edit List" : "Create List"}</h3><button className="dots" onClick={() => setListModal(false)}><X size={20} /></button></div>
        <form onSubmit={saveList}>
          <label style={labelStyle}>List Name *</label><input required style={fieldStyle} value={listForm.name} onChange={(e) => setListForm({ ...listForm, name: e.target.value })} placeholder="e.g. Premium Customers" />
          <label style={labelStyle}>Description</label><textarea style={{ ...fieldStyle, minHeight: 90 }} value={listForm.description} onChange={(e) => setListForm({ ...listForm, description: e.target.value })} placeholder="Describe this audience..." />
          <button className="primary-button" type="submit" style={{ width: "100%", justifyContent: "center" }}>{editingList ? "Update List" : "Create List"}</button>
        </form>
      </div>
    </div>
  );

  const renderTemplateModal = () => templateModal && (
    <div style={modalOverlay} onClick={() => setTemplateModal(false)}>
      <div className="panel" style={modalPanel} onClick={(e) => e.stopPropagation()}>
        <div className="panel-head"><h3>{editingTemplate ? "Edit Template" : "Create Template"}</h3><button className="dots" onClick={() => setTemplateModal(false)}><X size={20} /></button></div>
        <form onSubmit={saveTemplate}>
          <label style={labelStyle}>Template Name *</label><input required style={fieldStyle} value={templateForm.name} onChange={(e) => setTemplateForm({ ...templateForm, name: e.target.value })} placeholder="e.g. Welcome Message" />
          <label style={labelStyle}>Message Text *</label><textarea required style={{ ...fieldStyle, minHeight: 130 }} value={templateForm.text} onChange={(e) => setTemplateForm({ ...templateForm, text: e.target.value })} placeholder="Write your message..." />
          <button className="primary-button" type="submit" style={{ width: "100%", justifyContent: "center" }}>{editingTemplate ? "Update Template" : "Save Template"}</button>
        </form>
      </div>
    </div>
  );

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <Logo />
        <nav>
          {navItems.map(({ name, icon: Icon }) => (
            <button key={name} className={`nav-item ${active === name ? "active" : ""}`} onClick={() => setActive(name)}>
              <Icon size={20} strokeWidth={2} /><span>{name}</span>
              {name === "Media Library" && <span style={{ marginLeft: "auto", fontSize: 10, opacity: .6 }}>Later</span>}
            </button>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="user-card">
            <div className="user-row"><div className="user-icon"><Users size={22} /></div><div><strong>Mubshar</strong><span>Owner</span></div></div>
            <button className="logout" onClick={() => showToast("Logout is not connected to an authentication system yet")}><LogOut size={20} /><span>Log Out</span></button>
          </div>
        </div>
        <svg className="deco" viewBox="0 0 252 120" preserveAspectRatio="none"><path d="M252 0 Q 200 50 120 120 L252 120 Z" fill="#f98a1a" /><path d="M0 22 Q 100 40 150 120 L0 120 Z" fill="#0b43c4" /></svg>
      </aside>

      <main className="main-area">
        <header className="topbar"><button className="icon-button bell" onClick={() => showToast("No new notifications")}><Bell size={22} /><span className="bell-dot" /></button><div className="avatar">M</div></header>
        <section className="content">
          {active === "Contacts" && <>
            {pageHeader("Contacts", "Manage your Energy Mart audience.", <Users size={28} />, <button className="primary-button" onClick={() => { setEditingContact(null); setContactForm(emptyContact); setContactModal(true); }}><Plus size={18} /> Add Contact</button>)}
            <div className="stats-grid">{statCard(Users, "Total Contacts", contacts.length)}</div>
            <div className="panel">
              <div className="panel-head"><h3><Users size={23} color="#1746c9" /> Contact Directory</h3>{refreshButton}</div>
              <div className="select-wrap" style={{ marginBottom: 18 }}><Search size={18} /><input placeholder="Search by name, phone or email..." value={contactSearch} onChange={(e) => setContactSearch(e.target.value)} /></div>
              {loading ? <p>Loading...</p> : filteredContacts.length === 0 ? <div style={{ padding: 35, textAlign: "center" }}><Users size={38} color="#1746c9" /><h3>No contacts found</h3><p>Add your first contact to get started.</p></div> :
                <div style={{ overflowX: "auto" }}><table style={tableStyle}><thead><tr>{["Name", "Phone", "Email", "Created At", "Actions"].map(x => <th style={thStyle} key={x}>{x}</th>)}</tr></thead><tbody>
                  {filteredContacts.map(c => <tr key={c.id}><td style={tdStyle}><strong>{c.name}</strong></td><td style={tdStyle}>{c.phone}</td><td style={tdStyle}>{c.email || "-"}</td><td style={tdStyle}>{prettyDate(c.createdAt)}</td><td style={tdStyle}><div style={actionStyle}><button style={smallBtn} onClick={() => { setEditingContact(c); setContactForm({ name: c.name, phone: c.phone, email: c.email || "" }); setContactModal(true); }}><Edit3 size={15} /> Edit</button><button style={dangerBtn} onClick={() => deleteContact(c)}><Trash2 size={15} /></button></div></td></tr>)}
                </tbody></table></div>}
            </div>
          </>}

          {active === "Lists" && <>
            {pageHeader("Contact Lists", "Organize contacts into audiences for campaigns.", <Rows3 size={28} />, <button className="primary-button" onClick={() => { setEditingList(null); setListForm(emptyList); setListModal(true); }}><Plus size={18} /> Create List</button>)}
            <div className="stats-grid">{statCard(Rows3, "Total Lists", lists.length)}{statCard(Users, "Contacts", contacts.length, "orange")}</div>
            <div className="panel"><div className="panel-head"><h3><Rows3 size={23} color="#1746c9" /> All Lists</h3>{refreshButton}</div>
              <div className="select-wrap" style={{ marginBottom: 18 }}><Search size={18} /><input placeholder="Search lists..." value={search} onChange={e => setSearch(e.target.value)} /></div>
              {filteredLists.length === 0 ? <p style={{ padding: 25 }}>No lists yet. Create your first list.</p> :
                <div style={{ overflowX: "auto" }}><table style={tableStyle}><thead><tr>{["List Name", "Description", "Contacts", "Created At", "Actions"].map(x => <th key={x} style={thStyle}>{x}</th>)}</tr></thead><tbody>
                  {filteredLists.map(l => <tr key={l.id}><td style={tdStyle}><strong>{l.name}</strong></td><td style={tdStyle}>{l.description || "-"}</td><td style={tdStyle}>{l.count || 0}</td><td style={tdStyle}>{prettyDate(l.createdAt)}</td><td style={tdStyle}><div style={actionStyle}><button style={smallBtn} onClick={() => openMembers(l)}><Users size={15} /> Members</button><button style={smallBtn} onClick={() => { setEditingList(l); setListForm({ name: l.name, description: l.description || "" }); setListModal(true); }}><Edit3 size={15} /></button><button style={dangerBtn} onClick={() => deleteList(l)}><Trash2 size={15} /></button></div></td></tr>)}
                </tbody></table></div>}
            </div>
          </>}

          {active === "Templates" && <>
            {pageHeader("Message Templates", "Create and manage reusable WhatsApp messages.", <ClipboardList size={28} />, <button className="primary-button" onClick={() => { setEditingTemplate(null); setTemplateForm(emptyTemplate); setTemplateModal(true); }}><Plus size={18} /> Create Template</button>)}
            <div className="stats-grid">{statCard(FileText, "Total Templates", templates.length)}</div>
            <div className="panel"><div className="panel-head"><h3><FileText size={23} color="#1746c9" /> Saved Templates</h3>{refreshButton}</div>
              <div className="select-wrap" style={{ marginBottom: 18 }}><Search size={18} /><input placeholder="Search templates..." value={search} onChange={e => setSearch(e.target.value)} /></div>
              {filteredTemplates.length === 0 ? <p style={{ padding: 25 }}>No templates created yet.</p> :
                filteredTemplates.map(t => <div className="item-row" key={t.id}><div className="item-icon square"><FileText size={22} color="#1746c9" /></div><div className="item-info"><strong>{t.name}</strong><span style={{ whiteSpace: "pre-wrap" }}>{t.text}</span></div><div style={actionStyle}><button style={smallBtn} onClick={() => { setEditingTemplate(t); setTemplateForm({ name: t.name, text: t.text }); setTemplateModal(true); }}><Edit3 size={15} /></button><button style={dangerBtn} onClick={() => deleteTemplate(t)}><Trash2 size={15} /></button></div></div>)}
            </div>
          </>}

          {active === "WhatsApp Messaging" && <>
            <div className="page-head"><div className="page-title"><WhatsAppLogo /><div><h1>WhatsApp Bulk Messaging</h1><p>Create campaigns and send messages to your selected audiences.</p></div></div>{refreshButton}</div>
            <div className="stats-grid">
              {statCard(Rows3, "Total Lists", lists.length)}
              {statCard(FileText, "Templates", templates.length, "orange")}
              {statCard(Send, "Messages Sent", reports.sent || 0)}
              {statCard(AlertCircle, "Failed Messages", reports.failed || 0, "orange")}
            </div>
            <div className="row-3">
              <div className="panel"><div className="panel-head"><h3><Users size={23} color="#1746c9" /> Create / Manage Lists</h3><button className="outline-btn" onClick={() => setActive("Lists")}><Plus size={16} /> Manage</button></div>
                {lists.slice(0, 4).map(l => <div className="item-row" key={l.id}><div className="item-icon"><Users size={22} color="#1746c9" /></div><div className="item-info"><strong>{l.name}</strong><span>{l.count || 0} contacts</span></div><button className="dots" onClick={() => openMembers(l)}><MoreVertical size={20} /></button></div>)}
                {!lists.length && <p>Create a list to start a campaign.</p>}
              </div>
              <div className="panel"><div className="panel-head"><h3><FileText size={23} color="#1746c9" /> Message Templates</h3><button className="outline-btn" onClick={() => setActive("Templates")}><Plus size={16} /> Manage</button></div>
                {templates.slice(0, 4).map(t => <div className="item-row" key={t.id}><div className="item-icon square"><FileText size={21} color="#1746c9" /></div><div className="item-info"><strong className="sm">{t.name}</strong><span>{t.text}</span></div></div>)}
                {!templates.length && <p>Create a reusable template.</p>}
              </div>
              <div className="panel ready"><PhoneIllustration /><h3>Ready to Send?</h3><p>Select a list, compose a message and create a campaign.</p><button className="start-btn" onClick={() => document.getElementById("campaign-form")?.scrollIntoView({ behavior: "smooth" })}><Send size={18} /> Create Campaign</button></div>
            </div>
            <div className="row-3 bottom">
              <div className="panel" id="campaign-form"><div className="card-title"><Send size={28} color="#1746c9" /><div><h3>Create Campaign</h3><p>Send to all members of a list</p></div></div>
                <form onSubmit={createCampaign}>
                  <label style={labelStyle}>Campaign Name *</label><input required style={fieldStyle} placeholder="e.g. December Offer" value={campaignForm.name} onChange={e => setCampaignForm({ ...campaignForm, name: e.target.value })} />
                  <label style={labelStyle}>Select List *</label><select required style={fieldStyle} value={campaignForm.listId} onChange={e => setCampaignForm({ ...campaignForm, listId: e.target.value })}><option value="">Choose audience</option>{lists.map(l => <option key={l.id} value={l.id}>{l.name} ({l.count || 0})</option>)}</select>
                  <label style={labelStyle}>Template (optional)</label><select style={fieldStyle} value={selectedTemplate} onChange={e => { chooseTemplate(e.target.value); }}><option value="">Write custom message</option>{templates.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}</select>
                  <label style={labelStyle}>Message *</label><textarea required style={{ ...fieldStyle, minHeight: 125 }} value={campaignForm.message} onChange={e => setCampaignForm({ ...campaignForm, message: e.target.value })} placeholder="Write your WhatsApp message..." />
                  <button className="primary-button" type="submit" style={{ width: "100%", justifyContent: "center" }}>Create Campaign</button>
                </form>
              </div>
              <div className="panel"><div className="card-title"><CalendarDays size={28} color="#1746c9" /><div><h3>Schedule Message</h3><p>Plan a message for later</p></div></div>
                <form onSubmit={scheduleMessage}>
                  <label style={labelStyle}>Select List *</label><select required style={fieldStyle} value={scheduleForm.listId} onChange={e => setScheduleForm({ ...scheduleForm, listId: e.target.value })}><option value="">Choose audience</option>{lists.map(l => <option key={l.id} value={l.id}>{l.name} ({l.count || 0})</option>)}</select>
                  <label style={labelStyle}>Template (optional)</label><select style={fieldStyle} value={selectedTemplate} onChange={e => chooseTemplate(e.target.value)}><option value="">Choose template</option>{templates.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}</select>
                  <label style={labelStyle}>Message *</label><textarea required style={{ ...fieldStyle, minHeight: 90 }} value={scheduleForm.message} onChange={e => setScheduleForm({ ...scheduleForm, message: e.target.value })} placeholder="Write message..." />
                  <label style={labelStyle}>Date *</label><input required type="date" min={new Date().toISOString().slice(0, 10)} style={fieldStyle} value={scheduleForm.date} onChange={e => setScheduleForm({ ...scheduleForm, date: e.target.value })} />
                  <label style={labelStyle}>Time *</label><input required type="time" style={fieldStyle} value={scheduleForm.time} onChange={e => setScheduleForm({ ...scheduleForm, time: e.target.value })} />
                  <button className="blue-btn" type="submit" style={{ width: "100%" }}>Schedule Message</button>
                </form>
              </div>
              <div className="panel"><div className="card-title"><BarChart3 size={28} color="#1746c9" /><div><h3>Campaign Overview</h3><p>Live campaign status</p></div></div>
                <p><strong>Total campaigns:</strong> {reports.totalCampaigns || 0}</p><p><strong>Messages processed:</strong> {reports.totalMessages || 0}</p><p><strong>Sent:</strong> {reports.sent || 0}</p><p><strong>Failed:</strong> {reports.failed || 0}</p><button className="outline-btn" onClick={() => setActive("Reports")}>View Reports <ChevronRight size={16} /></button>
              </div>
            </div>
            <div className="panel" style={{ marginTop: 22 }}><div className="panel-head"><h3><Send size={22} color="#1746c9" /> Campaign History</h3>{refreshButton}</div>
              {!campaigns.length ? <p>No campaigns created yet.</p> : <div style={{ overflowX: "auto" }}><table style={tableStyle}><thead><tr>{["Campaign", "Audience", "Status", "Total", "Sent", "Failed", "Created", "Action"].map(x => <th style={thStyle} key={x}>{x}</th>)}</tr></thead><tbody>
                {[...campaigns].reverse().map(c => <tr key={c.id}><td style={tdStyle}><strong>{c.name}</strong></td><td style={tdStyle}>{lists.find(l => l.id === c.listId)?.name || c.listId}</td><td style={tdStyle}><Status value={c.status} /></td><td style={tdStyle}>{c.total || 0}</td><td style={tdStyle}>{c.sent || 0}</td><td style={tdStyle}>{c.failed || 0}</td><td style={tdStyle}>{prettyDate(c.createdAt)}</td><td style={tdStyle}><button disabled={["Processing", "Completed"].includes(c.status)} style={{ ...smallBtn, opacity: ["Processing", "Completed"].includes(c.status) ? .5 : 1 }} onClick={() => sendCampaign(c)}><Play size={14} /> Send</button></td></tr>)}
              </tbody></table></div>}
            </div>
          </>}

          {active === "Scheduled Messages" && <>
            {pageHeader("Scheduled Messages", "Review and cancel messages waiting to be sent.", <Clock3 size={28} />, refreshButton)}
            <div className="stats-grid">{statCard(Clock3, "Total Scheduled", scheduled.length)}{statCard(CheckCircle2, "Sent", scheduled.filter(x => x.status === "Sent").length, "orange")}{statCard(AlertCircle, "Pending", scheduled.filter(x => x.status === "Pending").length)}</div>
            <div className="panel"><div className="panel-head"><h3><CalendarDays size={23} color="#1746c9" /> Schedule Queue</h3></div>
              {!scheduled.length ? <p>No scheduled messages yet. Create one from WhatsApp Messaging.</p> : <div style={{ overflowX: "auto" }}><table style={tableStyle}><thead><tr>{["Audience", "Message", "Scheduled For", "Status", "Sent At", "Action"].map(x => <th key={x} style={thStyle}>{x}</th>)}</tr></thead><tbody>
                {[...scheduled].reverse().map(s => <tr key={s.id}><td style={tdStyle}>{lists.find(l => l.id === s.listId)?.name || s.listId}</td><td style={{ ...tdStyle, maxWidth: 300 }}>{s.message}</td><td style={tdStyle}>{prettyDate(s.scheduledAt)}</td><td style={tdStyle}><Status value={s.status} /></td><td style={tdStyle}>{prettyDate(s.sentAt)}</td><td style={tdStyle}>{s.status === "Pending" ? <button style={dangerBtn} onClick={() => cancelSchedule(s)}><Ban size={15} /> Cancel</button> : "-"}</td></tr>)}
              </tbody></table></div>}
            </div>
          </>}

          {active === "Reports" && <>
            {pageHeader("Reports & Analytics", "Track campaign performance and WhatsApp delivery results.", <BarChart3 size={28} />, refreshButton)}
            <div className="stats-grid">
              {statCard(ClipboardList, "Total Campaigns", reports.totalCampaigns || 0)}
              {statCard(MessageSquare, "Total Messages", reports.totalMessages || 0, "orange")}
              {statCard(CheckCircle2, "Messages Sent", reports.sent || 0)}
              {statCard(AlertCircle, "Failed Messages", reports.failed || 0, "orange")}
            </div>
            <div className="panel"><div className="panel-head"><h3><BarChart3 size={23} color="#1746c9" /> Campaign Summary</h3></div>
              <div className="stats-grid" style={{ marginBottom: 0 }}>{statCard(Clock3, "Pending Campaigns", reports.pendingCampaigns || 0)}{statCard(RefreshCw, "Processing", reports.processingCampaigns || 0, "orange")}</div>
            </div>
            <div className="panel" style={{ marginTop: 22 }}><div className="panel-head"><h3><MessageSquare size={23} color="#1746c9" /> Message Delivery History</h3>{refreshButton}</div>
              {!logs.length ? <p>No message logs available yet.</p> : <div style={{ overflowX: "auto" }}><table style={tableStyle}><thead><tr>{["Recipient", "Message", "Status", "Error", "Date"].map(x => <th key={x} style={thStyle}>{x}</th>)}</tr></thead><tbody>
                {[...logs].reverse().map(log => <tr key={log.id}><td style={tdStyle}>{log.to}</td><td style={{ ...tdStyle, maxWidth: 320 }}>{log.message}</td><td style={tdStyle}><Status value={log.status} /></td><td style={{ ...tdStyle, color: "#b33" }}>{log.error || "-"}</td><td style={tdStyle}>{prettyDate(log.createdAt)}</td></tr>)}
              </tbody></table></div>}
            </div>
          </>}

          {active === "Settings" && <>
            {pageHeader("Settings", "Manage dashboard preferences stored in your Google Sheet.", <Settings size={28} />, refreshButton)}
            <div className="panel"><div className="panel-head"><h3><Settings size={23} color="#1746c9" /> Application Settings</h3></div>
              <form onSubmit={saveSettings}>
                {Object.keys(settingsForm).length ? Object.entries(settingsForm).map(([key, value]) => <div key={key}><label style={labelStyle}>{key}</label><input style={fieldStyle} value={value ?? ""} onChange={e => setSettingsForm(old => ({ ...old, [key]: e.target.value }))} /></div>) : <p>No custom settings saved yet. Add a setting below.</p>}
                <AddSetting onAdd={(key, value) => setSettingsForm(old => ({ ...old, [key]: value }))} />
                <button className="primary-button" type="submit"><Save size={17} /> Save Settings</button>
              </form>
              <p style={{ color: "#778399", fontSize: 12, marginTop: 18 }}>WhatsApp API credentials must remain in the backend .env file and are not managed here.</p>
            </div>
          </>}

          {active === "Media Library" && <>
            {pageHeader("Media Library", "Media uploads are not connected yet.", <ImageIcon size={28} />)}
            <div className="panel ready"><CloudUpload size={42} color="#1746c9" /><h3>Media Library Coming Later</h3><p>As requested, media upload and storage are being left for a later phase.</p></div>
          </>}
        </section>
      </main>

      {toast && <div className="toast">{toast}</div>}
      {renderContactModal()}
      {renderListModal()}
      {renderTemplateModal()}

      {memberList && <div style={modalOverlay} onClick={() => setMemberList(null)}><div className="panel" style={{ ...modalPanel, maxWidth: 650 }} onClick={e => e.stopPropagation()}>
        <div className="panel-head"><h3>Members: {memberList.name}</h3><button className="dots" onClick={() => setMemberList(null)}><X size={20} /></button></div>
        <div style={{ display: "flex", gap: 8, marginBottom: 18, flexWrap: "wrap" }}><select style={{ ...fieldStyle, flex: 1, margin: 0 }} value={memberContactId} onChange={e => setMemberContactId(e.target.value)}><option value="">Select contact to add</option>{contacts.filter(c => !memberContacts.some(m => m.id === c.id)).map(c => <option key={c.id} value={c.id}>{c.name} - {c.phone}</option>)}</select><button className="primary-button" onClick={addMember}><Plus size={16} /> Add</button></div>
        {memberContacts.length ? memberContacts.map(c => <div className="item-row" key={c.id}><div className="item-info"><strong>{c.name}</strong><span>{c.phone} {c.email ? `· ${c.email}` : ""}</span></div><button style={dangerBtn} onClick={() => removeMember(c)}><Trash2 size={15} /> Remove</button></div>) : <p>No contacts in this list yet.</p>}
      </div></div>}
    </div>
  );
}

function Status({ value }) {
  const good = ["Sent", "Completed"].includes(value);
  const bad = ["Failed", "Partially Failed"].includes(value);
  const bg = good ? "#e8f7ee" : bad ? "#fdeceb" : "#fff5df";
  const color = good ? "#16834a" : bad ? "#b83228" : "#9b6a00";
  return <span style={{ display: "inline-block", padding: "5px 9px", borderRadius: 20, background: bg, color, fontSize: 12, fontWeight: 700 }}>{value || "Unknown"}</span>;
}

function AddSetting({ onAdd }) {
  const [key, setKey] = useState("");
  const [value, setValue] = useState("");
  return <div style={{ display: "flex", gap: 8, flexWrap: "wrap", margin: "12px 0 18px" }}>
    <input placeholder="New setting key" value={key} onChange={e => setKey(e.target.value)} style={{ flex: 1, minWidth: 150, padding: 11, border: "1px solid #dce3ef", borderRadius: 8 }} />
    <input placeholder="Value" value={value} onChange={e => setValue(e.target.value)} style={{ flex: 1, minWidth: 150, padding: 11, border: "1px solid #dce3ef", borderRadius: 8 }} />
    <button type="button" className="outline-btn" onClick={() => { if (!key.trim()) return; onAdd(key.trim(), value); setKey(""); setValue(""); }}><Plus size={16} /> Add Setting</button>
  </div>;
}

export default App;
/* Tripta Tarunesh admin: a small dependency-free single-page app. Talks to /api. */
(() => {
"use strict";
const API = "/api/";
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const state = { user: null, csrf: "", counts: {} };
const ABILITIES = { "communication-and-language": "Communication and language", "thinking-and-problem-solving": "Thinking and problem-solving", "relationships-and-participation": "Relationships and participation", "attention-and-persistence": "Attention and persistence", "early-reading-writing-and-maths": "Early reading, writing and maths", "big-ideas": "Big ideas" };
const AGES = [["birth-to-12-months", "Birth to 12 months"], ["1-to-2", "1 to 2 years"], ["2-to-3", "2 to 3 years"], ["3-to-4", "3 to 4 years"], ["4-to-5", "4 to 5 years"], ["5-to-6", "5 to 6 years"], ["6-to-7", "6 to 7 years"], ["7-to-8", "7 to 8 years"]];
const STATUS = { new: ["New", "saffron"], contacted: ["Contacted", "sky"], in_progress: ["In progress", "violet"], won: ["Won", "mint"], lost: ["Lost", ""], spam: ["Spam", "coral"] };
const ICON = {
  dash: '<path d="M3 13h8V3H3zM13 21h8v-6h-8zM13 11h8V3h-8zM3 21h8v-6H3z"/>',
  leads: '<path d="M3 6h18v12H3zM3 7l9 7 9-7"/>',
  article: '<path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2zM4 19V5M9 7h6M9 11h6"/>',
  unseen: '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM4 4l16 16"/>',
  gallery: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="m21 16-5-5-8 8"/>',
  faq: '<path d="M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.4-1 .9-1 1.7M12 17h.01"/>',
  media: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M17 8l-5-5-5 5M12 3v12"/>',
  team: '<path d="M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM2 20c0-3.5 3-6 7-6s7 2.5 7 6M17 5a3 3 0 0 1 0 6M18 14c2.5.6 4 2.5 4 5"/>',
  cog: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1 7 17M17 7l2.1-2.1"/>',
  out: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/>',
  eye: '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z"/>',
  users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM22 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8"/>',
  trend: '<path d="M22 7l-8.5 8.5-5-5L2 17M16 7h6v6"/>',
};
const ico = (n) => `<svg viewBox="0 0 24 24" aria-hidden="true">${ICON[n] || ""}</svg>`;

/* ---------------------------------------------------------------- api */
async function api(method, path, data, opts = {}) {
  const init = { method, credentials: "same-origin", headers: { Accept: "application/json" } };
  if (state.csrf) init.headers["X-CSRF-Token"] = state.csrf;
  if (data instanceof FormData) init.body = data;
  else if (data !== undefined) { init.headers["Content-Type"] = "application/json"; init.body = JSON.stringify(data); }
  let res;
  try { res = await fetch(API + path, init); } catch { throw new Error("Cannot reach the server. Check your internet connection."); }
  let json = null; try { json = await res.json(); } catch {}
  if (!res.ok) {
    if (res.status === 401 && state.user && !opts.quiet) { state.user = null; render(); }
    const err = new Error(json?.error || `Request failed (${res.status})`); err.status = res.status; err.data = json; throw err;
  }
  return json;
}
function toast(msg, bad) {
  const el = document.createElement("div"); el.textContent = msg; if (bad) el.className = "err"; $("#toast").append(el); setTimeout(() => el.remove(), bad ? 6000 : 3200);
}
const fail = (e) => toast(e.message || "Something went wrong", true);
async function guard(btn, fn) {
  if (btn) btn.disabled = true;
  try { return await fn(); } catch (e) { fail(e); } finally { if (btn) btn.disabled = false; }
}
const parseDate = (s) => new Date(String(s).replace(" ", "T") + (String(s).length > 10 ? "Z" : "T00:00:00"));
const fmtDate = (s) => (s ? parseDate(s).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) : "");
const fmtTime = (s) => (s ? parseDate(s).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" }) : "");
const ago = (s) => { const m = Math.round((Date.now() - parseDate(s)) / 60000); return m < 1 ? "just now" : m < 60 ? m + " min ago" : m < 1440 ? Math.round(m / 60) + " h ago" : Math.round(m / 1440) + " d ago"; };
const chip = (st) => `<span class="chip ${STATUS[st]?.[1] || ""}">${esc(STATUS[st]?.[0] || st)}</span>`;
const pubChip = (s) => `<span class="chip ${s === "published" ? "mint" : "sun"}">${s === "published" ? "Published" : "Draft"}</span>`;
const confirmBox = (msg) => window.confirm(msg);
const BURGER = `<button class="btn sm burger mb" id="burger">☰ Menu</button>`;

/* ---------------------------------------------------------------- shell */
const NAV = [
  ["#/dashboard", "dash", "Dashboard"], ["#/leads", "leads", "Leads", "leads"],
  ["h", "Content"], ["#/articles", "article", "Articles"], ["#/unseen", "unseen", "Unseen Curriculum"], ["#/gallery", "gallery", "Gallery & events"], ["#/faqs", "faq", "Questions (FAQ)"], ["#/media", "media", "Image library"],
  ["h", "Site"], ["#/team", "team", "Team"], ["#/settings", "cog", "Settings"],
];
function shell(inner, route) {
  const u = state.user;
  const nav = NAV.map((n) => n[0] === "h" ? `<h4>${n[1]}</h4>` : `<a href="${n[0]}" class="${route === n[0] ? "on" : ""}">${ico(n[1])}<span>${n[2]}</span>${n[3] && state.counts.new ? `<span class="count">${state.counts.new}</span>` : ""}</a>`).join("");
  return `<div class="shell"><aside class="side" id="side"><div class="brand"><b>T</b><span>Tripta Tarunesh<small>Admin panel</small></span></div><nav class="nav">${nav}</nav>
  <a class="btn sm" style="margin:14px 4px 0;justify-content:center;background:rgba(255,255,255,.08);color:#fff;border-color:transparent" href="/" target="_blank" rel="noopener">View website ↗</a>
  <div class="me"><div class="av">${esc((u.name || "?")[0].toUpperCase())}</div><div><b>${esc(u.name)}</b><small>${u.role === "owner" ? "Owner" : "Editor"}</small></div><button id="logout" title="Sign out" aria-label="Sign out">${ico("out")}</button></div></aside>
  <main class="main">${BURGER}${inner}</main></div>`;
}
function head(title, sub, actions = "") { return `<div class="top"><div><h1>${esc(title)}</h1>${sub ? `<p class="muted">${esc(sub)}</p>` : ""}</div><div class="row">${actions}</div></div>`; }

/* ---------------------------------------------------------------- router */
const routes = [];
const on = (re, fn, nav) => routes.push([re, fn, nav]);
async function render() {
  const app = $("#app");
  if (state.user === undefined) return;
  if (!state.user) return loginView(app);
  const hash = location.hash || "#/dashboard";
  for (const [re, fn, nav] of routes) {
    const m = hash.match(re);
    if (!m) continue;
    app.innerHTML = shell('<div class="grid"><div class="skel"></div><div class="skel"></div></div>', nav);
    bindShell();
    const box = $(".main");
    try {
      const html = await fn(m, box);
      if (html !== undefined) { box.innerHTML = BURGER + html; bindShell(); }
      if (pending.length) { const run = pending.splice(0); run.forEach((f) => f()); }
    } catch (e) { pending.length = 0; if (e.status !== 401) box.innerHTML += `<div class="card empty"><b>Could not load this page</b>${esc(e.message)}<br><br><button class="btn" onclick="location.reload()">Try again</button></div>`; }
    return;
  }
  location.hash = "#/dashboard";
}
/* callbacks to run once a page's HTML is in the DOM */
const pending = [];
const after = (fn) => pending.push(fn);
function bindShell() {
  $("#burger")?.addEventListener("click", () => $("#side").classList.toggle("open"));
  $$(".nav a").forEach((a) => a.addEventListener("click", () => $("#side").classList.remove("open")));
  $("#logout")?.addEventListener("click", async () => { await api("POST", "auth/logout", {}, { quiet: true }).catch(() => {}); state.user = null; state.csrf = ""; location.hash = ""; render(); });
}
window.addEventListener("hashchange", render);

/* ---------------------------------------------------------------- login + first-run setup */
async function loginView(app) {
  let setup = { needs_setup: false };
  try { setup = await api("GET", "setup/status", undefined, { quiet: true }); } catch (e) { /* db problems show on submit */ }
  const s = setup.needs_setup;
  app.innerHTML = `<div class="login"><form class="card" id="lf" novalidate><div class="brand"><b>T</b><span>Tripta Tarunesh<small>Admin panel</small></span></div>
    <h1>${s ? "Create your account" : "Welcome back"}</h1><p class="muted mb">${s ? "First time here. This account will be the owner." : "Sign in to manage the website."}</p>
    ${s ? `<label class="field"><span>Setup key</span><input type="password" name="setup_key" required autocomplete="off"><small>The <code>setup_key</code> from <code>config.local.php</code> on your server.</small></label><label class="field"><span>Your name</span><input type="text" name="name" required autocomplete="name"></label>` : ""}
    <label class="field"><span>Email</span><input type="email" name="email" required autocomplete="username"></label>
    <label class="field"><span>Password</span><input type="password" name="password" required autocomplete="${s ? "new-password" : "current-password"}">${s ? "<small>At least 10 characters.</small>" : ""}</label>
    <p class="small" style="color:var(--coral);min-height:20px" id="lerr" role="alert"></p>
    <button class="btn pri" style="width:100%;justify-content:center">${s ? "Create account and sign in" : "Sign in"}</button></form></div>`;
  $("#lf").addEventListener("submit", async (ev) => {
    ev.preventDefault(); const f = Object.fromEntries(new FormData(ev.target)); const b = $("#lf button"); b.disabled = true; $("#lerr").textContent = "";
    try {
      if (s) await api("POST", "setup/owner", f, { quiet: true });
      const r = await api("POST", "auth/login", { email: f.email, password: f.password }, { quiet: true });
      state.user = r.user; state.csrf = r.csrf; if (!location.hash || location.hash === "#") location.hash = "#/dashboard"; await refreshCounts(); render();
    } catch (e) { $("#lerr").textContent = e.message; b.disabled = false; }
  });
}
async function refreshCounts() { try { const r = await api("GET", "admin/leads?status=new&page=1", undefined, { quiet: true }); state.counts.new = r.total; } catch {} }

/* ---------------------------------------------------------------- charts */
function areaChart(series, colors) {
  const W = 700, H = 190, P = 22; const n = series[0].data.length; const max = Math.max(4, ...series.flatMap((s) => s.data.map((d) => d.n)));
  const x = (i) => P + (i * (W - P * 2)) / (n - 1), y = (v) => H - 24 - (v / max) * (H - 50);
  let g = "";
  for (let i = 0; i <= 3; i++) { const v = Math.round((max * i) / 3), yy = y(v); g += `<line x1="${P}" x2="${W - P}" y1="${yy}" y2="${yy}" stroke="#ece8de"/><text x="0" y="${yy + 4}" font-size="10" fill="#8a8ea6">${v}</text>`; }
  const labels = [0, 7, 14, 21, 29].map((i) => `<text x="${x(i)}" y="${H - 4}" font-size="10" fill="#8a8ea6" text-anchor="middle">${esc(new Date(series[0].data[i].d + "T00:00:00").toLocaleDateString("en-IN", { day: "numeric", month: "short" }))}</text>`).join("");
  const paths = series.map((s, k) => { const pts = s.data.map((d, i) => `${x(i)},${y(d.n)}`); return `<path d="M${x(0)},${y(0)} L${pts.join(" L")} L${x(n - 1)},${y(0)}Z" fill="${colors[k]}" opacity=".12"/><polyline points="${pts.join(" ")}" fill="none" stroke="${colors[k]}" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"/>`; }).join("");
  return `<svg class="chart" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" role="img" aria-label="${esc(series.map((s) => s.name).join(" and "))} over the last 30 days">${g}${paths}${labels}</svg><div class="legend">${series.map((s, k) => `<span><i style="background:${colors[k]}"></i>${esc(s.name)} (${s.data.reduce((a, d) => a + d.n, 0)})</span>`).join("")}</div>`;
}

/* ---------------------------------------------------------------- dashboard */
on(/^#\/dashboard$/, async () => {
  const d = await api("GET", "admin/stats"); const t = d.totals; state.counts.new = t.leads_new;
  const kpi = (icon, color, label, value, note) => `<div class="card kpi"><div class="ic" style="background:var(--${color}-t);color:var(--${color})">${ico(icon)}</div><b>${value}</b><span>${label}</span>${note ? `<em class="muted">${note}</em>` : ""}</div>`;
  const status = d.lead_status.map((s) => `<div class="row sp mb">${chip(s.status)}<b>${s.n}</b></div>`).join("") || '<p class="muted">No leads yet.</p>';
  return head("Dashboard", `Hello ${state.user.name.split(" ")[0]}. Here is how the website is doing.`, `<a class="btn pri" href="#/articles/new">+ New article</a>`) + `
  <div class="grid g4 mb">${kpi("leads", "saffron", "New leads waiting", t.leads_new, `${t.leads_30d} in 30 days`)}${kpi("eye", "violet", "Page views (30 days)", t.views_30d, `${t.views_today} today`)}${kpi("users", "sky", "Visitors (30 days)", t.visitors_30d, "")}${kpi("trend", "mint", "Anubhuti subscribers", t.subscribers, `${t.enquiries} school enquiries`)}</div>
  <div class="grid g21 mb"><div class="card"><div class="row sp mb"><h2>Visitors and leads, last 30 days</h2></div>${areaChart([{ name: "Page views", data: d.views_daily }, { name: "Leads", data: d.leads_daily }], ["#5b49e6", "#ff8a1f"])}</div>
  <div class="card"><h2 class="mb">Lead pipeline</h2>${status}<a class="btn sm mt" href="#/leads">Open leads</a></div></div>
  <div class="grid g4 mb">${kpi("article", "violet", "Published articles", t.articles, `${t.articles_draft} drafts`)}${kpi("unseen", "coral", "Unseen Curriculum parts", t.unseen_parts, "")}${kpi("gallery", "mint", "Events · photos", `${t.events} · ${t.photos}`, "")}${kpi("media", "sky", "Images in library", t.media, `${t.faqs} FAQs live`)}</div>
  <div class="grid g2 mb"><div class="card flush"><div style="padding:18px 20px 6px" class="row sp"><h2>Recent leads</h2><a href="#/leads" class="small">View all</a></div><div class="tw"><table><tbody>${d.recent_leads.map((l) => `<tr class="click" data-go="#/leads/${l.id}"><td><b>${esc(l.name || l.email)}</b><div class="small muted">${esc(l.school || l.email)}</div></td><td>${chip(l.status)}</td><td class="small muted right nowrap">${ago(l.created_at)}</td></tr>`).join("") || '<tr><td class="muted">Nothing yet. Leads from the contact form appear here.</td></tr>'}</tbody></table></div></div>
  <div class="card"><h2 class="mb">Most read</h2>${d.top_articles.map((a) => `<div class="row sp mb"><a href="#/articles">${esc(a.title)}</a><span class="chip">${a.views} views</span></div>`).join("") || '<p class="muted">Tracking starts when visitors arrive.</p>'}<h2 class="mb mt">Top pages</h2>${d.top_pages.map((p) => `<div class="row sp small mb"><span>${esc(p.path)}</span><b>${p.n}</b></div>`).join("") || '<p class="muted small">No views yet.</p>'}</div></div>
  <div class="card"><h2 class="mb">Recent activity</h2><ul class="timeline">${d.activity.map((a) => `<li><b>${esc(a.who || "System")}</b> ${esc(a.action)} ${esc(a.entity)}${a.label ? ` <span class="muted">· ${esc(a.label)}</span>` : ""}<div class="small muted">${fmtTime(a.created_at)}</div></li>`).join("") || '<li class="muted">No activity yet.</li>'}</ul></div>`;
}, "#/dashboard");
document.addEventListener("click", (e) => { const r = e.target.closest("[data-go]"); if (r && !e.target.closest("a,button,input")) location.hash = r.dataset.go; });

/* ---------------------------------------------------------------- leads */
const leadQ = { status: "", type: "", q: "", page: 1 };
on(/^#\/leads$/, async () => {
  const qs = new URLSearchParams(Object.entries(leadQ).filter(([, v]) => v)).toString();
  const d = await api("GET", "admin/leads?" + qs); state.counts.new = d.counts.new || 0;
  const tabs = [["", "All"], ...Object.entries(STATUS).map(([k, v]) => [k, v[0]])].map(([k, l]) => `<button data-st="${k}" class="${leadQ.status === k ? "on" : ""}">${l}${k ? `<i>${d.counts[k] || 0}</i>` : ""}</button>`).join("");
  const rows = d.items.map((l) => `<tr class="click" data-go="#/leads/${l.id}"><td><input type="checkbox" class="pick" value="${l.id}" aria-label="Select"></td><td><b>${esc(l.name || "(no name)")}</b><div class="small muted">${esc(l.email)}</div></td><td>${l.type === "subscribe" ? '<span class="chip sky">Anubhuti</span>' : '<span class="chip violet">Enquiry</span>'}</td><td>${esc(l.school || "")}<div class="small muted">${esc(l.city || "")}</div></td><td class="muted small" style="max-width:260px">${esc(l.preview || "")}</td><td>${chip(l.status)}</td><td class="small muted nowrap">${fmtDate(l.created_at)}</td></tr>`).join("");
  return head("Leads", `${d.total} ${d.total === 1 ? "person" : "people"} in this view`, `<a class="btn" href="${API}admin/leads/export?${qs}" id="exp">Export CSV</a>`) +
    `<div class="tabs">${tabs}</div><div class="bar"><input class="grow" type="search" id="lq" placeholder="Search name, email, school, message (press Enter)" value="${esc(leadQ.q)}"><select id="lt" aria-label="Type"><option value="">All types</option><option value="enquiry" ${leadQ.type === "enquiry" ? "selected" : ""}>School enquiries</option><option value="subscribe" ${leadQ.type === "subscribe" ? "selected" : ""}>Anubhuti sign-ups</option></select>
    <select id="bulk" aria-label="Bulk action"><option value="">With selected...</option>${Object.entries(STATUS).map(([k, v]) => `<option value="s:${k}">Mark ${v[0]}</option>`).join("")}<option value="delete">Delete</option></select></div>
    <div class="card flush">${d.items.length ? `<div class="tw"><table><thead><tr><th><input type="checkbox" id="all" aria-label="Select all"></th><th>Person</th><th>Type</th><th>School</th><th>Message</th><th>Status</th><th>Received</th></tr></thead><tbody>${rows}</tbody></table></div>` : `<div class="empty"><b>No leads match</b>Enquiries from the contact page and Anubhuti sign-ups land here.</div>`}</div>
    <div class="pager"><span class="muted small">Page ${d.page} of ${d.pages}</span><div class="row"><button class="btn sm" id="pp" ${d.page <= 1 ? "disabled" : ""}>Previous</button><button class="btn sm" id="pn" ${d.page >= d.pages ? "disabled" : ""}>Next</button></div></div>`;
}, "#/leads");
document.addEventListener("click", (e) => {
  const b = e.target.closest(".tabs button[data-st]"); if (b && location.hash === "#/leads") { leadQ.status = b.dataset.st; leadQ.page = 1; render(); }
  if (e.target.id === "pp") { leadQ.page--; render(); } if (e.target.id === "pn") { leadQ.page++; render(); }
  if (e.target.id === "all") $$(".pick").forEach((c) => (c.checked = e.target.checked));
});
document.addEventListener("change", async (e) => {
  if (e.target.id === "lt") { leadQ.type = e.target.value; leadQ.page = 1; render(); }
  if (e.target.id === "bulk" && e.target.value) {
    const ids = $$(".pick:checked").map((c) => +c.value); const v = e.target.value; e.target.value = "";
    if (!ids.length) return toast("Tick at least one lead first.", true);
    if (v === "delete" && !confirmBox(`Delete ${ids.length} lead(s)? This cannot be undone.`)) return;
    try { await api("POST", "admin/leads/bulk", v === "delete" ? { ids, action: "delete" } : { ids, status: v.slice(2) }); toast("Done"); render(); } catch (er) { fail(er); }
  }
  if (e.target.id === "ls") { const id = location.hash.split("/")[2]; try { await api("PUT", "admin/leads/" + id, { status: e.target.value }); toast("Status updated"); } catch (er) { fail(er); } }
});
document.addEventListener("keydown", (e) => { if (e.target.id === "lq" && e.key === "Enter") { leadQ.q = e.target.value.trim(); leadQ.page = 1; render(); } });

on(/^#\/leads\/(\d+)$/, async (m) => {
  const l = await api("GET", "admin/leads/" + m[1]);
  const opts = Object.entries(STATUS).map(([k, v]) => `<option value="${k}" ${l.status === k ? "selected" : ""}>${v[0]}</option>`).join("");
  const row = (k, v) => (v ? `<div class="mb"><div class="small muted">${k}</div><div>${v}</div></div>` : "");
  return head(l.name || l.email, `${l.type === "subscribe" ? "Anubhuti sign-up" : "School enquiry"} · received ${fmtTime(l.created_at)}`, `<a class="btn" href="#/leads">← All leads</a><a class="btn pri" href="mailto:${esc(l.email)}">Reply by email</a>`) + `
  <div class="split"><div class="grid"><div class="card"><h2 class="mb">Message</h2><p style="white-space:pre-wrap;margin:0">${esc(l.message || "(no message)")}</p></div>
  <div class="card"><h2 class="mb">Notes</h2><form id="nf"><textarea name="note" placeholder="What happened? Next step?" required></textarea><button class="btn pri mt">Add note</button></form><ul class="timeline mt" id="notes">${l.notes.map((n) => `<li>${esc(n.note).replace(/\n/g, "<br>")}<div class="small muted">${esc(n.author || "Someone")} · ${fmtTime(n.created_at)}</div></li>`).join("") || '<li class="muted">No notes yet.</li>'}</ul></div></div>
  <div class="card stick"><label class="field"><span>Status</span><select id="ls">${opts}</select></label>${row("Email", `<a href="mailto:${esc(l.email)}">${esc(l.email)}</a>`)}${row("Phone", esc(l.phone))}${row("School", esc(l.school))}${row("City", esc(l.city))}${row("Page", esc(l.source_page))}
  <button class="btn warn sm mt" id="ld">Delete lead</button></div></div>`;
}, "#/leads");
document.addEventListener("submit", async (e) => {
  if (e.target.id === "nf") { e.preventDefault(); const id = location.hash.split("/")[2]; await guard($("button", e.target), async () => { await api("POST", `admin/leads/${id}/notes`, { note: new FormData(e.target).get("note") }); toast("Note added"); render(); }); }
});
document.addEventListener("click", async (e) => { if (e.target.id === "ld" && confirmBox("Delete this lead permanently?")) { try { await api("DELETE", "admin/leads/" + location.hash.split("/")[2]); toast("Lead deleted"); location.hash = "#/leads"; } catch (er) { fail(er); } } });

/* ---------------------------------------------------------------- media picker + library */
function wireUpload(zone, done) {
  const input = $("input[type=file]", zone);
  const send = async (files) => {
    if (!files.length) return; const fd = new FormData(); [...files].forEach((f) => fd.append("file[]", f));
    zone.firstChild.textContent = "Uploading... ";
    try { const r = await api("POST", "admin/media", fd); toast(`${r.items.length} image(s) uploaded`); if (r.errors?.length) toast(r.errors.join(" "), true); await done(r.items); } catch (e) { fail(e); } finally { zone.firstChild.textContent = "Drop images here or "; input.value = ""; }
  };
  zone.addEventListener("click", () => input.click()); input.addEventListener("click", (e) => e.stopPropagation()); input.addEventListener("change", () => send(input.files));
  zone.addEventListener("dragover", (e) => { e.preventDefault(); zone.classList.add("over"); }); zone.addEventListener("dragleave", () => zone.classList.remove("over"));
  zone.addEventListener("drop", (e) => { e.preventDefault(); zone.classList.remove("over"); send(e.dataTransfer.files); });
}
const figure = (m) => `<figure data-u="${esc(m.url)}" tabindex="0"><img loading="lazy" src="${esc(m.url)}" alt="${esc(m.alt_text || "")}"><figcaption>${esc(m.original)}</figcaption></figure>`;
function pickMedia(multi = false) {
  return new Promise((resolve) => {
    const ov = document.createElement("div"); ov.className = "modal"; let sel = [];
    ov.innerHTML = `<div role="dialog" aria-modal="true" aria-label="Choose an image"><header><h2>Choose an image</h2><button class="btn sm" data-x>Close</button></header><div class="bd"><div class="drop" id="pdrop">Drop images here or <u>click to upload</u><input type="file" accept="image/*" multiple hidden></div><div class="bar mt"><input type="search" class="grow" placeholder="Search by file name" id="pq"></div><div class="media" id="pgrid"></div></div><footer><span class="muted small" id="pcount" style="margin-right:auto"></span><button class="btn" data-x>Cancel</button><button class="btn pri" id="pok" disabled>Use selected</button></footer></div>`;
    document.body.append(ov);
    const done = (v) => { ov.remove(); resolve(v); };
    const grid = $("#pgrid", ov);
    const load = async (q = "") => { const d = await api("GET", "admin/media?q=" + encodeURIComponent(q)); grid.innerHTML = d.items.map(figure).join("") || '<p class="muted">No images yet. Upload one above.</p>'; };
    load().catch(fail);
    grid.addEventListener("click", (e) => { const f = e.target.closest("figure"); if (!f) return; if (multi) f.classList.toggle("sel"); else { $$("figure.sel", grid).forEach((x) => x.classList.remove("sel")); f.classList.add("sel"); } sel = $$("figure.sel", grid).map((x) => x.dataset.u); $("#pok", ov).disabled = !sel.length; $("#pcount", ov).textContent = sel.length ? sel.length + " selected" : ""; });
    $("#pq", ov).addEventListener("input", (e) => load(e.target.value).catch(fail));
    wireUpload($("#pdrop", ov), () => load());
    ov.addEventListener("click", (e) => { if (e.target.dataset.x !== undefined || e.target === ov) done(null); });
    $("#pok", ov).addEventListener("click", () => done(multi ? sel : sel[0]));
  });
}
on(/^#\/media$/, async () => {
  const d = await api("GET", "admin/media");
  after(() => {
    wireUpload($("#mdrop"), () => render());
    $("#mgrid")?.addEventListener("click", (e) => {
      const f = e.target.closest("figure"); if (!f) return; const m = d.items.find((x) => x.url === f.dataset.u); if (!m) return;
      const ov = document.createElement("div"); ov.className = "modal";
      ov.innerHTML = `<div style="width:min(560px,100%)"><header><h2>Image details</h2><button class="btn sm" data-x>Close</button></header><div class="bd"><div class="thumb" style="background-image:url('${esc(m.url)}');background-size:contain;background-repeat:no-repeat;margin-bottom:14px"></div><label class="field"><span>Address (URL)</span><input type="text" readonly value="${esc(m.url)}" onclick="this.select()"></label><label class="field"><span>Alt text (for screen readers)</span><input type="text" id="alt" maxlength="255" value="${esc(m.alt_text || "")}"></label><p class="small muted">${m.width ? m.width + " × " + m.height + " · " : ""}${Math.round(m.size_bytes / 1024)} KB · ${esc(m.original)}</p></div><footer><button class="btn warn" id="dm" style="margin-right:auto">Delete</button><button class="btn pri" id="sm">Save</button></footer></div>`;
      document.body.append(ov);
      ov.addEventListener("click", async (ev) => {
        if (ev.target.dataset.x !== undefined || ev.target === ov) ov.remove();
        if (ev.target.id === "sm") { try { await api("PUT", "admin/media/" + m.id, { alt_text: $("#alt", ov).value }); toast("Saved"); m.alt_text = $("#alt", ov).value; ov.remove(); } catch (er) { fail(er); } }
        if (ev.target.id === "dm") {
          if (!confirmBox("Delete this image?")) return;
          try { await api("DELETE", "admin/media/" + m.id); toast("Deleted"); ov.remove(); render(); }
          catch (er) { if (er.status === 409) { if (confirmBox(er.message + "\n\nDelete anyway?")) { try { await api("DELETE", `admin/media/${m.id}?force=1`); ov.remove(); render(); } catch (e2) { fail(e2); } } } else fail(er); }
        }
      });
    });
  });
  return head("Image library", `${d.total} images`) + `<div class="drop mb" id="mdrop">Drop images here or <u>click to upload</u><input type="file" accept="image/*" multiple hidden></div><div class="media" id="mgrid">${d.items.map(figure).join("") || '<div class="empty card" style="grid-column:1/-1"><b>No images yet</b>Upload photos once, then reuse them in articles and the gallery.</div>'}</div>`;
}, "#/media");

/* ---------------------------------------------------------------- rich text editor */
function rte(html) {
  return `<div class="rte-bar" role="toolbar" aria-label="Formatting"><button type="button" data-c="h2">H2</button><button type="button" data-c="h3">H3</button><button type="button" data-c="p">Text</button><button type="button" data-c="bold"><b>B</b></button><button type="button" data-c="italic"><i>I</i></button><button type="button" data-c="ul">• List</button><button type="button" data-c="ol">1. List</button><button type="button" data-c="quote">“ Quote</button><button type="button" data-c="link">Link</button><button type="button" data-c="img">Image</button><button type="button" data-c="clear">Clear</button></div><div class="rte" id="rte" contenteditable="true" role="textbox" aria-multiline="true" aria-label="Body">${html || "<p></p>"}</div>`;
}
function bindRte() {
  const ed = $("#rte"); if (!ed) return;
  $(".rte-bar").addEventListener("mousedown", (e) => e.preventDefault());
  $(".rte-bar").addEventListener("click", async (e) => {
    const c = e.target.closest("button")?.dataset.c; if (!c) return; ed.focus();
    const x = document.execCommand.bind(document);
    if (c === "h2" || c === "h3" || c === "p") x("formatBlock", false, c); else if (c === "bold") x("bold"); else if (c === "italic") x("italic"); else if (c === "ul") x("insertUnorderedList"); else if (c === "ol") x("insertOrderedList"); else if (c === "quote") x("formatBlock", false, "blockquote");
    else if (c === "clear") x("removeFormat");
    else if (c === "link") { const u = prompt("Link address (https://...)"); if (u && /^(https?:\/\/|mailto:|\/)/i.test(u)) x("createLink", false, u); else if (u) toast("Links must start with https://", true); }
    else if (c === "img") { const u = await pickMedia(false); if (u) { ed.focus(); x("insertImage", false, u); } }
  });
  ed.addEventListener("paste", (e) => { e.preventDefault(); const t = (e.clipboardData || window.clipboardData).getData("text/plain"); document.execCommand("insertText", false, t); });
}
const bodyHtml = () => ($("#rte")?.innerHTML || "").replace(/<p><br><\/p>/g, "").trim();
function coverPicker() {
  const set = (u) => { $("#cover").value = u || ""; $("#cprev").style.backgroundImage = u ? `url('${u}')` : ""; $("#cprev").textContent = u ? "" : "No cover image"; };
  $("#cpick").onclick = async () => { const u = await pickMedia(false); if (u) set(u); }; $("#cclear").onclick = () => set("");
}
const coverCard = (url) => `<div class="card"><h3 class="mb">Cover image</h3><div class="thumb" id="cprev" style="${url ? `background-image:url('${esc(url)}')` : ""}">${url ? "" : "No cover image"}</div><input type="hidden" id="cover" name="cover_image" value="${esc(url || "")}"><div class="row mt"><button class="btn sm" id="cpick" type="button">Choose</button><button class="btn sm" id="cclear" type="button">Remove</button></div></div>`;

/* ---------------------------------------------------------------- articles (+ unseen curriculum) */
function listView(kind) {
  const unseen = kind === "unseen";
  return async () => {
    const d = await api("GET", "admin/articles" + (unseen ? "?series=unseen-curriculum" : ""));
    const base = unseen ? "unseen" : "articles";
    const rows = d.items.map((a) => `<tr class="click" data-go="#/${base}/${a.id}"><td style="width:70px">${a.cover_image ? `<img src="${esc(a.cover_image)}" alt="" style="width:56px;height:40px;object-fit:cover;border-radius:8px">` : ""}</td><td><b>${esc(a.title)}</b><div class="small muted">/articles/${esc(a.slug)}/</div></td>${unseen ? `<td><span class="chip violet">Part ${a.part_no ?? "-"}</span></td>` : `<td>${a.series ? '<span class="chip violet">Unseen Curriculum</span>' : `<span class="chip">${esc(ABILITIES[a.ability] || a.ability)}</span>`}</td>`}<td>${pubChip(a.status)}</td><td class="small muted">${a.views} views</td><td class="small muted nowrap">${fmtDate(a.updated_at)}</td></tr>`).join("");
    return head(unseen ? "The Unseen Curriculum" : "Articles", unseen ? "The series parts, in reading order. Each part is an article." : `${d.items.length} articles`, `<a class="btn pri" href="#/${base}/new">+ ${unseen ? "New part" : "New article"}</a>`) +
      `<div class="card flush">${d.items.length ? `<div class="tw"><table><thead><tr><th></th><th>Title</th><th>${unseen ? "Part" : "Topic"}</th><th>Status</th><th>Reads</th><th>Updated</th></tr></thead><tbody>${rows}</tbody></table></div>` : `<div class="empty"><b>Nothing here yet</b>Create the first one to get started.</div>`}</div>`;
  };
}
on(/^#\/articles$/, listView("articles"), "#/articles"); on(/^#\/unseen$/, listView("unseen"), "#/unseen");
const editRoute = (kind) => async (m) => {
  const unseen = kind === "unseen"; const id = m[1] === "new" ? null : +m[1];
  const a = id ? await api("GET", "admin/articles/" + id) : { title: "", excerpt: "", body_html: "", status: "draft", ability: "big-ideas", ages: "", tags: "", author: "Tripta Tarunesh", series: unseen ? "unseen-curriculum" : "", part_no: "", cover_image: "", reviewed: 1, published_at: "" };
  const ages = (a.ages || "").split(",");
  const back = `#/${unseen ? "unseen" : "articles"}`;
  after(() => {
    bindRte(); coverPicker();
    const save = (status, btn) => guard(btn, async () => {
      const f = Object.fromEntries(new FormData($("#af")));
      const inSeries = $("#inseries").checked;
      const payload = { ...f, status, body_html: bodyHtml(), ages: $$("input[name=age]:checked").map((c) => c.value).join(","), reviewed: $("#rev").checked ? 1 : 0, series: inSeries ? "unseen-curriculum" : "", part_no: inSeries ? f.part_no : "" };
      const r = id ? await api("PUT", "admin/articles/" + id, payload) : await api("POST", "admin/articles", payload);
      toast(status === "published" ? "Published. It is live on the website." : "Saved as draft"); if (!id) location.hash = `${back}/${r.id}`; else render();
    });
    $("#sdraft").onclick = (e) => save("draft", e.target); $("#spub").onclick = (e) => save("published", e.target);
    $("#del")?.addEventListener("click", async () => { if (confirmBox("Delete this article permanently?")) { try { await api("DELETE", "admin/articles/" + id); toast("Deleted"); location.hash = back; } catch (er) { fail(er); } } });
    $("#title").addEventListener("input", (e) => { if (!id && !$("#slug").dataset.touched) $("#slug").value = e.target.value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""); }); $("#slug").addEventListener("input", (e) => (e.target.dataset.touched = 1));
  });
  return head(id ? "Edit " + (unseen ? "part" : "article") : "New " + (unseen ? "part" : "article"), a.status === "published" ? "Live on the website" : "Draft: not visible to visitors", `<a class="btn" href="${back}">← Back</a>${id && a.status === "published" ? `<a class="btn" target="_blank" rel="noopener" href="/articles/${esc(a.slug)}/">View live ↗</a>` : ""}`) + `
  <form id="af" onsubmit="return false"><div class="split"><div class="grid"><div class="card"><label class="field"><span>Title</span><input type="text" id="title" name="title" maxlength="255" required value="${esc(a.title)}"></label><label class="field"><span>Short summary</span><textarea name="excerpt" maxlength="1000" rows="3">${esc(a.excerpt)}</textarea><small>Shown on cards and in search results.</small></label><span class="small" style="font-weight:700;display:block;margin-bottom:6px">Article</span>${rte(a.body_html)}</div>
  <div class="card"><h2 class="mb">Search engines</h2><label class="field"><span>SEO title</span><input type="text" name="seo_title" maxlength="255" value="${esc(a.seo_title || "")}"></label><label class="field"><span>SEO description</span><textarea name="seo_description" maxlength="400" rows="2">${esc(a.seo_description || "")}</textarea></label></div></div>
  <div class="grid stick"><div class="card"><div class="row mb"><button class="btn" id="sdraft" type="button">Save draft</button><button class="btn pri" id="spub" type="button">${a.status === "published" ? "Update" : "Publish"}</button></div>${id ? '<button class="btn warn sm" id="del" type="button">Delete</button>' : ""}</div>
  ${coverCard(a.cover_image)}
  <div class="card"><label class="field"><span>Address</span><input type="text" id="slug" name="slug" value="${esc(a.slug || "")}" placeholder="auto from title"></label><label class="field"><span>Topic</span><select name="ability">${Object.entries(ABILITIES).map(([k, v]) => `<option value="${k}" ${a.ability === k ? "selected" : ""}>${v}</option>`).join("")}</select></label>
  <label class="field"><span>Published on</span><input type="date" name="published_at" value="${esc(a.published_at || "")}"></label><label class="field"><span>Author</span><input type="text" name="author" value="${esc(a.author)}"></label><label class="field"><span>Tags (comma separated)</span><input type="text" name="tags" value="${esc(a.tags || "")}"></label>
  <label class="field row"><input type="checkbox" id="rev" ${+a.reviewed ? "checked" : ""}> <span style="margin:0">Approved by Tripta</span></label></div>
  <div class="card"><label class="field row"><input type="checkbox" id="inseries" ${a.series ? "checked" : ""}> <span style="margin:0">Part of the Unseen Curriculum</span></label><label class="field"><span>Part number</span><input type="number" name="part_no" min="1" value="${esc(a.part_no ?? "")}"></label></div>
  <div class="card"><h3 class="mb">Ages</h3>${AGES.map(([k, l]) => `<label class="row small mb"><input type="checkbox" name="age" value="${k}" ${ages.includes(k) ? "checked" : ""}> ${l}</label>`).join("")}</div></div></div></form>`;
};
on(/^#\/articles\/(new|\d+)$/, editRoute("articles"), "#/articles"); on(/^#\/unseen\/(new|\d+)$/, editRoute("unseen"), "#/unseen");

/* ---------------------------------------------------------------- gallery / events */
on(/^#\/gallery$/, async () => {
  const d = await api("GET", "admin/events");
  return head("Gallery & events", `${d.items.length} events`, `<a class="btn pri" href="#/gallery/new">+ New event</a>`) + (d.items.length ? `<div class="grid g3">${d.items.map((e) => `<a class="card" href="#/gallery/${e.id}" style="padding:0;overflow:hidden;color:inherit"><div class="thumb" style="border-radius:0;border:0;${e.cover_image ? `background-image:url('${esc(e.cover_image)}')` : ""}">${e.cover_image ? "" : "No cover"}</div><div style="padding:16px"><div class="row sp mb">${pubChip(e.status)}<span class="small muted">${e.photo_count} photos</span></div><b>${esc(e.title)}</b><div class="small muted">${esc([e.event_date && fmtDate(e.event_date), e.location].filter(Boolean).join(" · "))}</div></div></a>`).join("")}</div>` : '<div class="card empty"><b>No events yet</b>Add an event, then upload its photos.</div>');
}, "#/gallery");
on(/^#\/gallery\/(new|\d+)$/, async (m) => {
  const id = m[1] === "new" ? null : +m[1];
  const e = id ? await api("GET", "admin/events/" + id) : { title: "", event_date: "", location: "", summary: "", body_html: "", cover_image: "", status: "draft", photos: [] };
  const photos = e.photos.map((p) => ({ image: p.image, caption: p.caption || "" }));
  const draw = () => { $("#ph").innerHTML = photos.map((p, i) => `<div class="ph"><img src="${esc(p.image)}" alt=""><div><input type="text" data-i="${i}" placeholder="Caption" value="${esc(p.caption)}" maxlength="400"></div><div class="acts"><button type="button" class="btn sm" data-mv="${i}" data-d="-1" aria-label="Move earlier">←</button><button type="button" class="btn sm" data-mv="${i}" data-d="1" aria-label="Move later">→</button><button type="button" class="btn sm" data-cv="${i}">Cover</button><button type="button" class="btn sm warn" data-rm="${i}" aria-label="Remove photo">✕</button></div></div>`).join("") || '<p class="muted">No photos yet.</p>'; };
  after(() => {
    bindRte(); coverPicker(); draw();
    $("#padd").onclick = async () => { const us = await pickMedia(true); if (us?.length) { us.forEach((u) => photos.push({ image: u, caption: "" })); draw(); } };
    $("#ph").addEventListener("input", (ev) => { if (ev.target.dataset.i) photos[+ev.target.dataset.i].caption = ev.target.value; });
    $("#ph").addEventListener("click", (ev) => {
      const b = ev.target.closest("button"); if (!b) return;
      if (b.dataset.rm) photos.splice(+b.dataset.rm, 1);
      if (b.dataset.cv) { $("#cover").value = photos[+b.dataset.cv].image; $("#cprev").style.backgroundImage = `url('${photos[+b.dataset.cv].image}')`; $("#cprev").textContent = ""; toast("Cover set. Save to keep it."); }
      if (b.dataset.mv) { const i = +b.dataset.mv, j = i + +b.dataset.d; if (photos[j]) [photos[i], photos[j]] = [photos[j], photos[i]]; }
      draw();
    });
    const save = (status, btn) => guard(btn, async () => { const f = Object.fromEntries(new FormData($("#ef"))); const payload = { ...f, status, body_html: bodyHtml(), photos }; const r = id ? await api("PUT", "admin/events/" + id, payload) : await api("POST", "admin/events", payload); toast(status === "published" ? "Published" : "Saved as draft"); if (!id) location.hash = "#/gallery/" + r.id; else render(); });
    $("#sdraft").onclick = (ev) => save("draft", ev.target); $("#spub").onclick = (ev) => save("published", ev.target);
    $("#del")?.addEventListener("click", async () => { if (confirmBox("Delete this event? (The image files stay in the library.)")) { try { await api("DELETE", "admin/events/" + id); toast("Deleted"); location.hash = "#/gallery"; } catch (er) { fail(er); } } });
  });
  return head(id ? "Edit event" : "New event", e.status === "published" ? "Live on the gallery page" : "Draft", `<a class="btn" href="#/gallery">← Back</a>${id && e.status === "published" ? `<a class="btn" target="_blank" rel="noopener" href="/gallery/${esc(e.slug)}/">View live ↗</a>` : ""}`) + `
  <form id="ef" onsubmit="return false"><div class="split"><div class="grid"><div class="card"><label class="field"><span>Event name</span><input type="text" name="title" required maxlength="255" value="${esc(e.title)}"></label><div class="grid g2"><label class="field"><span>Date</span><input type="date" name="event_date" value="${esc(e.event_date || "")}"></label><label class="field"><span>Place</span><input type="text" name="location" value="${esc(e.location || "")}"></label></div><label class="field"><span>Short summary</span><textarea name="summary" rows="3">${esc(e.summary || "")}</textarea></label><span class="small" style="font-weight:700;display:block;margin-bottom:6px">Story (optional)</span>${rte(e.body_html)}</div>
  <div class="card"><div class="row sp mb"><h2>Photos</h2><button class="btn sm" id="padd" type="button">+ Add photos</button></div><p class="small muted mb">Only photos you have permission to publish. Check consent for any photo that shows children.</p><div class="photos" id="ph"></div></div></div>
  <div class="grid stick"><div class="card"><div class="row mb"><button class="btn" id="sdraft" type="button">Save draft</button><button class="btn pri" id="spub" type="button">${e.status === "published" ? "Update" : "Publish"}</button></div>${id ? '<button class="btn warn sm" id="del" type="button">Delete</button>' : ""}</div>
  ${coverCard(e.cover_image)}
  <div class="card"><label class="field"><span>Address</span><input type="text" name="slug" value="${esc(e.slug || "")}" placeholder="auto from name"></label></div></div></div></form>`;
}, "#/gallery");

/* ---------------------------------------------------------------- FAQ */
on(/^#\/faqs$/, async () => {
  const d = await api("GET", "admin/faqs"); const items = d.items;
  const draw = () => { $("#fl").innerHTML = items.map((f, i) => `<div class="card mb" data-id="${f.id}"><div class="row sp mb"><span>${+f.is_active ? '<span class="chip mint">Live</span>' : '<span class="chip">Hidden</span>'}</span><div class="row"><button class="btn sm" data-mv="${i}" data-d="-1" aria-label="Move up">↑</button><button class="btn sm" data-mv="${i}" data-d="1" aria-label="Move down">↓</button></div></div><label class="field"><span>Question</span><input type="text" data-k="question" value="${esc(f.question)}" maxlength="400"></label><label class="field"><span>Answer</span><textarea data-k="answer" rows="3">${esc(f.answer)}</textarea></label><div class="row sp"><label class="row small"><input type="checkbox" data-k="is_active" ${+f.is_active ? "checked" : ""}> Show on website</label><div class="row"><button class="btn sm pri" data-save="${i}">Save</button><button class="btn sm warn" data-del="${i}">Delete</button></div></div></div>`).join("") || '<div class="card empty"><b>No questions yet</b></div>'; };
  after(() => {
    draw(); const L = $("#fl");
    const sync = (e) => { const c = e.target.closest("[data-id]"); if (!c || !e.target.dataset.k) return; const f = items.find((x) => x.id == c.dataset.id); f[e.target.dataset.k] = e.target.type === "checkbox" ? (e.target.checked ? 1 : 0) : e.target.value; };
    L.addEventListener("input", sync); L.addEventListener("change", sync);
    L.addEventListener("click", async (e) => {
      const b = e.target.closest("button"); if (!b) return;
      if (b.dataset.save) { const f = items[+b.dataset.save]; await guard(b, async () => { await api("PUT", "admin/faqs/" + f.id, f); toast("Saved"); draw(); }); }
      if (b.dataset.del && confirmBox("Delete this question?")) { const f = items[+b.dataset.del]; await guard(b, async () => { await api("DELETE", "admin/faqs/" + f.id); items.splice(+b.dataset.del, 1); draw(); toast("Deleted"); }); }
      if (b.dataset.mv) { const i = +b.dataset.mv, j = i + +b.dataset.d; if (items[j]) { [items[i], items[j]] = [items[j], items[i]]; draw(); try { await api("POST", "admin/faqs/order", { ids: items.map((x) => x.id) }); } catch (er) { fail(er); } } }
    });
    $("#fadd").onclick = (e) => guard(e.target, async () => { await api("POST", "admin/faqs", { question: "New question", answer: "Answer", is_active: 0 }); toast("Added as hidden. Edit it and switch it on."); render(); });
  });
  return head("Questions (FAQ)", "Shown on the FAQ page, in this order.", `<button class="btn pri" id="fadd">+ Add question</button>`) + `<div id="fl"></div>`;
}, "#/faqs");

/* ---------------------------------------------------------------- team */
on(/^#\/team$/, async () => {
  if (state.user.role !== "owner") return head("Team", "") + '<div class="card empty"><b>Owner only</b>Ask the site owner to manage team accounts.</div>';
  const d = await api("GET", "admin/users");
  after(() => {
    $("#uf").addEventListener("submit", async (e) => { e.preventDefault(); await guard($("button", e.target), async () => { await api("POST", "admin/users", Object.fromEntries(new FormData(e.target))); toast("Account created"); render(); }); });
    $("#ut").addEventListener("click", async (e) => {
      const b = e.target.closest("button"); if (!b) return; const id = b.dataset.id;
      if (b.dataset.toggle) await guard(b, async () => { await api("PUT", "admin/users/" + id, { is_active: b.dataset.toggle === "off" ? 0 : 1 }); render(); });
      if (b.dataset.pw) { const p = prompt("New password (at least 10 characters)"); if (p) await guard(b, async () => { await api("PUT", "admin/users/" + id, { password: p }); toast("Password changed"); }); }
      if (b.dataset.del && confirmBox("Delete this account?")) await guard(b, async () => { await api("DELETE", "admin/users/" + id); render(); });
    });
  });
  return head("Team", "People who can sign in to this admin.") + `<div class="split"><div class="card flush"><div class="tw"><table id="ut"><thead><tr><th>Name</th><th>Role</th><th>Last sign-in</th><th></th></tr></thead><tbody>${d.items.map((u) => `<tr><td><b>${esc(u.name)}</b><div class="small muted">${esc(u.email)}</div></td><td><span class="chip ${u.role === "owner" ? "violet" : ""}">${u.role}</span> ${+u.is_active ? "" : '<span class="chip coral">Off</span>'}</td><td class="small muted">${u.last_login_at ? fmtTime(u.last_login_at) : "Never"}</td><td class="right nowrap">${u.id == state.user.id ? "" : `<button class="btn sm" data-id="${u.id}" data-toggle="${+u.is_active ? "off" : "on"}">${+u.is_active ? "Switch off" : "Switch on"}</button> <button class="btn sm" data-id="${u.id}" data-pw="1">Password</button> <button class="btn sm warn" data-id="${u.id}" data-del="1">Delete</button>`}</td></tr>`).join("")}</tbody></table></div></div>
  <form class="card" id="uf"><h2 class="mb">Add a person</h2><label class="field"><span>Name</span><input type="text" name="name" required></label><label class="field"><span>Email</span><input type="email" name="email" required></label><label class="field"><span>Password</span><input type="password" name="password" minlength="10" required autocomplete="new-password"><small>At least 10 characters. Share it privately.</small></label><label class="field"><span>Role</span><select name="role"><option value="editor">Editor: manage content and leads</option><option value="owner">Owner: also manage team</option></select></label><button class="btn pri">Create account</button></form></div>`;
}, "#/team");

/* ---------------------------------------------------------------- settings */
on(/^#\/settings$/, async () => {
  const s = await api("GET", "admin/settings");
  after(() => {
    $("#sf").addEventListener("submit", async (e) => { e.preventDefault(); await guard($("button", e.target), async () => { await api("PUT", "admin/settings", Object.fromEntries(new FormData(e.target))); toast("Settings saved"); }); });
    $("#pf").addEventListener("submit", async (e) => { e.preventDefault(); const f = Object.fromEntries(new FormData(e.target)); await guard($("button", e.target), async () => { await api("POST", "auth/password", { current: f.current, password: f.password }); e.target.reset(); toast("Password changed"); }); });
  });
  return head("Settings", "") + `<div class="grid g2"><form class="card" id="sf"><h2 class="mb">Website</h2><label class="field"><span>Email me when a lead arrives</span><input type="email" name="notify_email" value="${esc(s.notify_email || "")}" placeholder="you@example.com"><small>Leave empty to switch alerts off. You can always see leads here.</small></label><label class="field"><span>Phone shown to visitors</span><input type="text" name="contact_phone" value="${esc(s.contact_phone || "")}"></label><label class="field"><span>Announcement</span><input type="text" name="announcement" maxlength="400" value="${esc(s.announcement || "")}"><small>Short message shown at the top of the website (leave empty for none).</small></label><button class="btn pri">Save settings</button></form>
  <form class="card" id="pf"><h2 class="mb">Change my password</h2><label class="field"><span>Current password</span><input type="password" name="current" required autocomplete="current-password"></label><label class="field"><span>New password</span><input type="password" name="password" minlength="10" required autocomplete="new-password"><small>At least 10 characters.</small></label><button class="btn pri">Change password</button></form></div>`;
}, "#/settings");

/* ---------------------------------------------------------------- boot */
(async () => {
  state.user = undefined;
  try { const r = await api("GET", "auth/me", undefined, { quiet: true }); state.user = r.user; state.csrf = r.csrf || ""; if (r.user) await refreshCounts(); } catch { state.user = null; }
  render();
})();
})();

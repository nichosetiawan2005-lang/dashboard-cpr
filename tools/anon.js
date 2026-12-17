// ---------- Thesis version: KA names and other people are hidden ----------
// Every KA gets a code (KA-A, KA-B, ...) in the order of their username, the same way as in the thesis.
// Requesters become REQ-001, REQ-002, ... (in the order they are first shown), other approvers become "Approver", vendor names are hidden, and job titles use the general terms of the thesis.
let ANON_KEY = null, ANON_KA = new Map(), ANON_NEXT = 0;
let ANON_WORDS = new Map(), ANON_RE = null, ANON_SIG = "";
let ANON_REQ = new Map();
function anonCode(n) { return "KA-" + (n < 26 ? String.fromCharCode(65 + n) : String.fromCharCode(65 + Math.floor(n / 26) - 1) + String.fromCharCode(65 + (n % 26))); }
function anonAdd(name, code) {
  const low = String(name || "").trim().toLowerCase();
  if (!low || low === "–") return null;
  if (!ANON_KA.has(low)) ANON_KA.set(low, code || anonCode(ANON_NEXT++));
  return ANON_KA.get(low);
}
function anonRebuild() {
  ANON_KEY = META.kaList || [];
  ANON_KA = new Map(); ANON_NEXT = 0;
  const userOf = (k) => String((META.nameToUser || {})[String(k).toLowerCase()] || k).toLowerCase();
  const sorted = [...ANON_KEY].sort((a, b) => userOf(a).localeCompare(userOf(b)));
  for (const k of sorted) {
    const code = anonAdd(k);
    anonAdd(userOf(k), code);
    if (META.kaLabel && META.kaLabel[k]) anonAdd(META.kaLabel[k], code);
  }
  for (const [name, user] of Object.entries(META.nameToUser || {})) { const c = ANON_KA.get(String(user).toLowerCase()); if (c) anonAdd(name, c); }
  ANON_SIG = "";
}
function anonKa(u) {
  if (u === null || u === undefined || u === "") return "–";
  if (ANON_KEY !== (META.kaList || [])) anonRebuild();
  const low = String(u).trim().toLowerCase();
  if (ANON_KA.has(low)) return ANON_KA.get(low);
  let key = null;
  try { key = kaKeyOf(u); } catch { key = null; }
  if (key && ANON_KA.has(String(key).toLowerCase())) return anonAdd(low, ANON_KA.get(String(key).toLowerCase()));
  return anonAdd(low);
}
// a person in the approval steps: a KA keeps its code, everyone else is "Approver"
function anonPerson(u) {
  if (u === null || u === undefined || String(u).trim() === "") return u;
  const low = String(u).trim().toLowerCase();
  if (ANON_KEY !== (META.kaList || [])) anonRebuild();
  if (ANON_KA.has(low)) return ANON_KA.get(low);
  let key = null;
  try { key = kaKeyOf(u); } catch { key = null; }
  if (key && ANON_KA.has(String(key).toLowerCase())) return anonAdd(low, ANON_KA.get(String(key).toLowerCase()));
  return "Approver";
}
// a requester (the person who made the CPR) becomes REQ-001, REQ-002, ...
function anonReq(u) {
  if (u === null || u === undefined || String(u).trim() === "") return u;
  const low = String(u).trim().toLowerCase();
  if (!ANON_REQ.has(low)) { ANON_REQ.set(low, "REQ-" + String(ANON_REQ.size + 1).padStart(3, "0")); ANON_SIG = ""; }
  return ANON_REQ.get(low);
}
// job titles -> general terms (longest phrases first)
const ANON_ROLES = [
  ["Purchasing Head HO / Purchasing Director", "HO Procurement Leadership"],
  ["Purchasing Head HO or Purchasing Director", "HO Procurement Leadership"],
  ["Purchasing Head HO / Director", "HO Procurement Leadership"],
  ["PH HO / Director", "HO Procurement Leadership"],
  ["PH HO / Dir.", "HO Leadership"],
  ["PH / Dir.", "HO Leadership"],
  ["Purchasing Head HO", "HO Procurement Leadership"],
  ["Purchasing Director", "HO Procurement Leadership"],
  ["Accounting Unit", "Unit Verification Team"],
  ["Accounting HO", "Unit Verification Team"],
  ["Accounting Staff", "Unit Verification Team"],
  ["Purchasing Head HU", "Unit Verification Team"],
  ["Division Head", "Unit & Budget Approval Officials"],
  ["Group Head", "Unit & Budget Approval Officials"],
  ["Budget Controller", "Unit & Budget Approval Officials"],
  ["Managing Director", "Unit & Budget Approval Officials"],
  ["FC Archetype", "Advanced-Level Approval Officials"],
  ["CEO Archetype", "Advanced-Level Approval Officials"],
  ["FC Unit", "Unit & Budget Approval Officials"],
  ["FC HO", "Unit & Budget Approval Officials"],
  ["CEO Unit", "Unit & Budget Approval Officials"],
  ["PurchDir", "HO Procurement Leadership"]
];
const anonEsc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
// the list of words to replace on the page; rebuilt when the data changes
function anonDict() {
  if (ANON_KEY !== (META.kaList || [])) anonRebuild();
  let users = [];
  try { users = HIST_USER_STEPS ? Object.keys(HIST_USER_STEPS) : []; } catch { users = []; }   // not ready yet while the page starts
  const sig = ANON_KA.size + "|" + ANON_REQ.size + "|" + users.length + "|" + (RECS ? RECS.length : 0);
  if (sig === ANON_SIG && ANON_RE) return;
  ANON_SIG = sig;
  ANON_WORDS = new Map();
  for (const [name, code] of ANON_KA) if (name.length >= 3 && !/^ka-[a-z]{1,2}$/.test(name)) ANON_WORDS.set(name, code);
  for (const [name, code] of ANON_REQ) if (name.length >= 3 && !ANON_WORDS.has(name)) ANON_WORDS.set(name, code);
  for (const u of users) { const low = u.toLowerCase(); if (low.length >= 3 && !ANON_WORDS.has(low)) ANON_WORDS.set(low, anonPerson(u)); }
  for (const r of RECS || []) { const v = String(r.vendorName || "").trim(); if (v.length >= 4 && v !== "(kosong)") ANON_WORDS.set(v.toLowerCase(), "(vendor hidden)"); }
  for (const [from, to] of ANON_ROLES) ANON_WORDS.set(from.toLowerCase(), to);
  const words = [...ANON_WORDS.keys()].sort((a, b) => b.length - a.length).map(anonEsc);
  ANON_RE = words.length ? new RegExp("(?<![\\w.@])(" + words.join("|") + ")(?![\\w@])", "gi") : null;
}
function anonText(t) {
  if (!t || typeof t !== "string") return t;
  anonDict();
  if (!ANON_RE) return t;
  ANON_RE.lastIndex = 0;
  return ANON_RE.test(t) ? (ANON_RE.lastIndex = 0, t.replace(ANON_RE, (m) => ANON_WORDS.get(m.toLowerCase()) || m)) : t;
}
function anonNode(root) {
  if (root.nodeType === 3) { const v = anonText(root.nodeValue); if (v !== root.nodeValue) root.nodeValue = v; return; }
  if (root.nodeType !== 1 || root.tagName === "SCRIPT" || root.tagName === "STYLE") return;
  for (const a of ["title", "aria-label", "placeholder"]) if (root.hasAttribute && root.hasAttribute(a)) { const v = anonText(root.getAttribute(a)); if (v !== root.getAttribute(a)) root.setAttribute(a, v); }
  const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
  let n = w.nextNode();
  while (n) {
    if (n.nodeType === 3) { const v = anonText(n.nodeValue); if (v !== n.nodeValue) n.nodeValue = v; }
    else for (const a of ["title", "aria-label"]) if (n.hasAttribute(a)) { const v = anonText(n.getAttribute(a)); if (v !== n.getAttribute(a)) n.setAttribute(a, v); }
    n = w.nextNode();
  }
}
// watch the page: every new or changed text is checked before the browser paints it
new MutationObserver((list) => {
  for (const m of list) {
    if (m.type === "characterData") anonNode(m.target);
    else if (m.type === "attributes") anonNode(m.target);
    else for (const n of m.addedNodes) anonNode(n);
  }
}).observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ["title", "aria-label"] });
anonNode(document.body);
// copied rows and downloaded files are hidden the same way
if (navigator.clipboard && navigator.clipboard.writeText) { const realCopy = navigator.clipboard.writeText.bind(navigator.clipboard); navigator.clipboard.writeText = (t) => realCopy(anonText(String(t))); }
if (window.XLSX && XLSX.utils && XLSX.utils.aoa_to_sheet) { const realAoa = XLSX.utils.aoa_to_sheet; XLSX.utils.aoa_to_sheet = (aoa, o) => realAoa(aoa.map((row) => row.map((v) => (typeof v === "string" ? anonText(v) : v))), o); }

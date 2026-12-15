/* Hyper CRM – demo app (vanilla JS, no build). State persists in localStorage. */
(function () {
'use strict';
const D = window.CRM_DATA;
const KEY = 'hypercrm-demo-v2';
let S = null;                       // persisted state
const UI = {                        // transient UI state
  caseView: 'open', caseQ: '', fStatus: '', fOrigin: '', fLevel: '', fStore: '', fAgent: '',
  selected: new Set(), rightTab: 'detail', mode: {}, drafts: {}, pendingAtt: {}, tlFilter: 'all',
  inboxOrigin: 'all', inboxSel: null, reportRange: '7', reportStore: '', reportOrigin: '',
  settingsTab: 'sla', kbSel: null, kbQ: '', custQ: '', drawer: false
};

/* =========================================================== utils */
const $ = (s, r = document) => r.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const now = () => Date.now() + (S ? S.timeOffset : 0);
const pad = n => String(n).padStart(2, '0');
const fmtT = ts => { if (!ts) return '—'; const d = new Date(ts); return `${pad(d.getDate())}/${pad(d.getMonth() + 1)} ${pad(d.getHours())}:${pad(d.getMinutes())}`; };
const fmtHM = ts => { const d = new Date(ts); return `${pad(d.getHours())}:${pad(d.getMinutes())}`; };
const fmtMoney = n => Number(n).toLocaleString('vi-VN') + 'đ';
const fmtDur = m => { m = Math.round(Math.abs(m)); if (m < 60) return m + 'p'; const h = Math.floor(m / 60), mm = m % 60; if (h < 24) return h + 'h' + (mm ? pad(mm) : ''); const d = Math.floor(h / 24); return d + 'n' + (h % 24 ? (h % 24) + 'h' : ''); };
const rel = ts => { const m = (now() - ts) / 60000; if (m < 1) return 'vừa xong'; if (m < 60) return Math.floor(m) + ' phút trước'; if (m < 1440) return Math.floor(m / 60) + ' giờ trước'; return Math.floor(m / 1440) + ' ngày trước'; };
const uid = p => p + Math.random().toString(36).slice(2, 9);
const user = id => S.users.find(u => u.id === id);
const store = id => S.stores.find(s => s.id === id) || { name: '—', bu: '—' };
const cust = id => S.customers.find(c => c.id === id);
const getCase = id => S.cases.find(c => c.id === Number(id));
const me = () => user(S.me);
const role = () => me().role;
const initials = n => n.split(' ').filter(Boolean).slice(-2).map(w => w[0]).join('').toUpperCase();
const avatar = (u, sz = 26) => u ? `<span class="avatar" style="background:${u.color};width:${sz}px;height:${sz}px;font-size:${sz * .4}px" title="${esc(u.name)}">${initials(u.name)}</span>` : `<span class="avatar" style="background:#cbd2dc;width:${sz}px;height:${sz}px">?</span>`;
const OPEN_ST = ['New', 'Open', 'Pending', 'On Hold'];
const isOpen = c => OPEN_ST.includes(c.status);
const isActive = c => !['Closed', 'Merged'].includes(c.status);

const ICONS = {
  grid: '<rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/>',
  inbox: '<path d="M22 12h-6l-2 3h-4l-2-3H2"/><path d="M5.45 5.11L2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"/>',
  list: '<line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><line x1="3" y1="6" x2="3.01" y2="6"/><line x1="3" y1="12" x2="3.01" y2="12"/><line x1="3" y1="18" x2="3.01" y2="18"/>',
  users: '<path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
  check: '<path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/>',
  chart: '<line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/>',
  book: '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/>',
  file: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>',
  bell: '<path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/>',
  search: '<circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>',
  zap: '<polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>',
  phone: '<path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.34 1.85.57 2.81.7A2 2 0 0 1 22 16.92z"/>',
  plus: '<line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>',
  send: '<line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/>',
  clip: '<path d="M21.44 11.05l-9.19 9.19a6 6 0 0 1-8.49-8.49l9.19-9.19a4 4 0 0 1 5.66 5.66l-9.2 9.19a2 2 0 0 1-2.83-2.83l8.49-8.48"/>',
  store: '<path d="M3 9l1-5h16l1 5"/><path d="M4 9v11h16V9"/><path d="M9 20v-6h6v6"/>',
  alert: '<path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/>',
  merge: '<circle cx="18" cy="18" r="3"/><circle cx="6" cy="6" r="3"/><path d="M6 21V9a9 9 0 0 0 9 9"/>',
  download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/>',
  clock: '<circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>',
  x: '<line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>',
  back: '<line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/>',
  fast: '<polygon points="13 19 22 12 13 5 13 19"/><polygon points="2 19 11 12 2 5 2 19"/>',
  shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>',
  star: '<polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>',
  link: '<path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>'
};
const ic = n => `<svg class="ic" viewBox="0 0 24 24">${ICONS[n] || ''}</svg>`;

/* ================================================= business hours */
const wAt = (ts, h) => { const x = new Date(ts); x.setHours(h, 0, 0, 0); return x.getTime(); };
const nextStart = ts => { const x = new Date(ts); x.setDate(x.getDate() + 1); x.setHours(S.sla.start, 0, 0, 0); return x.getTime(); };
const prevEnd = ts => { const x = new Date(ts); x.setDate(x.getDate() - 1); x.setHours(S.sla.end, 0, 0, 0); return x.getTime(); };
function addBiz(ts, mins) {
  if (!S.sla.biz) return ts + mins * 60000;
  let t = ts, rem = mins * 60000;
  for (let i = 0; i < 500; i++) {
    const s = wAt(t, S.sla.start), e = wAt(t, S.sla.end);
    if (t < s) t = s;
    if (t >= e) { t = nextStart(t); continue; }
    if (rem <= e - t) return t + rem;
    rem -= e - t; t = nextStart(t);
  }
  return t;
}
function subBiz(ts, mins) {
  if (!S.sla.biz) return ts - mins * 60000;
  let t = ts, rem = mins * 60000;
  for (let i = 0; i < 500; i++) {
    const s = wAt(t, S.sla.start), e = wAt(t, S.sla.end);
    if (t > e) t = e;
    if (t <= s) { t = prevEnd(t); continue; }
    if (rem <= t - s) return t - rem;
    rem -= t - s; t = prevEnd(t);
  }
  return t;
}
function bizBetween(a, b) {
  if (b <= a) return 0;
  if (!S.sla.biz) return (b - a) / 60000;
  let t = a, total = 0;
  for (let i = 0; i < 500; i++) {
    const s = wAt(t, S.sla.start), e = wAt(t, S.sla.end);
    if (t < s) t = s;
    if (t >= b) break;
    if (t >= e) { t = nextStart(t); continue; }
    if (b <= e) { total += b - t; break; }
    total += e - t; t = nextStart(t);
  }
  return total / 60000;
}
const inWorkHours = ts => { if (!S.sla.biz) return true; const h = new Date(ts).getHours(); return h >= S.sla.start && h < S.sla.end; };

/* ============================================================ SLA */
const slaMinutes = c => (S.sla.levels[c.level] || 240) + (c.slaExtend || 0);
function slaInfo(c) {
  const total = slaMinutes(c);
  const end = c.times.solved || (c.status === 'Merged' ? c.times.closed : null);
  const elapsed = bizBetween(c.createdAt, end || now());
  const pct = elapsed / total;
  const due = addBiz(c.createdAt, total);
  if (end) return { pct, due, elapsed, total, state: 'done', label: pct <= 1 ? 'Đạt SLA' : 'Trễ SLA', met: pct <= 1 };
  let state = 'ok';
  if (pct >= 1) state = 'br'; else if (pct >= .75) state = 'r3'; else if (pct >= .5) state = 'r2'; else if (pct >= .25) state = 'r1';
  const remain = total - elapsed;
  return { pct, due, elapsed, total, state, remain, label: remain >= 0 ? 'còn ' + fmtDur(remain) : 'trễ ' + fmtDur(-remain), paused: !inWorkHours(now()) };
}
function slaCell(c) {
  if (c.status === 'Merged') return '<span class="muted small">—</span>';
  const i = slaInfo(c);
  const w = Math.min(100, Math.round(i.pct * 100));
  const lvl = `L${c.level} · ${fmtDur(i.total)}`;
  return `<div class="sla ${i.state}${i.paused ? ' paused' : ''}" data-sla="${c.id}" title="Hạn: ${fmtT(i.due)}${i.paused ? ' · ngoài giờ làm việc: tạm dừng' : ''}"><div class="t"><span>${i.label}</span><span class="muted" style="font-weight:600">${lvl}</span></div><div class="bar"><i style="width:${w}%"></i></div></div>`;
}

/* ===================================================== state / seed */
function blankState() {
  return {
    version: 1, timeOffset: 0, me: 'u1', seq: 1005001,
    sla: { biz: true, start: 8, end: 21, levels: { 1: 60, 2: 240, 3: 1440 }, reminders: [25, 50, 75, 100], dupHours: 24, assignMode: 'least' },
    users: JSON.parse(JSON.stringify(D.USERS)), stores: D.STORES, customers: JSON.parse(JSON.stringify(D.CUSTOMERS)),
    orders: D.ORDERS, templates: JSON.parse(JSON.stringify(D.TEMPLATES)), kb: JSON.parse(JSON.stringify(D.KB)),
    rules: JSON.parse(JSON.stringify(D.RULES)), integrations: JSON.parse(JSON.stringify(D.INTEGRATIONS)),
    types: JSON.parse(JSON.stringify(D.TYPES)), cases: [], notifs: [], rr: 0
  };
}
function buildSeed() {
  S = blankState();
  const t0 = Date.now();
  D.SEEDS.forEach((sd, idx) => {
    let created;
    if (sd.days !== undefined) {
      const d = new Date(t0 - sd.days * 86400000); d.setHours(9, 0, 0, 0);
      created = d.getTime() + ((idx * 47) % 540) * 60000;
      if (created > t0) created = t0 - 3 * 3600000;
    } else created = subBiz(t0, sd.ago);
    const c = newCaseObj({
      customerId: sd.cust, origin: sd.origin, oa: sd.oa, store: sd.store, channel: sd.ch, type: sd.type, level: sd.level, group: sd.group,
      subject: sd.subject, assignee: sd.agent, createdAt: created, orderNo: sd.order, item: sd.item
    });
    const cu = cust(sd.cust), ag = user(sd.agent);
    sys(c, `Case tự động tạo từ ${sd.origin}${sd.oa ? ' (OA ' + sd.oa + ')' : ''} qua Integration Hub`, created);
    let t = created;
    sd.msgs.forEach((m, i) => {
      t = created + i * 4 * 60000 + (i ? 60000 : 0);
      const dir = m[0];
      c.messages.push({ id: uid('m'), dir, text: m[1], at: t, author: dir === 'in' ? cu.name : (ag ? ag.name : 'Agent'), att: m[2] ? [m[2]] : [] });
      if (m[2]) c.attachments.push({ name: m[2], at: t, by: dir === 'in' ? cu.name : (ag ? ag.name : '') });
      if (i === 0) {
        sys(c, `Nhận diện khách hàng: ${cu.name} · ${cu.phone} (IDM)`, t + 1000);
        sys(c, `Auto phân loại → ${c.type.filter(Boolean).join(' › ')} · Level ${c.level} · ${c.group}`, t + 2000);
        if (ag) sys(c, `Auto phân công cho ${ag.name}`, t + 3000);
        if (!['Hotline', 'Google Review', 'Outbound'].includes(sd.origin)) c.messages.push({ id: uid('m'), dir: 'out', auto: true, text: fillTpl(S.templates[0].body, c), at: t + 4000, author: 'Hệ thống (auto-reply)' });
      }
      if (dir === 'out' && !c.firstResponseAt) c.firstResponseAt = t;
    });
    c.description = sd.msgs[0][1];
    log(c, 'Tạo case', `Origin ${sd.origin}`, 'Hệ thống', created);
    if (sd.status !== 'New') c.times.opened = created + 2 * 60000;
    if (sd.storeTask) {
      const st = sd.storeTask, sent = created + 15 * 60000;
      c.storeTask = { store: sd.store, status: st.status, sentAt: sent, note: st.note, by: sd.agent };
      sys(c, `Đã chuyển cửa hàng ${store(sd.store).name} xác minh (Level 2) – thay Telegram`, sent);
      const su = S.users.find(u => u.role === 'store' && u.store === sd.store);
      if (st.status !== 'Sent') {
        c.storeTask.ackAt = sent + 10 * 60000; c.storeTask.nextUpdate = sent + (st.nextUpd || 60) * 60000;
        c.messages.push({ id: uid('m'), dir: 'store', text: `Đã nhận task. Sẽ phản hồi trước ${fmtHM(c.storeTask.nextUpdate)}.`, at: c.storeTask.ackAt, author: (su ? su.name : 'Store CS') + ' · ' + store(sd.store).name });
      }
      if (st.status === 'Responded') {
        Object.assign(c.storeTask, { cause: st.cause, action: st.action, proposal: st.proposal, respondedAt: sent + 70 * 60000 });
        c.messages.push({ id: uid('m'), dir: 'store', text: `KẾT QUẢ XÁC MINH\n• Nguyên nhân: ${st.cause}\n• Hành động khắc phục: ${st.action}\n• Đề xuất: ${st.proposal}`, at: c.storeTask.respondedAt, author: (su ? su.name : 'Store CS') + ' · ' + store(sd.store).name });
      }
      if (sd.status === 'Pending') c.times.pending = sent;
    }
    if (sd.esc) {
      const m = D.ESC_MATRIX[sd.esc.type];
      c.escalation = { type: sd.esc.type, lead: m.lead, support: m.support, at: created + 5 * 60000, by: sd.agent, confirmed: sd.esc.confirmed };
      sys(c, `⚠ Escalate Level 3 (${m.label}) – đã thông báo Head of Brand & Communication`, c.escalation.at);
      if (sd.esc.confirmed) {
        c.escalation.confirmedAt = created + 40 * 60000; c.escalation.team = ['QHS', 'Commercial', 'Legal']; c.escalation.next = 'Thu hồi lô sản phẩm, liên hệ khách hỏi thăm sức khỏe, lấy mẫu kiểm nghiệm.';
        sys(c, `Head of Brand & Comm xác nhận response team · Lead: ${m.lead}`, c.escalation.confirmedAt);
      }
    }
    if (sd.csatIVR) c.csat = { score: sd.csatIVR, via: 'IVR Xorcom', at: created + 8 * 60000 };
    if (['Solved', 'Closed'].includes(sd.status)) {
      const solved = addBiz(created, sd.solvedAfter);
      c.times.solved = solved;
      if (!c.firstResponseAt) c.firstResponseAt = created + Math.min(sd.solvedAfter, 15) * 60000;
      sys(c, 'Trạng thái → Solved. Đã tự động gửi khảo sát CSAT qua ' + (D.ORIGINS[sd.origin] || {}).replyVia, solved);
      c.csatSentAt = solved + 1000;
      if (sd.csat) c.csat = { score: sd.csat, via: sd.origin === 'Hotline' ? 'IVR Xorcom' : 'Khảo sát ' + sd.origin, at: solved + 30 * 60000 };
      if (sd.status === 'Closed') {
        const closed = solved + 45 * 60000;
        c.times.closed = closed;
        c.closure = { status: 'Approved', requestedAt: solved + 35 * 60000, by: sd.agent, approverRole: c.level === 3 ? 'president' : 'manager', approvedBy: 'u6', at: closed, checklist: [1, 1, 1, 1], evidence: 'Khách xác nhận qua ' + sd.origin };
        sys(c, 'Case Closed – CS-CX Manager phê duyệt', closed);
      }
      if (sd.closureReq) {
        c.closure = { status: 'Pending', requestedAt: solved + 20 * 60000, by: sd.agent, approverRole: 'manager', checklist: [1, 1, 1, 1], evidence: 'Khách đồng ý qua email' };
        sys(c, 'Đã gửi yêu cầu duyệt đóng case tới CS-CX Manager', c.closure.requestedAt);
      }
    }
    c.status = sd.status;
    c.updatedAt = Math.max(...c.messages.map(m => m.at), created);
    // already-passed SLA reminders are treated as sent
    if (isOpen(c)) { const p = slaInfo(c).pct * 100; c.reminders = S.sla.reminders.filter(r => p >= r); }
    S.cases.push(c);
  });
  S.cases.forEach(c => { if (isOpen(c)) c.dup = findDuplicates(c).map(x => x.id); });
  // seed notifications
  const br = S.cases.find(c => c.subject.startsWith('Thu ngân'));
  if (br) pushNotif(`⏰ URGENT: Case #${br.id} đã quá hạn SLA (Level 2 · 4h)`, br.id, ['u3', 'manager'], true);
  const l3 = S.cases.find(c => c.escalation && !c.escalation.confirmed);
  if (l3) pushNotif(`⚠ Case L3 #${l3.id} (truyền thông) chờ xác nhận response team`, l3.id, ['head', 'manager'], true);
  const ap = S.cases.find(c => c.closure && c.closure.status === 'Pending');
  if (ap) pushNotif(`Yêu cầu duyệt đóng case #${ap.id}`, ap.id, ['manager'], true);
  S.notifs.forEach(n => n.at = t0 - 5 * 60000);
  save();
}
function load() {
  try { const raw = localStorage.getItem(KEY); if (raw) { S = JSON.parse(raw); if (S.version === 1) return; } } catch (e) { /* ignore */ }
  buildSeed();
}
function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { console.warn(e); } }

/* ===================================================== case helpers */
function newCaseObj(o) {
  const st = store(o.store);
  return {
    id: S.seq++, customerId: o.customerId, origin: o.origin, oa: o.oa || null, store: o.store, bu: st.bu, channel: o.channel || 'Offline',
    type: o.type || ['', '', '', ''], level: o.level || 1, group: o.group || 'Normal', status: o.status || 'New', assignee: o.assignee || null,
    subject: o.subject || '', description: o.description || '', createdAt: o.createdAt || now(), updatedAt: o.createdAt || now(),
    times: { opened: null, onHold: null, pending: null, solved: null, closed: null },
    messages: [], log: [], attachments: [], orderNo: o.orderNo || '', item: o.item || { name: '', barcode: '', code: '' },
    storeTask: null, escalation: null, closure: null, csat: null, csatSentAt: null, appeal: null, reminders: [], dup: [], slaExtend: 0, firstResponseAt: null, call: null
  };
}
function sys(c, text, at) { c.messages.push({ id: uid('m'), dir: 'sys', text, at: at || now() }); c.updatedAt = at || now(); }
function log(c, action, detail, by, at) { c.log.push({ at: at || now(), by: by || me().name, action, detail: detail || '' }); }
function fillTpl(body, c) {
  const cu = cust(c.customerId) || { name: 'Quý khách' };
  const due = slaInfo(c).due;
  return body.replace(/{{ten_khach}}/g, cu.name).replace(/{{ma_case}}/g, c.id).replace(/{{cua_hang}}/g, store(c.store).name)
    .replace(/{{han_xu_ly}}/g, fmtT(due)).replace(/{{phuong_an}}/g, c.storeTask && c.storeTask.proposal ? c.storeTask.proposal : '[phương án xử lý]');
}
function pushNotif(text, caseId, to, silent) {
  const n = { id: uid('n'), at: now(), text, caseId, to, read: [] };
  S.notifs.unshift(n);
  if (S.notifs.length > 120) S.notifs.length = 120;
  if (!silent && forMe(n)) toast(text, 'warn');
  return n;
}
const forMe = n => n.to.includes(S.me) || n.to.includes(role());
const typeStr = c => c.type.filter(Boolean).join(' › ') || '<span class="muted">Chưa phân loại</span>';

function classify(text) {
  const t = (text || '').toLowerCase();
  for (const r of S.rules) {
    if (!r.active) continue;
    const hit = r.kw.find(k => t.includes(k.toLowerCase()));
    if (hit) return { rule: r, hit, type: r.type.slice(), level: r.level, group: r.group, esc: r.esc };
  }
  return { rule: null, type: ['', '', '', ''], level: 1, group: 'Normal' };
}
function agentLoad(uid_) { return S.cases.filter(c => c.assignee === uid_ && isOpen(c)).length; }
function autoAssign() {
  const agents = S.users.filter(u => u.role === 'agent' && u.online);
  if (!agents.length) return null;
  if (S.sla.assignMode === 'rr') { S.rr = (S.rr + 1) % agents.length; return agents[S.rr].id; }
  return agents.slice().sort((a, b) => agentLoad(a.id) - agentLoad(b.id))[0].id;
}
function findDuplicates(c) {
  return S.cases.filter(x => x.id !== c.id && isOpen(x) && x.customerId === c.customerId && Math.abs(x.createdAt - c.createdAt) < S.sla.dupHours * 3600000);
}
function detectBrandStore(text, origin, oa, fallback) {
  if (fallback) return fallback;
  const t = text.toLowerCase();
  const st = S.stores.find(s => t.includes(s.name.toLowerCase()));
  if (st) return st.id;
  if (oa === 'Tops' || t.includes('tops')) return 's6';
  if (origin === 'GO! App') return 's10';
  return 's1';
}

/* Inbound pipeline: identify → (append | create) → classify → dedupe → assign → auto-ack → notify */
function inbound({ custId, newCust, origin, oa, text, att, storeId, silent }) {
  let cu = custId ? cust(custId) : null;
  if (!cu) {
    const n = newCust || {};
    cu = { id: uid('c'), name: n.name || 'Khách mới', phone: n.phone || ('09' + Math.floor(10000000 + Math.random() * 89999999)).replace(/(\d{4})(\d{3})(\d{3})/, '$1 $2 $3'), email: n.email || '', segment: 'B2C', the1: 'Member', city: '—', isNew: true };
    S.customers.push(cu);
  }
  const existing = S.cases.find(c => c.customerId === cu.id && c.origin === origin && isActive(c) && now() - c.updatedAt < 24 * 3600000 && origin !== 'Hotline');
  if (existing) {
    existing.messages.push({ id: uid('m'), dir: 'in', text, at: now(), author: cu.name, att: att ? [att] : [] });
    if (att) existing.attachments.push({ name: att, at: now(), by: cu.name });
    existing.updatedAt = now(); existing.unread = true;
    if (existing.status === 'Solved') { existing.status = 'Open'; existing.times.solved = null; sys(existing, 'Khách phản hồi sau khi Solved → tự động mở lại case'); }
    pushNotif(`💬 ${cu.name} nhắn thêm vào case #${existing.id}`, existing.id, [existing.assignee || 'manager']);
    save(); return { c: existing, appended: true };
  }
  const cls = classify(text);
  const stId = detectBrandStore(text, origin, oa, storeId);
  const c = newCaseObj({ customerId: cu.id, origin, oa, store: stId, channel: origin === 'GO! App' || origin === 'TikTok' ? 'Online' : 'Offline', type: cls.type, level: cls.level, group: cls.group, subject: text.split(/[.!?\n]/)[0].slice(0, 80) });
  c.description = text; c.unread = true;
  sys(c, `Case tự động tạo từ ${origin}${oa ? ' (OA ' + oa + ')' : ''} qua Integration Hub`);
  c.messages.push({ id: uid('m'), dir: 'in', text, at: now(), author: cu.name, att: att ? [att] : [] });
  if (att) c.attachments.push({ name: att, at: now(), by: cu.name });
  sys(c, cu.isNew ? `Không tìm thấy trong IDM → tạo hồ sơ khách mới ${cu.phone}` : `Nhận diện khách hàng: ${cu.name} · ${cu.phone} (IDM)`);
  if (cls.rule) sys(c, `Auto phân loại theo rule "${cls.rule.name}" (từ khoá "${cls.hit}") → ${cls.type.filter(Boolean).join(' › ')} · Level ${cls.level} · ${cls.group}`);
  else sys(c, 'Không khớp rule phân loại → chờ agent phân loại thủ công');
  const dups = findDuplicates(c);
  if (dups.length) { c.dup = dups.map(x => x.id); dups.forEach(x => { if (!x.dup.includes(c.id)) x.dup.push(c.id); }); sys(c, `⚠ Cảnh báo trùng: khách đang có case mở #${dups.map(x => x.id).join(', #')}`); }
  const a = autoAssign();
  c.assignee = a;
  sys(c, a ? `Auto phân công cho ${user(a).name} (${S.sla.assignMode === 'rr' ? 'round-robin' : 'ít case nhất'})` : 'Không có agent online → vào hàng đợi chưa phân công');
  if (!['Hotline', 'Google Review'].includes(origin)) {
    const tpl = inWorkHours(now()) ? S.templates[0] : S.templates[1];
    c.messages.push({ id: uid('m'), dir: 'out', auto: true, text: fillTpl(tpl.body, c), at: now() + 1000, author: 'Hệ thống (auto-reply)' });
  }
  log(c, 'Tạo case', `Origin ${origin}, auto-classify: ${cls.rule ? cls.rule.name : 'không khớp'}`, 'Hệ thống');
  S.cases.push(c);
  pushNotif(`📥 Case mới #${c.id} (${origin}) giao cho ${a ? user(a).name : 'hàng đợi'}`, c.id, [a || 'manager'], silent);
  if (cls.level === 3) pushNotif(`⚠ Case #${c.id} có dấu hiệu Level 3 (${cls.rule.name}) – cần escalate ngay`, c.id, ['manager', a || 'manager'], silent);
  save();
  return { c, appended: false };
}

function setStatus(c, st, opts = {}) {
  const old = c.status;
  if (old === st) return true;
  if (st === 'Closed') { toast('Không đóng trực tiếp: cần gửi yêu cầu duyệt đóng (SOP Step 14).', 'err'); return false; }
  if (st === 'Solved') {
    if (c.type[1] === 'Product quality' && !(c.item && c.item.code)) { toast('Khiếu nại chất lượng sản phẩm: Item code là bắt buộc trước khi Solved (SOP Step 3).', 'err'); return false; }
    if (c.storeTask && c.storeTask.status !== 'Responded') { toast('Cửa hàng chưa gửi kết quả xác minh – chưa thể Solved.', 'err'); return false; }
    if (c.escalation && !c.escalation.confirmed) { toast('Case L3 chưa có response team xác nhận – chưa thể Solved.', 'err'); return false; }
  }
  c.status = st;
  const key = { 'Open': 'opened', 'On Hold': 'onHold', 'Pending': 'pending', 'Solved': 'solved' }[st];
  if (key && (!c.times[key] || st !== 'Open')) c.times[key] = now();
  if (st === 'Open' && old === 'Solved') c.times.solved = null;
  log(c, 'Đổi trạng thái', `${old} → ${st}`);
  sys(c, `Trạng thái: ${old} → ${st} (${me().name})`);
  if (st === 'Solved') {
    const via = (D.ORIGINS[c.origin] || {}).replyVia || 'Email';
    if (c.origin === 'Hotline') sys(c, 'Đã gửi SMS khảo sát CSAT (khách liên hệ qua hotline)');
    else { c.messages.push({ id: uid('m'), dir: 'out', auto: true, text: fillTpl(S.templates[7].body, c), at: now() + 500, author: 'Hệ thống (auto-survey)' }); }
    c.csatSentAt = now();
    if (['Email', 'GO! App'].includes(c.origin)) sys(c, '📧 Auto email: thông báo case đã được giải quyết (rule "Email khi Solved")');
    sys(c, `Auto gửi khảo sát CSAT qua ${via}`);
  }
  c.updatedAt = now();
  save();
  return true;
}

/* ========================================================= permissions */
function canSee(c) {
  const u = me();
  switch (u.role) {
    case 'store': return c.store === u.store && (c.storeTask || c.level === 3);
    case 'storemgr': return c.store === u.store && (c.storeTask || c.level >= 2);
    case 'head': return c.level === 3 || !!c.appeal;
    case 'president': return c.level === 3;
    default: return true;
  }
}
const isCS = () => ['agent', 'manager', 'admin'].includes(role());
const visibleCases = () => S.cases.filter(canSee);

/* ============================================================ render */
const NAV = [
  { id: 'dashboard', label: 'Dashboard', icon: 'grid', roles: '*' },
  { id: 'inbox', label: 'Inbox đa kênh', icon: 'inbox', roles: ['agent', 'manager', 'admin'], count: () => S.cases.filter(c => isActive(c) && c.unread).length },
  { id: 'cases', label: 'Case', icon: 'list', roles: '*', count: () => visibleCases().filter(isOpen).length },
  { id: 'approvals', label: 'Chờ duyệt đóng', icon: 'check', roles: ['manager', 'admin', 'president', 'head'], count: () => approvalsFor().length },
  { id: 'customers', label: 'Khách hàng 360', icon: 'users', roles: ['agent', 'manager', 'admin'] },
  { id: 'reports', label: 'Báo cáo', icon: 'chart', roles: ['agent', 'manager', 'admin', 'head', 'president'] },
  { sec: 'Tri thức' },
  { id: 'kb', label: 'Knowledge Base', icon: 'book', roles: '*' },
  { id: 'templates', label: 'Template / Macro', icon: 'file', roles: ['agent', 'manager', 'admin'] },
  { sec: 'Quản trị' },
  { id: 'settings', label: 'Cấu hình hệ thống', icon: 'gear', roles: ['admin'] }
];
const allowed = n => n.roles === '*' || n.roles.includes(role());

function parseRoute() {
  const h = (location.hash || '#/dashboard').slice(2);
  const [path, qs] = h.split('?');
  const parts = path.split('/');
  const params = Object.fromEntries(new URLSearchParams(qs || ''));
  return { page: parts[0] || 'dashboard', id: parts[1], params };
}
function go(h) { if (location.hash === h) render(); else location.hash = h; }

function renderShell() {
  const u = me();
  const groups = {};
  S.users.forEach(x => { (groups[x.role] = groups[x.role] || []).push(x); });
  const opts = Object.keys(D.ROLE_LABEL).map(r => groups[r] ? `<optgroup label="${D.ROLE_LABEL[r]}">${groups[r].map(x => `<option value="${x.id}" ${x.id === u.id ? 'selected' : ''}>${esc(x.name)}${x.store ? ' · ' + esc(store(x.store).name) : ''}</option>`).join('')}</optgroup>` : '').join('');
  const unread = S.notifs.filter(n => forMe(n) && !n.read.includes(S.me)).length;
  $('#topbar').innerHTML = `
    <div class="logo"><span class="mark">H</span>Hyper <b>CRM</b></div>
    <div class="gsearch">${ic('search')}<input id="gsearch" placeholder="Tìm case #, SĐT, tên khách, mã đơn… (Enter)"></div>
    <div class="top-right">
      <span class="clock ${S.timeOffset ? 'shift' : ''}" id="clock" title="Giờ hệ thống demo${S.timeOffset ? ' (đã tua thời gian)' : ''}">${ic('clock')} <span></span></span>
      <button class="icon-btn" data-act="notif" title="Thông báo">${ic('bell')}${unread ? `<span class="dot">${unread}</span>` : ''}</button>
      <div class="persona">${avatar(u, 28)}<select id="persona" title="Đổi vai trò demo">${opts}</select></div>
    </div>`;
  updateClock();
  const r = parseRoute();
  $('#sidebar').innerHTML = `<div class="nav">${NAV.map(n => {
    if (n.sec) return `<div class="sec">${n.sec}</div>`;
    if (!allowed(n)) return '';
    const cnt = n.count ? n.count() : 0;
    return `<a href="#/${n.id}" class="${r.page === n.id || (r.page === 'case' && n.id === 'cases') || (r.page === 'customer' && n.id === 'customers') ? 'active' : ''}">${ic(n.icon)}${n.label}${cnt ? `<span class="cnt">${cnt}</span>` : ''}</a>`;
  }).join('')}</div>
  <div class="side-foot">Đang đăng nhập: <b>${esc(u.name)}</b><br>${D.ROLE_LABEL[u.role]}${u.store ? ' · ' + esc(store(u.store).name) : ''}<div class="hr"></div>SLA: ${S.sla.biz ? `giờ làm việc ${S.sla.start}:00–${S.sla.end}:00` : '24/7'}<br>Dữ liệu demo lưu trên trình duyệt.</div>`;
}
function updateClock() { const el = $('#clock span'); if (el) { const d = new Date(now()); el.textContent = `${['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'][d.getDay()]} ${fmtT(now())}${inWorkHours(now()) ? '' : ' · ngoài giờ'}`; } }

function render() {
  if (!S) return;
  renderShell();
  const r = parseRoute();
  const nav = NAV.find(n => n.id === r.page);
  if (nav && !allowed(nav)) { location.hash = '#/dashboard'; return; }
  const main = $('#main');
  const pages = { dashboard: pgDashboard, inbox: pgInbox, cases: pgCases, case: pgCase, customers: pgCustomers, customer: pgCustomer, approvals: pgApprovals, reports: pgReports, kb: pgKB, templates: pgTemplates, settings: pgSettings };
  main.innerHTML = (pages[r.page] || pgDashboard)(r);
  if (UI.drawer) renderDrawer(); else { const d = $('#drawer'); if (d) d.remove(); }
  const tl = $('.timeline'); if (tl) tl.scrollTop = tl.scrollHeight;
}

/* -------------------------------------------------------- small parts */
const chanTag = o => { const x = D.ORIGINS[o] || { short: '?', color: '#999' }; return `<span class="chan"><i style="background:${x.color}">${x.short}</i>${esc(o)}</span>`; };
const stBadge = s => `<span class="badge st-${s.replace(' ', '')}">${s}</span>`;
const lvBadge = l => `<span class="badge lv-${l}">L${l}</span>`;
const gpBadge = g => `<span class="badge gp-${g}">${g}</span>`;
function kpi(label, n, sub, color, icon) { return `<div class="card kpi"><div class="l">${icon ? ic(icon) : ''}${label}</div><div class="n" style="color:${color || 'var(--ink)'}">${n}</div>${sub ? `<div class="s">${sub}</div>` : ''}</div>`; }
function hbars(items) {
  const max = Math.max(1, ...items.map(i => i.value));
  return items.map(i => `<div class="hbar"><span class="ellipsis" title="${esc(i.label)}">${esc(i.label)}</span><div class="track"><i style="width:${i.value / max * 100}%;background:${i.color || 'var(--blue)'}"></i></div><b>${i.value}</b></div>`).join('') || '<div class="muted">Không có dữ liệu</div>';
}
function donut(items, size = 150) {
  const total = items.reduce((s, i) => s + i.value, 0) || 1;
  let a = -Math.PI / 2; const r = size / 2 - 10, cx = size / 2, cy = size / 2;
  const segs = items.filter(i => i.value).map(i => {
    const a2 = a + i.value / total * Math.PI * 2;
    const large = a2 - a > Math.PI ? 1 : 0;
    const p = items.filter(x => x.value).length === 1 ? `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${i.color}" stroke-width="22"/>` :
      `<path d="M${cx + r * Math.cos(a)},${cy + r * Math.sin(a)} A${r},${r} 0 ${large} 1 ${cx + r * Math.cos(a2)},${cy + r * Math.sin(a2)}" fill="none" stroke="${i.color}" stroke-width="22"/>`;
    a = a2; return p;
  }).join('');
  return `<div class="row" style="gap:18px"><svg width="${size}" height="${size}">${segs}<text x="${cx}" y="${cy - 2}" text-anchor="middle" font-size="22" font-weight="800">${items.reduce((s, i) => s + i.value, 0)}</text><text x="${cx}" y="${cy + 16}" text-anchor="middle" font-size="11" fill="#8a93a3">case</text></svg>
    <div class="chart-legend">${items.map(i => `<span><i style="background:${i.color}"></i>${esc(i.label)} <b>${i.value}</b></span>`).join('')}</div></div>`;
}
function columns(items, h = 150) {
  const max = Math.max(1, ...items.map(i => i.value)), w = 40, gap = 16, W = items.length * (w + gap);
  return `<svg width="100%" viewBox="0 0 ${W} ${h + 34}" style="max-height:${h + 40}px">${items.map((i, k) => {
    const bh = i.value / max * h, x = k * (w + gap) + gap / 2;
    return `<rect x="${x}" y="${h - bh + 14}" width="${w}" height="${bh}" rx="4" fill="${i.color || '#d71920'}" opacity=".85"/><text x="${x + w / 2}" y="${h - bh + 9}" text-anchor="middle" font-size="11" font-weight="700">${i.value}</text><text x="${x + w / 2}" y="${h + 30}" text-anchor="middle" font-size="10.5" fill="#8a93a3">${esc(i.label)}</text>`;
  }).join('')}</svg>`;
}
const ST_COLORS = { 'New': '#2563eb', 'Open': '#0284c7', 'Pending': '#d97706', 'On Hold': '#ea580c', 'Solved': '#16a34a', 'Closed': '#94a3b8', 'Merged': '#cbd5e1' };

function caseTable(list, opts = {}) {
  if (!list.length) return `<div class="empty">Không có case nào.</div>`;
  return `<div style="overflow:auto"><table class="tbl"><thead><tr>${opts.select ? '<th style="width:28px"></th>' : ''}<th>Case</th><th>Khách hàng / Tiêu đề</th><th>Kênh</th><th>Cửa hàng</th><th>Phân loại</th><th>Level</th><th>Trạng thái</th><th>Người xử lý</th><th>SLA</th><th>Cập nhật</th></tr></thead><tbody>
  ${list.map(c => {
    const cu = cust(c.customerId) || {}; const a = user(c.assignee);
    return `<tr class="click ${UI.selected.has(c.id) ? 'sel' : ''}" data-go="#/case/${c.id}">
      ${opts.select ? `<td><input type="checkbox" data-sel="${c.id}" ${UI.selected.has(c.id) ? 'checked' : ''}></td>` : ''}
      <td class="num">#${c.id}${c.unread ? ' <span class="conv"><span class="unread"></span></span>' : ''}</td>
      <td><div style="font-weight:600">${esc(cu.name)} ${cu.segment === 'B2B' ? '<span class="badge gp-Risk">B2B</span>' : ''}</div><div class="muted ellipsis">${esc(c.subject)}</div>
        ${c.dup && c.dup.length && isOpen(c) ? `<span class="badge st-Pending">⚠ Có thể trùng #${c.dup.join(', #')}</span>` : ''}${c.escalation ? ' <span class="badge lv-3">ESCALATION</span>' : ''}${c.closure && c.closure.status === 'Pending' ? ' <span class="badge gp-Risk">Chờ duyệt đóng</span>' : ''}${c.storeTask && c.storeTask.status !== 'Responded' ? ' <span class="badge st-OnHold">Chờ cửa hàng</span>' : ''}</td>
      <td>${chanTag(c.origin)}</td>
      <td><div>${esc(store(c.store).name)}</div><div class="muted">${esc(c.bu)} · ${esc(c.channel)}</div></td>
      <td class="small">${typeStr(c)}</td>
      <td>${lvBadge(c.level)} ${c.group !== 'Normal' ? gpBadge(c.group) : ''}</td>
      <td>${stBadge(c.status)}</td>
      <td><div class="row">${avatar(a, 22)}<span class="small">${a ? esc(a.name) : '<i class="muted">Chưa phân công</i>'}</span></div></td>
      <td>${slaCell(c)}</td>
      <td class="muted">${rel(c.updatedAt)}</td></tr>`;
  }).join('')}</tbody></table></div>`;
}

/* ============================================================ pages */
function pgDashboard() {
  const u = me(), r = u.role, vis = visibleCases();
  const open = vis.filter(isOpen);
  const todayStart = new Date(now()); todayStart.setHours(0, 0, 0, 0);
  const csatOf = list => { const s = list.filter(c => c.csat); return s.length ? (s.reduce((a, c) => a + c.csat.score, 0) / s.length).toFixed(2) : '—'; };
  let html = `<div class="page-h"><h1>Xin chào, ${esc(u.name.split(' ').slice(-1)[0])} 👋</h1><span class="sub">${D.ROLE_LABEL[r]}${u.store ? ' · ' + esc(store(u.store).name) : ''}</span>
    <div class="right">${isCS() ? `<button class="btn" data-act="sim">${ic('zap')}Giả lập kênh</button><button class="btn primary" data-act="new-case">${ic('plus')}Tạo case</button>` : ''}</div></div>`;
  if (r === 'agent') {
    const mine = open.filter(c => c.assignee === u.id);
    const risk = mine.filter(c => { const i = slaInfo(c); return i.pct >= .75 && i.pct < 1; });
    const br = mine.filter(c => slaInfo(c).pct >= 1);
    const solvedToday = S.cases.filter(c => c.assignee === u.id && c.times.solved >= todayStart.getTime());
    const unassigned = S.cases.filter(c => isOpen(c) && !c.assignee);
    html += `<div class="grid g5" style="margin-bottom:14px">${kpi('Case của tôi đang mở', mine.length, 'đang xử lý', null, 'list')}${kpi('Sắp trễ SLA (≥75%)', risk.length, 'cần ưu tiên', 'var(--orange)', 'clock')}${kpi('Đã trễ SLA', br.length, 'đã gửi email URGENT', 'var(--red)', 'alert')}${kpi('Đã giải quyết hôm nay', solvedToday.length, '', 'var(--green)', 'check')}${kpi('CSAT của tôi', csatOf(S.cases.filter(c => c.assignee === u.id)), 'thang 5 điểm', '#ca8a04', 'star')}</div>
      <div class="card" style="margin-bottom:14px"><div class="card-h">${ic('list')}Hàng đợi của tôi <span class="muted small">(sắp xếp theo SLA còn lại)</span><span class="right"><a href="#/cases?view=mine">Xem tất cả →</a></span></div>${caseTable(mine.sort((a, b) => slaInfo(b).pct - slaInfo(a).pct))}</div>
      <div class="card"><div class="card-h">${ic('inbox')}Chưa phân công <span class="right muted small">Bấm "Nhận" để tự nhận case</span></div>
      ${unassigned.length ? `<table class="tbl"><tbody>${unassigned.map(c => `<tr><td class="num">#${c.id}</td><td>${chanTag(c.origin)}</td><td class="ellipsis">${esc(c.subject)}</td><td>${slaCell(c)}</td><td style="text-align:right"><button class="btn sm primary" data-act="take" data-id="${c.id}">Nhận</button></td></tr>`).join('')}</tbody></table>` : '<div class="empty">Không có case chưa phân công 🎉</div>'}</div>`;
  } else if (r === 'manager' || r === 'admin') {
    const br = open.filter(c => slaInfo(c).pct >= 1), l3 = open.filter(c => c.level === 3);
    const done = S.cases.filter(c => c.times.solved), met = done.filter(c => slaInfo(c).met);
    const byOrigin = Object.keys(D.ORIGINS).map(o => ({ label: o, value: open.filter(c => c.origin === o).length, color: D.ORIGINS[o].color })).filter(x => x.value);
    const bySt = OPEN_ST.map(s => ({ label: s, value: open.filter(c => c.status === s).length, color: ST_COLORS[s] }));
    html += `<div class="grid g5" style="margin-bottom:14px">${kpi('Case đang mở', open.length, `${open.filter(c => !c.assignee).length} chưa phân công`, null, 'list')}${kpi('Đã trễ SLA', br.length, 'đang mở', 'var(--red)', 'alert')}${kpi('Level 3 đang active', l3.length, `${l3.filter(c => c.escalation && !c.escalation.confirmed).length} chờ xác nhận team`, '#a3121a', 'shield')}${kpi('Chờ duyệt đóng', approvalsFor().length, '', 'var(--purple)', 'check')}${kpi('Tỉ lệ đạt SLA', done.length ? Math.round(met.length / done.length * 100) + '%' : '—', `CSAT TB: ${csatOf(S.cases)}`, 'var(--green)', 'clock')}</div>
    <div class="grid g3" style="margin-bottom:14px">
      <div class="card"><div class="card-h">Case đang mở theo kênh</div><div class="card-b">${hbars(byOrigin)}</div></div>
      <div class="card"><div class="card-h">Theo trạng thái</div><div class="card-b">${donut(bySt)}</div></div>
      <div class="card"><div class="card-h">Theo level (SOP)</div><div class="card-b">${hbars([1, 2, 3].map(l => ({ label: 'Level ' + l, value: open.filter(c => c.level === l).length, color: ['#16a34a', '#d97706', '#d71920'][l - 1] })))}<div class="muted small" style="margin-top:8px">SLA: L1 ${fmtDur(S.sla.levels[1])} · L2 ${fmtDur(S.sla.levels[2])} · L3 ${fmtDur(S.sla.levels[3])} (kế hoạch)</div></div></div>
    </div>
    <div class="grid g2">
      <div class="card"><div class="card-h">${ic('users')}Khối lượng theo agent</div><table class="tbl"><thead><tr><th>Agent</th><th>Trạng thái</th><th>Đang mở</th><th>Sắp/đã trễ</th><th>Solved hôm nay</th><th>CSAT</th></tr></thead><tbody>
        ${S.users.filter(x => x.role === 'agent').map(a => { const mo = open.filter(c => c.assignee === a.id); return `<tr><td><div class="row">${avatar(a, 22)}${esc(a.name)}</div></td><td>${a.online ? '<span class="badge st-Solved">Online</span>' : '<span class="badge st-Closed">Offline</span>'}</td><td><b>${mo.length}</b></td><td>${mo.filter(c => slaInfo(c).pct >= .75).length}</td><td>${S.cases.filter(c => c.assignee === a.id && c.times.solved >= todayStart.getTime()).length}</td><td>${csatOf(S.cases.filter(c => c.assignee === a.id))}</td></tr>`; }).join('')}</tbody></table></div>
      <div class="card"><div class="card-h">${ic('alert')}Case cần chú ý <span class="right"><a href="#/cases?view=breach">Tất cả →</a></span></div>
        ${caseTable(open.filter(c => slaInfo(c).pct >= .75 || c.level === 3).sort((a, b) => slaInfo(b).pct - slaInfo(a).pct).slice(0, 6))}</div>
    </div>`;
    if (r === 'admin') html += `<div class="card" style="margin-top:14px"><div class="card-h">${ic('link')}Trạng thái tích hợp <span class="right"><a href="#/settings">Cấu hình →</a></span></div><div class="card-b grid g4">${S.integrations.map(i => `<div class="int-card"><div class="lg" style="background:${i.color}">${i.short}</div><div><b>${esc(i.name)}</b><div class="small ${i.on ? '' : 'muted'}">${i.on ? '🟢 Connected' : '⚪ Chưa kết nối'}</div></div></div>`).join('')}</div></div>`;
  } else if (r === 'store' || r === 'storemgr') {
    const tasks = vis.filter(c => c.storeTask && isActive(c));
    const late = tasks.filter(c => c.storeTask.status !== 'Responded' && slaInfo(c).pct >= 1);
    html += `<div class="grid g4" style="margin-bottom:14px">${kpi('Task mới chờ xác nhận', tasks.filter(c => c.storeTask.status === 'Sent').length, 'SSC CS vừa chuyển', 'var(--blue)', 'inbox')}${kpi('Đang xác minh', tasks.filter(c => c.storeTask.status === 'Acknowledged').length, '', 'var(--orange)', 'search')}${kpi('Trễ hạn phản hồi', late.length, 'SSC sẽ báo Store Manager', 'var(--red)', 'alert')}${kpi('Đã gửi kết quả', tasks.filter(c => c.storeTask.status === 'Responded').length, '', 'var(--green)', 'check')}</div>
      <div class="banner info" style="margin:0 0 14px">${ic('store')}Thay cho Telegram: SSC CS chuyển case Level 2 trực tiếp tới cửa hàng trên CRM. Cửa hàng xác nhận, hẹn thời điểm phản hồi và gửi kết quả xác minh ngay trong case (SOP Step 6–7).</div>
      <div class="card"><div class="card-h">${ic('store')}Case của cửa hàng ${esc(store(u.store).name)}</div>${caseTable(vis.filter(isActive).sort((a, b) => slaInfo(b).pct - slaInfo(a).pct))}</div>`;
  } else {
    const l3 = vis.filter(isActive);
    html += `<div class="grid g4" style="margin-bottom:14px">${kpi('Case Level 3 đang active', l3.length, '', '#a3121a', 'shield')}${kpi('Chờ xác nhận response team', l3.filter(c => c.escalation && !c.escalation.confirmed).length, '', 'var(--orange)', 'alert')}${kpi('Chờ bạn duyệt đóng', approvalsFor().length, '', 'var(--purple)', 'check')}${kpi('Appeal đang review', S.cases.filter(c => c.appeal && !c.appeal.result).length, '', 'var(--blue)', 'users')}</div>
      <div class="card"><div class="card-h">${ic('shield')}Case Level 3 / escalation</div>${caseTable(l3)}</div>`;
  }
  return html;
}

function pgInbox() {
  let list = S.cases.filter(c => isActive(c) && c.messages.some(m => m.dir === 'in'));
  if (UI.inboxOrigin !== 'all') list = list.filter(c => c.origin === UI.inboxOrigin);
  list.sort((a, b) => (b.unread - a.unread) || (b.updatedAt - a.updatedAt));
  if (!UI.inboxSel || !list.find(c => c.id === UI.inboxSel)) UI.inboxSel = list[0] ? list[0].id : null;
  const origins = ['all', ...Object.keys(D.ORIGINS).filter(o => o !== 'Outbound')];
  return `<div class="page-h"><h1>Inbox đa kênh</h1><span class="sub">Hotline · Zalo · Facebook · Messenger · TikTok · Email · GO! App · Google Review</span><div class="right"><button class="btn" data-act="sim">${ic('zap')}Giả lập tin nhắn / cuộc gọi</button></div></div>
  <div class="inbox">
    <div class="card"><div class="filters"><select data-chg="inbox-origin">${origins.map(o => `<option value="${o}" ${UI.inboxOrigin === o ? 'selected' : ''}>${o === 'all' ? 'Tất cả kênh' : o}</option>`).join('')}</select><span class="muted small">${list.length} hội thoại</span></div>
      <div class="conv-list">${list.map(c => {
        const cu = cust(c.customerId) || {}; const last = c.messages.filter(m => m.dir !== 'sys').slice(-1)[0] || {};
        return `<div class="conv ${UI.inboxSel === c.id ? 'active' : ''}" data-act="inbox-sel" data-id="${c.id}">${avatar({ name: cu.name || '?', color: (D.ORIGINS[c.origin] || {}).color }, 34)}<div style="min-width:0;flex:1"><div class="nm"><span>${esc(cu.name)}</span><span class="muted small">${fmtHM(c.updatedAt)}</span></div>
          <div class="row" style="gap:6px;margin:2px 0">${chanTag(c.origin)} ${lvBadge(c.level)} ${stBadge(c.status)}</div><div class="pv">${c.unread ? '<span class="unread"></span> ' : ''}${esc(last.text || '')}</div></div></div>`;
      }).join('') || '<div class="empty">Không có hội thoại</div>'}</div></div>
    <div>${UI.inboxSel ? caseDetail(getCase(UI.inboxSel), true) : '<div class="card empty">Chọn một hội thoại</div>'}</div>
  </div>`;
}

const VIEWS = [
  ['open', 'Đang mở', c => isOpen(c)], ['mine', 'Của tôi', c => isOpen(c) && c.assignee === S.me], ['unassigned', 'Chưa phân công', c => isOpen(c) && !c.assignee],
  ['risk', 'Sắp trễ SLA', c => isOpen(c) && slaInfo(c).pct >= .75 && slaInfo(c).pct < 1], ['breach', 'Đã trễ SLA', c => isOpen(c) && slaInfo(c).pct >= 1],
  ['store', 'Chờ cửa hàng', c => isActive(c) && c.storeTask && c.storeTask.status !== 'Responded'], ['l3', 'Level 3', c => isActive(c) && c.level === 3],
  ['solved', 'Solved', c => c.status === 'Solved'], ['approval', 'Chờ duyệt đóng', c => c.closure && c.closure.status === 'Pending'],
  ['closed', 'Đã đóng', c => ['Closed', 'Merged'].includes(c.status)], ['all', 'Tất cả', () => true]
];
function filteredCases() {
  const v = VIEWS.find(x => x[0] === UI.caseView) || VIEWS[0];
  const q = UI.caseQ.trim().toLowerCase();
  return visibleCases().filter(v[2]).filter(c => {
    if (UI.fStatus && c.status !== UI.fStatus) return false;
    if (UI.fOrigin && c.origin !== UI.fOrigin) return false;
    if (UI.fLevel && String(c.level) !== UI.fLevel) return false;
    if (UI.fStore && c.store !== UI.fStore) return false;
    if (UI.fAgent && c.assignee !== UI.fAgent) return false;
    if (q) { const cu = cust(c.customerId) || {}; const hay = [c.id, c.subject, cu.name, cu.phone, cu.phone && cu.phone.replace(/\s/g, ''), c.orderNo, store(c.store).name, c.type.join(' ')].join(' ').toLowerCase(); if (!hay.includes(q.replace(/^#/, ''))) return false; }
    return true;
  }).sort((a, b) => b.updatedAt - a.updatedAt);
}
function pgCases(r) {
  if (r.params.view) { UI.caseView = r.params.view; }
  if (r.params.q !== undefined) { UI.caseQ = r.params.q; UI.caseView = 'all'; }
  if (r.params.view || r.params.q !== undefined) history.replaceState(null, '', '#/cases');
  const list = filteredCases(), vis = visibleCases();
  const sel = [...UI.selected].filter(id => list.find(c => c.id === id));
  return `<div class="page-h"><h1>Case</h1><span class="sub">${list.length} case</span><div class="right">
    ${isCS() ? `<button class="btn" data-act="merge" ${sel.length < 2 ? 'disabled' : ''}>${ic('merge')}Gộp case (${sel.length})</button>` : ''}
    <button class="btn" data-act="export">${ic('download')}Xuất Excel</button>${isCS() ? `<button class="btn primary" data-act="new-case">${ic('plus')}Tạo case</button>` : ''}</div></div>
  <div class="card">
    <div class="views">${VIEWS.map(v => `<a href="javascript:void 0" data-act="view" data-v="${v[0]}" class="${UI.caseView === v[0] ? 'active' : ''}">${v[1]}<span class="c">${vis.filter(v[2]).length}</span></a>`).join('')}</div>
    <div class="filters">
      <input id="case-q" value="${esc(UI.caseQ)}" placeholder="Tìm #case, tên, SĐT, mã đơn…" data-inp="caseQ">
      <select data-chg="fStatus"><option value="">Trạng thái</option>${['New', 'Open', 'Pending', 'On Hold', 'Solved', 'Closed', 'Merged'].map(s => `<option ${UI.fStatus === s ? 'selected' : ''}>${s}</option>`).join('')}</select>
      <select data-chg="fOrigin"><option value="">Kênh</option>${Object.keys(D.ORIGINS).map(s => `<option ${UI.fOrigin === s ? 'selected' : ''}>${s}</option>`).join('')}</select>
      <select data-chg="fLevel"><option value="">Level</option>${[1, 2, 3].map(s => `<option value="${s}" ${UI.fLevel === String(s) ? 'selected' : ''}>Level ${s}</option>`).join('')}</select>
      <select data-chg="fStore"><option value="">Cửa hàng</option>${S.stores.map(s => `<option value="${s.id}" ${UI.fStore === s.id ? 'selected' : ''}>${esc(s.name)}</option>`).join('')}</select>
      <select data-chg="fAgent"><option value="">Người xử lý</option>${S.users.filter(u => u.role === 'agent').map(s => `<option value="${s.id}" ${UI.fAgent === s.id ? 'selected' : ''}>${esc(s.name)}</option>`).join('')}</select>
      ${(UI.fStatus || UI.fOrigin || UI.fLevel || UI.fStore || UI.fAgent || UI.caseQ) ? `<button class="btn sm ghost" data-act="clear-f">✕ Xoá lọc</button>` : ''}
    </div>
    ${caseTable(list, { select: isCS() })}
  </div>`;
}

/* ------------------------------------------------------- case detail */
function pgCase(r) {
  const c = getCase(r.id);
  if (!c) return `<div class="card empty">Không tìm thấy case #${esc(r.id)}</div>`;
  if (!canSee(c)) return `<div class="card empty">Bạn không có quyền xem case này (phân quyền theo vai trò / cửa hàng).</div>`;
  return `<div class="page-h"><a class="btn ghost" href="#/cases">${ic('back')}Danh sách case</a></div>${caseDetail(c, false)}`;
}
function caseDetail(c, compact) {
  if (c.unread && isCS()) { c.unread = false; save(); }
  const cu = cust(c.customerId) || {}; const a = user(c.assignee); const i = slaInfo(c); const R = role();
  const canAct = isCS();
  const O = D.ORIGINS[c.origin] || {};
  // banners
  let banners = '';
  if (c.call && c.call.active) banners += `<div class="banner ok"><span class="ring" style="display:inline-block;width:10px;height:10px;border-radius:50%;background:var(--green)"></span><b>Đang trong cuộc gọi</b> với ${esc(cu.phone)} · bắt đầu ${fmtHM(c.call.start)}<span class="sp"></span><button class="btn sm green" data-act="end-call" data-id="${c.id}">${ic('phone')}Kết thúc cuộc gọi</button></div>`;
  if (c.dup && c.dup.length && isOpen(c)) banners += `<div class="banner warn">${ic('alert')}<b>Cảnh báo trùng:</b> khách đang có case mở ${c.dup.map(d => `<a href="#/case/${d}">#${d}</a>`).join(', ')}.<span class="sp"></span>${canAct ? `<button class="btn sm" data-act="merge-dup" data-id="${c.id}">${ic('merge')}Gộp vào case này</button>` : ''}</div>`;
  if (c.level === 3 && !c.escalation && isActive(c)) banners += `<div class="banner danger">${ic('alert')}<b>Dấu hiệu Level 3</b> (an toàn / pháp lý / truyền thông). SOP: escalate ngay, không chờ đủ thông tin.<span class="sp"></span>${canAct ? `<button class="btn sm primary" data-act="escalate" data-id="${c.id}">Escalate L3 ngay</button>` : ''}</div>`;
  if (c.escalation) { const e = c.escalation, m = D.ESC_MATRIX[e.type]; banners += `<div class="banner purple">${ic('shield')}<div><b>Escalation L3 – ${esc(m.label)}</b> · Lead: <b>${esc(e.lead)}</b> · Support: ${esc(e.support)}<br>${e.confirmed ? `✅ Response team đã xác nhận (${(e.team || []).join(', ')})${e.next ? ' · Next: ' + esc(e.next) : ''}${e.plan ? `<br>📋 Kế hoạch xử lý (Store Manager, ${fmtT(e.plan.at)}): ${esc(e.plan.text)}` : ''}` : '⏳ Chờ Head of Brand & Comm xác nhận response team'}</div><span class="sp"></span>${!e.confirmed && ['head', 'admin'].includes(R) ? `<button class="btn sm purple" data-act="confirm-team" data-id="${c.id}">Xác nhận response team</button>` : ''}${e.confirmed && ['storemgr', 'admin'].includes(R) && !e.plan ? `<button class="btn sm purple" data-act="l3-plan" data-id="${c.id}">Cập nhật kế hoạch (≤24h)</button>` : ''}</div>`; }
  if (c.storeTask) { const t = c.storeTask; const lab = { Sent: '📨 Đã gửi – chờ cửa hàng xác nhận', Acknowledged: `🔍 Cửa hàng đang xác minh · hẹn phản hồi trước ${fmtHM(t.nextUpdate)}`, Responded: '✅ Cửa hàng đã gửi kết quả xác minh' }[t.status];
    const isStore = ['store', 'storemgr', 'admin'].includes(R);
    banners += `<div class="banner ${t.status === 'Responded' ? 'ok' : 'info'}">${ic('store')}<div><b>Task cửa hàng – ${esc(store(t.store).name)}</b> · ${lab}${t.ext ? `<br>⏱ Đề xuất gia hạn +${fmtDur(t.ext.mins)}: ${esc(t.ext.reason)} — ${t.ext.status === 'Approved' ? 'đã duyệt' : 'chờ CS-CX Manager duyệt'}` : ''}</div><span class="sp"></span>
      ${isStore && t.status === 'Sent' ? `<button class="btn sm primary" data-act="store-ack" data-id="${c.id}">Xác nhận & hẹn phản hồi</button>` : ''}
      ${isStore && t.status !== 'Responded' ? `<button class="btn sm primary" data-act="store-resp" data-id="${c.id}">Gửi kết quả xác minh</button><button class="btn sm" data-act="store-ext" data-id="${c.id}">Báo trễ / gia hạn</button>` : ''}
      ${t.ext && t.ext.status === 'Requested' && ['manager', 'admin'].includes(R) ? `<button class="btn sm purple" data-act="ext-approve" data-id="${c.id}">Duyệt gia hạn</button>` : ''}</div>`; }
  if (c.closure && c.closure.status === 'Pending') banners += `<div class="banner purple">${ic('check')}<b>Chờ duyệt đóng</b> bởi ${c.closure.approverRole === 'president' ? 'Food Retail President (L3)' : 'CS-CX Manager'} · gửi lúc ${fmtT(c.closure.requestedAt)}<span class="sp"></span>${canApprove(c) ? `<button class="btn sm green" data-act="approve" data-id="${c.id}">Duyệt đóng</button><button class="btn sm" data-act="reject" data-id="${c.id}">Từ chối</button>` : ''}</div>`;
  if (c.appeal) banners += `<div class="banner danger">${ic('users')}<div><b>Khách không đồng ý phương án (Appeal)</b>: ${esc(c.appeal.reason)}<br>Review bởi Head of BrandCom + Store Manager trước ${fmtT(c.appeal.due)}${c.appeal.result ? `<br>Kết quả review: ${esc(c.appeal.result)}` : ''}</div><span class="sp"></span>${!c.appeal.result && ['head', 'storemgr', 'admin'].includes(R) ? `<button class="btn sm" data-act="appeal-result" data-id="${c.id}">Gửi kết quả review</button>` : ''}</div>`;
  if (c.status === 'Merged') banners += `<div class="banner info">Case đã được gộp vào <a href="#/case/${c.mergedInto}">#${c.mergedInto}</a></div>`;

  // actions
  const acts = [];
  if (canAct && isActive(c)) {
    acts.push(`<select class="inp" data-chg="status" data-id="${c.id}" title="Đổi trạng thái">${['New', 'Open', 'Pending', 'On Hold', 'Solved'].map(s => `<option ${c.status === s ? 'selected' : ''}>${s}</option>`).join('')}${c.status === 'Solved' ? '' : ''}</select>`);
    acts.push(`<select class="inp" data-chg="assign" data-id="${c.id}" title="Phân công">${['<option value="">— Chưa phân công —</option>', ...S.users.filter(u => u.role === 'agent' || u.role === 'manager').map(u => `<option value="${u.id}" ${c.assignee === u.id ? 'selected' : ''}>${esc(u.name)}${u.online ? '' : ' (offline)'}</option>`)].join('')}</select>`);
    if (!c.storeTask && c.level < 3) acts.push(`<button class="btn sm" data-act="to-store" data-id="${c.id}">${ic('store')}Chuyển cửa hàng (L2)</button>`);
    if (!c.escalation) acts.push(`<button class="btn sm" data-act="escalate" data-id="${c.id}" style="color:var(--red)">${ic('alert')}Escalate L3</button>`);
    if (c.status === 'Solved' && !(c.closure && c.closure.status === 'Pending')) { acts.push(`<button class="btn sm green" data-act="req-close" data-id="${c.id}">${ic('check')}Yêu cầu đóng case</button>`); if (!c.appeal) acts.push(`<button class="btn sm" data-act="appeal" data-id="${c.id}">Khách không đồng ý</button>`); }
    if (c.origin === 'Hotline' || cu.phone) acts.push(`<button class="btn sm" data-act="call-out" data-id="${c.id}" title="Gọi ra qua 35 số FPT">${ic('phone')}Gọi khách</button>`);
    acts.push(`<button class="btn sm" data-act="the1" data-id="${c.id}" title="Chuyển case sang The1 (Salesforce)">↗ The1</button>`);
    if (c.level > 1 || c.status !== 'Solved') acts.push(`<button class="btn sm ghost" data-act="spam" data-id="${c.id}">Spam</button>`);
  }
  const head = `<div class="case-head"><div class="row wrap"><span class="num" style="font-weight:800;font-size:15px">#${c.id}</span>${chanTag(c.origin)}${stBadge(c.status)}${lvBadge(c.level)}${gpBadge(c.group)}<span class="sp"></span>${slaCell(c)}</div>
    <div class="title">${esc(c.subject)}</div>
    <div class="meta small muted"><span>${esc(cu.name)} · ${esc(cu.phone)}</span>·<span>${esc(store(c.store).name)} (${esc(c.bu)})</span>·<span>${typeStr(c)}</span>·<span>Tạo ${fmtT(c.createdAt)}</span>·<span class="row" style="gap:4px">${avatar(a, 18)}${a ? esc(a.name) : 'Chưa phân công'}</span>${compact ? `<a href="#/case/${c.id}" style="margin-left:auto">Mở trang case →</a>` : ''}</div></div>`;
  // timeline
  const f = UI.tlFilter;
  const msgs = c.messages.filter(m => f === 'all' || (f === 'cust' && ['in', 'out'].includes(m.dir)) || (f === 'internal' && ['note', 'store'].includes(m.dir)) || (f === 'sys' && m.dir === 'sys')).sort((x, y) => x.at - y.at);
  const tl = msgs.map(m => {
    if (m.dir === 'sys') return `<div class="sys"><span>${esc(m.text)} · ${fmtHM(m.at)}</span></div>`;
    const cls = { in: 'in', out: 'out', note: 'note', store: 'note store' }[m.dir];
    const who = m.dir === 'in' ? `${esc(m.author)} · qua ${esc(c.origin)}` : m.dir === 'out' ? `${esc(m.author)}${m.auto ? '' : ' · gửi qua ' + esc(O.replyVia || c.origin)}` : m.dir === 'note' ? `🔒 Ghi chú nội bộ · ${esc(m.author)}` : `🏬 ${esc(m.author)} (nội bộ)`;
    return `<div class="msg ${cls}"><div><div class="who">${who} · ${fmtT(m.at)}</div><div class="bubble">${esc(m.text)}${(m.att || []).map(x => `<div class="att">${ic('clip')}${esc(x)}</div>`).join('')}</div></div></div>`;
  }).join('');
  const mode = UI.mode[c.id] || (isCS() ? 'reply' : 'note');
  const kbHits = S.kb.filter(k => k.tags.some(t => (c.subject + ' ' + c.type.join(' ') + ' ' + c.description).toLowerCase().includes(t.toLowerCase()))).slice(0, 3);
  const pend = UI.pendingAtt[c.id] || [];
  const composer = isActive(c) ? `<div class="composer ${mode === 'note' ? 'note' : ''}">
    <div class="modes">${isCS() ? `<a class="${mode === 'reply' ? 'active' : ''}" data-act="mode" data-id="${c.id}" data-m="reply">Trả lời khách · ${esc(O.replyVia || c.origin)}</a>` : ''}<a class="${mode === 'note' ? 'active note' : ''}" data-act="mode" data-id="${c.id}" data-m="note">🔒 Ghi chú nội bộ / tag</a>
      <span class="sp"></span><span class="muted small">Lọc:</span>${[['all', 'Tất cả'], ['cust', 'Khách hàng'], ['internal', 'Nội bộ'], ['sys', 'Hệ thống']].map(x => `<a class="${f === x[0] ? 'active' : ''}" data-act="tl" data-f="${x[0]}">${x[1]}</a>`).join('')}</div>
    ${kbHits.length && mode === 'reply' ? `<div class="kb-suggest"><span class="muted small">Gợi ý KB:</span>${kbHits.map(k => `<a data-act="kb-view" data-id="${k.id}" data-case="${c.id}">📘 ${esc(k.title)}</a>`).join('')}</div>` : ''}
    <textarea id="draft-${c.id}" data-draft="${c.id}" placeholder="${mode === 'note' ? 'Ghi chú nội bộ (khách không thấy). Dùng nút Tag để thông báo cửa hàng / đồng nghiệp…' : 'Nhập nội dung trả lời khách…  (chèn template ở nút bên dưới)'}">${esc(UI.drafts[c.id] || '')}</textarea>
    ${pend.length ? `<div>${pend.map(x => `<span class="att">${ic('clip')}${esc(x)}</span> `).join('')}</div>` : ''}
    <div class="bar">
      ${mode === 'reply' ? `<select class="inp" data-chg="tpl" data-id="${c.id}"><option value="">📄 Chèn template…</option>${S.templates.map(t => `<option value="${t.id}">${esc(t.name)}</option>`).join('')}</select>` : `<select class="inp" data-chg="tag" data-id="${c.id}"><option value="">@ Tag người / cửa hàng…</option>${S.users.filter(u => u.id !== S.me).map(u => `<option value="${u.id}">@${esc(u.name)} – ${D.ROLE_LABEL[u.role]}${u.store ? ' ' + esc(store(u.store).name) : ''}</option>`).join('')}</select>`}
      <label class="btn sm" title="Đính kèm file">${ic('clip')}Đính kèm<input type="file" data-file="${c.id}" style="display:none" multiple></label>
      <span class="sp"></span>
      ${isCS() ? `<button class="btn sm ghost" data-act="sim-reply" data-id="${c.id}" title="Giả lập khách nhắn lại">↩ Giả lập khách trả lời</button>` : ''}
      ${c.status === 'Solved' && !c.csat && isCS() ? `<button class="btn sm ghost" data-act="sim-csat" data-id="${c.id}">⭐ Giả lập khách chấm CSAT</button>` : ''}
      <button class="btn ${mode === 'note' ? 'dark' : 'primary'}" data-act="send" data-id="${c.id}">${ic('send')}${mode === 'note' ? 'Lưu ghi chú' : 'Gửi'}</button>
    </div></div>` : `<div class="composer muted small">Case đã ${c.status === 'Merged' ? 'gộp' : 'đóng'} – chỉ xem.</div>`;

  const left = `<div class="card">${head}${banners ? `<div style="padding-bottom:10px">${banners}</div>` : ''}${acts.length ? `<div class="actions">${acts.join('')}</div>` : ''}<div class="timeline">${tl || '<div class="empty">Chưa có nội dung</div>'}</div>${composer}</div>`;
  return `<div class="case-wrap">${left}${caseSide(c, compact)}</div>`;
}
function caseSide(c, compact) {
  const cu = cust(c.customerId) || {}; const t = UI.rightTab;
  const editable = isCS() && isActive(c);
  const opts = (obj, val) => `<option value="">—</option>` + Object.keys(obj || {}).map(k => `<option ${k === val ? 'selected' : ''}>${esc(k)}</option>`).join('');
  const T = S.types; const t1 = c.type[0], t2 = c.type[1], t3 = c.type[2];
  const l2 = T[t1] || {}, l3 = (l2[t2]) || {}, l4 = Array.isArray(l3[t3]) ? l3[t3] : [];
  let body = '';
  if (t === 'detail') {
    const pq = c.type[1] === 'Product quality';
    body = `<div class="sec"><h4>Thông tin case</h4><form id="case-form" data-id="${c.id}">
      <div class="field"><label>Tiêu đề</label><input name="subject" value="${esc(c.subject)}" ${editable ? '' : 'disabled'}></div>
      <div class="f2"><div class="field"><label>Cửa hàng</label><select name="store" ${editable ? '' : 'disabled'}>${S.stores.map(s => `<option value="${s.id}" ${s.id === c.store ? 'selected' : ''}>${esc(s.name)}</option>`).join('')}</select></div>
      <div class="field"><label>BU</label><input value="${esc(store(c.store).bu)}" disabled></div></div>
      <div class="f2"><div class="field"><label>Case Origin</label><input value="${esc(c.origin)}" disabled></div>
      <div class="field"><label>Channel</label><select name="channel" ${editable ? '' : 'disabled'}>${['Online', 'Offline', 'Others'].map(x => `<option ${x === c.channel ? 'selected' : ''}>${x}</option>`).join('')}</select></div></div>
      <div class="f2"><div class="field"><label>Type Level 1</label><select name="t1" data-chg="type" data-lv="1" ${editable ? '' : 'disabled'}>${opts(T, t1)}</select></div>
      <div class="field"><label>Type Level 2</label><select name="t2" data-chg="type" data-lv="2" ${editable ? '' : 'disabled'}>${opts(l2, t2)}</select></div>
      <div class="field"><label>Type Level 3</label><select name="t3" data-chg="type" data-lv="3" ${editable ? '' : 'disabled'}>${opts(l3, t3)}</select></div>
      <div class="field"><label>Type Level 4</label><select name="t4" ${editable ? '' : 'disabled'}><option value="">—</option>${l4.map(k => `<option ${k === c.type[3] ? 'selected' : ''}>${esc(k)}</option>`).join('')}</select></div></div>
      <div class="f2"><div class="field"><label>Level (SOP)</label><select name="level" ${editable ? '' : 'disabled'}>${[1, 2, 3].map(l => `<option value="${l}" ${l === c.level ? 'selected' : ''}>Level ${l}</option>`).join('')}</select></div>
      <div class="field"><label>Group case</label><select name="group" ${editable ? '' : 'disabled'}>${['Normal', 'Priority', 'Risk'].map(g => `<option ${g === c.group ? 'selected' : ''}>${g}</option>`).join('')}</select></div></div>
      <div class="field"><label>Mã đơn hàng (OMS)</label><input name="orderNo" value="${esc(c.orderNo)}" placeholder="OMS-…" ${editable ? '' : 'disabled'}></div>
      <div id="pq-box" style="${pq ? '' : 'display:none'}"><div class="banner warn" style="margin:0 0 8px">Khiếu nại chất lượng: Item code <b>bắt buộc</b> (SOP Step 3)</div>
        <div class="field"><label>Tên sản phẩm</label><input name="iname" value="${esc(c.item.name)}" ${editable ? '' : 'disabled'}></div>
        <div class="f2"><div class="field"><label>Barcode</label><input name="ibarcode" value="${esc(c.item.barcode)}" ${editable ? '' : 'disabled'}></div>
        <div class="field"><label>Item code <span class="req">*</span></label><input name="icode" value="${esc(c.item.code)}" ${editable ? '' : 'disabled'} style="${pq && !c.item.code ? 'border-color:var(--red)' : ''}"></div></div></div>
      <div class="field"><label>Mô tả</label><textarea name="description" rows="3" ${editable ? '' : 'disabled'}>${esc(c.description)}</textarea></div>
      ${editable ? `<button type="button" class="btn primary" data-act="save-case" data-id="${c.id}">Lưu thay đổi</button>` : ''}
    </form></div>
    <div class="sec"><h4>Mốc thời gian (theo file theo dõi)</h4><div class="kv"><span class="k">Time Opened</span><span>${fmtT(c.times.opened || c.createdAt)}</span><span class="k">Time On Hold</span><span>${fmtT(c.times.onHold)}</span><span class="k">Time Pending</span><span>${fmtT(c.times.pending)}</span><span class="k">Time Solved</span><span>${fmtT(c.times.solved)}</span><span class="k">Time Closed</span><span>${fmtT(c.times.closed)}</span><span class="k">First response</span><span>${c.firstResponseAt ? fmtDur((c.firstResponseAt - c.createdAt) / 60000) : '—'}</span><span class="k">Hạn SLA</span><span>${fmtT(slaInfo(c).due)}</span></div></div>
    <div class="sec"><h4>CSAT</h4>${c.csat ? `<div style="font-size:20px;color:#f59e0b">${'★'.repeat(c.csat.score)}${'☆'.repeat(5 - c.csat.score)} <b style="color:var(--ink);font-size:14px">${c.csat.score}/5</b></div><div class="muted small">${esc(c.csat.via)} · ${fmtT(c.csat.at)}${c.csat.comment ? ' · "' + esc(c.csat.comment) + '"' : ''}</div>` : c.csatSentAt ? `<span class="muted">Đã gửi khảo sát ${fmtT(c.csatSentAt)} – chờ khách đánh giá</span>` : '<span class="muted">Chưa gửi (tự động gửi khi Solved)</span>'}</div>
    <div class="sec"><h4>Tài liệu đính kèm (${c.attachments.length})</h4>${c.attachments.map(x => `<div class="att" style="display:flex">${ic('clip')}${esc(x.name)}<span class="sp"></span><span class="muted">${esc(x.by)} · ${fmtT(x.at)}</span></div>`).join('') || '<span class="muted small">Chưa có</span>'}</div>
    ${c.closure && c.closure.status === 'Approved' ? `<div class="sec"><h4>Phê duyệt đóng</h4><div class="kv"><span class="k">Người duyệt</span><span>${esc((user(c.closure.approvedBy) || {}).name || '')} (${c.closure.approverRole === 'president' ? 'Food Retail President' : 'CS-CX Manager'})</span><span class="k">Thời gian</span><span>${fmtT(c.closure.at)}</span><span class="k">Bằng chứng</span><span>${esc(c.closure.evidence || '')}</span></div></div>` : ''}`;
  } else if (t === 'customer') {
    const orders = S.orders.filter(o => o.cust === cu.id);
    const others = S.cases.filter(x => x.customerId === cu.id && x.id !== c.id).sort((a, b) => b.createdAt - a.createdAt);
    const cs = S.cases.filter(x => x.customerId === cu.id && x.csat);
    body = `<div class="sec"><h4>Hồ sơ khách hàng <span class="badge st-Open">IDM</span></h4><div class="row" style="margin-bottom:8px">${avatar({ name: cu.name, color: '#334155' }, 40)}<div><b style="font-size:14px">${esc(cu.name)}</b><div class="muted small">${esc(cu.segment)} · The1: ${esc(cu.the1)}</div></div></div>
      <div class="kv"><span class="k">Điện thoại</span><span>${esc(cu.phone)}</span><span class="k">Email</span><span>${esc(cu.email || '—')}</span><span class="k">Khu vực</span><span>${esc(cu.city)}</span><span class="k">Tổng số case</span><span>${others.length + 1}</span><span class="k">CSAT TB</span><span>${cs.length ? (cs.reduce((s, x) => s + x.csat.score, 0) / cs.length).toFixed(1) : '—'}</span></div>
      <a href="#/customer/${cu.id}" class="small">Mở Customer 360 →</a></div>
    <div class="sec"><h4>Đơn hàng (OMS)</h4>${orders.map(o => `<div class="order"><div class="h"><span>${o.no}</span><span>${fmtMoney(o.total)}</span></div><div class="muted small">${esc(o.status)} · ${esc(store(o.store).name)} · ${esc(o.delivery)} · ${esc(o.timeslot)}</div><div class="small">${esc(o.items)}</div>${c.orderNo !== o.no && isCS() && isActive(c) ? `<button class="btn sm" style="margin-top:6px" data-act="link-order" data-id="${c.id}" data-o="${o.no}">${ic('link')}Gắn vào case</button>` : c.orderNo === o.no ? '<span class="badge st-Solved" style="margin-top:6px">Đã gắn vào case</span>' : ''}</div>`).join('') || '<span class="muted small">Không có đơn hàng</span>'}</div>
    <div class="sec"><h4>Lịch sử case khác</h4>${others.map(x => `<div class="log-item"><span class="t">${fmtT(x.createdAt)}</span><span><a href="#/case/${x.id}">#${x.id}</a> ${chanTag(x.origin)} ${stBadge(x.status)}<br>${esc(x.subject)}</span></div>`).join('') || '<span class="muted small">Không có</span>'}</div>`;
  } else {
    body = `<div class="sec"><h4>Activity log (không sửa / xoá)</h4>${c.log.slice().reverse().map(l => `<div class="log-item"><span class="t">${fmtT(l.at)}</span><span><b>${esc(l.action)}</b> · ${esc(l.by)}<br><span class="muted">${esc(l.detail)}</span></span></div>`).join('')}</div>`;
  }
  return `<div class="card side"><div class="pill-tabs">${[['detail', 'Chi tiết'], ['customer', 'Khách hàng 360'], ['log', 'Lịch sử']].map(x => `<a class="${t === x[0] ? 'active' : ''}" data-act="rtab" data-t="${x[0]}">${x[1]}</a>`).join('')}</div>${body}</div>`;
}

/* ---------------------------------------------------- other pages */
function pgCustomers() {
  const q = UI.custQ.toLowerCase();
  const list = S.customers.filter(c => !q || (c.name + ' ' + c.phone + ' ' + c.phone.replace(/\s/g, '') + ' ' + c.email).toLowerCase().includes(q));
  return `<div class="page-h"><h1>Khách hàng 360</h1><span class="sub">Đồng bộ IDM · đơn hàng OMS · lịch sử đa kênh</span></div>
  <div class="card"><div class="filters"><input placeholder="Tìm tên, SĐT, email…" value="${esc(UI.custQ)}" data-inp="custQ"></div>
  <table class="tbl"><thead><tr><th>Khách hàng</th><th>SĐT</th><th>Phân khúc</th><th>The1</th><th>Khu vực</th><th>Case đang mở</th><th>Tổng case</th><th>CSAT TB</th></tr></thead><tbody>
  ${list.map(c => { const cs = S.cases.filter(x => x.customerId === c.id), sc = cs.filter(x => x.csat); return `<tr class="click" data-go="#/customer/${c.id}"><td><div class="row">${avatar({ name: c.name, color: '#475569' }, 28)}<b>${esc(c.name)}</b>${c.isNew ? ' <span class="badge st-New">Mới</span>' : ''}</div></td><td>${esc(c.phone)}</td><td>${c.segment === 'B2B' ? '<span class="badge gp-Risk">B2B</span>' : '<span class="badge gp-Normal">B2C</span>'}</td><td>${esc(c.the1)}</td><td>${esc(c.city)}</td><td>${cs.filter(isOpen).length}</td><td>${cs.length}</td><td>${sc.length ? (sc.reduce((s, x) => s + x.csat.score, 0) / sc.length).toFixed(1) : '—'}</td></tr>`; }).join('')}
  </tbody></table></div>`;
}
function pgCustomer(r) {
  const cu = cust(r.id); if (!cu) return '<div class="card empty">Không tìm thấy khách hàng</div>';
  const cs = S.cases.filter(x => x.customerId === cu.id).sort((a, b) => b.createdAt - a.createdAt);
  const orders = S.orders.filter(o => o.cust === cu.id);
  const contacts = cs.flatMap(c => c.messages.filter(m => m.dir === 'in').map(m => ({ c, m }))).sort((a, b) => b.m.at - a.m.at);
  const sc = cs.filter(x => x.csat);
  return `<div class="page-h"><a class="btn ghost" href="#/customers">${ic('back')}Khách hàng</a></div>
  <div class="grid" style="grid-template-columns:340px 1fr">
    <div><div class="card"><div class="card-b"><div class="row">${avatar({ name: cu.name, color: '#334155' }, 52)}<div><div style="font-size:17px;font-weight:800">${esc(cu.name)}</div><div class="muted">${esc(cu.segment)} · The1 ${esc(cu.the1)}</div></div></div><div class="hr"></div>
      <div class="kv"><span class="k">Điện thoại</span><span>${esc(cu.phone)}</span><span class="k">Email</span><span>${esc(cu.email || '—')}</span><span class="k">Khu vực</span><span>${esc(cu.city)}</span><span class="k">Nguồn dữ liệu</span><span>IDM / E.E${cu.isNew ? ' (tạo mới từ CRM)' : ''}</span><span class="k">Kênh đã liên hệ</span><span>${[...new Set(cs.map(c => c.origin))].map(chanTag).join(' ')}</span><span class="k">CSAT TB</span><span>${sc.length ? (sc.reduce((s, x) => s + x.csat.score, 0) / sc.length).toFixed(1) + ' / 5' : '—'}</span></div>
      ${isCS() ? `<div class="hr"></div><button class="btn primary" data-act="new-case" data-cust="${cu.id}">${ic('plus')}Tạo case cho khách</button>` : ''}</div></div>
      <div class="card" style="margin-top:14px"><div class="card-h">Đơn hàng (OMS)</div><div class="card-b">${orders.map(o => `<div class="order"><div class="h"><span>${o.no}</span><span>${fmtMoney(o.total)}</span></div><div class="muted small">${esc(o.status)} · ${esc(store(o.store).name)}</div><div class="muted small">${esc(o.delivery)} · ${esc(o.timeslot)} · ${o.daysAgo === 0 ? 'hôm nay' : o.daysAgo + ' ngày trước'}</div><div class="small">${esc(o.items)}</div></div>`).join('') || '<span class="muted">Không có đơn</span>'}</div></div></div>
    <div><div class="card"><div class="card-h">Case của khách (${cs.length})</div>${caseTable(cs)}</div>
      <div class="card" style="margin-top:14px"><div class="card-h">Lịch sử liên hệ đa kênh</div><div class="card-b">${contacts.slice(0, 12).map(x => `<div class="log-item"><span class="t">${fmtT(x.m.at)}</span><span>${chanTag(x.c.origin)} <a href="#/case/${x.c.id}">#${x.c.id}</a><br>${esc(x.m.text.slice(0, 160))}</span></div>`).join('')}</div></div></div>
  </div>`;
}
function approvalsFor() {
  const r = role();
  return S.cases.filter(c => c.closure && c.closure.status === 'Pending' && (r === 'admin' || (r === 'manager' && c.closure.approverRole === 'manager') || (r === 'president' && c.closure.approverRole === 'president')));
}
const canApprove = c => { const r = role(); return c.closure && c.closure.status === 'Pending' && (r === 'admin' || (r === 'manager' && c.closure.approverRole === 'manager') || (r === 'president' && c.closure.approverRole === 'president')); };
function pgApprovals() {
  const list = approvalsFor();
  const extReq = S.cases.filter(c => c.storeTask && c.storeTask.ext && c.storeTask.ext.status === 'Requested');
  return `<div class="page-h"><h1>Chờ duyệt đóng</h1><span class="sub">Thẩm quyền: L1/L2 → CS-CX Manager · L3 → Food Retail President (SOP Step 14)</span></div>
  <div class="card"><table class="tbl"><thead><tr><th>Case</th><th>Khách hàng / Tiêu đề</th><th>Level</th><th>Checklist</th><th>CSAT</th><th>Gửi bởi</th><th>Bằng chứng</th><th></th></tr></thead><tbody>
  ${list.map(c => `<tr><td class="num"><a href="#/case/${c.id}">#${c.id}</a></td><td><b>${esc((cust(c.customerId) || {}).name)}</b><div class="muted ellipsis">${esc(c.subject)}</div></td><td>${lvBadge(c.level)}</td><td>${c.closure.checklist.filter(Boolean).length}/4 ✅</td><td>${c.csat ? c.csat.score + '★' : '<span class="muted">chưa có</span>'}</td><td>${esc((user(c.closure.by) || {}).name || '')}<div class="muted">${fmtT(c.closure.requestedAt)}</div></td><td class="small">${esc(c.closure.evidence || '')}</td><td style="text-align:right;white-space:nowrap"><button class="btn sm green" data-act="approve" data-id="${c.id}">Duyệt</button> <button class="btn sm" data-act="reject" data-id="${c.id}">Từ chối</button></td></tr>`).join('') || `<tr><td colspan="8" class="empty">Không có yêu cầu nào chờ bạn duyệt.</td></tr>`}
  </tbody></table></div>
  ${['manager', 'admin'].includes(role()) ? `<div class="card" style="margin-top:14px"><div class="card-h">Đề xuất gia hạn SLA từ cửa hàng (SOP §7)</div><table class="tbl"><tbody>${extReq.map(c => `<tr><td class="num"><a href="#/case/${c.id}">#${c.id}</a></td><td>${esc(store(c.storeTask.store).name)}</td><td>+${fmtDur(c.storeTask.ext.mins)}</td><td>${esc(c.storeTask.ext.reason)}</td><td style="text-align:right"><button class="btn sm purple" data-act="ext-approve" data-id="${c.id}">Duyệt gia hạn</button></td></tr>`).join('') || '<tr><td class="empty">Không có</td></tr>'}</tbody></table></div>` : ''}`;
}
function reportCases() {
  const days = UI.reportRange === 'all' ? 9999 : Number(UI.reportRange);
  const from = UI.reportRange === '0' ? new Date(new Date(now()).setHours(0, 0, 0, 0)).getTime() : now() - days * 86400000;
  return S.cases.filter(c => c.status !== 'Merged' && c.createdAt >= from && (!UI.reportStore || c.store === UI.reportStore) && (!UI.reportOrigin || c.origin === UI.reportOrigin) && canSee(c));
}
function pgReports() {
  const list = reportCases();
  const complaints = list.filter(c => c.type[0] === 'Complaint');
  const done = list.filter(c => c.times.solved), met = done.filter(c => slaInfo(c).met);
  const frt = list.filter(c => c.firstResponseAt).map(c => bizBetween(c.createdAt, c.firstResponseAt));
  const cs = list.filter(c => c.csat);
  const days = []; for (let k = 6; k >= 0; k--) { const d = new Date(now() - k * 86400000); d.setHours(0, 0, 0, 0); const e = d.getTime() + 86400000; days.push({ label: `${pad(d.getDate())}/${pad(d.getMonth() + 1)}`, value: S.cases.filter(c => c.createdAt >= d.getTime() && c.createdAt < e && c.status !== 'Merged' && (!UI.reportStore || c.store === UI.reportStore) && (!UI.reportOrigin || c.origin === UI.reportOrigin)).length }); }
  const t1 = {}; list.forEach(c => { const k = c.type[0] ? c.type[0] + (c.type[1] ? ' › ' + c.type[1] : '') : 'Chưa phân loại'; t1[k] = (t1[k] || 0) + 1; });
  const byStore = S.stores.map(s => ({ label: s.name, value: complaints.filter(c => c.store === s.id).length, color: '#d71920' })).filter(x => x.value).sort((a, b) => b.value - a.value);
  const agents = S.users.filter(u => u.role === 'agent').map(a => { const mine = list.filter(c => c.assignee === a.id); const sc = mine.filter(c => c.csat); const d = mine.filter(c => c.times.solved); return { a, n: mine.length, solved: d.length, met: d.filter(c => slaInfo(c).met).length, csat: sc.length ? sc.reduce((s, c) => s + c.csat.score, 0) / sc.length : null, csn: sc.length }; });
  const rt = {}; list.filter(c => c.firstResponseAt).forEach(c => { (rt[c.origin] = rt[c.origin] || []).push(bizBetween(c.createdAt, c.firstResponseAt)); });
  return `<div class="page-h"><h1>Báo cáo & Dashboard</h1><span class="sub">Daily · Weekly · Monthly – xuất Excel theo bộ lọc</span><div class="right">
    <select class="inp" data-chg="reportRange">${[['0', 'Hôm nay'], ['7', '7 ngày'], ['30', '30 ngày'], ['all', 'Tất cả']].map(x => `<option value="${x[0]}" ${UI.reportRange === x[0] ? 'selected' : ''}>${x[1]}</option>`).join('')}</select>
    <select class="inp" data-chg="reportStore"><option value="">Tất cả cửa hàng</option>${S.stores.map(s => `<option value="${s.id}" ${UI.reportStore === s.id ? 'selected' : ''}>${esc(s.name)}</option>`).join('')}</select>
    <select class="inp" data-chg="reportOrigin"><option value="">Tất cả kênh</option>${Object.keys(D.ORIGINS).map(s => `<option ${UI.reportOrigin === s ? 'selected' : ''}>${s}</option>`).join('')}</select>
    <button class="btn primary" data-act="export-report">${ic('download')}Xuất Excel</button></div></div>
  <div class="grid g5" style="margin-bottom:14px">${kpi('Tổng case', list.length, `${complaints.length} khiếu nại`, null, 'list')}${kpi('Tỉ lệ đạt SLA', done.length ? Math.round(met.length / done.length * 100) + '%' : '—', `${met.length}/${done.length} case đã giải quyết`, 'var(--green)', 'clock')}${kpi('First response TB', frt.length ? fmtDur(frt.reduce((a, b) => a + b, 0) / frt.length) : '—', 'giờ làm việc', 'var(--blue)', 'send')}${kpi('CSAT trung bình', cs.length ? (cs.reduce((s, c) => s + c.csat.score, 0) / cs.length).toFixed(2) : '—', `${cs.length} phản hồi · ${cs.length ? Math.round(cs.filter(c => c.csat.score >= 4).length / cs.length * 100) : 0}% hài lòng`, '#ca8a04', 'star')}${kpi('Tỉ lệ escalation L3', list.length ? Math.round(list.filter(c => c.level === 3).length / list.length * 100) + '%' : '—', `${list.filter(c => c.level === 3).length} case`, 'var(--red)', 'shield')}</div>
  <div class="grid g3" style="margin-bottom:14px">
    <div class="card"><div class="card-h">Case theo kênh</div><div class="card-b">${hbars(Object.keys(D.ORIGINS).map(o => ({ label: o, value: list.filter(c => c.origin === o).length, color: D.ORIGINS[o].color })).filter(x => x.value))}</div></div>
    <div class="card"><div class="card-h">Case theo trạng thái</div><div class="card-b">${donut(['New', 'Open', 'Pending', 'On Hold', 'Solved', 'Closed'].map(s => ({ label: s, value: list.filter(c => c.status === s).length, color: ST_COLORS[s] })))}</div></div>
    <div class="card"><div class="card-h">Case mới 7 ngày gần nhất</div><div class="card-b">${columns(days)}</div></div>
  </div>
  <div class="grid g3" style="margin-bottom:14px">
    <div class="card"><div class="card-h">Theo loại (Type L1 › L2)</div><div class="card-b">${hbars(Object.entries(t1).sort((a, b) => b[1] - a[1]).map(([k, v]) => ({ label: k, value: v, color: '#7c3aed' })))}</div></div>
    <div class="card"><div class="card-h">Khiếu nại theo cửa hàng</div><div class="card-b">${hbars(byStore)}</div></div>
    <div class="card"><div class="card-h">First response time theo kênh</div><div class="card-b">${Object.entries(rt).map(([o, arr]) => `<div class="hbar"><span>${esc(o)}</span><div class="track"><i style="width:${Math.min(100, arr.reduce((a, b) => a + b, 0) / arr.length / 60 * 100)}%;background:${D.ORIGINS[o].color}"></i></div><b>${fmtDur(arr.reduce((a, b) => a + b, 0) / arr.length)}</b></div>`).join('') || '<span class="muted">—</span>'}</div></div>
  </div>
  <div class="card"><div class="card-h">CSAT & SLA theo agent</div><table class="tbl"><thead><tr><th>Agent</th><th>Case</th><th>Đã giải quyết</th><th>Đạt SLA</th><th>CSAT TB</th><th>Số phản hồi CSAT</th></tr></thead><tbody>
    ${agents.map(x => `<tr><td><div class="row">${avatar(x.a, 22)}${esc(x.a.name)}</div></td><td>${x.n}</td><td>${x.solved}</td><td>${x.solved ? Math.round(x.met / x.solved * 100) + '%' : '—'}</td><td>${x.csat ? `<b>${x.csat.toFixed(2)}</b> <span style="color:#f59e0b">${'★'.repeat(Math.round(x.csat))}</span>` : '—'}</td><td>${x.csn}</td></tr>`).join('')}
  </tbody></table></div>`;
}
function pgKB() {
  const q = UI.kbQ.toLowerCase();
  const list = S.kb.filter(k => !q || (k.title + k.body + k.tags.join(' ')).toLowerCase().includes(q));
  const sel = S.kb.find(k => k.id === UI.kbSel) || list[0];
  const canEdit = ['manager', 'admin'].includes(role());
  return `<div class="page-h"><h1>Knowledge Base</h1><span class="sub">Thư viện nghiệp vụ & script L1 được duyệt</span><div class="right">${canEdit ? `<button class="btn primary" data-act="kb-edit">${ic('plus')}Bài viết mới</button>` : ''}</div></div>
  <div class="grid" style="grid-template-columns:340px 1fr">
    <div class="card"><div class="filters"><input placeholder="Tìm bài viết…" value="${esc(UI.kbQ)}" data-inp="kbQ"></div>${list.map(k => `<div class="conv ${sel && sel.id === k.id ? 'active' : ''}" data-act="kb-sel" data-id="${k.id}"><div><div class="nm">${esc(k.title)}</div><div class="muted small">${esc(k.cat)} · ${k.tags.map(t => '#' + esc(t)).join(' ')}</div></div></div>`).join('')}</div>
    <div class="card">${sel ? `<div class="card-h">${esc(sel.title)}<span class="right">${canEdit ? `<button class="btn sm" data-act="kb-edit" data-id="${sel.id}">Sửa</button>` : ''}</span></div><div class="card-b"><div class="muted small" style="margin-bottom:10px">${esc(sel.cat)} · ${sel.tags.map(t => '#' + esc(t)).join(' ')}</div><div class="kb-body">${esc(sel.body)}</div></div>` : '<div class="empty">Chưa có bài viết</div>'}</div>
  </div>`;
}
function pgTemplates() {
  const canEdit = ['manager', 'admin'].includes(role());
  return `<div class="page-h"><h1>Template / Macro</h1><span class="sub">Mẫu trả lời & auto-reply · biến: {{ten_khach}} {{ma_case}} {{cua_hang}} {{han_xu_ly}} {{phuong_an}}</span><div class="right">${canEdit ? `<button class="btn primary" data-act="tpl-edit">${ic('plus')}Template mới</button>` : ''}</div></div>
  <div class="card"><table class="tbl"><thead><tr><th>Tên</th><th>Nhóm</th><th>Kênh</th><th>Nội dung</th><th></th></tr></thead><tbody>
  ${S.templates.map(t => `<tr><td><b>${esc(t.name)}</b></td><td><span class="badge gp-Normal">${esc(t.cat)}</span></td><td>${esc(t.channel)}</td><td class="small" style="max-width:560px;white-space:pre-wrap">${esc(t.body)}</td><td style="white-space:nowrap">${canEdit ? `<button class="btn sm" data-act="tpl-edit" data-id="${t.id}">Sửa</button> <button class="btn sm ghost" data-act="tpl-del" data-id="${t.id}">Xoá</button>` : ''}</td></tr>`).join('')}
  </tbody></table></div>`;
}
function pgSettings() {
  const t = UI.settingsTab;
  const tabs = [['sla', 'SLA'], ['rules', 'Auto phân loại'], ['assign', 'Phân công'], ['types', 'Type Level 1–4'], ['users', 'User & phân quyền'], ['integrations', 'Tích hợp']];
  let body = '';
  if (t === 'sla') {
    body = `<div class="card-b"><div class="banner info" style="margin:0 0 14px">Cấu hình no-code (Excel #31). Mặc định theo SOP: L1 1 giờ · L2 4 giờ · L3 24 giờ (kế hoạch xử lý). Nhắc nhở theo slide: 25% Remind · 50% Remind 2 · 75% Remind 3 · 100% URGENT.</div>
      <div class="grid g3">${[1, 2, 3].map(l => `<div class="field"><label>SLA Level ${l} (phút)</label><input class="inp" type="number" min="5" data-sla-level="${l}" value="${S.sla.levels[l]}"></div>`).join('')}</div>
      <div class="row" style="margin:6px 0 14px"><button class="toggle ${S.sla.biz ? 'on' : ''}" data-act="toggle-biz"></button><b>Tính SLA theo giờ làm việc</b><span class="muted">(${S.sla.start}:00–${S.sla.end}:00, tạm dừng ngoài giờ)</span></div>
      <div class="grid g3"><div class="field"><label>Giờ bắt đầu</label><input class="inp" type="number" min="0" max="23" data-sla-k="start" value="${S.sla.start}"></div><div class="field"><label>Giờ kết thúc</label><input class="inp" type="number" min="1" max="24" data-sla-k="end" value="${S.sla.end}"></div><div class="field"><label>Cửa sổ cảnh báo trùng (giờ)</label><input class="inp" type="number" min="1" data-sla-k="dupHours" value="${S.sla.dupHours}"></div></div>
      <h4>Mốc nhắc nhở & người nhận email</h4><table class="tbl"><thead><tr><th>Mốc</th><th>Nhãn</th><th>Người nhận</th></tr></thead><tbody><tr><td>25%</td><td>Remind</td><td>Người xử lý</td></tr><tr><td>50%</td><td>Remind 2</td><td>Người xử lý + CS-CX Manager</td></tr><tr><td>75%</td><td>Remind 3</td><td>+ Store Manager (nếu đã chuyển cửa hàng)</td></tr><tr><td>100%</td><td>URGENT</td><td>+ Head of Brand & Comm (nếu L3)</td></tr></tbody></table>
      <div style="margin-top:14px"><button class="btn primary" data-act="save-sla">Lưu cấu hình SLA</button></div></div>`;
  } else if (t === 'rules') {
    body = `<div class="card-b"><div class="banner info" style="margin:0 0 12px">Rule chạy từ trên xuống, rule đầu tiên khớp sẽ được áp dụng (phase 1: phân loại theo text – Excel #24).</div>
      <div class="row" style="margin-bottom:12px"><input class="inp" id="rule-test" style="flex:1" placeholder="Thử rule: nhập nội dung tin nhắn khách…" value="Mua hộp sữa về thấy đã hết hạn sử dụng"><button class="btn" data-act="rule-test">Chạy thử</button></div><div id="rule-result"></div>
      <table class="tbl"><thead><tr><th>#</th><th>Rule</th><th>Từ khoá</th><th>→ Type</th><th>Level</th><th>Group</th><th>Bật</th><th></th></tr></thead><tbody>
      ${S.rules.map((r, k) => `<tr><td>${k + 1}</td><td><b>${esc(r.name)}</b></td><td class="small">${r.kw.map(esc).join(', ')}</td><td class="small">${r.type.filter(Boolean).join(' › ')}</td><td>${lvBadge(r.level)}</td><td>${gpBadge(r.group)}</td><td><button class="toggle ${r.active ? 'on' : ''}" data-act="rule-toggle" data-id="${r.id}"></button></td><td><button class="btn sm ghost" data-act="rule-del" data-id="${r.id}">Xoá</button></td></tr>`).join('')}
      </tbody></table><div style="margin-top:12px"><button class="btn primary" data-act="rule-add">${ic('plus')}Thêm rule</button></div></div>`;
  } else if (t === 'assign') {
    body = `<div class="card-b"><div class="banner warn" style="margin:0 0 12px">Requirement đang ghi "Unclear" – demo hỗ trợ 2 chế độ để business chọn.</div>
      <div class="row" style="margin-bottom:14px"><label class="row"><input type="radio" name="am" data-act="assign-mode" value="least" ${S.sla.assignMode === 'least' ? 'checked' : ''}> Ít case đang mở nhất</label><label class="row"><input type="radio" name="am" data-act="assign-mode" value="rr" ${S.sla.assignMode === 'rr' ? 'checked' : ''}> Round-robin</label></div>
      <table class="tbl"><thead><tr><th>Agent</th><th>Online (nhận case tự động)</th><th>Đang mở</th></tr></thead><tbody>${S.users.filter(u => u.role === 'agent').map(u => `<tr><td><div class="row">${avatar(u, 24)}${esc(u.name)}</div></td><td><button class="toggle ${u.online ? 'on' : ''}" data-act="agent-online" data-id="${u.id}"></button></td><td>${agentLoad(u.id)}</td></tr>`).join('')}</tbody></table></div>`;
  } else if (t === 'types') {
    const T = S.types;
    body = `<div class="card-b tree"><div class="banner info" style="margin:0 0 12px">Cây phân loại 4 cấp, cấu hình được (Excel #11). Bấm "+" để thêm nhánh con.</div><ul style="padding-left:0">${Object.keys(T).map(a => `<li class="n1">${esc(a)} <button class="btn sm ghost" data-act="type-add" data-p="${esc(a)}">+</button><ul>${Object.keys(T[a]).map(b => `<li>${esc(b)} <button class="btn sm ghost" data-act="type-add" data-p="${esc(a)}|${esc(b)}">+</button><ul>${Object.keys(T[a][b]).map(c3 => `<li class="muted">${esc(c3)}${T[a][b][c3].length ? ' → ' + T[a][b][c3].map(esc).join(', ') : ''} <button class="btn sm ghost" data-act="type-add" data-p="${esc(a)}|${esc(b)}|${esc(c3)}">+</button></li>`).join('')}</ul></li>`).join('')}</ul></li>`).join('')}</ul></div>`;
  } else if (t === 'users') {
    const perms = [['Xem & xử lý case', 'agent manager admin'], ['Trả lời khách qua kênh', 'agent manager admin'], ['Xác minh case cửa hàng', 'store storemgr admin'], ['Escalate L3', 'agent manager admin'], ['Xác nhận response team', 'head admin'], ['Duyệt đóng L1/L2', 'manager admin'], ['Duyệt đóng L3', 'president admin'], ['Duyệt gia hạn SLA', 'manager admin'], ['Báo cáo / xuất Excel', 'agent manager admin head president'], ['Sửa KB / Template', 'manager admin'], ['Cấu hình hệ thống', 'admin']];
    const roles = Object.keys(D.ROLE_LABEL);
    body = `<div class="card-b"><h4 style="margin-top:0">Người dùng (dự kiến: 30 CS SSC gồm 1 admin + 63+ tài khoản cửa hàng)</h4><table class="tbl"><thead><tr><th>Người dùng</th><th>Vai trò</th><th>Cửa hàng</th><th>Trạng thái</th></tr></thead><tbody>${S.users.map(u => `<tr><td><div class="row">${avatar(u, 24)}${esc(u.name)}</div></td><td>${D.ROLE_LABEL[u.role]}</td><td>${u.store ? esc(store(u.store).name) : '—'}</td><td>${u.online ? '<span class="badge st-Solved">Active</span>' : '<span class="badge st-Closed">Offline</span>'}</td></tr>`).join('')}</tbody></table>
      <h4>Ma trận phân quyền</h4><table class="tbl perm"><thead><tr><th>Quyền</th>${roles.map(r => `<th>${D.ROLE_LABEL[r]}</th>`).join('')}</tr></thead><tbody>${perms.map(p => `<tr><td>${p[0]}</td>${roles.map(r => `<td>${p[1].split(' ').includes(r) ? '✅' : '·'}</td>`).join('')}</tr>`).join('')}</tbody></table>
      <p class="muted small">Phạm vi dữ liệu: Store CS / Store Manager chỉ thấy case của cửa hàng mình; Head of Brand & Comm và President thấy case Level 3.</p></div>`;
  } else {
    body = `<div class="card-b grid g3">${S.integrations.map(i => `<div class="int-card"><div class="lg" style="background:${i.color}">${i.short}</div><div style="flex:1"><b>${esc(i.name)}</b><div class="muted small">${esc(i.desc)}</div><div class="small">${i.on ? '🟢 Connected · sync ' + rel(now() - 120000) : '⚪ Chưa kết nối'}</div></div><button class="toggle ${i.on ? 'on' : ''}" data-act="int-toggle" data-id="${i.id}"></button></div>`).join('')}</div>`;
  }
  return `<div class="page-h"><h1>Cấu hình hệ thống</h1><span class="sub">Admin · thay đổi không cần code</span><div class="right"><button class="btn" data-act="reset">Reset dữ liệu demo</button></div></div>
    <div class="card"><div class="pill-tabs">${tabs.map(x => `<a class="${t === x[0] ? 'active' : ''}" data-act="stab" data-t="${x[0]}">${x[1]}</a>`).join('')}</div>${body}</div>`;
}

/* ============================================================ modal / toast */
let modalOk = null;
function modal(title, body, okLabel, onOk, opts = {}) {
  closeModal();
  const ov = document.createElement('div'); ov.className = 'overlay'; ov.id = 'overlay';
  ov.innerHTML = `<div class="modal ${opts.wide ? 'wide' : ''} ${opts.cls || ''}"><div class="modal-h">${title}<span class="sp"></span><button class="btn ghost sm" data-act="close-modal">${ic('x')}</button></div><div class="modal-b">${body}</div>${okLabel !== null ? `<div class="modal-f"><button class="btn" data-act="close-modal">Huỷ</button>${okLabel ? `<button class="btn ${opts.okCls || 'primary'}" data-act="modal-ok">${okLabel}</button>` : ''}</div>` : ''}</div>`;
  document.body.appendChild(ov);
  modalOk = onOk;
  const f = ov.querySelector('input,textarea,select'); if (f && !opts.noFocus) f.focus();
}
function closeModal() { const o = $('#overlay'); if (o) o.remove(); modalOk = null; }
const mval = name => { const e = $(`#overlay [name="${name}"]`); return e ? (e.type === 'checkbox' ? e.checked : e.value.trim()) : ''; };
function toast(text, kind) { const box = $('#toasts'); while (box.children.length >= 4) box.firstChild.remove(); const t = document.createElement('div'); t.className = 'toast ' + (kind || ''); t.textContent = text; $('#toasts').appendChild(t); setTimeout(() => t.remove(), 4200); }

function renderDrawer() {
  let d = $('#drawer'); if (!d) { d = document.createElement('div'); d.id = 'drawer'; d.className = 'drawer'; document.body.appendChild(d); }
  const list = S.notifs.filter(forMe);
  d.innerHTML = `<div class="h">${ic('bell')}&nbsp;Thông báo<span class="sp"></span><button class="btn sm ghost" data-act="notif-read">Đánh dấu đã đọc</button><button class="btn sm ghost" data-act="notif">${ic('x')}</button></div><div class="b">${list.map(n => `<div class="notif ${n.read.includes(S.me) ? '' : 'unread'}" data-act="notif-open" data-id="${n.id}"><div>${esc(n.text)}</div><div class="t">${rel(n.at)}${n.caseId ? ' · case #' + n.caseId : ''}</div></div>`).join('') || '<div class="empty">Không có thông báo</div>'}</div>`;
}

/* ============================================================ simulator */
function openSim() {
  const custOpts = `<option value="">🎲 Khách ngẫu nhiên (có sẵn)</option><option value="new">➕ Khách mới (chưa có trong IDM)</option>${S.customers.map(c => `<option value="${c.id}">${esc(c.name)} · ${esc(c.phone)}</option>`).join('')}`;
  modal(`${ic('zap')} Bộ giả lập kênh & thời gian`, `
    <div class="field"><label>Khách hàng</label><select name="simcust">${custOpts}</select></div>
    <h4 style="margin:12px 0 8px">📥 Tin nhắn đến từ kênh (tự tạo case → phân loại → phân công → auto-reply)</h4>
    <div class="grid g3 sim-panel">${D.SCENARIOS.map((s, k) => `<button class="btn" data-act="sim-run" data-k="${k}" style="flex-direction:column;align-items:flex-start;white-space:normal;height:auto">${chanTag(s.origin)}<span class="small" style="font-weight:600">${esc(s.label)}</span></button>`).join('')}</div>
    <div class="field" style="margin-top:10px"><label>…hoặc tự nhập nội dung</label><div class="row"><select name="simorigin" class="inp">${Object.keys(D.ORIGINS).filter(o => !['Outbound', 'Hotline'].includes(o)).map(o => `<option>${o}</option>`).join('')}</select><input name="simtext" class="inp" style="flex:1" placeholder="VD: Tôi bị tính tiền sai giá ở GO! Cần Thơ"><button class="btn primary" data-act="sim-custom">Gửi</button></div></div>
    <h4 style="margin:14px 0 8px">☎ Cuộc gọi đến Hotline 1900 1880 (Xorcom)</h4>
    <button class="btn green" data-act="sim-call">${ic('phone')}Giả lập cuộc gọi đến (screen-pop)</button>
    <h4 style="margin:14px 0 8px">⏩ Tua thời gian (xem SLA nhắc nhở 25/50/75/100%)</h4>
    <div class="row wrap"><button class="btn" data-act="tf" data-m="15">+15 phút</button><button class="btn" data-act="tf" data-m="60">+1 giờ</button><button class="btn" data-act="tf" data-m="240">+4 giờ</button><button class="btn ghost" data-act="tf" data-m="0">Về giờ thực</button><span class="muted small">Đã tua: ${fmtDur(S.timeOffset / 60000)}</span></div>
  `, null, null, { wide: true, noFocus: true });
}
function simCustomer(origin) {
  const v = mval('simcust');
  if (v === 'new') { const names = ['Trịnh Văn Nam', 'Hồ Thị Thanh', 'Kiều Minh Châu', 'Lâm Quốc Bảo', 'Phan Thị Diệu']; return { newCust: { name: names[Math.floor(Math.random() * names.length)] } }; }
  if (v) return { custId: v };
  // random existing B2C customer without an active case on this channel → a new case is created
  let pool = S.customers.filter(c => c.segment === 'B2C' && !S.cases.some(x => x.customerId === c.id && x.origin === origin && isActive(x)));
  if (!pool.length) pool = S.customers.filter(c => c.segment === 'B2C');
  return { custId: pool[Math.floor(Math.random() * pool.length)].id };
}
function simRun(sc) {
  const who = simCustomer(sc.origin);
  if (sc.origin === 'Hotline') { closeModal(); callPop(who, sc); return; }
  const res = inbound({ ...who, origin: sc.origin, oa: sc.oa, text: sc.text, att: sc.att, storeId: sc.store });
  closeModal();
  toast(res.appended ? `💬 Tin nhắn nối vào case #${res.c.id} đang mở` : `📥 Case #${res.c.id} được tạo tự động từ ${sc.origin}`, 'ok');
  UI.inboxSel = res.c.id;
  go(isCS() ? '#/inbox' : '#/cases');
}
function callPop(who, sc) {
  let cu = who.custId ? cust(who.custId) : null;
  const phone = cu ? cu.phone : '0938 555 ' + (100 + Math.floor(Math.random() * 899));
  const openCases = cu ? S.cases.filter(c => c.customerId === cu.id && isOpen(c)) : [];
  const lastOrder = cu ? S.orders.filter(o => o.cust === cu.id)[0] : null;
  window.__call = { who, sc, phone };
  modal(`<span class="ring"></span>&nbsp;Cuộc gọi đến · Hotline 1900 1880`, `
    <div class="row" style="margin-bottom:10px">${avatar({ name: cu ? cu.name : '?', color: '#16a34a' }, 48)}<div><div style="font-size:18px;font-weight:800">${esc(phone)}</div><div>${cu ? `<b>${esc(cu.name)}</b> · ${esc(cu.segment)} · The1 ${esc(cu.the1)} <span class="badge st-Open">IDM</span>` : '<span class="muted">Không tìm thấy trong IDM – khách mới</span>'}</div><div class="muted small">Extension 2041 · ${esc(me().name)}</div></div></div>
    ${openCases.length ? `<div class="banner warn" style="margin:0 0 10px">Khách đang có ${openCases.length} case mở: ${openCases.map(c => `#${c.id} – ${esc(c.subject)}`).join('; ')}</div>` : ''}
    ${lastOrder ? `<div class="order"><div class="h"><span>Đơn gần nhất ${lastOrder.no}</span><span>${fmtMoney(lastOrder.total)}</span></div><div class="muted small">${esc(lastOrder.status)} · ${esc(store(lastOrder.store).name)} · ${esc(lastOrder.items)}</div></div>` : ''}
    <div class="row wrap" style="margin-top:12px"><button class="btn green" data-act="call-accept">${ic('phone')}Nhận cuộc gọi & tạo case</button>${openCases.map(c => `<button class="btn" data-act="call-link" data-id="${c.id}">${ic('link')}Liên kết vào #${c.id}</button>`).join('')}</div>`, null, null, { cls: 'callpop', noFocus: true });
}

/* ============================================================ exports */
function exportCSV(list, name) {
  const head = ['Case Number', 'Customer', 'Phone', 'Store', 'BU', 'Case Origin', 'Channel', 'Type Level 1', 'Type Level 2', 'Type Level 3', 'Type Level 4', 'Level', 'Description', 'Time Opened', 'Time On Hold', 'Time Pending', 'Time Solved', 'Time Closed', 'Status', 'Assignee', 'Group Case', 'SLA', 'CSAT', 'Order No'];
  const q = v => '"' + String(v ?? '').replace(/"/g, '""') + '"';
  const rows = list.map(c => { const cu = cust(c.customerId) || {}; const i = slaInfo(c); return [c.id, cu.name, cu.phone, store(c.store).name, c.bu, c.origin, c.channel, ...c.type, 'Level ' + c.level, c.description, fmtT(c.createdAt), fmtT(c.times.onHold), fmtT(c.times.pending), fmtT(c.times.solved), fmtT(c.times.closed), c.status, (user(c.assignee) || {}).name || '', c.group, i.state === 'done' ? (i.met ? 'Done' : 'Breached') : (i.state === 'br' ? 'Breached' : 'Running ' + Math.round(i.pct * 100) + '%'), c.csat ? c.csat.score : '', c.orderNo]; });
  const csv = '﻿' + [head, ...rows].map(r => r.map(q).join(',')).join('\r\n');
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' })); a.download = name; a.click();
  toast(`Đã xuất ${list.length} case ra ${name}`, 'ok');
}

/* ============================================================ actions */
const A = {
  'close-modal': () => closeModal(),
  'modal-ok': () => { if (modalOk) { const keep = modalOk(); if (keep !== false) closeModal(); render(); } },
  notif: () => { UI.drawer = !UI.drawer; render(); },
  'notif-read': () => { S.notifs.forEach(n => { if (forMe(n) && !n.read.includes(S.me)) n.read.push(S.me); }); save(); render(); },
  'notif-open': el => { const n = S.notifs.find(x => x.id === el.dataset.id); if (n) { if (!n.read.includes(S.me)) n.read.push(S.me); save(); if (n.caseId) go('#/case/' + n.caseId); else render(); } },
  sim: () => openSim(),
  'sim-run': el => simRun(D.SCENARIOS[Number(el.dataset.k)]),
  'sim-custom': () => { const text = mval('simtext'); if (!text) { toast('Nhập nội dung tin nhắn', 'err'); return; } simRun({ origin: mval('simorigin'), text }); },
  'sim-call': () => { const who = simCustomer('Hotline'); closeModal(); callPop(who, null); },
  'call-accept': () => {
    const { who, sc, phone } = window.__call;
    let w = who; if (!who.custId) w = { newCust: { ...(who.newCust || { name: 'Khách gọi hotline' }), phone } };
    const res = inbound({ ...w, origin: 'Hotline', text: sc ? sc.text : '[Cuộc gọi đến] – agent đang ghi nhận nội dung…', storeId: sc ? sc.store : undefined, silent: true });
    const c = res.c; c.assignee = S.me; c.call = { active: true, start: now() }; c.status = 'Open'; c.times.opened = now();
    sys(c, `☎ Cuộc gọi đến từ ${phone} – Xorcom call ID X${Math.floor(Math.random() * 1e6)} – nhận bởi ${me().name}`);
    log(c, 'Nhận cuộc gọi', 'Screen-pop Xorcom'); save(); closeModal(); toast(`Case #${c.id} tạo từ cuộc gọi đến`, 'ok'); go('#/case/' + c.id);
  },
  'call-link': el => { const c = getCase(el.dataset.id); const { phone } = window.__call; c.call = { active: true, start: now() }; sys(c, `☎ Cuộc gọi đến từ ${phone} được liên kết vào case`); log(c, 'Liên kết cuộc gọi', phone); save(); closeModal(); go('#/case/' + c.id); },
  'end-call': el => {
    const c = getCase(el.dataset.id); const dur = Math.max(1, Math.round((now() - c.call.start) / 1000)); c.call.active = false;
    const rec = `recording_${c.id}_${Date.now() % 100000}.wav`; c.attachments.push({ name: rec, at: now(), by: 'Xorcom' });
    const score = 3 + Math.floor(Math.random() * 3);
    c.messages.push({ id: uid('m'), dir: 'in', text: `[Cuộc gọi kết thúc · ${Math.floor(dur / 60)}:${pad(dur % 60)}] Recording đã lưu.`, at: now(), author: (cust(c.customerId) || {}).name, att: [rec] });
    c.csat = { score, via: 'IVR Xorcom', at: now() + 30000 };
    sys(c, `Xorcom gửi recording + điểm CSAT IVR: ${score}/5`); log(c, 'Kết thúc cuộc gọi', `${dur}s, CSAT IVR ${score}`); save(); render();
  },
  'call-out': el => { const c = getCase(el.dataset.id); const cu = cust(c.customerId); c.call = { active: true, start: now() }; sys(c, `↗ Gọi ra ${cu.phone} từ đầu số FPT (outbound) – cuộc gọi tự liên kết vào case`); log(c, 'Gọi ra', cu.phone); save(); render(); },
  tf: el => { const m = Number(el.dataset.m); if (m === 0) S.timeOffset = 0; else S.timeOffset += m * 60000; save(); closeModal(); tick(true); render(); toast(m ? `⏩ Đã tua thêm ${fmtDur(m)} – SLA engine chạy lại` : 'Đã về giờ thực', 'ok'); },
  view: el => { UI.caseView = el.dataset.v; UI.selected.clear(); render(); },
  'clear-f': () => { Object.assign(UI, { fStatus: '', fOrigin: '', fLevel: '', fStore: '', fAgent: '', caseQ: '' }); render(); },
  'inbox-sel': el => { UI.inboxSel = Number(el.dataset.id); render(); },
  rtab: el => { UI.rightTab = el.dataset.t; render(); },
  tl: el => { UI.tlFilter = el.dataset.f; render(); },
  mode: el => { UI.mode[el.dataset.id] = el.dataset.m; render(); },
  take: el => { const c = getCase(el.dataset.id); c.assignee = S.me; if (c.status === 'New') { c.status = 'Open'; c.times.opened = now(); } log(c, 'Nhận case', me().name); sys(c, `${me().name} tự nhận case`); save(); go('#/case/' + c.id); },
  send: el => {
    const c = getCase(el.dataset.id); const txt = (UI.drafts[c.id] || '').trim(); const mode = UI.mode[c.id] || (isCS() ? 'reply' : 'note');
    const att = UI.pendingAtt[c.id] || [];
    if (!txt && !att.length) { toast('Nhập nội dung trước khi gửi', 'err'); return; }
    const u = me(); const isStoreUser = ['store', 'storemgr'].includes(u.role);
    const dir = mode === 'reply' ? 'out' : (isStoreUser ? 'store' : 'note');
    c.messages.push({ id: uid('m'), dir, text: txt, at: now(), author: u.name + (isStoreUser ? ' · ' + store(u.store).name : ''), att });
    att.forEach(x => c.attachments.push({ name: x, at: now(), by: u.name }));
    if (mode === 'reply') { if (!c.firstResponseAt) c.firstResponseAt = now(); if (c.status === 'New') { c.status = 'Open'; c.times.opened = now(); } log(c, 'Trả lời khách', 'qua ' + c.origin); toast(`Đã gửi qua ${(D.ORIGINS[c.origin] || {}).replyVia}`, 'ok'); }
    else { log(c, 'Ghi chú nội bộ', txt.slice(0, 60)); const tagged = S.users.filter(x => txt.includes('@' + x.name)); tagged.forEach(x => pushNotif(`🔔 ${u.name} nhắc đến bạn trong case #${c.id}`, c.id, [x.id], true)); if (tagged.length) toast(`Đã thông báo: ${tagged.map(x => x.name).join(', ')}`, 'ok'); if (isStoreUser) pushNotif(`🏬 ${store(u.store).name} cập nhật case #${c.id}`, c.id, [c.assignee || 'manager'], true); }
    UI.drafts[c.id] = ''; UI.pendingAtt[c.id] = []; c.updatedAt = now(); save(); render();
  },
  'sim-reply': el => { const c = getCase(el.dataset.id); const cu = cust(c.customerId); const text = c.status === 'Solved' ? 'Mình vẫn chưa nhận được tiền hoàn, shop kiểm tra lại giúp mình.' : 'Dạ vâng, mình đồng ý với phương án shop đưa ra. Cảm ơn shop!'; inbound({ custId: cu.id, origin: c.origin, text }); if (c.origin === 'Hotline') { c.messages.push({ id: uid('m'), dir: 'in', text, at: now(), author: cu.name, att: [] }); c.updatedAt = now(); save(); } render(); },
  'sim-csat': el => { const c = getCase(el.dataset.id); modal('⭐ Khách đánh giá CSAT (giả lập)', `<p class="muted">Khách nhận link khảo sát qua ${esc((D.ORIGINS[c.origin] || {}).replyVia)}.</p><div class="stars">${[1, 2, 3, 4, 5].map(k => `<button data-act="csat-pick" data-id="${c.id}" data-s="${k}" title="${k} sao">☆</button>`).join('')}</div><div class="field" style="margin-top:10px"><label>Góp ý</label><input name="csatc" placeholder="VD: Nhân viên hỗ trợ nhanh"></div>`, null, null, { noFocus: true }); },
  'csat-pick': el => { const c = getCase(el.dataset.id); const s = Number(el.dataset.s); c.csat = { score: s, via: 'Khảo sát ' + c.origin, at: now(), comment: mval('csatc') }; sys(c, `Khách chấm CSAT ${s}/5${c.csat.comment ? ' – "' + c.csat.comment + '"' : ''}`); log(c, 'CSAT', s + '/5', 'Khách hàng'); if (s <= 2) pushNotif(`😞 CSAT thấp (${s}/5) case #${c.id} – cần follow-up`, c.id, ['manager']); save(); closeModal(); render(); },
  'save-case': el => {
    const c = getCase(el.dataset.id); const f = $('#case-form'); const g = n => f.elements[n] ? f.elements[n].value.trim() : '';
    const type = [g('t1'), g('t2'), g('t3'), g('t4')];
    if (type[1] === 'Product quality' && !g('icode')) { toast('Item code là bắt buộc với khiếu nại chất lượng sản phẩm (SOP Step 3)', 'err'); return; }
    const before = JSON.stringify([c.subject, c.store, c.channel, c.type, c.level, c.group, c.orderNo]);
    const lvOld = c.level;
    Object.assign(c, { subject: g('subject'), store: g('store'), bu: store(g('store')).bu, channel: g('channel'), type, level: Number(g('level')), group: g('group'), orderNo: g('orderNo'), description: g('description') });
    c.item = { name: g('iname') || c.item.name, barcode: g('ibarcode') || c.item.barcode, code: g('icode') || c.item.code };
    if (before !== JSON.stringify([c.subject, c.store, c.channel, c.type, c.level, c.group, c.orderNo])) log(c, 'Cập nhật thông tin', `Type: ${type.filter(Boolean).join(' › ')}; Level ${c.level}; ${c.group}`);
    if (c.level !== lvOld) { sys(c, `Phân loại lại: Level ${lvOld} → Level ${c.level} · SLA mới ${fmtDur(slaMinutes(c))}`); c.reminders = S.sla.reminders.filter(r => slaInfo(c).pct * 100 >= r); if (c.level === 3 && !c.escalation) toast('Level 3: hãy bấm "Escalate L3" để thông báo Head of Brand & Comm', 'warn'); }
    save(); toast('Đã lưu case #' + c.id, 'ok'); render();
  },
  'link-order': el => { const c = getCase(el.dataset.id); c.orderNo = el.dataset.o; log(c, 'Gắn đơn hàng', c.orderNo); sys(c, `Gắn đơn hàng ${c.orderNo} (OMS)`); save(); render(); },
  'to-store': el => {
    const c = getCase(el.dataset.id);
    modal(`${ic('store')} Chuyển case cho cửa hàng xác minh (Level 2)`, `<div class="banner info" style="margin:0 0 10px">Thay thế Telegram (SOP Step 6). Cửa hàng phải xác nhận và nêu thời điểm phản hồi tiếp theo.</div>
      <div class="field"><label>Cửa hàng</label><select name="st">${S.stores.map(s => `<option value="${s.id}" ${s.id === c.store ? 'selected' : ''}>${esc(s.name)}</option>`).join('')}</select></div>
      <div class="field"><label>Yêu cầu xác minh</label><textarea name="note" rows="3">Nhờ cửa hàng xác minh: ${esc(c.subject)}. Đề xuất phương án xử lý cho khách.</textarea></div>
      <div class="muted small">Hạn phản hồi = hạn SLA Level 2: <b>${fmtT(addBiz(c.createdAt, S.sla.levels[2] + c.slaExtend))}</b></div>`, 'Chuyển cửa hàng', () => {
      const st = mval('st'); const lvOld = c.level; if (c.level < 2) c.level = 2;
      c.storeTask = { store: st, status: 'Sent', sentAt: now(), note: mval('note'), by: S.me }; c.store = st; c.bu = store(st).bu;
      c.status = 'Pending'; c.times.pending = now();
      sys(c, `Đã chuyển ${store(st).name} xác minh${lvOld < 2 ? ' · nâng Level 1 → 2' : ''}`); log(c, 'Chuyển cửa hàng', store(st).name);
      c.messages.push({ id: uid('m'), dir: 'note', text: '📨 Yêu cầu gửi cửa hàng: ' + mval('note'), at: now(), author: me().name, att: [] });
      pushNotif(`📨 Case L2 mới #${c.id} cần ${store(st).name} xác minh`, c.id, S.users.filter(u => u.store === st).map(u => u.id), true);
      save(); toast(`Đã chuyển ${store(st).name} – cửa hàng nhận thông báo trên CRM`, 'ok');
    });
  },
  'store-ack': el => {
    const c = getCase(el.dataset.id);
    modal('Xác nhận task & hẹn thời điểm phản hồi', `<div class="field"><label>Sẽ phản hồi kết quả trong</label><select name="nx"><option value="30">30 phút</option><option value="60" selected>1 giờ</option><option value="120">2 giờ</option></select></div>`, 'Xác nhận', () => {
      const m = Number(mval('nx')); Object.assign(c.storeTask, { status: 'Acknowledged', ackAt: now(), nextUpdate: now() + m * 60000 });
      c.messages.push({ id: uid('m'), dir: 'store', text: `Đã nhận task. Sẽ phản hồi trước ${fmtHM(c.storeTask.nextUpdate)}.`, at: now(), author: me().name + ' · ' + store(c.storeTask.store).name, att: [] });
      log(c, 'Cửa hàng xác nhận', 'hẹn ' + fmtHM(c.storeTask.nextUpdate)); pushNotif(`🏬 ${store(c.storeTask.store).name} đã nhận case #${c.id}`, c.id, [c.assignee || 'manager'], true); save();
    });
  },
  'store-resp': el => {
    const c = getCase(el.dataset.id);
    modal('Gửi kết quả xác minh cho SSC CS', `<div class="field"><label>Nguyên nhân <span class="req">*</span></label><textarea name="cause" rows="2"></textarea></div><div class="field"><label>Hành động khắc phục</label><textarea name="action" rows="2"></textarea></div><div class="field"><label>Phương án đề xuất cho khách <span class="req">*</span></label><textarea name="prop" rows="2"></textarea></div><div class="field"><label>Bằng chứng</label><input name="ev" placeholder="Tên file (VD: anh-ke-hang.jpg)"></div>`, 'Gửi kết quả', () => {
      if (!mval('cause') || !mval('prop')) { toast('Cần nhập nguyên nhân và phương án', 'err'); return false; }
      Object.assign(c.storeTask, { status: 'Responded', respondedAt: now(), cause: mval('cause'), action: mval('action'), proposal: mval('prop') });
      const ev = mval('ev'); if (ev) c.attachments.push({ name: ev, at: now(), by: me().name });
      c.messages.push({ id: uid('m'), dir: 'store', text: `KẾT QUẢ XÁC MINH\n• Nguyên nhân: ${mval('cause')}\n• Hành động khắc phục: ${mval('action') || '—'}\n• Đề xuất: ${mval('prop')}`, at: now(), author: me().name + ' · ' + store(c.storeTask.store).name, att: ev ? [ev] : [] });
      if (c.status === 'Pending') { c.status = 'Open'; }
      log(c, 'Cửa hàng gửi kết quả', mval('prop')); pushNotif(`✅ ${store(c.storeTask.store).name} đã gửi kết quả xác minh case #${c.id}`, c.id, [c.assignee || 'manager'], true); save(); toast('Đã gửi kết quả cho SSC CS', 'ok');
    });
  },
  'store-ext': el => {
    const c = getCase(el.dataset.id); const max = S.sla.levels[c.level];
    modal('Báo trễ & đề xuất gia hạn (SOP §7)', `<div class="banner warn" style="margin:0 0 10px">Thời gian gia hạn không được vượt quá thời lượng SLA chuẩn của level (${fmtDur(max)}). Case vẫn phải mở.</div><div class="field"><label>Lý do / vướng mắc</label><textarea name="r" rows="2">Đang chờ trích xuất camera từ bộ phận An ninh</textarea></div><div class="field"><label>Gia hạn thêm (phút, tối đa ${max})</label><input name="m" type="number" value="${Math.min(120, max)}" max="${max}"></div>`, 'Gửi đề xuất', () => {
      const m = Math.min(max, Number(mval('m')) || 60); c.storeTask.ext = { mins: m, reason: mval('r'), status: 'Requested', at: now() };
      c.messages.push({ id: uid('m'), dir: 'store', text: `⏱ Báo trễ: ${mval('r')}. Đề xuất gia hạn +${fmtDur(m)}.`, at: now(), author: me().name, att: [] });
      log(c, 'Đề xuất gia hạn', `+${m}p`); pushNotif(`⏱ ${store(c.storeTask.store).name} đề xuất gia hạn case #${c.id}`, c.id, ['manager'], true); save();
    });
  },
  'ext-approve': el => { const c = getCase(el.dataset.id); const e = c.storeTask.ext; e.status = 'Approved'; c.slaExtend = (c.slaExtend || 0) + e.mins; c.slaBreachRecorded = true; c.reminders = S.sla.reminders.filter(r => slaInfo(c).pct * 100 >= r); sys(c, `CS-CX Manager duyệt gia hạn +${fmtDur(e.mins)} (commit deadline ${fmtT(slaInfo(c).due)}) – ghi nhận vi phạm SLA gốc`); log(c, 'Duyệt gia hạn', '+' + e.mins + 'p'); save(); render(); toast('Đã duyệt gia hạn', 'ok'); },
  escalate: el => {
    const c = getCase(el.dataset.id); const guess = (S.rules.find(r => r.level === 3 && r.kw.some(k => (c.description + c.subject).toLowerCase().includes(k))) || {}).esc || 'other';
    modal(`${ic('alert')} Escalate Level 3`, `<div class="banner danger" style="margin:0 0 10px">SOP: thông báo ngay Head of Brand & Communication. Không chờ đủ thông tin mới escalate.</div>
      <div class="field"><label>Loại sự vụ</label><select name="et" data-chg="esc-type">${Object.entries(D.ESC_MATRIX).map(([k, v]) => `<option value="${k}" ${k === guess ? 'selected' : ''}>${v.label}</option>`).join('')}</select></div>
      <div id="esc-preview" class="kv" style="margin-bottom:10px"><span class="k">Lead</span><span>${D.ESC_MATRIX[guess].lead}</span><span class="k">Support</span><span>${D.ESC_MATRIX[guess].support}</span></div>
      <div class="field"><label>Thông tin ban đầu</label><textarea name="n" rows="3">${esc(c.subject)}</textarea></div>`, 'Escalate & thông báo', () => {
      const et = mval('et'); const m = D.ESC_MATRIX[et];
      c.level = 3; c.group = 'Risk'; c.escalation = { type: et, lead: m.lead, support: m.support, at: now(), by: S.me, confirmed: false, note: mval('n') };
      c.reminders = S.sla.reminders.filter(r => slaInfo(c).pct * 100 >= r);
      sys(c, `⚠ Escalate Level 3 (${m.label}) – đã gửi email + thông báo khẩn tới Head of Brand & Communication · gợi ý Lead: ${m.lead}`); log(c, 'Escalate L3', m.label);
      pushNotif(`🚨 Case L3 #${c.id} – ${m.label}: cần lập response team`, c.id, ['head', 'manager'], true); save(); toast('Đã escalate L3 và thông báo Head of Brand & Comm', 'warn');
    }, { okCls: 'primary' });
  },
  'confirm-team': el => {
    const c = getCase(el.dataset.id); const e = c.escalation;
    modal('Xác nhận response team (Head of Brand & Comm)', `<div class="field"><label>Owner (Lead)</label><input name="lead" value="${esc(e.lead)}"></div><div class="field"><label>Thành viên</label><div class="row wrap">${['QHS', 'Security', 'Legal', 'IT', 'Commercial', 'Quality', 'PR', 'Store Manager'].map(x => `<label class="row"><input type="checkbox" name="m_${x}" ${e.support.includes(x) || x === 'Store Manager' ? 'checked' : ''}>${x}</label>`).join('')}</div></div><div class="field"><label>Next actions</label><textarea name="next" rows="2">Liên hệ khách trong 1 giờ; thu thập bằng chứng; chuẩn bị holding statement (PR).</textarea></div>`, 'Xác nhận', () => {
      e.lead = mval('lead'); e.team = ['QHS', 'Security', 'Legal', 'IT', 'Commercial', 'Quality', 'PR', 'Store Manager'].filter(x => mval('m_' + x)); e.next = mval('next'); e.confirmed = true; e.confirmedAt = now();
      sys(c, `Response team xác nhận bởi ${me().name} · Lead: ${e.lead} · ${e.team.join(', ')}`); log(c, 'Xác nhận response team', e.team.join(', '));
      pushNotif(`✅ Response team case #${c.id} đã được lập`, c.id, [c.assignee || 'manager', 'storemgr'], true); save();
    });
  },
  'l3-plan': el => { const c = getCase(el.dataset.id); modal('Kế hoạch xử lý chính thức (≤ 24h)', `<div class="field"><label>Kế hoạch</label><textarea name="p" rows="4">Đã thu hồi lô hàng liên quan; gửi mẫu kiểm nghiệm; thăm hỏi khách tại nhà; hỗ trợ chi phí y tế theo chính sách.</textarea></div>`, 'Lưu kế hoạch', () => { c.escalation.plan = { text: mval('p'), at: now(), by: S.me }; sys(c, `Store Manager cập nhật kế hoạch xử lý L3`); log(c, 'Kế hoạch L3', mval('p').slice(0, 60)); save(); }); },
  'req-close': el => {
    const c = getCase(el.dataset.id); const ap = c.level === 3 ? 'Food Retail President' : 'CS-CX Manager';
    const items = ['Khách đã xác nhận (lời nói / email / tin nhắn) đồng ý với phương án', 'Không còn hành động nào cần thực hiện', 'Case đã được ghi nhận đầy đủ trên hệ thống', 'Bộ phận liên quan (cửa hàng / SSC) đã xác nhận đồng ý'];
    modal(`${ic('check')} Yêu cầu đóng case – duyệt bởi ${ap}`, `${!c.csat ? '<div class="banner warn" style="margin:0 0 10px">Chưa có điểm CSAT của khách (SOP Step 13). Vẫn có thể gửi duyệt.</div>' : `<div class="banner ok" style="margin:0 0 10px">CSAT: ${c.csat.score}/5</div>`}
      ${items.map((x, k) => `<label class="check"><input type="checkbox" name="ck${k}">${x}</label>`).join('')}
      <div class="field"><label>Bằng chứng phê duyệt</label><input name="ev" value="Khách xác nhận qua ${esc(c.origin)} lúc ${fmtHM(now())}"></div>`, 'Gửi duyệt', () => {
      const ck = [0, 1, 2, 3].map(k => mval('ck' + k)); if (ck.some(x => !x)) { toast('Cần đáp ứng đủ 4 tiêu chí đóng case (SOP Step 14)', 'err'); return false; }
      c.closure = { status: 'Pending', requestedAt: now(), by: S.me, approverRole: c.level === 3 ? 'president' : 'manager', checklist: ck.map(Number), evidence: mval('ev') };
      sys(c, `Đã gửi yêu cầu duyệt đóng tới ${ap}`); log(c, 'Yêu cầu đóng', ap); pushNotif(`📝 Yêu cầu duyệt đóng case #${c.id}`, c.id, [c.closure.approverRole], true); save(); toast('Đã gửi yêu cầu duyệt đóng', 'ok');
    }, { okCls: 'green' });
  },
  approve: el => { const c = getCase(el.dataset.id); Object.assign(c.closure, { status: 'Approved', approvedBy: S.me, at: now() }); c.status = 'Closed'; c.times.closed = now(); sys(c, `✅ Case Closed – phê duyệt bởi ${me().name} (${D.ROLE_LABEL[role()]})`); log(c, 'Duyệt đóng', D.ROLE_LABEL[role()]); pushNotif(`✅ Case #${c.id} đã được duyệt đóng`, c.id, [c.closure.by], true); save(); render(); toast(`Đã duyệt đóng case #${c.id}`, 'ok'); },
  reject: el => { const c = getCase(el.dataset.id); modal('Từ chối yêu cầu đóng', `<div class="field"><label>Lý do</label><textarea name="r" rows="3">Chưa có xác nhận của cửa hàng về hành động khắc phục.</textarea></div>`, 'Từ chối', () => { c.closure.status = 'Rejected'; c.closure.note = mval('r'); c.status = 'Open'; c.times.solved = null; sys(c, `Yêu cầu đóng bị từ chối: ${mval('r')} → case mở lại`); log(c, 'Từ chối đóng', mval('r')); pushNotif(`↩ Yêu cầu đóng case #${c.id} bị từ chối`, c.id, [c.closure.by], true); save(); }); },
  appeal: el => { const c = getCase(el.dataset.id); modal('Khách không đồng ý phương án', `<div class="banner info" style="margin:0 0 10px">Hướng dẫn khách: có thể chuyển khiếu nại tới Senior Complaint Resolution Team qua email crv.dvkh@ hoặc thư bảo đảm. Head of BrandCom + Store Manager review trong 1 ngày làm việc.</div><div class="field"><label>Lý do khách không đồng ý</label><textarea name="r" rows="3">Khách muốn được hoàn tiền 100% thay vì voucher.</textarea></div>`, 'Ghi nhận appeal', () => { c.appeal = { reason: mval('r'), at: now(), due: addBiz(now(), S.sla.end - S.sla.start) * 1 }; c.status = 'Open'; c.times.solved = null; sys(c, 'Ghi nhận appeal – giao Head of Brand & Comm + Store Manager review, thông báo DO'); log(c, 'Appeal', mval('r')); pushNotif(`⚖ Appeal case #${c.id} cần review trong 1 ngày làm việc`, c.id, ['head', 'storemgr'], true); save(); }); },
  'appeal-result': el => { const c = getCase(el.dataset.id); modal('Kết quả review appeal', `<div class="field"><label>Kết quả</label><textarea name="r" rows="3">Đồng ý hoàn tiền 100% cho khách, SSC CS gửi văn bản phản hồi chính thức.</textarea></div>`, 'Gửi', () => { c.appeal.result = mval('r'); c.appeal.resultAt = now(); sys(c, 'Kết quả review appeal: ' + mval('r')); log(c, 'Kết quả appeal', mval('r')); pushNotif(`⚖ Đã có kết quả review appeal case #${c.id} – gửi văn bản cho khách trong 1 ngày LV`, c.id, [c.assignee || 'manager'], true); save(); }); },
  spam: el => { const c = getCase(el.dataset.id); if (!confirm('Đánh dấu case #' + c.id + ' là Spam và đóng?')) return; c.type = ['Spam', 'Spam', '', '']; c.status = 'Closed'; c.times.closed = now(); c.times.solved = c.times.solved || now(); sys(c, 'Đánh dấu Spam – đóng case, không tính vào báo cáo khiếu nại'); log(c, 'Spam', ''); save(); render(); },
  the1: el => { const c = getCase(el.dataset.id); const on = S.integrations.find(i => i.id === 'the1').on; if (!on) { toast('Tích hợp The1 (Salesforce) chưa kết nối – bật trong Cấu hình › Tích hợp', 'err'); return; } c.the1Ref = 'SF-' + Math.floor(100000 + Math.random() * 899999); sys(c, `↗ Đã chuyển case sang The1 CRM (Salesforce) – mã tham chiếu ${c.the1Ref}`); log(c, 'Chuyển The1', c.the1Ref); save(); render(); },
  'merge-dup': el => { const c = getCase(el.dataset.id); UI.selected = new Set([c.id, ...c.dup.filter(id => { const x = getCase(id); return x && isOpen(x); })]); A.merge(); },
  merge: () => {
    const ids = [...UI.selected].filter(id => { const c = getCase(id); return c && isActive(c); });
    if (ids.length < 2) { toast('Chọn ít nhất 2 case đang mở để gộp', 'err'); return; }
    const cs = ids.map(getCase); const diff = new Set(cs.map(c => c.customerId)).size > 1;
    modal(`${ic('merge')} Gộp ${ids.length} case`, `${diff ? '<div class="banner warn" style="margin:0 0 10px">⚠ Các case thuộc khách hàng khác nhau – kiểm tra kỹ trước khi gộp.</div>' : ''}<p>Chọn case chính – hội thoại, file, ghi chú và log của các case còn lại sẽ được gộp vào case chính:</p>${cs.map((c, k) => `<label class="check"><input type="radio" name="primary" value="${c.id}" ${k === 0 ? 'checked' : ''}><span><b>#${c.id}</b> ${chanTag(c.origin)} ${esc(c.subject)} <span class="muted">· ${fmtT(c.createdAt)}</span></span></label>`).join('')}`, 'Gộp case', () => {
      const pid = Number($('#overlay input[name="primary"]:checked').value); const p = getCase(pid);
      cs.filter(c => c.id !== pid).forEach(c => {
        p.messages.push(...c.messages.map(m => ({ ...m, text: m.dir === 'sys' ? `[#${c.id}] ${m.text}` : m.text })));
        p.attachments.push(...c.attachments); p.log.push(...c.log.map(l => ({ ...l, detail: `[#${c.id}] ${l.detail}` })));
        c.status = 'Merged'; c.mergedInto = pid; c.times.closed = now(); sys(c, `Đã gộp vào case #${pid}`); log(c, 'Merge', '→ #' + pid);
        p.dup = p.dup.filter(d => d !== c.id);
      });
      p.dup = []; sys(p, `Đã gộp case ${cs.filter(c => c.id !== pid).map(c => '#' + c.id).join(', ')} vào case này`); log(p, 'Merge', cs.map(c => c.id).join(', '));
      p.updatedAt = now(); UI.selected.clear(); save(); toast(`Đã gộp vào #${pid}`, 'ok'); setTimeout(() => go('#/case/' + pid), 0);
    });
  },
  'new-case': el => {
    const cid = el.dataset.cust || '';
    modal(`${ic('plus')} Tạo case thủ công`, `<div class="field"><label>Khách hàng</label><select name="cu"><option value="">➕ Khách mới</option>${S.customers.map(c => `<option value="${c.id}" ${c.id === cid ? 'selected' : ''}>${esc(c.name)} · ${esc(c.phone)}</option>`).join('')}</select></div>
      <div class="f2"><div class="field"><label>Tên khách mới</label><input name="nn" placeholder="(nếu khách mới)"></div><div class="field"><label>SĐT khách mới</label><input name="np" placeholder="09xx xxx xxx"></div></div>
      <div class="f2"><div class="field"><label>Kênh liên hệ</label><select name="or">${Object.keys(D.ORIGINS).map(o => `<option>${o}</option>`).join('')}</select></div><div class="field"><label>Cửa hàng</label><select name="st">${S.stores.map(s => `<option value="${s.id}">${esc(s.name)}</option>`).join('')}</select></div></div>
      <div class="field"><label>Nội dung <span class="req">*</span></label><textarea name="tx" rows="4" placeholder="Hệ thống sẽ tự phân loại theo rule…"></textarea></div>`, 'Tạo case', () => {
      const tx = mval('tx'); if (!tx) { toast('Nhập nội dung case', 'err'); return false; }
      const res = inbound({ custId: mval('cu') || null, newCust: { name: mval('nn') || 'Khách mới', phone: mval('np') || undefined }, origin: mval('or'), text: tx, storeId: mval('st'), silent: true });
      const c = res.c; if (!res.appended) { c.assignee = c.assignee || S.me; c.messages = c.messages.filter(m => !m.auto); }
      save(); toast(`Đã tạo case #${c.id}`, 'ok'); setTimeout(() => go('#/case/' + c.id), 0);
    });
  },
  export: () => exportCSV(filteredCases(), `CS_Data_Collection_${new Date(now()).toISOString().slice(0, 10)}.csv`),
  'export-report': () => exportCSV(reportCases(), `CS_Report_${UI.reportRange}d_${new Date(now()).toISOString().slice(0, 10)}.csv`),
  'kb-sel': el => { UI.kbSel = el.dataset.id; render(); },
  'kb-view': el => { const k = S.kb.find(x => x.id === el.dataset.id); const cid = el.dataset.case; modal('📘 ' + esc(k.title), `<div class="kb-body">${esc(k.body)}</div>`, 'Chèn vào trả lời', () => { UI.drafts[cid] = ((UI.drafts[cid] || '') + '\n' + k.body).trim(); }); },
  'kb-edit': el => { const k = S.kb.find(x => x.id === el.dataset.id) || { id: '', title: '', cat: 'Script', tags: [], body: '' }; modal(k.id ? 'Sửa bài viết' : 'Bài viết mới', `<div class="field"><label>Tiêu đề</label><input name="t" value="${esc(k.title)}"></div><div class="f2"><div class="field"><label>Danh mục</label><input name="c" value="${esc(k.cat)}"></div><div class="field"><label>Tags (phân cách dấu phẩy)</label><input name="g" value="${esc(k.tags.join(', '))}"></div></div><div class="field"><label>Nội dung</label><textarea name="b" rows="8">${esc(k.body)}</textarea></div>`, 'Lưu', () => { const o = { title: mval('t'), cat: mval('c'), tags: mval('g').split(',').map(s => s.trim()).filter(Boolean), body: mval('b') }; if (k.id) Object.assign(k, o); else { o.id = uid('k'); S.kb.unshift(o); UI.kbSel = o.id; } save(); toast('Đã lưu bài viết', 'ok'); }); },
  'tpl-edit': el => { const t = S.templates.find(x => x.id === el.dataset.id) || { id: '', name: '', cat: 'Complaint', channel: 'Tất cả', body: '' }; modal(t.id ? 'Sửa template' : 'Template mới', `<div class="field"><label>Tên</label><input name="n" value="${esc(t.name)}"></div><div class="f2"><div class="field"><label>Nhóm</label><input name="c" value="${esc(t.cat)}"></div><div class="field"><label>Kênh</label><select name="ch">${['Tất cả', 'Chat', 'Email', 'SMS/ZNS'].map(x => `<option ${x === t.channel ? 'selected' : ''}>${x}</option>`).join('')}</select></div></div><div class="field"><label>Nội dung</label><textarea name="b" rows="6">${esc(t.body)}</textarea></div><div class="muted small">Biến: {{ten_khach}} {{ma_case}} {{cua_hang}} {{han_xu_ly}} {{phuong_an}}</div>`, 'Lưu', () => { const o = { name: mval('n'), cat: mval('c'), channel: mval('ch'), body: mval('b') }; if (t.id) Object.assign(t, o); else S.templates.push({ id: uid('t'), ...o }); save(); toast('Đã lưu template', 'ok'); }); },
  'tpl-del': el => { if (!confirm('Xoá template này?')) return; S.templates = S.templates.filter(t => t.id !== el.dataset.id); save(); render(); },
  stab: el => { UI.settingsTab = el.dataset.t; render(); },
  'toggle-biz': () => { S.sla.biz = !S.sla.biz; save(); render(); toast(S.sla.biz ? 'SLA tính theo giờ làm việc' : 'SLA tính 24/7', 'ok'); },
  'save-sla': () => { document.querySelectorAll('[data-sla-level]').forEach(i => S.sla.levels[i.dataset.slaLevel] = Math.max(5, Number(i.value))); document.querySelectorAll('[data-sla-k]').forEach(i => S.sla[i.dataset.slaK] = Number(i.value)); save(); render(); toast('Đã lưu cấu hình SLA', 'ok'); },
  'rule-test': () => { const r = classify($('#rule-test').value); $('#rule-result').innerHTML = `<div class="banner ${r.rule ? 'ok' : 'warn'}" style="margin:0 0 12px">${r.rule ? `Khớp rule <b>${esc(r.rule.name)}</b> (từ khoá "${esc(r.hit)}") → ${r.type.filter(Boolean).join(' › ')} · Level ${r.level} · ${r.group}` : 'Không khớp rule nào → chờ phân loại thủ công'}</div>`; },
  'rule-toggle': el => { const r = S.rules.find(x => x.id === el.dataset.id); r.active = !r.active; save(); render(); },
  'rule-del': el => { S.rules = S.rules.filter(x => x.id !== el.dataset.id); save(); render(); },
  'rule-add': () => modal('Thêm rule phân loại', `<div class="field"><label>Tên rule</label><input name="n" value="Hàng tươi sống kém chất lượng"></div><div class="field"><label>Từ khoá (phân cách dấu phẩy)</label><input name="k" value="rau héo, thịt có mùi, cá ươn"></div><div class="f2"><div class="field"><label>Type L1</label><input name="t1" value="Complaint"></div><div class="field"><label>Type L2</label><input name="t2" value="Product quality"></div><div class="field"><label>Type L3</label><input name="t3" value="Fresh food"></div><div class="field"><label>Type L4</label><input name="t4" value="Quality"></div></div><div class="f2"><div class="field"><label>Level</label><select name="l"><option>1</option><option selected>2</option><option>3</option></select></div><div class="field"><label>Group</label><select name="g"><option>Normal</option><option selected>Priority</option><option>Risk</option></select></div></div>`, 'Thêm', () => { S.rules.splice(S.rules.length - 1, 0, { id: uid('r'), name: mval('n'), kw: mval('k').split(',').map(s => s.trim()).filter(Boolean), type: [mval('t1'), mval('t2'), mval('t3'), mval('t4')], level: Number(mval('l')), group: mval('g'), active: true }); save(); toast('Đã thêm rule', 'ok'); }),
  'agent-online': el => { const u = user(el.dataset.id); u.online = !u.online; save(); render(); },
  'int-toggle': el => { const i = S.integrations.find(x => x.id === el.dataset.id); i.on = !i.on; save(); render(); },
  'type-add': el => { const p = el.dataset.p.split('|'); const name = prompt('Tên nhánh mới dưới "' + p.join(' › ') + '":'); if (!name) return; const T = S.types; if (p.length === 1) T[p[0]][name] = {}; else if (p.length === 2) T[p[0]][p[1]][name] = []; else T[p[0]][p[1]][p[2]].push(name); save(); render(); },
  reset: () => { if (!confirm('Reset toàn bộ dữ liệu demo về ban đầu?')) return; localStorage.removeItem(KEY); UI.selected.clear(); buildSeed(); go('#/dashboard'); toast('Đã reset dữ liệu demo', 'ok'); }
};

/* ============================================================ events */
document.addEventListener('click', e => {
  const sel = e.target.closest('[data-sel]');
  if (sel) { e.stopPropagation(); const id = Number(sel.dataset.sel); sel.checked ? UI.selected.add(id) : UI.selected.delete(id); render(); return; }
  const a = e.target.closest('[data-act]');
  if (a && A[a.dataset.act]) { if (a.tagName === 'INPUT' && a.type === 'radio') return; e.preventDefault(); A[a.dataset.act](a, e); return; }
  const g = e.target.closest('[data-go]');
  if (g && !e.target.closest('a,button,input,select,label')) go(g.dataset.go);
  if (e.target.id === 'overlay') closeModal();
});
document.addEventListener('change', e => {
  const t = e.target;
  if (t.dataset.act === 'assign-mode') { S.sla.assignMode = t.value; save(); toast('Chế độ phân công: ' + (t.value === 'rr' ? 'Round-robin' : 'Ít case nhất'), 'ok'); return; }
  if (t.id === 'persona') { S.me = t.value; save(); UI.drawer = false; UI.selected.clear(); toast('Đã chuyển sang: ' + me().name + ' – ' + D.ROLE_LABEL[role()], 'ok'); go('#/dashboard'); return; }
  if (t.dataset.file) { const id = t.dataset.file; UI.pendingAtt[id] = [...(UI.pendingAtt[id] || []), ...[...t.files].map(f => f.name)]; render(); return; }
  const k = t.dataset.chg; if (!k) return;
  if (['fStatus', 'fOrigin', 'fLevel', 'fStore', 'fAgent', 'reportRange', 'reportStore', 'reportOrigin'].includes(k)) { UI[k] = t.value; render(); return; }
  if (k === 'inbox-origin') { UI.inboxOrigin = t.value; UI.inboxSel = null; render(); return; }
  const c = t.dataset.id ? getCase(t.dataset.id) : null;
  if (k === 'status') { if (!setStatus(c, t.value)) t.value = c.status; render(); return; }
  if (k === 'assign') { const old = user(c.assignee); c.assignee = t.value || null; log(c, 'Phân công', `${old ? old.name : '—'} → ${t.value ? user(t.value).name : '—'}`); sys(c, `Phân công: ${t.value ? user(t.value).name : 'bỏ phân công'} (bởi ${me().name})`); if (t.value && t.value !== S.me) pushNotif(`📌 ${me().name} giao case #${c.id} cho bạn`, c.id, [t.value], true); save(); render(); return; }
  if (k === 'tpl') { const tp = S.templates.find(x => x.id === t.value); if (tp) { UI.drafts[c.id] = ((UI.drafts[c.id] || '') + (UI.drafts[c.id] ? '\n' : '') + fillTpl(tp.body, c)); render(); } return; }
  if (k === 'tag') { const u = user(t.value); if (u) { UI.drafts[c.id] = ((UI.drafts[c.id] || '') + ' @' + u.name + ' ').trimStart(); render(); const ta = $('#draft-' + c.id); if (ta) { ta.focus(); ta.selectionStart = ta.value.length; } } return; }
  if (k === 'esc-type') { const m = D.ESC_MATRIX[t.value]; $('#esc-preview').innerHTML = `<span class="k">Lead</span><span>${m.lead}</span><span class="k">Support</span><span>${m.support}</span>`; return; }
  if (k === 'type') {
    const f = $('#case-form'); const lv = Number(t.dataset.lv); const T = S.types;
    const v1 = f.elements.t1.value, v2 = f.elements.t2.value, v3 = f.elements.t3.value;
    const fill = (sel, keys) => { sel.innerHTML = '<option value="">—</option>' + keys.map(x => `<option>${esc(x)}</option>`).join(''); };
    if (lv === 1) { fill(f.elements.t2, Object.keys(T[v1] || {})); fill(f.elements.t3, []); fill(f.elements.t4, []); }
    if (lv === 2) { fill(f.elements.t3, Object.keys((T[v1] || {})[v2] || {})); fill(f.elements.t4, []); }
    if (lv === 3) { const arr = (((T[v1] || {})[v2] || {})[v3]); fill(f.elements.t4, Array.isArray(arr) ? arr : []); }
    $('#pq-box').style.display = f.elements.t2.value === 'Product quality' ? '' : 'none';
  }
});
document.addEventListener('input', e => {
  const t = e.target;
  if (t.dataset.draft) { UI.drafts[t.dataset.draft] = t.value; return; }
  if (t.dataset.inp) { UI[t.dataset.inp] = t.value; clearTimeout(window.__ft); window.__ft = setTimeout(() => { const pos = t.selectionStart; render(); const n = document.querySelector(`[data-inp="${t.dataset.inp}"]`); if (n) { n.focus(); n.setSelectionRange(pos, pos); } }, 250); }
});
document.addEventListener('keydown', e => {
  if (e.target.id === 'gsearch' && e.key === 'Enter') { const q = e.target.value.trim(); go('#/cases?q=' + encodeURIComponent(q)); }
  if (e.key === 'Escape') { closeModal(); if (UI.drawer) { UI.drawer = false; render(); } }
  if (e.target.dataset.draft && e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { A.send({ dataset: { id: e.target.dataset.draft } }); }
});
window.addEventListener('hashchange', () => { UI.drawer = false; render(); window.scrollTo(0, 0); });

/* ============================================================ SLA engine tick */
const REM = { 25: 'Remind 1', 50: 'Remind 2', 75: 'Remind 3', 100: 'URGENT' };
function tick(force) {
  let changed = false;
  S.cases.forEach(c => {
    if (!isOpen(c)) return;
    const p = slaInfo(c).pct * 100;
    S.sla.reminders.forEach(th => {
      if (p >= th && !c.reminders.includes(th)) {
        c.reminders.push(th); changed = true;
        const to = [c.assignee ? user(c.assignee).name : 'Hàng đợi'];
        if (th >= 50) to.push('CS-CX Manager');
        if (th >= 75 && c.storeTask) to.push('Store Manager ' + store(c.storeTask.store).name);
        if (th >= 100 && c.level === 3) to.push('Head of Brand & Comm');
        sys(c, `📧 SLA ${th}% – ${REM[th]}: email nhắc gửi tới ${to.join(', ')}`);
        const rcp = [c.assignee || 'manager']; if (th >= 50) rcp.push('manager'); if (th >= 75 && c.storeTask) rcp.push('storemgr'); if (th >= 100 && c.level === 3) rcp.push('head');
        pushNotif(`${th >= 100 ? '⏰ URGENT' : '⏳ ' + REM[th]}: case #${c.id} đã dùng ${th}% SLA (L${c.level})`, c.id, rcp, !force && document.hidden);
      }
    });
  });
  if (changed) { save(); const a = document.activeElement; if (!a || !['INPUT', 'TEXTAREA', 'SELECT'].includes(a.tagName)) render(); else renderShell(); }
  else {
    updateClock();
    document.querySelectorAll('[data-sla]').forEach(el => { const c = getCase(el.dataset.sla); if (c) el.outerHTML = slaCell(c); });
  }
}

/* ============================================================ boot */
load();
render();
setInterval(() => tick(false), 5000);
window.HyperCRM = { get state() { return S; }, reset: () => A.reset() };
})();

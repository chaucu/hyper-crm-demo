/* Hyper CRM – feature pack (v2)
   · Chi tiết case: tách "Trao đổi với khách hàng" và "Audit history"
   · Upload đa phương tiện · Phân công lại · Gộp case · Template (Macro / Auto-reply / Email)
   · Gọi & email từ màn hình khách hàng · SLA rule no-code · Trường thông tin tuỳ chỉnh
   Loaded after app.js (shares its global scope); boots the app at the end. */
'use strict';

/* ================================================================ constants */
const TRIGGERS = { '': 'Thủ công (agent tự chọn)', created_in: 'Case mới – trong giờ làm việc', created_off: 'Case mới – ngoài giờ', solved: 'Case chuyển Solved', closed: 'Case được duyệt đóng', store_sent: 'Chuyển cửa hàng xác minh', sla: 'Nhắc SLA (email nội bộ)' };
const TPL_KINDS = { macro: 'Macro / trả lời nhanh', auto: 'Auto-reply (tin nhắn)', email: 'Email template' };
const TPL_VARS = ['ten_khach', 'sdt', 'email', 'ma_case', 'cua_hang', 'han_xu_ly', 'phuong_an', 'nguoi_xu_ly', 'agent', 'ngay', 'trang_thai', 'muc_sla'];
const KIND_ICON = { image: '🖼', video: '🎬', audio: '🎧', doc: '📄' };
const KIND_LABEL = { image: 'ảnh', video: 'video', audio: 'ghi âm', doc: 'tài liệu' };
const ACCEPT = 'image/*,video/*,audio/*,.pdf,.doc,.docx,.xls,.xlsx,.txt';
const RCPT = { assignee: 'Người xử lý', manager: 'CS-CX Manager', storemgr: 'Store Manager (nếu đã chuyển CH)', head: 'Head of Brand & Comm', president: 'Food Retail President' };
const COND_OPS = { eq: '=', neq: '≠', in: 'thuộc', contains: 'chứa', gt: '>', lt: '<', is: 'là' };
const UNIT = { m: 1, h: 60, d: 1440 };
const FIELD_TYPES = { text: 'Văn bản ngắn', textarea: 'Văn bản dài', number: 'Số', date: 'Ngày giờ', select: 'Danh sách chọn', checkbox: 'Có / Không' };
const BLOBS = {};                                     // object URLs of large media (session only, not persisted)
const OUT_LINES = ['028 7300 6601', '028 7300 6602', '028 7300 6603', '024 7300 6604'];

/* ================================================================ templates */
function autoReply(c, trigger, at) {
  const email = ['Email', 'GO! App'].includes(c.origin);
  const pick = k => S.templates.find(t => t.active !== false && t.kind === k && t.trigger === trigger);
  const t = email ? (pick('email') || pick('auto')) : pick('auto');
  if (!t) { sys(c, `Không có template đang bật cho trigger "${TRIGGERS[trigger]}" → bỏ qua tin tự động`, at, 'Hệ thống'); return; }
  const isMail = t.kind === 'email';
  c.messages.push({ id: uid('m'), dir: 'out', auto: true, via: isMail ? 'Email' : null, subject: isMail ? fillTpl(t.subject, c) : null, text: fillTpl(t.body, c), at: at || now(), author: `Hệ thống (${isMail ? 'auto-email' : 'auto-reply'})`, tplId: t.id, att: [] });
  sys(c, `Auto ${isMail ? 'gửi email' : 'trả lời'} theo template "${t.name}" (trigger: ${TRIGGERS[trigger]})`, at, 'Hệ thống');
}

/* ================================================================ SLA policies */
function condFields() {
  const base = [
    { key: 'level', label: 'Level (SOP)', kind: 'enum', options: [['1', 'Level 1'], ['2', 'Level 2'], ['3', 'Level 3']] },
    { key: 'group', label: 'Group case', kind: 'enum', options: ['Normal', 'Priority', 'Risk'].map(x => [x, x]) },
    { key: 'origin', label: 'Kênh (Case Origin)', kind: 'enum', options: Object.keys(D.ORIGINS).map(x => [x, x]) },
    { key: 'channel', label: 'Channel', kind: 'enum', options: ['Online', 'Offline', 'Others'].map(x => [x, x]) },
    { key: 'type1', label: 'Type Level 1', kind: 'enum', options: Object.keys(S.types).map(x => [x, x]) },
    { key: 'type2', label: 'Type Level 2', kind: 'enum', options: [...new Set(Object.values(S.types).flatMap(o => Object.keys(o)))].map(x => [x, x]) },
    { key: 'store', label: 'Cửa hàng', kind: 'enum', options: S.stores.map(s => [s.id, s.name]) },
    { key: 'bu', label: 'BU', kind: 'enum', options: [...new Set(S.stores.map(s => s.bu))].map(x => [x, x]) },
    { key: 'segment', label: 'Phân khúc khách (B2B / B2C)', kind: 'enum', options: [['B2C', 'B2C'], ['B2B', 'B2B']] },
    { key: 'storeTask', label: 'Đã chuyển cửa hàng xác minh', kind: 'bool' },
    { key: 'subject', label: 'Tiêu đề / mô tả', kind: 'text' }
  ];
  S.fields.filter(f => f.active).forEach(f => base.push({ key: 'cf:' + f.key, label: f.label + ' ✦', kind: f.type === 'select' ? 'enum' : f.type === 'checkbox' ? 'bool' : f.type === 'number' ? 'number' : 'text', options: (f.options || []).map(x => [x, x]) }));
  return base;
}
const opsFor = kind => ({ enum: ['eq', 'neq', 'in'], text: ['contains', 'eq'], number: ['gt', 'lt', 'eq'], bool: ['is'] })[kind] || ['eq'];
function fieldVal(c, key) {
  if (key.startsWith('cf:')) return (c.custom || {})[key.slice(3)];
  switch (key) {
    case 'level': return String(c.level);
    case 'type1': return c.type[0];
    case 'type2': return c.type[1];
    case 'segment': return (cust(c.customerId) || {}).segment;
    case 'subject': return (c.subject || '') + ' ' + (c.description || '');
    case 'storeTask': return !!c.storeTask;
    default: return c[key];
  }
}
function condMatch(c, k) {
  const v = fieldVal(c, k.field), x = k.value;
  switch (k.op) {
    case 'eq': return String(v ?? '') === String(x ?? '');
    case 'neq': return String(v ?? '') !== String(x ?? '');
    case 'in': return (Array.isArray(x) ? x : [x]).map(String).includes(String(v ?? ''));
    case 'contains': return String(v || '').toLowerCase().includes(String(x || '').toLowerCase());
    case 'gt': return Number(v) > Number(x);
    case 'lt': return Number(v) < Number(x);
    case 'is': return !!v === (String(x) === 'true');
    default: return false;
  }
}
const polMatch = (c, p) => !p.conds.length || (p.match === 'any' ? p.conds.some(k => condMatch(c, k)) : p.conds.every(k => condMatch(c, k)));
function policyFor(c, metric) { return (S.slaPolicies || []).find(p => p.active && p.metric === metric && polMatch(c, p)) || null; }
function condText(k) {
  const f = condFields().find(x => x.key === k.field) || { label: k.field, options: [] };
  const lab = v => { const o = (f.options || []).find(o => String(o[0]) === String(v)); return o ? o[1] : v; };
  const val = k.op === 'in' ? '{' + (Array.isArray(k.value) ? k.value : [k.value]).map(lab).join(', ') + '}' : k.op === 'is' ? (String(k.value) === 'true' ? 'Có' : 'Không') : `"${lab(k.value)}"`;
  return `${f.label} ${COND_OPS[k.op]} ${val}`;
}
function reminderList(c) {
  const p = policyFor(c, 'resolution');
  if (p && p.reminders && p.reminders.length) return p.reminders;
  return S.sla.reminders.map(pct => ({ pct, to: pct >= 100 ? ['assignee', 'manager', 'storemgr', 'head'] : pct >= 75 ? ['assignee', 'manager', 'storemgr'] : pct >= 50 ? ['assignee', 'manager'] : ['assignee'], emails: '', tpl: 'e3', dflt: true }));
}
// mark already-passed thresholds as sent (no flood of reminders after a config change / reclassification)
function resetReminders(c) {
  const p = slaInfo(c).pct * 100; c.reminders = reminderList(c).map(r => r.pct).filter(x => p >= x);
  const fr = frInfo(c); if (fr && !fr.done && fr.elapsed > fr.total) c.frBreached = true;
}
const remLabel = pct => pct >= 100 ? 'URGENT' : `Remind ${pct}%`;
function tick(force) {
  let changed = false;
  S.cases.forEach(c => {
    if (!isOpen(c)) return;
    const info = slaInfo(c); const p = info.pct * 100;
    reminderList(c).forEach(r => {
      if (p < r.pct || c.reminders.includes(r.pct)) return;
      c.reminders.push(r.pct); changed = true;
      let roles = r.to.slice();
      if (r.dflt && c.level !== 3) roles = roles.filter(x => x !== 'head');
      roles = roles.filter(x => x !== 'storemgr' || c.storeTask);
      const names = roles.map(x => x === 'assignee' ? (c.assignee ? user(c.assignee).name : 'Hàng đợi') : x === 'storemgr' ? 'Store Manager ' + store(c.storeTask.store).name : RCPT[x]);
      if (r.emails) names.push(...r.emails.split(',').map(s => s.trim()).filter(Boolean));
      const tp = S.templates.find(t => t.id === r.tpl);
      sys(c, `📧 SLA ${r.pct}% – ${remLabel(r.pct)}${info.pol ? ' (policy "' + info.pol.name + '")' : ''}: email${tp ? ' "' + fillTpl(tp.subject || tp.name, c, { pct: r.pct }) + '"' : ''} gửi tới ${names.join(', ')}`);
      const rcp = roles.map(x => x === 'assignee' ? (c.assignee || 'manager') : x);
      pushNotif(`${r.pct >= 100 ? '⏰ URGENT' : '⏳ ' + remLabel(r.pct)}: case #${c.id} đã dùng ${r.pct}% SLA (L${c.level})`, c.id, rcp, !force && document.hidden);
      if (r.pct >= 100 && info.pol && info.pol.breachRisk && c.group !== 'Risk') { c.group = 'Risk'; sys(c, `Auto chuyển Group → Risk do trễ SLA (policy "${info.pol.name}")`); }
    });
    const fr = frInfo(c);
    if (fr && !fr.done && fr.elapsed > fr.total && !c.frBreached) {
      c.frBreached = true; changed = true;
      sys(c, `⏰ Trễ SLA phản hồi đầu ${fmtDur(fr.total)} (policy "${fr.pol.name}") – khách chưa nhận được phản hồi từ agent`);
      pushNotif(`⏰ Case #${c.id} trễ SLA phản hồi đầu (${fmtDur(fr.total)})`, c.id, [c.assignee || 'manager', 'manager'], !force && document.hidden);
    }
  });
  if (changed) { save(); const a = document.activeElement; if (!a || !['INPUT', 'TEXTAREA', 'SELECT'].includes(a.tagName)) render(); else renderShell(); }
  else {
    updateClock();
    document.querySelectorAll('[data-sla]').forEach(el => { const c = getCase(el.dataset.sla); if (c) el.outerHTML = slaCell(c); });
  }
}

/* ================================================================ custom fields */
const fc = k => S.fieldCfg[k] || { label: k, visible: true };
const flbl = k => `${esc(fc(k).label)}${fc(k).required ? ' <span class="req">*</span>' : ''}`;
function customInput(f, val, dis) {
  const n = 'cf_' + f.key; const v = val ?? ''; const d = dis ? 'disabled' : '';
  switch (f.type) {
    case 'select': return `<select name="${n}" ${d}><option value="">—</option>${(f.options || []).map(o => `<option ${o === v ? 'selected' : ''}>${esc(o)}</option>`).join('')}</select>`;
    case 'checkbox': return `<label class="row" style="font-weight:500"><input type="checkbox" name="${n}" ${v ? 'checked' : ''} ${d}> Có</label>`;
    case 'number': return `<input type="number" name="${n}" value="${esc(v)}" ${d}>`;
    case 'date': return `<input type="datetime-local" name="${n}" value="${esc(v)}" ${d}>`;
    case 'textarea': return `<textarea name="${n}" rows="2" ${d}>${esc(v)}</textarea>`;
    default: return `<input name="${n}" value="${esc(v)}" ${d}>`;
  }
}
function customFieldsHtml(c, editable) {
  const list = S.fields.filter(f => f.active);
  if (!list.length) return '';
  return `<div class="cf-box"><div class="cf-h">Thông tin bổ sung <span class="muted small">· cấu hình tại Cấu hình › Trường thông tin</span></div>${list.map(f => `<div class="field"><label>${esc(f.label)}${f.required ? ' <span class="req">*</span>' : ''}</label>${customInput(f, (c.custom || {})[f.key], !editable)}${f.help ? `<span class="muted small">${esc(f.help)}</span>` : ''}</div>`).join('')}</div>`;
}
function readCustomFields(form, c) {
  const o = { ...(c.custom || {}) };
  S.fields.filter(f => f.active).forEach(f => {
    const e = form.elements['cf_' + f.key]; if (!e) return;
    o[f.key] = f.type === 'checkbox' ? e.checked : f.type === 'number' ? (e.value === '' ? '' : Number(e.value)) : e.value.trim();
  });
  return o;
}
function missingRequired(c) {
  const out = S.fields.filter(f => f.active && f.required && f.type !== 'checkbox' && ((c.custom || {})[f.key] === '' || (c.custom || {})[f.key] == null)).map(f => f.label);
  ['channel', 'group', 'orderNo', 'description'].forEach(k => { const v = S.fieldCfg[k]; if (v && v.visible && v.required && !c[k]) out.push(v.label); });
  return out;
}
const slugify = s => String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/gi, 'd').toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 30);

/* ================================================================ attachments / media */
const extOf = n => (String(n).split('.').pop() || '').toLowerCase();
function mediaKind(a) {
  const t = String(a.type || '').split('/')[0];
  if (['image', 'video', 'audio'].includes(t)) return t;
  const e = extOf(a.name);
  if (['jpg', 'jpeg', 'png', 'gif', 'webp', 'heic', 'bmp'].includes(e)) return 'image';
  if (['mp4', 'mov', 'webm', 'avi', 'mkv'].includes(e)) return 'video';
  if (['wav', 'mp3', 'm4a', 'ogg', 'amr', 'aac'].includes(e)) return 'audio';
  return 'doc';
}
const fmtSize = b => !b ? '' : b < 1048576 ? Math.max(1, Math.round(b / 1024)) + ' KB' : (b / 1048576).toFixed(1) + ' MB';
const attSrc = a => a.data || BLOBS[a.id] || null;
function addAttachment(c, a, o = {}) {
  const id = a.id || uid('f');
  c.attachments.push({ id, name: a.name, type: a.type || '', size: a.size || 0, data: a.data || null, at: now(), by: o.by || me().name, source: o.source || 'agent' });
  if (!o.silent) sys(c, `Tải lên ${KIND_LABEL[mediaKind(a)]}: ${a.name}${a.size ? ' (' + fmtSize(a.size) + ')' : ''}`);
  return id;
}
const findAtt = (c, ref) => c.attachments.find(x => x.id === ref) || c.attachments.find(x => x.name === ref) || { name: String(ref), type: '' };
function readAsDataURL(f) { return new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = rej; r.readAsDataURL(f); }); }
function compressImage(f) {
  return new Promise((res, rej) => {
    const img = new Image(); const u = URL.createObjectURL(f);
    img.onload = () => { const k = Math.min(1, 1280 / Math.max(img.width, img.height)); const cv = document.createElement('canvas'); cv.width = Math.round(img.width * k); cv.height = Math.round(img.height * k); cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height); URL.revokeObjectURL(u); res(cv.toDataURL('image/jpeg', 0.8)); };
    img.onerror = () => { URL.revokeObjectURL(u); rej(new Error('decode')); };
    img.src = u;
  });
}
// images → compressed data URL (kept in localStorage); small files → data URL; large video/audio → object URL for this session
async function processFiles(fileList) {
  const out = [];
  for (const f of [...fileList]) {
    if (f.size > 50 * 1048576) { toast(`${f.name}: vượt 50 MB (giới hạn demo)`, 'err'); continue; }
    const id = uid('f'); const kind = mediaKind({ name: f.name, type: f.type }); let data = null;
    if (kind === 'image') { try { data = await compressImage(f); } catch (e) { data = null; } }
    else if (f.size <= 300 * 1024) { try { data = await readAsDataURL(f); } catch (e) { data = null; } }
    if (!data) BLOBS[id] = URL.createObjectURL(f);
    out.push({ id, name: f.name, type: f.type, size: f.size, data });
  }
  return out;
}
async function handleFiles(caseId, fileList, mode) {
  const out = await processFiles(fileList); if (!out.length) return;
  const c = getCase(caseId); if (!c) return;
  if (mode === 'pending') UI.pendingAtt[caseId] = [...(UI.pendingAtt[caseId] || []), ...out];
  else {
    UI.actor = me().name;
    out.forEach(a => addAttachment(c, a, { by: me().name, source: isCS() ? 'agent' : 'store' }));
    UI.actor = null; c.updatedAt = now(); save();
    toast(`Đã tải lên ${out.length} file vào case #${c.id}`, 'ok');
  }
  render();
}
function attThumb(c, a, size) {
  const k = mediaKind(a), src = attSrc(a);
  const inner = k === 'image' && src ? `<img src="${src}" alt="">`
    : k === 'video' && src ? `<video src="${src}" muted preload="metadata"></video><span class="play">▶</span>`
      : `<span class="ph ph-${k}">${KIND_ICON[k]}<em>${esc(extOf(a.name).toUpperCase())}</em></span>`;
  return `<div class="thumb ${size || 'md'}" data-act="att-view" data-id="${c.id}" data-f="${esc(a.id || a.name)}" title="${esc(a.name)}">${inner}</div>`;
}
function msgAtts(c, m) {
  const refs = m.att || []; if (!refs.length) return '';
  return `<div class="m-att">${refs.map(ref => { const a = findAtt(c, ref); return mediaKind(a) === 'doc' ? `<div class="att" data-act="att-view" data-id="${c.id}" data-f="${esc(a.id || a.name)}">${ic('clip')}${esc(a.name)}</div>` : attThumb(c, a, 'sm'); }).join('')}</div>`;
}

/* ================================================================ case detail */
function caseDetail(c, compact) {
  if (c.unread && isCS()) { c.unread = false; save(); }
  const cu = cust(c.customerId) || {}; const a = user(c.assignee); const R = role();
  const canAct = isCS();
  let banners = '';
  if (c.call && c.call.active) banners += `<div class="banner ok"><span class="ring" style="display:inline-block;width:10px;height:10px;border-radius:50%;background:var(--green)"></span><b>Đang trong cuộc gọi</b> với ${esc(cu.phone)} · bắt đầu ${fmtHM(c.call.start)}<span class="sp"></span><button class="btn sm green" data-act="end-call" data-id="${c.id}">${ic('phone')}Kết thúc cuộc gọi</button></div>`;
  if (c.dup && c.dup.length && isOpen(c)) banners += `<div class="banner warn">${ic('alert')}<b>Cảnh báo trùng:</b> khách đang có case mở ${c.dup.map(d => `<a href="#/case/${d}">#${d}</a>`).join(', ')}.<span class="sp"></span>${canAct ? `<button class="btn sm" data-act="merge-dup" data-id="${c.id}">${ic('merge')}Gộp vào case này</button>` : ''}</div>`;
  if (c.level === 3 && !c.escalation && isActive(c)) banners += `<div class="banner danger">${ic('alert')}<b>Dấu hiệu Level 3</b> (an toàn / pháp lý / truyền thông). SOP: escalate ngay, không chờ đủ thông tin.<span class="sp"></span>${canAct ? `<button class="btn sm primary" data-act="escalate" data-id="${c.id}">Escalate L3 ngay</button>` : ''}</div>`;
  if (c.escalation) { const e = c.escalation, m = D.ESC_MATRIX[e.type]; banners += `<div class="banner purple">${ic('shield')}<div><b>Escalation L3 – ${esc(m.label)}</b> · Lead: <b>${esc(e.lead)}</b> · Support: ${esc(e.support)}<br>${e.confirmed ? `✅ Response team đã xác nhận (${(e.team || []).join(', ')})${e.next ? ' · Next: ' + esc(e.next) : ''}${e.plan ? `<br>📋 Kế hoạch xử lý (Store Manager, ${fmtT(e.plan.at)}): ${esc(e.plan.text)}` : ''}` : '⏳ Chờ Head of Brand & Comm xác nhận response team'}</div><span class="sp"></span>${!e.confirmed && ['head', 'admin'].includes(R) ? `<button class="btn sm purple" data-act="confirm-team" data-id="${c.id}">Xác nhận response team</button>` : ''}${e.confirmed && ['storemgr', 'admin'].includes(R) && !e.plan ? `<button class="btn sm purple" data-act="l3-plan" data-id="${c.id}">Cập nhật kế hoạch (≤24h)</button>` : ''}</div>`; }
  if (c.storeTask) {
    const t = c.storeTask; const lab = { Sent: '📨 Đã gửi – chờ cửa hàng xác nhận', Acknowledged: `🔍 Cửa hàng đang xác minh · hẹn phản hồi trước ${fmtHM(t.nextUpdate)}`, Responded: '✅ Cửa hàng đã gửi kết quả xác minh' }[t.status];
    const isStore = ['store', 'storemgr', 'admin'].includes(R);
    banners += `<div class="banner ${t.status === 'Responded' ? 'ok' : 'info'}">${ic('store')}<div><b>Task cửa hàng – ${esc(store(t.store).name)}</b> · ${lab}${t.ext ? `<br>⏱ Đề xuất gia hạn +${fmtDur(t.ext.mins)}: ${esc(t.ext.reason)} — ${t.ext.status === 'Approved' ? 'đã duyệt' : 'chờ CS-CX Manager duyệt'}` : ''}</div><span class="sp"></span>
      ${isStore && t.status === 'Sent' ? `<button class="btn sm primary" data-act="store-ack" data-id="${c.id}">Xác nhận & hẹn phản hồi</button>` : ''}
      ${isStore && t.status !== 'Responded' ? `<button class="btn sm primary" data-act="store-resp" data-id="${c.id}">Gửi kết quả xác minh</button><button class="btn sm" data-act="store-ext" data-id="${c.id}">Báo trễ / gia hạn</button>` : ''}
      ${t.ext && t.ext.status === 'Requested' && ['manager', 'admin'].includes(R) ? `<button class="btn sm purple" data-act="ext-approve" data-id="${c.id}">Duyệt gia hạn</button>` : ''}</div>`;
  }
  if (c.closure && c.closure.status === 'Pending') banners += `<div class="banner purple">${ic('check')}<b>Chờ duyệt đóng</b> bởi ${c.closure.approverRole === 'president' ? 'Food Retail President (L3)' : 'CS-CX Manager'} · gửi lúc ${fmtT(c.closure.requestedAt)}<span class="sp"></span>${canApprove(c) ? `<button class="btn sm green" data-act="approve" data-id="${c.id}">Duyệt đóng</button><button class="btn sm" data-act="reject" data-id="${c.id}">Từ chối</button>` : ''}</div>`;
  if (c.appeal) banners += `<div class="banner danger">${ic('users')}<div><b>Khách không đồng ý phương án (Appeal)</b>: ${esc(c.appeal.reason)}<br>Review bởi Head of BrandCom + Store Manager trước ${fmtT(c.appeal.due)}${c.appeal.result ? `<br>Kết quả review: ${esc(c.appeal.result)}` : ''}</div><span class="sp"></span>${!c.appeal.result && ['head', 'storemgr', 'admin'].includes(R) ? `<button class="btn sm" data-act="appeal-result" data-id="${c.id}">Gửi kết quả review</button>` : ''}</div>`;
  if (c.status === 'Merged') banners += `<div class="banner info">Case đã được gộp vào <a href="#/case/${c.mergedInto}">#${c.mergedInto}</a></div>`;

  const acts = [];
  if (canAct && isActive(c)) {
    acts.push(`<select class="inp" data-chg="status" data-id="${c.id}" title="Đổi trạng thái">${['New', 'Open', 'Pending', 'On Hold', 'Solved'].map(s => `<option ${c.status === s ? 'selected' : ''}>${s}</option>`).join('')}</select>`);
    acts.push(`<button class="btn sm" data-act="reassign" data-id="${c.id}">${ic('users')}Phân công lại</button>`);
    if (!c.storeTask && c.level < 3) acts.push(`<button class="btn sm" data-act="to-store" data-id="${c.id}">${ic('store')}Chuyển cửa hàng (L2)</button>`);
    if (!c.escalation) acts.push(`<button class="btn sm" data-act="escalate" data-id="${c.id}" style="color:var(--red)">${ic('alert')}Escalate L3</button>`);
    if (c.status === 'Solved' && !(c.closure && c.closure.status === 'Pending')) { acts.push(`<button class="btn sm green" data-act="req-close" data-id="${c.id}">${ic('check')}Yêu cầu đóng case</button>`); if (!c.appeal) acts.push(`<button class="btn sm" data-act="appeal" data-id="${c.id}">Khách không đồng ý</button>`); }
    if (cu.phone) acts.push(`<button class="btn sm" data-act="call-out" data-id="${c.id}" title="Gọi ra qua 35 số FPT">${ic('phone')}Gọi khách</button>`);
    acts.push(`<button class="btn sm" data-act="email-out" data-id="${c.id}">✉ Gửi email</button>`);
    acts.push(`<button class="btn sm" data-act="merge-from" data-id="${c.id}">${ic('merge')}Gộp case</button>`);
    acts.push(`<button class="btn sm" data-act="the1" data-id="${c.id}" title="Chuyển case sang The1 (Salesforce)">↗ The1</button>`);
    if (c.level > 1 || c.status !== 'Solved') acts.push(`<button class="btn sm ghost" data-act="spam" data-id="${c.id}">Spam</button>`);
  }
  const head = `<div class="case-head"><div class="row wrap"><span class="num" style="font-weight:800;font-size:15px">#${c.id}</span>${chanTag(c.origin)}${stBadge(c.status)}${lvBadge(c.level)}${gpBadge(c.group)}<span class="sp"></span>${slaCell(c)}</div>
    <div class="title">${esc(c.subject)}</div>
    <div class="meta small muted"><span>${esc(cu.name)} · ${esc(cu.phone)}</span>·<span>${esc(store(c.store).name)} (${esc(c.bu)})</span>·<span>${typeStr(c)}</span>·<span>Tạo ${fmtT(c.createdAt)}</span>·<span class="row" style="gap:4px" title="Người xử lý">${avatar(a, 18)}${a ? esc(a.name) : 'Chưa phân công'}</span>${compact ? `<a href="#/case/${c.id}" style="margin-left:auto">Mở trang case →</a>` : ''}</div></div>`;
  const nConv = c.messages.filter(m => m.dir !== 'sys').length, nAud = c.messages.filter(m => m.dir === 'sys').length;
  const lt = UI.leftTab === 'audit' ? 'audit' : 'conv';
  const tabs = `<div class="pill-tabs case-tabs"><a class="${lt === 'conv' ? 'active' : ''}" data-act="ltab" data-t="conv">💬 Trao đổi với khách hàng <span class="cnt-pill">${nConv}</span></a><a class="${lt === 'audit' ? 'active' : ''}" data-act="ltab" data-t="audit">🧾 Audit history <span class="cnt-pill">${nAud}</span></a></div>`;
  const left = `<div class="card">${head}${banners ? `<div style="padding-bottom:10px">${banners}</div>` : ''}${acts.length ? `<div class="actions">${acts.join('')}</div>` : ''}${tabs}${lt === 'audit' ? auditView(c) : convView(c)}</div>`;
  return `<div class="case-wrap">${left}${caseSide(c, compact)}</div>`;
}

function msgHtml(c, m) {
  const O = D.ORIGINS[c.origin] || {};
  const from = m.fromCase ? ` <span class="badge st-Closed" title="Tin nhắn từ case đã gộp">từ #${m.fromCase}</span>` : '';
  if (m.dir === 'call') return `<div class="callrow"><div class="callcard"><div>📞 <b>${m.callDir === 'in' ? 'Cuộc gọi đến' : 'Cuộc gọi ra'}</b> · ${esc(m.dur || '')} · ${esc(m.outcome || '')}${from}</div><div class="muted small">${esc(m.author)} · ${fmtT(m.at)}${m.line ? ' · từ ' + esc(m.line) : ''}</div>${m.text ? `<div class="ct">${esc(m.text)}</div>` : ''}${msgAtts(c, m)}</div></div>`;
  const cls = { in: 'in', out: 'out', note: 'note', store: 'note store' }[m.dir] || 'in';
  const mail = m.via === 'Email';
  const who = m.dir === 'in' ? `${esc(m.author)} · qua ${esc(c.origin)}`
    : m.dir === 'out' ? `${mail ? '✉ Email · ' : ''}${esc(m.author)}${m.auto || mail ? '' : ' · gửi qua ' + esc(O.replyVia || c.origin)}`
      : m.dir === 'note' ? `🔒 Ghi chú nội bộ · ${esc(m.author)}` : `🏬 ${esc(m.author)} (nội bộ)`;
  const subj = mail && m.subject ? `<div class="m-subj">${esc(m.subject)}${m.to ? `<span class="muted small"> → ${esc(m.to)}${m.cc ? ' · CC ' + esc(m.cc) : ''}</span>` : ''}</div>` : '';
  return `<div class="msg ${cls}"><div><div class="who">${who} · ${fmtT(m.at)}${from}</div><div class="bubble">${subj}${esc(m.text)}${msgAtts(c, m)}</div></div></div>`;
}
function convView(c) {
  const f = ['all', 'cust', 'internal'].includes(UI.tlFilter) ? UI.tlFilter : 'all';
  const all = c.messages.filter(m => m.dir !== 'sys');
  const isCust = m => ['in', 'out', 'call'].includes(m.dir), isInt = m => ['note', 'store'].includes(m.dir);
  const msgs = all.filter(m => f === 'all' || (f === 'cust' && isCust(m)) || (f === 'internal' && isInt(m))).sort((x, y) => x.at - y.at);
  const chips = [['all', 'Tất cả', all.length], ['cust', 'Với khách hàng', all.filter(isCust).length], ['internal', 'Nội bộ (ghi chú / cửa hàng)', all.filter(isInt).length]];
  return `<div class="sub-bar">${chips.map(x => `<a class="chip ${f === x[0] ? 'on' : ''}" data-act="tl" data-f="${x[0]}">${x[1]} (${x[2]})</a>`).join('')}<span class="sp"></span><a class="muted small" data-act="ltab" data-t="audit">Sự kiện hệ thống → Audit history</a></div>
    <div class="timeline" data-drop="${c.id}">${msgs.map(m => msgHtml(c, m)).join('') || '<div class="empty">Chưa có trao đổi</div>'}</div>${composerHtml(c)}`;
}
function composerHtml(c) {
  if (!isActive(c)) return `<div class="composer muted small">Case đã ${c.status === 'Merged' ? 'gộp' : 'đóng'} – chỉ xem.</div>`;
  const O = D.ORIGINS[c.origin] || {};
  const mode = UI.mode[c.id] || (isCS() ? 'reply' : 'note');
  const kbHits = S.kb.filter(k => k.tags.some(t => (c.subject + ' ' + c.type.join(' ') + ' ' + c.description).toLowerCase().includes(t.toLowerCase()))).slice(0, 3);
  const pend = UI.pendingAtt[c.id] || [];
  const macros = S.templates.filter(t => t.active !== false && (t.kind || 'macro') === 'macro');
  const mails = S.templates.filter(t => t.active !== false && t.kind === 'email' && t.channel !== 'Email nội bộ');
  return `<div class="composer ${mode === 'note' ? 'note' : ''}" data-drop="${c.id}">
    <div class="modes">${isCS() ? `<a class="${mode === 'reply' ? 'active' : ''}" data-act="mode" data-id="${c.id}" data-m="reply">Trả lời khách · ${esc(O.replyVia || c.origin)}</a>` : ''}<a class="${mode === 'note' ? 'active note' : ''}" data-act="mode" data-id="${c.id}" data-m="note">🔒 Ghi chú nội bộ / tag</a></div>
    ${kbHits.length && mode === 'reply' ? `<div class="kb-suggest"><span class="muted small">Gợi ý KB:</span>${kbHits.map(k => `<a data-act="kb-view" data-id="${k.id}" data-case="${c.id}">📘 ${esc(k.title)}</a>`).join('')}</div>` : ''}
    <textarea id="draft-${c.id}" data-draft="${c.id}" placeholder="${mode === 'note' ? 'Ghi chú nội bộ (khách không thấy). Dùng nút Tag để thông báo cửa hàng / đồng nghiệp…' : 'Nhập nội dung trả lời khách…  (chèn template ở nút bên dưới · kéo thả ảnh/video vào đây)'}">${esc(UI.drafts[c.id] || '')}</textarea>
    ${pend.length ? `<div class="pend">${pend.map(p => { const k = mediaKind(p); return `<div class="pend-i">${k === 'image' && p.data ? `<img src="${p.data}" alt="">` : `<span class="pi">${KIND_ICON[k]}</span>`}<div style="min-width:0"><div class="small ellipsis" title="${esc(p.name)}">${esc(p.name)}</div><div class="muted small">${KIND_LABEL[k]} · ${fmtSize(p.size)}</div></div><a class="x" data-act="pend-del" data-id="${c.id}" data-f="${p.id}" title="Bỏ file">✕</a></div>`; }).join('')}</div>` : ''}
    <div class="bar">
      ${mode === 'reply' ? `<select class="inp" data-chg="tpl" data-id="${c.id}"><option value="">📄 Chèn template…</option><optgroup label="Macro">${macros.map(t => `<option value="${t.id}">${esc(t.name)}</option>`).join('')}</optgroup><optgroup label="Email template">${mails.map(t => `<option value="${t.id}">${esc(t.name)}</option>`).join('')}</optgroup></select>` : `<select class="inp" data-chg="tag" data-id="${c.id}"><option value="">@ Tag người / cửa hàng…</option>${S.users.filter(u => u.id !== S.me).map(u => `<option value="${u.id}">@${esc(u.name)} – ${D.ROLE_LABEL[u.role]}${u.store ? ' ' + esc(store(u.store).name) : ''}</option>`).join('')}</select>`}
      <label class="btn sm" title="Ảnh, video, ghi âm, tài liệu (tối đa 50 MB/file)">${ic('clip')}Ảnh / video / file<input type="file" data-file="${c.id}" accept="${ACCEPT}" multiple style="display:none"></label>
      <span class="sp"></span>
      ${isCS() ? `<button class="btn sm ghost" data-act="sim-reply" data-id="${c.id}" title="Giả lập khách nhắn lại">↩ Giả lập khách trả lời</button><button class="btn sm ghost" data-act="sim-media" data-id="${c.id}" title="Giả lập khách gửi ảnh">🖼 Khách gửi ảnh</button>` : ''}
      ${c.status === 'Solved' && !c.csat && isCS() ? `<button class="btn sm ghost" data-act="sim-csat" data-id="${c.id}">⭐ Giả lập khách chấm CSAT</button>` : ''}
      <button class="btn ${mode === 'note' ? 'dark' : 'primary'}" data-act="send" data-id="${c.id}">${ic('send')}${mode === 'note' ? 'Lưu ghi chú' : 'Gửi'}</button>
    </div></div>`;
}

/* ------------------------------------------------------------ audit history */
const AUDIT_CATS = [
  ['create', 'Tạo case', '#2563eb', /tạo case|integration hub|IDM|hồ sơ khách/i],
  ['merge', 'Gộp / trùng', '#64748b', /gộp|trùng|merge/i],
  ['esc', 'Escalation L3', '#a3121a', /escalat|response team|L3|appeal/i],
  ['close', 'Duyệt đóng', '#7c3aed', /duyệt đóng|case closed|yêu cầu đóng|đóng case|spam/i],
  ['store', 'Cửa hàng', '#9333ea', /cửa hàng|xác minh/i],
  ['classify', 'Phân loại', '#0891b2', /phân loại|cập nhật thông tin|Level \d → /i],
  ['assign', 'Phân công', '#059669', /phân công|nhận case|hàng đợi/i],
  ['status', 'Trạng thái', '#0284c7', /trạng thái|mở lại/i],
  ['sla', 'SLA', '#d97706', /SLA|gia hạn/i],
  ['comm', 'Liên lạc khách', '#0f766e', /trả lời|email|cuộc gọi|gọi ra|☎|khảo sát|CSAT|tin tự động/i],
  ['file', 'File đính kèm', '#475569', /tải lên|file|recording|ghi âm|gửi ảnh|video/i],
  ['note', 'Ghi chú', '#b45309', /ghi chú/i]
];
const auditCat = text => AUDIT_CATS.find(x => x[3].test(text)) || ['other', 'Khác', '#94a3b8'];
function auditRows(c) {
  return c.messages.filter(m => m.dir === 'sys').map(m => ({ m, cat: auditCat(m.text) })).sort((a, b) => b.m.at - a.m.at);
}
function auditView(c) {
  const all = auditRows(c); const q = UI.auditQ.trim().toLowerCase();
  const rows = all.filter(r => (!UI.auditCat || r.cat[0] === UI.auditCat) && (!q || (r.m.text + ' ' + (r.m.by || '')).toLowerCase().includes(q)));
  const used = AUDIT_CATS.concat([['other', 'Khác', '#94a3b8']]).filter(x => all.some(r => r.cat[0] === x[0]));
  return `<div class="sub-bar"><select class="inp" data-chg="audit-cat"><option value="">Tất cả loại sự kiện (${all.length})</option>${used.map(x => `<option value="${x[0]}" ${UI.auditCat === x[0] ? 'selected' : ''}>${x[1]} (${all.filter(r => r.cat[0] === x[0]).length})</option>`).join('')}</select>
      <input class="inp" placeholder="Tìm trong audit…" value="${esc(UI.auditQ)}" data-inp="auditQ" style="flex:1;min-width:140px"><button class="btn sm" data-act="audit-export" data-id="${c.id}">${ic('download')}Xuất CSV</button></div>
    <div class="audit"><table class="tbl"><thead><tr><th style="width:96px">Thời gian</th><th style="width:120px">Loại</th><th>Sự kiện</th><th style="width:150px">Thực hiện bởi</th></tr></thead><tbody>
    ${rows.map(r => `<tr><td class="small nowrap">${fmtT(r.m.at)}</td><td><span class="acat" style="--c:${r.cat[2]}">${r.cat[1]}</span></td><td class="small">${esc(r.m.text)}</td><td class="small">${(r.m.by || 'Hệ thống') === 'Hệ thống' ? '<span class="muted">⚙ Hệ thống</span>' : '👤 ' + esc(r.m.by)}</td></tr>`).join('') || '<tr><td colspan="4" class="empty">Không có sự kiện phù hợp</td></tr>'}
    </tbody></table></div>
    <div class="muted small" style="padding:8px 16px">Audit history chỉ ghi thêm, không sửa / xoá được. Trao đổi với khách xem ở tab 💬.</div>`;
}

/* ------------------------------------------------------------ right panel */
function caseSide(c) {
  const cu = cust(c.customerId) || {}; const t = ['detail', 'customer', 'files'].includes(UI.rightTab) ? UI.rightTab : 'detail';
  const editable = isCS() && isActive(c);
  const dis = editable ? '' : 'disabled';
  const opts = (obj, val) => `<option value="">—</option>` + Object.keys(obj || {}).map(k => `<option ${k === val ? 'selected' : ''}>${esc(k)}</option>`).join('');
  const T = S.types; const t1 = c.type[0], t2 = c.type[1], t3 = c.type[2];
  const l2 = T[t1] || {}, l3 = (l2[t2]) || {}, l4 = Array.isArray(l3[t3]) ? l3[t3] : [];
  const vis = k => fc(k).visible !== false;
  let body = '';
  if (t === 'detail') {
    const pq = c.type[1] === 'Product quality';
    const i = slaInfo(c), fr = frInfo(c);
    body = `<div class="sec"><h4>Thông tin case</h4><form id="case-form" data-id="${c.id}">
      ${vis('subject') ? `<div class="field"><label>${flbl('subject')}</label><input name="subject" value="${esc(c.subject)}" ${dis}></div>` : ''}
      <div class="f2">${vis('store') ? `<div class="field"><label>${flbl('store')}</label><select name="store" ${dis}>${S.stores.map(s => `<option value="${s.id}" ${s.id === c.store ? 'selected' : ''}>${esc(s.name)}</option>`).join('')}</select></div>` : ''}
      <div class="field"><label>BU</label><input value="${esc(store(c.store).bu)}" disabled></div></div>
      <div class="f2"><div class="field"><label>Case Origin</label><input value="${esc(c.origin)}" disabled></div>
      ${vis('channel') ? `<div class="field"><label>${flbl('channel')}</label><select name="channel" ${dis}>${['Online', 'Offline', 'Others'].map(x => `<option ${x === c.channel ? 'selected' : ''}>${x}</option>`).join('')}</select></div>` : ''}</div>
      <div class="f2"><div class="field"><label>Type Level 1</label><select name="t1" data-chg="type" data-lv="1" ${dis}>${opts(T, t1)}</select></div>
      <div class="field"><label>Type Level 2</label><select name="t2" data-chg="type" data-lv="2" ${dis}>${opts(l2, t2)}</select></div>
      <div class="field"><label>Type Level 3</label><select name="t3" data-chg="type" data-lv="3" ${dis}>${opts(l3, t3)}</select></div>
      <div class="field"><label>Type Level 4</label><select name="t4" ${dis}><option value="">—</option>${l4.map(k => `<option ${k === c.type[3] ? 'selected' : ''}>${esc(k)}</option>`).join('')}</select></div></div>
      <div class="f2"><div class="field"><label>Level (SOP)</label><select name="level" ${dis}>${[1, 2, 3].map(l => `<option value="${l}" ${l === c.level ? 'selected' : ''}>Level ${l}</option>`).join('')}</select></div>
      ${vis('group') ? `<div class="field"><label>${flbl('group')}</label><select name="group" ${dis}>${['Normal', 'Priority', 'Risk'].map(g => `<option ${g === c.group ? 'selected' : ''}>${g}</option>`).join('')}</select></div>` : ''}</div>
      ${vis('orderNo') ? `<div class="field"><label>${flbl('orderNo')}</label><input name="orderNo" value="${esc(c.orderNo)}" placeholder="OMS-…" ${dis}></div>` : ''}
      <div id="pq-box" style="${pq ? '' : 'display:none'}"><div class="banner warn" style="margin:0 0 8px">${esc(fc('item').label)}: Item code <b>bắt buộc</b> (SOP Step 3)</div>
        <div class="field"><label>Tên sản phẩm</label><input name="iname" value="${esc(c.item.name)}" ${dis}></div>
        <div class="f2"><div class="field"><label>Barcode</label><input name="ibarcode" value="${esc(c.item.barcode)}" ${dis}></div>
        <div class="field"><label>Item code <span class="req">*</span></label><input name="icode" value="${esc(c.item.code)}" ${dis} style="${pq && !c.item.code ? 'border-color:var(--red)' : ''}"></div></div></div>
      ${vis('description') ? `<div class="field"><label>${flbl('description')}</label><textarea name="description" rows="3" ${dis}>${esc(c.description)}</textarea></div>` : ''}
      ${customFieldsHtml(c, editable)}
      ${editable ? `<button type="button" class="btn primary" data-act="save-case" data-id="${c.id}">Lưu thay đổi</button>` : ''}
    </form></div>
    <div class="sec"><h4>SLA & mốc thời gian</h4><div class="kv">
      <span class="k">SLA giải quyết</span><span>${i.pol ? `<b>${esc(i.pol.name)}</b>` : `Mặc định Level ${c.level}`} · ${fmtDur(i.total)}</span>
      <span class="k">Hạn SLA</span><span>${fmtT(i.due)} ${i.state === 'done' ? (i.met ? '✅' : '❌') : ''}</span>
      <span class="k">SLA phản hồi đầu</span><span>${fr ? `${esc(fr.pol.name)} · ${fr.done ? (fr.met ? '✅ đạt' : '❌ trễ') + ' (' + fmtDur(fr.elapsed) + ')' : 'hạn ' + fmtHM(fr.due)}` : '<span class="muted">Không áp dụng</span>'}</span>
      <span class="k">Time Opened</span><span>${fmtT(c.times.opened || c.createdAt)}</span><span class="k">Time On Hold</span><span>${fmtT(c.times.onHold)}</span><span class="k">Time Pending</span><span>${fmtT(c.times.pending)}</span><span class="k">Time Solved</span><span>${fmtT(c.times.solved)}</span><span class="k">Time Closed</span><span>${fmtT(c.times.closed)}</span><span class="k">First response</span><span>${c.firstResponseAt ? fmtDur((c.firstResponseAt - c.createdAt) / 60000) : '—'}</span></div></div>
    <div class="sec"><h4>CSAT</h4>${c.csat ? `<div style="font-size:20px;color:#f59e0b">${'★'.repeat(c.csat.score)}${'☆'.repeat(5 - c.csat.score)} <b style="color:var(--ink);font-size:14px">${c.csat.score}/5</b></div><div class="muted small">${esc(c.csat.via)} · ${fmtT(c.csat.at)}${c.csat.comment ? ' · "' + esc(c.csat.comment) + '"' : ''}</div>` : c.csatSentAt ? `<span class="muted">Đã gửi khảo sát ${fmtT(c.csatSentAt)} – chờ khách đánh giá</span>` : '<span class="muted">Chưa gửi (tự động gửi khi Solved)</span>'}</div>
    ${c.closure && c.closure.status === 'Approved' ? `<div class="sec"><h4>Phê duyệt đóng</h4><div class="kv"><span class="k">Người duyệt</span><span>${esc((user(c.closure.approvedBy) || {}).name || '')} (${c.closure.approverRole === 'president' ? 'Food Retail President' : 'CS-CX Manager'})</span><span class="k">Thời gian</span><span>${fmtT(c.closure.at)}</span><span class="k">Bằng chứng</span><span>${esc(c.closure.evidence || '')}</span></div></div>` : ''}`;
  } else if (t === 'customer') {
    const orders = S.orders.filter(o => o.cust === cu.id);
    const others = S.cases.filter(x => x.customerId === cu.id && x.id !== c.id).sort((a, b) => b.createdAt - a.createdAt);
    const cs = S.cases.filter(x => x.customerId === cu.id && x.csat);
    body = `<div class="sec"><h4>Hồ sơ khách hàng <span class="badge st-Open">IDM</span></h4><div class="row" style="margin-bottom:8px">${avatar({ name: cu.name, color: '#334155' }, 40)}<div><b style="font-size:14px">${esc(cu.name)}</b><div class="muted small">${esc(cu.segment)} · The1: ${esc(cu.the1)}</div></div></div>
      <div class="kv"><span class="k">Điện thoại</span><span>${esc(cu.phone)}</span><span class="k">Email</span><span>${esc(cu.email || '—')}</span><span class="k">Khu vực</span><span>${esc(cu.city)}</span><span class="k">Tổng số case</span><span>${others.length + 1}</span><span class="k">CSAT TB</span><span>${cs.length ? (cs.reduce((s, x) => s + x.csat.score, 0) / cs.length).toFixed(1) : '—'}</span></div>
      ${isCS() ? `<div class="row" style="margin:10px 0 4px"><button class="btn sm green" data-act="cust-call" data-cust="${cu.id}" data-case="${c.id}">${ic('phone')}Gọi</button><button class="btn sm" data-act="cust-email" data-cust="${cu.id}" data-case="${c.id}">✉ Gửi email</button></div>` : ''}
      <a href="#/customer/${cu.id}" class="small">Mở Customer 360 →</a></div>
    <div class="sec"><h4>Đơn hàng (OMS)</h4>${orders.map(o => `<div class="order"><div class="h"><span>${o.no}</span><span>${fmtMoney(o.total)}</span></div><div class="muted small">${esc(o.status)} · ${esc(store(o.store).name)} · ${esc(o.delivery)} · ${esc(o.timeslot)}</div><div class="small">${esc(o.items)}</div>${c.orderNo !== o.no && isCS() && isActive(c) ? `<button class="btn sm" style="margin-top:6px" data-act="link-order" data-id="${c.id}" data-o="${o.no}">${ic('link')}Gắn vào case</button>` : c.orderNo === o.no ? '<span class="badge st-Solved" style="margin-top:6px">Đã gắn vào case</span>' : ''}</div>`).join('') || '<span class="muted small">Không có đơn hàng</span>'}</div>
    <div class="sec"><h4>Lịch sử case khác</h4>${others.map(x => `<div class="log-item"><span class="t">${fmtT(x.createdAt)}</span><span><a href="#/case/${x.id}">#${x.id}</a> ${chanTag(x.origin)} ${stBadge(x.status)}<br>${esc(x.subject)}</span></div>`).join('') || '<span class="muted small">Không có</span>'}</div>`;
  } else body = filesView(c);
  const nf = c.attachments.filter(a => !a.deleted).length;
  return `<div class="card side"><div class="pill-tabs">${[['detail', 'Chi tiết'], ['customer', 'Khách hàng 360'], ['files', `Đính kèm (${nf})`]].map(x => `<a class="${t === x[0] ? 'active' : ''}" data-act="rtab" data-t="${x[0]}">${x[1]}</a>`).join('')}</div>${body}</div>`;
}
function filesView(c) {
  const f = UI.fileFilter; const live = c.attachments.filter(a => !a.deleted);
  const list = live.filter(a => f === 'all' || mediaKind(a) === f).slice().sort((a, b) => b.at - a.at);
  const cnt = k => live.filter(a => k === 'all' || mediaKind(a) === k).length;
  const canUp = isActive(c) && (isCS() || ['store', 'storemgr'].includes(role()));
  return `<div class="sec">${canUp ? `<label class="dropzone" data-drop="${c.id}" data-drop-mode="direct">${ic('clip')}<b>Tải lên ảnh / video / ghi âm / tài liệu</b><span class="muted small">Bấm để chọn hoặc kéo thả vào đây · ảnh tự nén · tối đa 50 MB/file</span><input type="file" data-upload="${c.id}" accept="${ACCEPT}" multiple style="display:none"></label>` : ''}
    <div class="chips" style="margin:10px 0">${[['all', 'Tất cả'], ['image', 'Ảnh'], ['video', 'Video'], ['audio', 'Ghi âm'], ['doc', 'Tài liệu']].map(x => `<a class="chip ${f === x[0] ? 'on' : ''}" data-act="ffilter" data-f="${x[0]}">${x[1]} (${cnt(x[0])})</a>`).join('')}</div>
    <div class="gallery">${list.map(a => `<div class="gi">${attThumb(c, a, 'md')}<div class="gm"><div class="ellipsis small" title="${esc(a.name)}"><b>${esc(a.name)}</b></div><div class="muted small">${esc(a.by || '')} · ${fmtT(a.at)}${a.size ? ' · ' + fmtSize(a.size) : ''}${a.fromCase ? ' · từ #' + a.fromCase : ''}</div></div></div>`).join('') || '<div class="muted small">Chưa có file</div>'}</div></div>`;
}

/* ================================================================ re-assign / merge */
function reassignModal(ids) {
  const cs = ids.map(getCase).filter(c => c && isActive(c));
  if (!cs.length) { toast('Chọn case đang mở để phân công lại', 'err'); return; }
  const cands = S.users.filter(u => ['agent', 'manager', 'admin'].includes(u.role));
  const cur = cs.length === 1 ? cs[0].assignee : null;
  modal(`${ic('users')} Phân công lại ${cs.length === 1 ? 'case #' + cs[0].id : cs.length + ' case'}`, `
    ${cs.length === 1 ? `<div class="muted small" style="margin-bottom:8px">Người xử lý hiện tại: <b>${cur ? esc(user(cur).name) : 'Chưa phân công'}</b></div>` : `<div class="muted small" style="margin-bottom:8px">Case: ${cs.map(c => '#' + c.id).join(', ')}</div>`}
    <div class="pick-list">${cands.map(u => `<label class="pick ${u.id === cur ? 'cur' : ''}"><input type="radio" name="to" value="${u.id}" ${u.id === cur ? 'disabled' : ''}>${avatar(u, 28)}<span style="flex:1"><b>${esc(u.name)}</b><span class="muted small"> · ${D.ROLE_LABEL[u.role]}</span><br><span class="small">${u.online ? '🟢 Online' : '⚪ Offline'} · ${agentLoad(u.id)} case đang mở</span></span>${u.id === cur ? '<span class="badge st-Open">Hiện tại</span>' : ''}</label>`).join('')}
      <label class="pick"><input type="radio" name="to" value="">${avatar(null, 28)}<span style="flex:1"><b>Trả về hàng đợi chung</b><br><span class="small muted">Bỏ phân công – agent online tự nhận</span></span></label></div>
    <div class="field" style="margin-top:12px"><label>Lý do phân công lại <span class="req">*</span></label><select name="rs"><option>Cân bằng khối lượng</option><option>Agent nghỉ / hết ca</option><option>Cần chuyên môn (B2B / Ecom / chất lượng)</option><option>Khách yêu cầu đổi người hỗ trợ</option><option>Khác</option></select></div>
    <div class="field"><label>Ghi chú bàn giao (lưu thành ghi chú nội bộ)</label><textarea name="hn" rows="2" placeholder="Tình trạng hiện tại, việc còn lại, hẹn với khách…"></textarea></div>
    <label class="check"><input type="checkbox" name="nt" checked>Thông báo cho người nhận và người xử lý cũ</label>`, 'Phân công lại', () => {
    const sel = $('#overlay input[name="to"]:checked'); if (!sel) { toast('Chọn người nhận case', 'err'); return false; }
    const to = sel.value || null; const rs = mval('rs'), hn = mval('hn'), nt = mval('nt');
    let n = 0;
    cs.forEach(c => {
      const old = c.assignee; if (old === to) return; n++;
      c.assignee = to;
      log(c, 'Phân công lại', `${old ? user(old).name : '—'} → ${to ? user(to).name : 'Hàng đợi'} (${rs})`);
      sys(c, `Phân công lại: ${old ? user(old).name : 'Chưa phân công'} → ${to ? user(to).name : 'Hàng đợi chung'} · Lý do: ${rs}`);
      if (hn) c.messages.push({ id: uid('m'), dir: 'note', text: '🔁 Ghi chú bàn giao: ' + hn, at: now(), author: me().name, att: [] });
      if (nt) {
        if (to && to !== S.me) pushNotif(`📌 ${me().name} chuyển case #${c.id} cho bạn (${rs})`, c.id, [to], true);
        if (old && old !== S.me) pushNotif(`↪ Case #${c.id} đã chuyển cho ${to ? user(to).name : 'hàng đợi chung'}`, c.id, [old], true);
      }
      c.updatedAt = now();
    });
    UI.selected.clear(); save(); toast(n ? `Đã phân công lại ${n} case cho ${to ? user(to).name : 'hàng đợi chung'}` : 'Không có thay đổi', n ? 'ok' : '');
  });
}
function mergePicker(c) {
  const cands = S.cases.filter(x => x.id !== c.id && isActive(x) && canSee(x)).sort((a, b) => ((b.customerId === c.customerId) - (a.customerId === c.customerId)) || (b.updatedAt - a.updatedAt));
  modal(`${ic('merge')} Gộp case vào #${c.id}`, `<div class="banner info" style="margin:0 0 10px">Chọn các case cần gộp với #${c.id}. Case cùng khách hàng được gợi ý lên đầu; case nghi trùng đã được tick sẵn.</div>
    <input class="inp" id="merge-q" placeholder="Tìm #case, tên khách, SĐT, tiêu đề…" style="width:100%;margin-bottom:8px">
    <div class="pick-list" style="max-height:340px;overflow:auto">${cands.map(x => { const xc = cust(x.customerId) || {}; return `<label class="pick" data-hay="${esc((x.id + ' ' + xc.name + ' ' + xc.phone + ' ' + String(xc.phone || '').replace(/\s/g, '') + ' ' + x.subject).toLowerCase())}"><input type="checkbox" name="mc" value="${x.id}" ${(c.dup || []).includes(x.id) ? 'checked' : ''}><span style="flex:1;min-width:0"><b>#${x.id}</b> ${chanTag(x.origin)} ${stBadge(x.status)} ${x.customerId === c.customerId ? '<span class="badge st-Solved">Cùng khách</span>' : ''}${(c.dup || []).includes(x.id) ? ' <span class="badge st-Pending">Nghi trùng</span>' : ''}<br><span class="small">${esc(xc.name)} · ${esc(x.subject)}</span></span><span class="muted small nowrap">${fmtT(x.createdAt)}</span></label>`; }).join('') || '<div class="empty">Không có case đang mở khác</div>'}</div>`, 'Tiếp tục', () => {
    const ids = [...document.querySelectorAll('#overlay input[name="mc"]:checked')].map(i => Number(i.value));
    if (!ids.length) { toast('Chọn ít nhất 1 case để gộp', 'err'); return false; }
    UI.selected = new Set([c.id, ...ids]); setTimeout(() => A.merge(c.id), 0);
  }, { wide: true });
}
function mergeModal(hint) {
  const ids = [...UI.selected].filter(id => { const c = getCase(id); return c && isActive(c); });
  if (ids.length < 2) { toast('Chọn ít nhất 2 case đang mở để gộp', 'err'); return; }
  const cs = ids.map(getCase).sort((a, b) => a.createdAt - b.createdAt); const diff = new Set(cs.map(c => c.customerId)).size > 1;
  const prim = ids.includes(hint) ? hint : cs[0].id;
  modal(`${ic('merge')} Gộp ${cs.length} case`, `${diff ? '<div class="banner warn" style="margin:0 0 10px">⚠ Các case thuộc khách hàng khác nhau – kiểm tra kỹ trước khi gộp.</div>' : ''}
    <p class="small" style="margin-top:0">Chọn <b>case chính (Main source)</b>: giữ mã case, Case Origin và người xử lý. Hội thoại, file, ghi chú và audit của các case còn lại chuyển vào case chính; các case phụ chuyển trạng thái <b>Merged</b> (chỉ xem).</p>
    <div style="overflow:auto"><table class="tbl"><thead><tr><th>Chính</th><th>Case</th><th>Kênh</th><th>Trạng thái</th><th>Level</th><th>Người xử lý</th><th>Trao đổi</th><th>File</th><th>Tạo lúc</th></tr></thead><tbody>${cs.map(c => `<tr><td><input type="radio" name="primary" value="${c.id}" ${c.id === prim ? 'checked' : ''}></td><td class="num">#${c.id}<div class="muted ellipsis" style="max-width:190px;font-weight:400">${esc(c.subject)}</div></td><td>${chanTag(c.origin)}</td><td>${stBadge(c.status)}</td><td>${lvBadge(c.level)}</td><td class="small">${esc((user(c.assignee) || {}).name || '—')}</td><td>${c.messages.filter(m => m.dir !== 'sys').length}</td><td>${c.attachments.filter(a => !a.deleted).length}</td><td class="small nowrap">${fmtT(c.createdAt)}</td></tr>`).join('')}</tbody></table></div>
    <label class="check" style="margin-top:12px"><input type="checkbox" name="maxlv" checked>Case chính lấy Level / Group cao nhất trong các case (giữ SLA chặt nhất)</label>
    <label class="check"><input type="checkbox" name="mnote" checked>Thêm ghi chú nội bộ tóm tắt việc gộp</label>`, 'Gộp case', () => {
    const pid = Number($('#overlay input[name="primary"]:checked').value); const p = getCase(pid); const others = cs.filter(c => c.id !== pid);
    others.forEach(c => {
      p.messages.push(...c.messages.map(m => ({ ...m, fromCase: c.id, text: m.dir === 'sys' ? `[#${c.id}] ${m.text}` : m.text })));
      p.attachments.push(...c.attachments.map(a => ({ ...a, fromCase: c.id })));
      p.log.push(...c.log.map(l => ({ ...l, detail: `[#${c.id}] ${l.detail}` })));
      c.status = 'Merged'; c.mergedInto = pid; c.times.closed = now(); sys(c, `Đã gộp vào case #${pid}`); log(c, 'Merge', '→ #' + pid);
      S.cases.forEach(x => { x.dup = (x.dup || []).filter(d => d !== c.id); });
    });
    if (mval('maxlv')) {
      const lv = Math.max(...cs.map(c => c.level)); const G = ['Normal', 'Priority', 'Risk']; const g = cs.map(c => c.group).sort((a, b) => G.indexOf(b) - G.indexOf(a))[0];
      if (lv !== p.level || g !== p.group) { sys(p, `Sau gộp: Level ${p.level} → ${lv} · Group ${p.group} → ${g}`); p.level = lv; p.group = g; resetReminders(p); }
    }
    p.dup = [];
    sys(p, `Đã gộp case ${others.map(c => '#' + c.id).join(', ')} vào case này (case chính · Origin giữ ${p.origin})`); log(p, 'Merge', cs.map(c => c.id).join(', '));
    if (mval('mnote')) p.messages.push({ id: uid('m'), dir: 'note', text: `🔗 Đã gộp ${others.map(c => `#${c.id} (${c.origin})`).join(', ')} vào case này. Hội thoại của case phụ được đánh dấu "từ #…".`, at: now(), author: me().name, att: [] });
    p.updatedAt = now(); UI.selected.clear(); save(); toast(`Đã gộp vào #${pid}`, 'ok'); setTimeout(() => go('#/case/' + pid), 0);
  }, { wide: true });
}

/* ================================================================ templates page */
function tplPreview(t, c) {
  const body = esc(fillTpl(t.body || '', c)).replace(/\n/g, '<br>');
  if (t.kind === 'email') {
    const cu = (c && cust(c.customerId)) || {};
    return `<div class="mail"><div class="mh"><div><span class="k">Từ</span>CSKH Central Retail &lt;crv.dvkh@central.example&gt;</div><div><span class="k">Đến</span>${esc(t.channel === 'Email nội bộ' ? 'Người xử lý / CS-CX Manager' : (cu.email || '—'))}</div><div><span class="k">Tiêu đề</span><b>${esc(fillTpl(t.subject || '', c, { pct: 75 }))}</b></div></div><div class="mb">${body}</div></div>`;
  }
  return `<div class="msg out" style="max-width:100%"><div><div class="who">${t.kind === 'auto' ? 'Hệ thống (auto-reply)' : esc(me().name)}</div><div class="bubble">${body}</div></div></div>`;
}
function pgTemplates() {
  const R = role(); const tab = UI.tplTab;
  const can = tab === 'macro' ? isCS() : ['manager', 'admin'].includes(R);
  const list = S.templates.filter(t => (t.kind || 'macro') === tab);
  const cnt = k => S.templates.filter(t => (t.kind || 'macro') === k).length;
  const info = { macro: 'Macro: agent chèn vào ô trả lời (nút "Chèn template"). SSC CS Agent được tạo / sửa / xoá macro.', auto: 'Auto-reply: hệ thống tự gửi cho khách qua kênh chat / social khi xảy ra trigger. Mỗi trigger chỉ dùng 1 template đang bật. Chỉ CS-CX Manager / Admin được sửa.', email: 'Email template: dùng khi gửi email từ case / màn hình Khách hàng, auto-email cho case kênh Email & GO! App, và email nhắc SLA (chọn trong Cấu hình › SLA rule). Chỉ CS-CX Manager / Admin được sửa.' }[tab];
  // auto-reply: cả 3 trigger cho kênh chat/social; email: kênh Email/GO! App fallback sang auto-reply nếu thiếu
  const missing = tab === 'auto' ? ['created_in', 'created_off', 'solved'].filter(tr => !S.templates.some(t => t.active !== false && t.trigger === tr && t.kind === 'auto')) : [];
  const sample = S.cases.find(c => isOpen(c) && c.storeTask && c.storeTask.proposal) || S.cases.find(isOpen) || S.cases[0];
  return `<div class="page-h"><h1>Template / Macro</h1><span class="sub">Biến: ${TPL_VARS.map(v => '{{' + v + '}}').join(' ')}</span><div class="right">${can ? `<button class="btn primary" data-act="tpl-edit">${ic('plus')}Tạo ${TPL_KINDS[tab].toLowerCase()}</button>` : ''}</div></div>
  <div class="card"><div class="pill-tabs">${Object.entries(TPL_KINDS).map(([k, v]) => `<a class="${tab === k ? 'active' : ''}" data-act="tpl-tab" data-t="${k}">${v} <span class="cnt-pill">${cnt(k)}</span></a>`).join('')}</div>
  <div class="card-b" style="padding-bottom:0"><div class="banner info" style="margin:0 0 10px">${info}</div>${missing.length ? `<div class="banner warn" style="margin:0 0 10px">Trigger chưa có template đang bật: ${missing.map(m => TRIGGERS[m]).join(' · ')} → hệ thống sẽ bỏ qua tin tự động.</div>` : ''}</div>
  <table class="tbl"><thead><tr><th>Tên</th>${tab !== 'macro' ? '<th>Trigger</th>' : ''}<th>Kênh</th><th>Nội dung</th><th>Bật</th><th>Cập nhật</th><th></th></tr></thead><tbody>
  ${list.map(t => `<tr><td><b>${esc(t.name)}</b><div class="muted small">${esc(t.cat || '')}</div></td>${tab !== 'macro' ? `<td class="small">${esc(TRIGGERS[t.trigger || ''])}</td>` : ''}<td class="small">${esc(t.channel || '')}</td>
    <td class="small" style="max-width:520px">${t.kind === 'email' ? `<div><b>${esc(t.subject || '')}</b></div>` : ''}<div class="clamp">${esc(t.body)}</div></td>
    <td>${can ? `<button class="toggle ${t.active !== false ? 'on' : ''}" data-act="tpl-toggle" data-id="${t.id}"></button>` : (t.active !== false ? '✅' : '—')}</td>
    <td class="small muted">${t.updatedBy ? esc(t.updatedBy) + '<br>' + fmtT(t.updatedAt) : 'Mặc định'}</td>
    <td class="nowrap" style="text-align:right"><button class="btn sm ghost" data-act="tpl-prev" data-id="${t.id}">Xem trước</button>${can ? ` <button class="btn sm" data-act="tpl-edit" data-id="${t.id}">Sửa</button> <button class="btn sm ghost" data-act="tpl-dup" data-id="${t.id}">Nhân bản</button> <button class="btn sm ghost" data-act="tpl-del" data-id="${t.id}" style="color:var(--red)">Xoá</button>` : ''}</td></tr>`).join('') || `<tr><td colspan="7" class="empty">Chưa có template</td></tr>`}
  </tbody></table></div>
  <p class="muted small">Xem trước dùng dữ liệu case #${sample ? sample.id : '—'}.</p>`;
}
function tplKindVis() {
  const k = mval('kind'); document.querySelectorAll('#overlay [data-show]').forEach(el => { el.style.display = el.dataset.show.split(' ').includes(k) ? '' : 'none'; });
  tplLivePreview();
}
function tplLivePreview() {
  const box = $('#tpl-prev'); if (!box) return;
  const sample = S.cases.find(c => isOpen(c) && c.storeTask && c.storeTask.proposal) || S.cases.find(isOpen) || S.cases[0];
  box.innerHTML = tplPreview({ kind: mval('kind'), subject: ($('#tpl-sj') || {}).value || '', body: ($('#tpl-b') || {}).value || '', channel: mval('ch') }, sample);
}
function tplEditor(id) {
  const src = S.templates.find(x => x.id === id);
  const t = src || { id: '', kind: UI.tplTab, trigger: '', active: true, name: '', cat: '', channel: UI.tplTab === 'email' ? 'Email' : 'Tất cả', subject: '', body: '' };
  const kinds = ['manager', 'admin'].includes(role()) ? Object.keys(TPL_KINDS) : ['macro'];
  modal(t.id ? `Sửa template – ${esc(t.name)}` : 'Tạo template mới', `<div class="tpl-ed"><div>
    <div class="f2"><div class="field"><label>Loại</label><select name="kind" data-chg="tpl-kind">${kinds.map(k => `<option value="${k}" ${k === (t.kind || 'macro') ? 'selected' : ''}>${TPL_KINDS[k]}</option>`).join('')}</select></div><div class="field"><label>Tên <span class="req">*</span></label><input name="n" value="${esc(t.name)}"></div></div>
    <div class="f2"><div class="field"><label>Nhóm</label><input name="c" value="${esc(t.cat || '')}" placeholder="Complaint, Inquiries…"></div><div class="field"><label>Kênh</label><select name="ch" data-chg="tpl-ch">${['Tất cả', 'Chat / Social', 'Email', 'Email nội bộ', 'SMS/ZNS'].map(x => `<option ${x === t.channel ? 'selected' : ''}>${x}</option>`).join('')}</select></div></div>
    <div class="field" data-show="auto email"><label>Trigger – tự động gửi khi</label><select name="tr">${Object.entries(TRIGGERS).map(([k, v]) => `<option value="${k}" ${k === (t.trigger || '') ? 'selected' : ''}>${v}</option>`).join('')}</select></div>
    <div class="field" data-show="email"><label>Tiêu đề email <span class="req">*</span></label><input name="sj" id="tpl-sj" value="${esc(t.subject || '')}"></div>
    <div class="field"><label>Nội dung <span class="req">*</span></label><textarea name="b" id="tpl-b" rows="9">${esc(t.body)}</textarea></div>
    <div class="vars"><span class="muted small">Chèn biến:</span>${TPL_VARS.map(v => `<a data-act="tpl-var" data-v="${v}">{{${v}}}</a>`).join('')}</div>
    <label class="check" style="margin-top:8px"><input type="checkbox" name="ac" ${t.active !== false ? 'checked' : ''}>Đang dùng (active)</label>
  </div><div><div class="muted small" style="margin-bottom:6px">Xem trước (dữ liệu case mẫu)</div><div id="tpl-prev" class="tpl-prev"></div></div></div>`, 'Lưu template', () => {
    const o = { kind: mval('kind'), name: mval('n'), cat: mval('c'), channel: mval('ch'), trigger: mval('kind') === 'macro' ? '' : mval('tr'), subject: mval('kind') === 'email' ? mval('sj') : '', body: ($('#tpl-b').value || '').trim(), active: !!mval('ac'), updatedBy: me().name, updatedAt: now() };
    if (!o.name || !o.body) { toast('Nhập tên và nội dung template', 'err'); return false; }
    if (o.kind === 'email' && !o.subject) { toast('Email template cần tiêu đề', 'err'); return false; }
    let rec = src; if (rec) Object.assign(rec, o); else { rec = { id: uid('t'), ...o }; S.templates.push(rec); }
    if (rec.active && rec.trigger) {
      const off = S.templates.filter(x => x !== rec && x.kind === rec.kind && x.trigger === rec.trigger && x.active !== false);
      off.forEach(x => { x.active = false; });
      if (off.length) toast(`Đã tắt "${off.map(x => x.name).join('", "')}" (cùng trigger)`, 'warn');
    }
    UI.tplTab = rec.kind; save(); toast('Đã lưu template', 'ok');
  }, { wide: true });
  tplKindVis();
}

/* ================================================================ call & email from customer */
function openCall(custId, caseId) {
  const cu = cust(custId); if (!cu) return;
  const open = S.cases.filter(c => c.customerId === cu.id && isActive(c));
  if (window.__oc && window.__oc.timer) clearInterval(window.__oc.timer);
  window.__oc = { custId: cu.id, start: null, timer: null };
  modal(`${ic('phone')} Gọi cho khách hàng`, `
    <div class="row" style="margin-bottom:12px">${avatar({ name: cu.name, color: '#0f766e' }, 46)}<div><div style="font-size:18px;font-weight:800">${esc(cu.phone)}</div><div><b>${esc(cu.name)}</b> · ${esc(cu.segment)} · The1 ${esc(cu.the1)}</div></div></div>
    <div class="f2"><div class="field"><label>Gọi từ đầu số (outbound FPT)</label><select name="line">${OUT_LINES.map(x => `<option>${x}</option>`).join('')}</select></div>
    <div class="field"><label>Gắn cuộc gọi vào</label><select name="cs">${open.map(c => `<option value="${c.id}" ${c.id === caseId ? 'selected' : ''}>Case #${c.id} – ${esc(c.subject.slice(0, 38))}</option>`).join('')}<option value="new">➕ Tạo case mới từ cuộc gọi</option><option value="" ${!open.length ? 'selected' : ''}>Không gắn case (chỉ lưu lịch sử liên hệ)</option></select></div></div>
    <div class="callbox" id="callbox"><button class="btn green" data-act="oc-dial">${ic('phone')}Bắt đầu gọi</button><span class="muted small">Cuộc gọi qua Xorcom · ghi âm tự lưu vào case khi kết nối.</span></div>
    <div class="field"><label>Nội dung cuộc gọi</label><textarea name="note" rows="3" placeholder="Ghi nhận nội dung trao đổi với khách…"></textarea></div>
    <div class="field"><label>Kết quả</label><select name="out"><option>Đã liên hệ được</option><option>Không nghe máy</option><option>Máy bận</option><option>Thuê bao / sai số</option><option>Hẹn gọi lại</option></select></div>`, 'Kết thúc & lưu', () => endOutCall(), { okCls: 'green', noFocus: true });
}
function endOutCall() {
  const oc = window.__oc; if (!oc || !oc.start) { toast('Bấm "Bắt đầu gọi" trước', 'err'); return false; }
  clearInterval(oc.timer);
  const cu = cust(oc.custId); const secs = Math.max(1, Math.round((Date.now() - oc.start) / 1000)); const dur = `${Math.floor(secs / 60)}:${pad(secs % 60)}`;
  const outcome = mval('out'), note = mval('note'), line = mval('line'), target = mval('cs');
  let c = null;
  if (target === 'new') {
    const res = inbound({ custId: cu.id, origin: 'Outbound', text: note || `[Cuộc gọi ra] ${outcome}`, silent: true });
    c = res.c; c.assignee = c.assignee || S.me; c.messages = c.messages.filter(m => !m.auto && m.dir !== 'in');
  } else if (target) c = getCase(target);
  const ok = outcome === 'Đã liên hệ được';
  cu.contacts = cu.contacts || [];
  cu.contacts.push({ id: uid('k'), type: 'call', at: now(), by: me().name, dur, outcome, note, line, caseId: c ? c.id : null });
  if (c) {
    const ids = ok ? [addAttachment(c, { name: `recording_out_${c.id}_${Date.now() % 100000}.wav`, type: 'audio/wav' }, { by: 'Xorcom', source: 'system', silent: true })] : [];
    c.messages.push({ id: uid('m'), dir: 'call', callDir: 'out', dur, outcome, line, text: note, at: now(), author: me().name, att: ids });
    if (ok && !c.firstResponseAt) c.firstResponseAt = now();
    sys(c, `Gọi ra ${cu.phone} từ ${line} · ${dur} · ${outcome}${ok ? ' · ghi âm đã lưu' : ''}`); log(c, 'Gọi ra', `${cu.phone} · ${outcome}`); c.updatedAt = now();
  }
  save(); toast(c ? `Đã lưu cuộc gọi vào case #${c.id}` : 'Đã lưu cuộc gọi vào lịch sử khách hàng', 'ok');
}
function openEmail(custId, caseId) {
  const cu = cust(custId); if (!cu) return;
  const open = S.cases.filter(c => c.customerId === cu.id && isActive(c));
  const etpls = S.templates.filter(t => t.active !== false && t.kind === 'email' && t.channel !== 'Email nội bộ');
  window.__em = { custId: cu.id, att: [] };
  modal('✉ Gửi email cho khách hàng', `
    <div class="f2"><div class="field"><label>Từ</label><select name="from"><option>CSKH Central Retail &lt;crv.dvkh@central.example&gt;</option><option>${esc(me().name)} (CSKH) &lt;cskh.agent@central.example&gt;</option></select></div>
    <div class="field"><label>Gắn vào case</label><select name="cs">${open.map(c => `<option value="${c.id}" ${c.id === caseId ? 'selected' : ''}>Case #${c.id} – ${esc(c.subject.slice(0, 38))}</option>`).join('')}<option value="" ${!open.length ? 'selected' : ''}>Không gắn case (lưu lịch sử khách)</option></select></div></div>
    <div class="f2"><div class="field"><label>Đến <span class="req">*</span></label><input name="to" value="${esc(cu.email || '')}" placeholder="email@khachhang.com"></div><div class="field"><label>CC</label><input name="cc" placeholder="VD: store.manager@central.example"></div></div>
    <div class="field"><label>Email template</label><select name="tp" data-chg="em-tpl"><option value="">— Soạn mới —</option>${etpls.map(t => `<option value="${t.id}">${esc(t.name)}</option>`).join('')}</select></div>
    <div class="field"><label>Tiêu đề <span class="req">*</span></label><input name="sj" id="em-sj"></div>
    <div class="field"><label>Nội dung <span class="req">*</span></label><textarea name="bd" id="em-bd" rows="8"></textarea></div>
    <div class="row wrap"><label class="btn sm">${ic('clip')}Đính kèm<input type="file" data-emfile="1" accept="${ACCEPT}" multiple style="display:none"></label><div id="em-att" class="row wrap"></div></div>`, 'Gửi email', () => sendEmail(), { wide: true });
}
function sendEmail() {
  const em = window.__em; const cu = cust(em.custId);
  const to = mval('to'), cc = mval('cc'), sj = mval('sj'), bd = ($('#em-bd').value || '').trim(), target = mval('cs');
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(to)) { toast('Email người nhận không hợp lệ', 'err'); return false; }
  if (!sj || !bd) { toast('Nhập tiêu đề và nội dung email', 'err'); return false; }
  const c = target ? getCase(target) : null;
  cu.contacts = cu.contacts || [];
  cu.contacts.push({ id: uid('k'), type: 'email', at: now(), by: me().name, to, cc, subject: sj, body: bd, files: em.att.map(a => a.name), caseId: c ? c.id : null });
  if (c) {
    const ids = em.att.map(a => addAttachment(c, a, { by: me().name, source: 'agent', silent: true }));
    c.messages.push({ id: uid('m'), dir: 'out', via: 'Email', subject: sj, to, cc, text: bd, at: now(), author: me().name, att: ids });
    if (!c.firstResponseAt) c.firstResponseAt = now();
    if (c.status === 'New') { c.status = 'Open'; c.times.opened = now(); }
    sys(c, `Gửi email "${sj}" tới ${to}${cc ? ' (CC ' + cc + ')' : ''}${ids.length ? ' · ' + ids.length + ' file' : ''}`); log(c, 'Gửi email', sj); c.updatedAt = now();
  }
  save(); toast(`Đã gửi email tới ${to}${c ? ' · lưu vào case #' + c.id : ''}`, 'ok');
}

/* ================================================================ customers */
function pgCustomers() {
  const q = UI.custQ.toLowerCase();
  const list = S.customers.filter(c => !q || (c.name + ' ' + c.phone + ' ' + c.phone.replace(/\s/g, '') + ' ' + c.email).toLowerCase().includes(q));
  return `<div class="page-h"><h1>Khách hàng 360</h1><span class="sub">Đồng bộ IDM · đơn hàng OMS · lịch sử đa kênh · gọi & email trực tiếp</span></div>
  <div class="card"><div class="filters"><input placeholder="Tìm tên, SĐT, email…" value="${esc(UI.custQ)}" data-inp="custQ"></div>
  <table class="tbl"><thead><tr><th>Khách hàng</th><th>SĐT</th><th>Email</th><th>Phân khúc</th><th>The1</th><th>Khu vực</th><th>Case mở</th><th>Tổng case</th><th>CSAT TB</th><th>Liên hệ</th></tr></thead><tbody>
  ${list.map(c => { const cs = S.cases.filter(x => x.customerId === c.id), sc = cs.filter(x => x.csat); return `<tr class="click" data-go="#/customer/${c.id}"><td><div class="row">${avatar({ name: c.name, color: '#475569' }, 28)}<b>${esc(c.name)}</b>${c.isNew ? ' <span class="badge st-New">Mới</span>' : ''}</div></td><td>${esc(c.phone)}</td><td class="small">${esc(c.email || '—')}</td><td>${c.segment === 'B2B' ? '<span class="badge gp-Risk">B2B</span>' : '<span class="badge gp-Normal">B2C</span>'}</td><td>${esc(c.the1)}</td><td>${esc(c.city)}</td><td>${cs.filter(isOpen).length}</td><td>${cs.length}</td><td>${sc.length ? (sc.reduce((s, x) => s + x.csat.score, 0) / sc.length).toFixed(1) : '—'}</td>
    <td class="nowrap">${isCS() ? `<button class="btn sm" data-act="cust-call" data-cust="${c.id}" title="Gọi ${esc(c.phone)}">${ic('phone')}</button> <button class="btn sm" data-act="cust-email" data-cust="${c.id}" title="Gửi email" ${c.email ? '' : 'disabled'}>✉</button>` : ''}</td></tr>`; }).join('')}
  </tbody></table></div>`;
}
function contactHistory(cu) {
  const items = [];
  S.cases.filter(x => x.customerId === cu.id).forEach(c => c.messages.forEach(m => {
    if (m.dir === 'in') items.push({ at: m.at, icon: chanTag(c.origin), title: 'Khách liên hệ', text: m.text, caseId: c.id });
    if (m.dir === 'call' && m.callDir === 'in') items.push({ at: m.at, icon: '📞', title: 'Cuộc gọi đến · ' + (m.dur || ''), text: m.text, caseId: c.id });
  }));
  (cu.contacts || []).forEach(k => items.push(k.type === 'call'
    ? { at: k.at, icon: '<span class="ci call">📞</span>', title: `Gọi ra · ${k.dur} · ${k.outcome}`, text: k.note, by: k.by, caseId: k.caseId }
    : { at: k.at, icon: '<span class="ci mail">✉</span>', title: `Email đi: ${k.subject}`, text: `Tới ${k.to}${k.cc ? ' · CC ' + k.cc : ''} — ${k.body}`, by: k.by, caseId: k.caseId }));
  return items.sort((a, b) => b.at - a.at);
}
function pgCustomer(r) {
  const cu = cust(r.id); if (!cu) return '<div class="card empty">Không tìm thấy khách hàng</div>';
  const cs = S.cases.filter(x => x.customerId === cu.id).sort((a, b) => b.createdAt - a.createdAt);
  const orders = S.orders.filter(o => o.cust === cu.id);
  const sc = cs.filter(x => x.csat);
  const hist = contactHistory(cu);
  const nCall = (cu.contacts || []).filter(k => k.type === 'call').length, nMail = (cu.contacts || []).filter(k => k.type === 'email').length;
  return `<div class="page-h"><a class="btn ghost" href="#/customers">${ic('back')}Khách hàng</a>${isCS() ? `<div class="right"><button class="btn green" data-act="cust-call" data-cust="${cu.id}">${ic('phone')}Gọi ${esc(cu.phone)}</button><button class="btn" data-act="cust-email" data-cust="${cu.id}" ${cu.email ? '' : 'disabled'}>✉ Gửi email</button><button class="btn primary" data-act="new-case" data-cust="${cu.id}">${ic('plus')}Tạo case</button></div>` : ''}</div>
  <div class="grid" style="grid-template-columns:340px 1fr">
    <div><div class="card"><div class="card-b"><div class="row">${avatar({ name: cu.name, color: '#334155' }, 52)}<div><div style="font-size:17px;font-weight:800">${esc(cu.name)}</div><div class="muted">${esc(cu.segment)} · The1 ${esc(cu.the1)}</div></div></div><div class="hr"></div>
      <div class="kv"><span class="k">Điện thoại</span><span>${esc(cu.phone)} ${isCS() ? `<a data-act="cust-call" data-cust="${cu.id}" title="Gọi">📞</a>` : ''}</span><span class="k">Email</span><span>${esc(cu.email || '—')} ${isCS() && cu.email ? `<a data-act="cust-email" data-cust="${cu.id}" title="Gửi email">✉</a>` : ''}</span><span class="k">Khu vực</span><span>${esc(cu.city)}</span><span class="k">Nguồn dữ liệu</span><span>IDM / E.E${cu.isNew ? ' (tạo mới từ CRM)' : ''}</span><span class="k">Kênh đã liên hệ</span><span>${[...new Set(cs.map(c => c.origin))].map(chanTag).join(' ')}</span><span class="k">CSAT TB</span><span>${sc.length ? (sc.reduce((s, x) => s + x.csat.score, 0) / sc.length).toFixed(1) + ' / 5' : '—'}</span><span class="k">Đã gọi / email</span><span>${nCall} cuộc gọi · ${nMail} email</span></div></div></div>
      <div class="card" style="margin-top:14px"><div class="card-h">Đơn hàng (OMS)</div><div class="card-b">${orders.map(o => `<div class="order"><div class="h"><span>${o.no}</span><span>${fmtMoney(o.total)}</span></div><div class="muted small">${esc(o.status)} · ${esc(store(o.store).name)}</div><div class="muted small">${esc(o.delivery)} · ${esc(o.timeslot)} · ${o.daysAgo === 0 ? 'hôm nay' : o.daysAgo + ' ngày trước'}</div><div class="small">${esc(o.items)}</div></div>`).join('') || '<span class="muted">Không có đơn</span>'}</div></div></div>
    <div><div class="card"><div class="card-h">Case của khách (${cs.length})</div>${caseTable(cs)}</div>
      <div class="card" style="margin-top:14px"><div class="card-h">Lịch sử liên hệ đa kênh <span class="muted small">(tin khách gửi đến · cuộc gọi · email đi)</span></div><div class="card-b">${hist.slice(0, 20).map(x => `<div class="log-item"><span class="t">${fmtT(x.at)}</span><span style="flex:1">${x.icon} <b>${esc(x.title)}</b>${x.caseId ? ` · <a href="#/case/${x.caseId}">#${x.caseId}</a>` : ''}${x.by ? ` <span class="muted">· ${esc(x.by)}</span>` : ''}<br>${esc(String(x.text || '').slice(0, 180))}</span></div>`).join('') || '<span class="muted">Chưa có liên hệ</span>'}</div></div></div>
  </div>`;
}

/* ================================================================ settings: SLA rule (no-code) */
function slaSettings() {
  if (UI.polDraft) return polEditor();
  const P = S.slaPolicies; const open = S.cases.filter(isOpen);
  const used = p => open.filter(c => policyFor(c, p.metric) === p).length;
  const rows = metric => P.map((p, i) => ({ p, i })).filter(x => x.p.metric === metric);
  const tbl = (metric, title, sub) => `<h4 style="margin:18px 0 4px">${title}</h4><div class="muted small" style="margin-bottom:6px">${sub}</div><table class="tbl"><thead><tr><th style="width:70px">Thứ tự</th><th>Policy</th><th>Điều kiện</th><th>Mục tiêu</th>${metric === 'resolution' ? '<th>Nhắc nhở</th>' : ''}<th>Đang áp dụng</th><th>Bật</th><th></th></tr></thead><tbody>
    ${rows(metric).map(({ p, i }) => `<tr class="${p.active ? '' : 'off'}"><td class="nowrap"><button class="btn sm ghost" data-act="pol-move" data-id="${p.id}" data-d="-1" ${i === 0 ? 'disabled' : ''} title="Lên">↑</button><button class="btn sm ghost" data-act="pol-move" data-id="${p.id}" data-d="1" ${i === P.length - 1 ? 'disabled' : ''} title="Xuống">↓</button></td>
      <td><b>${esc(p.name)}</b><div class="muted small">${p.calendar === 'biz' ? 'Giờ làm việc' : '24/7'}${p.breachRisk ? ' · trễ → Group Risk' : ''}</div></td>
      <td class="small">${p.conds.length ? p.conds.map(k => esc(condText(k))).join(p.match === 'any' ? ' <b class="op">HOẶC</b> ' : ' <b class="op">VÀ</b> ') : '<i>Mọi case</i>'}</td>
      <td><b>${fmtDur(p.target)}</b></td>${metric === 'resolution' ? `<td class="small">${p.reminders.length ? p.reminders.map(r => r.pct + '%').join(' · ') : '<span class="muted">mặc định</span>'}</td>` : ''}
      <td>${used(p)} case</td><td><button class="toggle ${p.active ? 'on' : ''}" data-act="pol-toggle" data-id="${p.id}"></button></td>
      <td class="nowrap" style="text-align:right"><button class="btn sm" data-act="pol-edit" data-id="${p.id}">Sửa</button> <button class="btn sm ghost" data-act="pol-dup" data-id="${p.id}">Nhân bản</button> <button class="btn sm ghost" data-act="pol-del" data-id="${p.id}" style="color:var(--red)">Xoá</button></td></tr>`).join('') || `<tr><td colspan="8" class="empty">Chưa có policy</td></tr>`}</tbody></table>`;
  const tc = UI.polTest ? getCase(UI.polTest) : null;
  let test = '';
  if (tc) { const i = slaInfo(tc), fr = frInfo(tc); test = `<div class="banner ok" style="margin:8px 0 0">Case #${tc.id} (L${tc.level} · ${esc(tc.origin)} · ${esc(tc.group)}) → Giải quyết: <b>${i.pol ? esc(i.pol.name) : 'SLA mặc định Level ' + tc.level}</b> (${fmtDur(i.total)}, hạn ${fmtT(i.due)}) · Phản hồi đầu: <b>${fr ? esc(fr.pol.name) + ' (' + fmtDur(fr.total) + ')' : 'không áp dụng'}</b></div>`; }
  return `<div class="card-b">
    <div class="banner info" style="margin:0 0 12px">Cấu hình SLA không cần code (Excel #29–31): mỗi policy gồm <b>điều kiện</b> (Level, kênh, loại case, cửa hàng, khách B2B, trường tuỳ chỉnh…), <b>loại SLA</b> (giải quyết / phản hồi đầu), <b>thời gian</b>, <b>lịch</b> (giờ làm việc / 24/7) và <b>mốc nhắc + người nhận email + email template</b>. Policy chạy từ trên xuống, policy đầu tiên khớp được áp dụng. Không khớp policy nào → SLA mặc định theo Level.</div>
    <div class="row wrap"><button class="btn primary" data-act="pol-new">${ic('plus')}Thêm SLA policy</button><span class="sp"></span><span class="muted small">Kiểm tra case:</span><select class="inp" data-chg="pol-test"><option value="">— chọn case đang mở —</option>${open.slice(0, 60).map(c => `<option value="${c.id}" ${String(UI.polTest) === String(c.id) ? 'selected' : ''}>#${c.id} · L${c.level} · ${esc(c.origin)} · ${esc(c.subject.slice(0, 30))}</option>`).join('')}</select></div>${test}
    ${tbl('resolution', 'SLA thời gian giải quyết', 'Thanh SLA, nhắc 25/50/75/100% và báo cáo "đạt SLA" dùng loại này.')}
    ${tbl('first_response', 'SLA phản hồi đầu tiên', 'Tính từ lúc case tạo đến khi agent trả lời / gọi lại lần đầu (không tính tin tự động).')}
    <h4 style="margin:22px 0 8px">Giờ làm việc & SLA mặc định</h4>
    <div class="row" style="margin:0 0 10px"><button class="toggle ${S.sla.biz ? 'on' : ''}" data-act="toggle-biz"></button><b>Tính SLA theo giờ làm việc</b><span class="muted">(policy chọn "Giờ làm việc" sẽ tạm dừng ngoài giờ)</span></div>
    <div class="grid g3"><div class="field"><label>Giờ bắt đầu</label><input class="inp" type="number" min="0" max="23" data-sla-k="start" value="${S.sla.start}"></div><div class="field"><label>Giờ kết thúc</label><input class="inp" type="number" min="1" max="24" data-sla-k="end" value="${S.sla.end}"></div><div class="field"><label>Cửa sổ cảnh báo trùng (giờ)</label><input class="inp" type="number" min="1" data-sla-k="dupHours" value="${S.sla.dupHours}"></div></div>
    <div class="grid g3">${[1, 2, 3].map(l => `<div class="field"><label>SLA mặc định Level ${l} (phút)</label><input class="inp" type="number" min="5" data-sla-level="${l}" value="${S.sla.levels[l]}"></div>`).join('')}</div>
    <button class="btn" data-act="save-sla">Lưu giờ làm việc & mặc định</button></div>`;
}
function newPolicy() { return { id: '', name: '', active: true, metric: 'resolution', match: 'all', calendar: 'biz', conds: [{ field: 'level', op: 'eq', value: '2' }], target: 240, reminders: [{ pct: 50, to: ['assignee', 'manager'], emails: '', tpl: 'e3' }, { pct: 100, to: ['assignee', 'manager'], emails: '', tpl: 'e3' }], breachRisk: false }; }
function editPolicy(p) {
  const d = JSON.parse(JSON.stringify(p)); const t = d.target;
  d._unit = t % 1440 === 0 ? 'd' : t % 60 === 0 ? 'h' : 'm'; d._tval = t / UNIT[d._unit];
  UI.polDraft = d; render();
}
function polEditor() {
  const p = UI.polDraft; const F = condFields();
  const mailTpls = S.templates.filter(t => t.kind === 'email');
  const condRow = (k, i) => {
    const f = F.find(x => x.key === k.field) || F[0]; const ops = opsFor(f.kind); let val;
    if (f.kind === 'enum' && k.op === 'in') { const vals = (Array.isArray(k.value) ? k.value : []).map(String); val = `<div class="chips">${f.options.map(o => `<label class="chip ${vals.includes(String(o[0])) ? 'on' : ''}"><input type="checkbox" data-pc="${i}" data-pk="valin" value="${esc(o[0])}" ${vals.includes(String(o[0])) ? 'checked' : ''}>${esc(o[1])}</label>`).join('')}</div>`; }
    else if (f.kind === 'enum') val = `<select class="inp" data-pc="${i}" data-pk="value">${f.options.map(o => `<option value="${esc(o[0])}" ${String(o[0]) === String(k.value) ? 'selected' : ''}>${esc(o[1])}</option>`).join('')}</select>`;
    else if (f.kind === 'bool') val = `<select class="inp" data-pc="${i}" data-pk="value"><option value="true" ${String(k.value) === 'true' ? 'selected' : ''}>Có</option><option value="false" ${String(k.value) === 'false' ? 'selected' : ''}>Không</option></select>`;
    else val = `<input class="inp" type="${f.kind === 'number' ? 'number' : 'text'}" data-pc="${i}" data-pk="value" value="${esc(k.value ?? '')}" placeholder="Giá trị">`;
    return `<div class="cond"><span class="cond-n">${i === 0 ? 'Nếu' : (p.match === 'any' ? 'Hoặc' : 'Và')}</span><select class="inp" data-pc="${i}" data-pk="field">${F.map(x => `<option value="${x.key}" ${x.key === k.field ? 'selected' : ''}>${esc(x.label)}</option>`).join('')}</select><select class="inp" data-pc="${i}" data-pk="op">${ops.map(o => `<option value="${o}" ${o === k.op ? 'selected' : ''}>${COND_OPS[o]}</option>`).join('')}</select><div class="cond-v">${val}</div><button class="btn sm ghost" data-act="pol-cdel" data-i="${i}" title="Xoá điều kiện">${ic('x')}</button></div>`;
  };
  const remRow = (r, i) => `<div class="rem"><div class="field" style="width:90px"><label>Mốc (% SLA)</label><input class="inp" type="number" min="1" max="200" data-pr="${i}" data-pk="pct" value="${r.pct}"></div>
    <div class="field" style="flex:1"><label>Gửi email tới</label><div class="chips">${Object.entries(RCPT).map(([k, v]) => `<label class="chip ${r.to.includes(k) ? 'on' : ''}"><input type="checkbox" data-pr="${i}" data-pk="to" value="${k}" ${r.to.includes(k) ? 'checked' : ''}>${v}</label>`).join('')}</div><input class="inp" style="margin-top:6px" data-pr="${i}" data-pk="emails" value="${esc(r.emails || '')}" placeholder="Email khác, cách nhau dấu phẩy (VD: legal@central.example)"></div>
    <div class="field" style="width:220px"><label>Email template</label><select class="inp" data-pr="${i}" data-pk="tpl">${mailTpls.map(t => `<option value="${t.id}" ${t.id === r.tpl ? 'selected' : ''}>${esc(t.name)}</option>`).join('')}</select></div>
    <button class="btn sm ghost" data-act="pol-rdel" data-i="${i}" title="Xoá mốc" style="align-self:center">${ic('x')}</button></div>`;
  const openC = S.cases.filter(isOpen); const hit = openC.filter(c => polMatch(c, p)).length;
  return `<div class="card-b pol-ed">
    <div class="row" style="margin-bottom:12px"><button class="btn ghost" data-act="pol-cancel">${ic('back')}Danh sách policy</button><h3 style="margin:0">${p.id ? 'Sửa SLA policy' : 'SLA policy mới'}</h3></div>
    <div class="grid g3"><div class="field" style="grid-column:span 2"><label>Tên policy <span class="req">*</span></label><input class="inp" data-pol="name" value="${esc(p.name)}" placeholder="VD: Khách B2B – Level 2 rút ngắn 2h"></div>
      <div class="field"><label>Loại SLA</label><select class="inp" data-pol="metric"><option value="resolution" ${p.metric === 'resolution' ? 'selected' : ''}>Thời gian giải quyết</option><option value="first_response" ${p.metric === 'first_response' ? 'selected' : ''}>Phản hồi đầu tiên</option></select></div></div>
    <div class="pol-sec"><div class="row"><b>1. Điều kiện áp dụng</b><span class="sp"></span><span class="muted small">Khớp</span><select class="inp" data-pol="match"><option value="all" ${p.match !== 'any' ? 'selected' : ''}>Tất cả điều kiện (VÀ)</option><option value="any" ${p.match === 'any' ? 'selected' : ''}>Một trong các điều kiện (HOẶC)</option></select></div>
      ${p.conds.map(condRow).join('') || '<div class="muted small" style="margin:8px 0">Không có điều kiện → áp dụng cho mọi case.</div>'}
      <button class="btn sm" data-act="pol-cadd">${ic('plus')}Thêm điều kiện</button> <span class="muted small">Hiện khớp <b>${hit}</b> / ${openC.length} case đang mở · trường ✦ là trường tuỳ chỉnh</span></div>
    <div class="pol-sec"><b>2. Mục tiêu thời gian</b><div class="row wrap" style="margin-top:8px"><input class="inp" type="number" min="1" style="width:110px" data-pol="_tval" value="${p._tval}"><select class="inp" data-pol="_unit"><option value="m" ${p._unit === 'm' ? 'selected' : ''}>phút</option><option value="h" ${p._unit === 'h' ? 'selected' : ''}>giờ</option><option value="d" ${p._unit === 'd' ? 'selected' : ''}>ngày (24h)</option></select>
      <select class="inp" data-pol="calendar"><option value="biz" ${p.calendar === 'biz' ? 'selected' : ''}>Theo giờ làm việc (${S.sla.start}:00–${S.sla.end}:00)</option><option value="247" ${p.calendar === '247' ? 'selected' : ''}>24/7 (lịch)</option></select>
      ${p.metric === 'resolution' ? `<label class="row small"><input type="checkbox" data-pol="breachRisk" ${p.breachRisk ? 'checked' : ''}> Khi trễ SLA: tự chuyển Group → Risk</label>` : ''}</div></div>
    ${p.metric === 'resolution' ? `<div class="pol-sec"><b>3. Mốc nhắc nhở & email</b> <span class="muted small">(để trống → dùng mặc định 25/50/75/100%)</span>${p.reminders.map(remRow).join('')}<button class="btn sm" data-act="pol-radd">${ic('plus')}Thêm mốc nhắc</button></div>` : ''}
    <div class="row" style="margin-top:14px"><button class="btn primary" data-act="pol-save">Lưu policy</button><button class="btn" data-act="pol-cancel">Huỷ</button><label class="row small" style="margin-left:10px"><input type="checkbox" data-pol="active" ${p.active ? 'checked' : ''}> Bật policy</label></div></div>`;
}

/* ================================================================ settings: fields */
function fieldSettings() {
  const cfg = S.fieldCfg;
  const usedIn = key => S.slaPolicies.filter(p => p.conds.some(k => k.field === 'cf:' + key)).map(p => p.name);
  const sample = S.cases.find(isOpen) || S.cases[0];
  return `<div class="card-b"><div class="banner info" style="margin:0 0 12px">Thêm / bớt / đổi trường thông tin của case không cần code. Thay đổi áp dụng ngay cho màn hình chi tiết case, xuất Excel và điều kiện SLA policy (trường Danh sách chọn / Có-Không / Số).</div>
    <div class="grid" style="grid-template-columns:minmax(0,1fr) 320px;align-items:start">
    <div>
    <h4 style="margin-top:0">Trường tuỳ chỉnh</h4>
    <table class="tbl"><thead><tr><th style="width:70px">Thứ tự</th><th>Nhãn hiển thị</th><th>Kiểu</th><th>Giá trị chọn</th><th>Bắt buộc</th><th>Hiển thị</th><th>Dùng ở SLA</th><th></th></tr></thead><tbody>
    ${S.fields.map((f, i) => `<tr class="${f.active ? '' : 'off'}"><td class="nowrap"><button class="btn sm ghost" data-act="fld-move" data-k="${f.key}" data-d="-1" ${i === 0 ? 'disabled' : ''}>↑</button><button class="btn sm ghost" data-act="fld-move" data-k="${f.key}" data-d="1" ${i === S.fields.length - 1 ? 'disabled' : ''}>↓</button></td>
      <td><b>${esc(f.label)}</b><div class="muted small">key: ${esc(f.key)}</div></td><td class="small">${FIELD_TYPES[f.type]}</td><td class="small">${f.type === 'select' ? esc(f.options.join(' · ')) : '—'}</td>
      <td><button class="toggle ${f.required ? 'on' : ''}" data-act="fld-toggle" data-k="${f.key}" data-p="required" ${f.type === 'checkbox' ? 'disabled' : ''}></button></td><td><button class="toggle ${f.active ? 'on' : ''}" data-act="fld-toggle" data-k="${f.key}" data-p="active"></button></td>
      <td class="small">${['select', 'checkbox', 'number'].includes(f.type) ? (usedIn(f.key).length ? '✅ ' + esc(usedIn(f.key).join(', ')) : 'Có thể dùng') : '<span class="muted">—</span>'}</td>
      <td class="nowrap" style="text-align:right"><button class="btn sm" data-act="fld-edit" data-k="${f.key}">Sửa</button> <button class="btn sm ghost" data-act="fld-del" data-k="${f.key}" style="color:var(--red)">Xoá</button></td></tr>`).join('') || '<tr><td colspan="8" class="empty">Chưa có trường tuỳ chỉnh</td></tr>'}
    </tbody></table>
    <div style="margin-top:10px"><button class="btn primary" data-act="fld-edit">${ic('plus')}Thêm trường</button></div>
    <h4>Trường hệ thống</h4>
    <table class="tbl"><thead><tr><th>Trường</th><th>Nhãn hiển thị (sửa trực tiếp)</th><th>Bắt buộc</th><th>Hiển thị</th></tr></thead><tbody>
    ${Object.entries(cfg).map(([k, v]) => `<tr><td class="small muted">${k}</td><td><input class="inp" style="width:100%" data-bf="${k}" value="${esc(v.label)}"></td>
      <td><button class="toggle ${v.required ? 'on' : ''}" data-act="bf-toggle" data-k="${k}" data-p="required" ${v.lock ? 'disabled title="Trường lõi"' : ''}></button></td><td><button class="toggle ${v.visible ? 'on' : ''}" data-act="bf-toggle" data-k="${k}" data-p="visible" ${v.lock ? 'disabled title="Trường lõi – luôn hiển thị"' : ''}></button></td></tr>`).join('')}
    <tr><td class="small muted">origin, type 1–4, level, mốc thời gian</td><td class="muted small" colspan="3">Trường lõi theo Excel #11 – luôn hiển thị, không tắt được</td></tr></tbody></table>
    </div>
    <div class="card" style="position:sticky;top:10px"><div class="card-h">Xem trước form case</div><div class="card-b"><form onsubmit="return false">${sample ? customFieldsHtml(sample, true) || '<span class="muted small">Chưa có trường tuỳ chỉnh đang bật</span>' : ''}</form><div class="muted small" style="margin-top:8px">Xem trước với dữ liệu case #${sample ? sample.id : '—'} (không lưu).</div></div></div>
    </div></div>`;
}
function fieldEditor(key) {
  const src = S.fields.find(f => f.key === key);
  const f = src || { key: '', label: '', type: 'select', options: [], required: false, active: true, help: '' };
  modal(src ? `Sửa trường – ${esc(f.label)}` : 'Thêm trường thông tin', `
    <div class="f2"><div class="field"><label>Nhãn hiển thị <span class="req">*</span></label><input name="lb" value="${esc(f.label)}" placeholder="VD: Mã voucher bồi hoàn" data-fld-label="1"></div>
    <div class="field"><label>Key (mã trường)</label><input name="ky" value="${esc(f.key)}" ${src ? 'disabled' : ''} placeholder="tự sinh từ nhãn"></div></div>
    <div class="field"><label>Kiểu dữ liệu</label><select name="tp" data-chg="fld-type">${Object.entries(FIELD_TYPES).map(([k, v]) => `<option value="${k}" ${k === f.type ? 'selected' : ''}>${v}</option>`).join('')}</select></div>
    <div class="field" id="fld-opts" style="${f.type === 'select' ? '' : 'display:none'}"><label>Giá trị chọn (mỗi dòng 1 giá trị) <span class="req">*</span></label><textarea name="op" rows="5">${esc((f.options || []).join('\n'))}</textarea></div>
    <div class="field"><label>Gợi ý nhập (help text)</label><input name="hp" value="${esc(f.help || '')}"></div>
    <label class="check"><input type="checkbox" name="rq" ${f.required ? 'checked' : ''}>Bắt buộc nhập trước khi chuyển Solved</label>
    <label class="check"><input type="checkbox" name="ac" ${f.active !== false ? 'checked' : ''}>Hiển thị trên form case</label>
    ${src ? '<div class="muted small">Đổi kiểu dữ liệu không xoá giá trị đã nhập ở các case cũ.</div>' : ''}`, src ? 'Lưu trường' : 'Thêm trường', () => {
    const label = mval('lb'); const type = mval('tp');
    if (!label) { toast('Nhập nhãn hiển thị', 'err'); return false; }
    const k = src ? src.key : (mval('ky') ? slugify(mval('ky')) : slugify(label));
    if (!src && (!/^[a-z][a-z0-9_]*$/.test(k) || S.fields.some(x => x.key === k))) { toast('Key không hợp lệ hoặc đã tồn tại', 'err'); return false; }
    const options = mval('op').split('\n').map(s => s.trim()).filter(Boolean);
    if (type === 'select' && !options.length) { toast('Nhập ít nhất 1 giá trị chọn', 'err'); return false; }
    const o = { key: k, label, type, options: type === 'select' ? options : [], required: type !== 'checkbox' && !!mval('rq'), active: !!mval('ac'), help: mval('hp') };
    if (src) Object.assign(src, o); else S.fields.push(o);
    save(); toast(src ? 'Đã lưu trường ' + label : 'Đã thêm trường ' + label + ' – xuất hiện ngay trên form case', 'ok');
  });
}

/* ================================================================ export */
function exportCSV(list, name) {
  const cf = S.fields.filter(f => f.active);
  const head = ['Case Number', 'Customer', 'Phone', 'Store', 'BU', 'Case Origin', 'Channel', 'Type Level 1', 'Type Level 2', 'Type Level 3', 'Type Level 4', 'Level', 'Description', 'Time Opened', 'Time On Hold', 'Time Pending', 'Time Solved', 'Time Closed', 'Status', 'Assignee', 'Group Case', 'SLA', 'SLA Policy', 'CSAT', 'Order No', ...cf.map(f => f.label)];
  const q = v => '"' + String(v ?? '').replace(/"/g, '""') + '"';
  const rows = list.map(c => { const cu = cust(c.customerId) || {}; const i = slaInfo(c); return [c.id, cu.name, cu.phone, store(c.store).name, c.bu, c.origin, c.channel, ...c.type, 'Level ' + c.level, c.description, fmtT(c.createdAt), fmtT(c.times.onHold), fmtT(c.times.pending), fmtT(c.times.solved), fmtT(c.times.closed), c.status, (user(c.assignee) || {}).name || '', c.group, i.state === 'done' ? (i.met ? 'Done' : 'Breached') : (i.state === 'br' ? 'Breached' : 'Running ' + Math.round(i.pct * 100) + '%'), i.pol ? i.pol.name : 'Mặc định L' + c.level, c.csat ? c.csat.score : '', c.orderNo, ...cf.map(f => { const v = (c.custom || {})[f.key]; return f.type === 'checkbox' ? (v ? 'Có' : '') : (v ?? ''); })]; });
  downloadCSV([head, ...rows].map(r => r.map(q).join(',')), name);
  toast(`Đã xuất ${list.length} case ra ${name}`, 'ok');
}
function downloadCSV(lines, name) {
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['﻿' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8' })); a.download = name; a.click();
}

/* ================================================================ actions */
Object.assign(A, {
  ltab: el => { UI.leftTab = el.dataset.t; render(); },
  ffilter: el => { UI.fileFilter = el.dataset.f; render(); },
  'audit-export': el => {
    const c = getCase(el.dataset.id); const q = v => '"' + String(v ?? '').replace(/"/g, '""') + '"';
    downloadCSV([['Case', 'Thời gian', 'Loại', 'Sự kiện', 'Thực hiện bởi'].map(q).join(','), ...auditRows(c).map(r => [c.id, fmtT(r.m.at), r.cat[1], r.m.text, r.m.by || 'Hệ thống'].map(q).join(','))], `Audit_case_${c.id}.csv`);
    toast('Đã xuất audit history case #' + c.id, 'ok');
  },
  // attachments
  'att-view': el => {
    const c = getCase(el.dataset.id); const a = findAtt(c, el.dataset.f); const k = mediaKind(a); const src = attSrc(a);
    const view = !src ? `<div class="empty">${KIND_ICON[k]} File mẫu trong dữ liệu demo – chưa có nội dung thật.<br><span class="small">Upload file thật để xem trước.</span></div>`
      : k === 'image' ? `<img src="${src}" style="max-width:100%;max-height:60vh;display:block;margin:auto;border-radius:8px">`
        : k === 'video' ? `<video src="${src}" controls autoplay style="max-width:100%;max-height:60vh;display:block;margin:auto"></video>`
          : k === 'audio' ? `<audio src="${src}" controls autoplay style="width:100%"></audio>`
            : `<div class="empty">📄 ${esc(a.name)}<br><a href="${src}" download="${esc(a.name)}">Tải xuống</a></div>`;
    const canDel = isActive(c) && a.at && (isCS() || a.by === me().name);
    modal(`${KIND_ICON[k]} ${esc(a.name)}`, `${view}<div class="kv" style="margin-top:12px"><span class="k">Loại</span><span>${KIND_LABEL[k]}${a.size ? ' · ' + fmtSize(a.size) : ''}</span><span class="k">Tải lên bởi</span><span>${esc(a.by || '—')}${a.at ? ' · ' + fmtT(a.at) : ''}</span>${a.fromCase ? `<span class="k">Từ case</span><span>#${a.fromCase} (đã gộp)</span>` : ''}${src && !a.data ? '<span class="k">Lưu trữ</span><span class="muted">File lớn – demo chỉ xem được trong phiên này (bản thật lưu trên storage)</span>' : ''}</div>
      ${canDel ? `<div style="margin-top:12px"><button class="btn sm ghost" data-act="att-del" data-id="${c.id}" data-f="${esc(a.id || a.name)}" style="color:var(--red)">Xoá file khỏi case</button></div>` : ''}`, null, null, { wide: k !== 'audio', noFocus: true });
  },
  'att-del': el => {
    const c = getCase(el.dataset.id); const a = c.attachments.find(x => (x.id || x.name) === el.dataset.f); if (!a) return;
    if (!confirm(`Xoá file "${a.name}" khỏi case? (audit history vẫn ghi nhận)`)) return;
    a.deleted = true; sys(c, `Xoá file: ${a.name}`); save(); closeModal(); render();
  },
  'pend-del': el => { UI.pendingAtt[el.dataset.id] = (UI.pendingAtt[el.dataset.id] || []).filter(p => p.id !== el.dataset.f); render(); },
  'sim-media': el => {
    const c = getCase(el.dataset.id); const cu = cust(c.customerId);
    const cv = document.createElement('canvas'); cv.width = 640; cv.height = 420; const g = cv.getContext('2d');
    const gr = g.createLinearGradient(0, 0, 640, 420); gr.addColorStop(0, '#fde68a'); gr.addColorStop(1, '#f97316'); g.fillStyle = gr; g.fillRect(0, 0, 640, 420);
    g.fillStyle = '#fff'; g.fillRect(170, 90, 300, 240); g.fillStyle = '#d71920'; g.fillRect(170, 90, 300, 56);
    g.fillStyle = '#111'; g.font = 'bold 28px sans-serif'; g.fillText('HSD: 02/12/2026', 205, 220); g.font = '18px sans-serif'; g.fillText('Ảnh khách gửi – demo', 225, 270);
    const name = `anh-khach-gui-${Date.now() % 10000}.jpg`;
    const prev = UI.actor; UI.actor = 'Hệ thống';
    const id = addAttachment(c, { name, type: 'image/jpeg', size: 86000, data: cv.toDataURL('image/jpeg', 0.8) }, { by: cu.name, source: 'customer', silent: true });
    c.messages.push({ id: uid('m'), dir: 'in', text: 'Mình gửi ảnh sản phẩm để shop kiểm tra ạ.', at: now(), author: cu.name, att: [id] });
    sys(c, `Khách gửi ảnh qua ${c.origin}: ${name}`); UI.actor = prev;
    c.updatedAt = now(); c.unread = false; save(); render(); toast('Khách vừa gửi 1 ảnh', 'ok');
  },
  // re-assign / merge
  reassign: el => reassignModal([Number(el.dataset.id)]),
  'reassign-bulk': () => reassignModal([...UI.selected]),
  'merge-from': el => mergePicker(getCase(el.dataset.id)),
  merge: hint => mergeModal(typeof hint === 'number' ? hint : null),
  // call & email
  'cust-call': el => openCall(el.dataset.cust, Number(el.dataset.case) || null),
  'cust-email': el => openEmail(el.dataset.cust, Number(el.dataset.case) || null),
  'email-out': el => { const c = getCase(el.dataset.id); openEmail(c.customerId, c.id); },
  'oc-dial': () => {
    const oc = window.__oc; const box = $('#callbox'); if (!box || oc.start) return;
    box.innerHTML = `<span class="ring"></span><b>Đang đổ chuông…</b><span class="muted small">${esc(mval('line'))} → ${esc(cust(oc.custId).phone)}</span>`;
    setTimeout(() => {
      if (!$('#callbox')) return; oc.start = Date.now();
      const upd = () => { const b = $('#call-t'); if (!b) { clearInterval(oc.timer); return; } const s = Math.round((Date.now() - oc.start) / 1000); b.textContent = `${pad(Math.floor(s / 60))}:${pad(s % 60)}`; };
      $('#callbox').innerHTML = `<span class="live"></span><b>Đã kết nối</b> · <span id="call-t" class="num">00:00</span><span class="muted small">Đang ghi âm · ghi chú nội dung bên dưới, xong bấm "Kết thúc & lưu"</span>`;
      oc.timer = setInterval(upd, 1000);
    }, 1400);
  },
  'close-modal': () => { if (window.__oc && window.__oc.timer) clearInterval(window.__oc.timer); closeModal(); },
  // templates
  'tpl-tab': el => { UI.tplTab = el.dataset.t; render(); },
  'tpl-edit': el => tplEditor(el.dataset.id),
  'tpl-var': el => {
    const target = UI.tplField === 'tpl-sj' && $('#tpl-sj') && $('#tpl-sj').offsetParent ? $('#tpl-sj') : $('#tpl-b'); const v = `{{${el.dataset.v}}}`;
    const s = target.selectionStart ?? target.value.length, e = target.selectionEnd ?? s;
    target.value = target.value.slice(0, s) + v + target.value.slice(e); target.focus(); target.selectionStart = target.selectionEnd = s + v.length; tplLivePreview();
  },
  'tpl-prev': el => { const t = S.templates.find(x => x.id === el.dataset.id); const sample = S.cases.find(c => isOpen(c) && c.storeTask && c.storeTask.proposal) || S.cases.find(isOpen) || S.cases[0]; modal(`Xem trước – ${esc(t.name)}`, `<div class="muted small" style="margin-bottom:8px">${TPL_KINDS[t.kind || 'macro']} · ${esc(TRIGGERS[t.trigger || ''])} · dữ liệu case #${sample.id}</div>${tplPreview(t, sample)}`, null, null, { wide: true }); },
  'tpl-dup': el => { const t = S.templates.find(x => x.id === el.dataset.id); S.templates.push({ ...t, id: uid('t'), name: t.name + ' (bản sao)', active: t.trigger ? false : t.active !== false, updatedBy: me().name, updatedAt: now() }); save(); render(); toast('Đã nhân bản template' + (t.trigger ? ' (đang tắt để không trùng trigger)' : ''), 'ok'); },
  'tpl-del': el => {
    const t = S.templates.find(x => x.id === el.dataset.id);
    const warn = t.active !== false && t.trigger ? `\n\nTemplate này đang dùng cho trigger "${TRIGGERS[t.trigger]}". Xoá xong, trigger sẽ không còn tin tự động.` : '';
    const inSla = S.slaPolicies.filter(p => p.reminders.some(r => r.tpl === t.id)).map(p => p.name);
    if (inSla.length) { toast(`Template đang dùng cho nhắc SLA: ${inSla.join(', ')} – đổi template ở SLA rule trước`, 'err'); return; }
    if (!confirm(`Xoá template "${t.name}"?${warn}`)) return;
    S.templates = S.templates.filter(x => x.id !== t.id); save(); render(); toast('Đã xoá template', 'ok');
  },
  'tpl-toggle': el => {
    const t = S.templates.find(x => x.id === el.dataset.id); t.active = t.active === false;
    if (t.active && t.trigger) { const off = S.templates.filter(x => x !== t && x.kind === t.kind && x.trigger === t.trigger && x.active !== false); off.forEach(x => { x.active = false; }); if (off.length) toast(`Đã tắt "${off.map(x => x.name).join('", "')}" (cùng trigger)`, 'warn'); }
    t.updatedBy = me().name; t.updatedAt = now(); save(); render();
  },
  // SLA policies
  'save-sla': () => { document.querySelectorAll('[data-sla-level]').forEach(i => { S.sla.levels[i.dataset.slaLevel] = Math.max(5, Number(i.value)); }); document.querySelectorAll('[data-sla-k]').forEach(i => { S.sla[i.dataset.slaK] = Number(i.value); }); S.cases.filter(isOpen).forEach(resetReminders); save(); render(); toast('Đã lưu giờ làm việc & SLA mặc định', 'ok'); },
  'pol-new': () => editPolicy(newPolicy()),
  'pol-edit': el => editPolicy(S.slaPolicies.find(p => p.id === el.dataset.id)),
  'pol-dup': el => { const p = S.slaPolicies.find(x => x.id === el.dataset.id); const i = S.slaPolicies.indexOf(p); S.slaPolicies.splice(i + 1, 0, { ...JSON.parse(JSON.stringify(p)), id: uid('p'), name: p.name + ' (bản sao)', active: false }); save(); render(); toast('Đã nhân bản (đang tắt) – sửa điều kiện rồi bật', 'ok'); },
  'pol-del': el => { const p = S.slaPolicies.find(x => x.id === el.dataset.id); if (!confirm(`Xoá SLA policy "${p.name}"? Case đang dùng policy này sẽ chuyển sang policy khớp tiếp theo hoặc SLA mặc định.`)) return; S.slaPolicies = S.slaPolicies.filter(x => x !== p); S.cases.filter(isOpen).forEach(resetReminders); save(); render(); toast('Đã xoá policy', 'ok'); },
  'pol-toggle': el => { const p = S.slaPolicies.find(x => x.id === el.dataset.id); p.active = !p.active; S.cases.filter(isOpen).forEach(resetReminders); save(); render(); toast(`${p.active ? 'Đã bật' : 'Đã tắt'} policy "${p.name}"`, 'ok'); },
  'pol-move': el => { const P = S.slaPolicies; const i = P.findIndex(p => p.id === el.dataset.id); const j = i + Number(el.dataset.d); if (j < 0 || j >= P.length) return; [P[i], P[j]] = [P[j], P[i]]; S.cases.filter(isOpen).forEach(resetReminders); save(); render(); },
  'pol-cancel': () => { UI.polDraft = null; render(); },
  'pol-cadd': () => { UI.polDraft.conds.push({ field: 'origin', op: 'eq', value: 'Zalo' }); render(); },
  'pol-cdel': el => { UI.polDraft.conds.splice(Number(el.dataset.i), 1); render(); },
  'pol-radd': () => { const r = UI.polDraft.reminders; const last = r.length ? r[r.length - 1].pct : 0; r.push({ pct: Math.min(200, last + 25), to: ['assignee', 'manager'], emails: '', tpl: 'e3' }); render(); },
  'pol-rdel': el => { UI.polDraft.reminders.splice(Number(el.dataset.i), 1); render(); },
  'pol-save': () => {
    const p = UI.polDraft;
    if (!p.name.trim()) { toast('Nhập tên policy', 'err'); return; }
    const tv = Number(p._tval); if (!(tv > 0)) { toast('Thời gian mục tiêu phải > 0', 'err'); return; }
    if (p.conds.some(k => k.op === 'in' && (!Array.isArray(k.value) || !k.value.length))) { toast('Điều kiện "thuộc" cần chọn ít nhất 1 giá trị', 'err'); return; }
    if (p.reminders.some(r => !r.to.length && !r.emails)) { toast('Mỗi mốc nhắc cần ít nhất 1 người nhận', 'err'); return; }
    const out = { ...p, name: p.name.trim(), target: Math.round(tv * UNIT[p._unit]), reminders: p.reminders.slice().sort((a, b) => a.pct - b.pct).filter((r, i, arr) => !i || r.pct !== arr[i - 1].pct) };
    delete out._tval; delete out._unit;
    if (p.id) { const i = S.slaPolicies.findIndex(x => x.id === p.id); S.slaPolicies[i] = out; }
    else { out.id = uid('p'); S.slaPolicies.unshift(out); }
    S.cases.filter(isOpen).forEach(resetReminders);
    UI.polDraft = null; save(); render(); toast(`Đã lưu policy "${out.name}"${p.id ? '' : ' – đặt ở đầu danh sách (ưu tiên cao nhất)'}`, 'ok');
  },
  // field builder
  'fld-edit': el => fieldEditor(el.dataset.k),
  'fld-toggle': el => { const f = S.fields.find(x => x.key === el.dataset.k); f[el.dataset.p] = !f[el.dataset.p]; save(); render(); },
  'fld-move': el => { const F = S.fields; const i = F.findIndex(f => f.key === el.dataset.k); const j = i + Number(el.dataset.d); if (j < 0 || j >= F.length) return; [F[i], F[j]] = [F[j], F[i]]; save(); render(); },
  'fld-del': el => {
    const f = S.fields.find(x => x.key === el.dataset.k);
    const inSla = S.slaPolicies.filter(p => p.conds.some(k => k.field === 'cf:' + f.key)).map(p => p.name);
    if (inSla.length) { toast(`Trường đang là điều kiện của SLA policy: ${inSla.join(', ')} – gỡ điều kiện trước khi xoá`, 'err'); return; }
    const n = S.cases.filter(c => c.custom && c.custom[f.key] !== undefined && c.custom[f.key] !== '').length;
    if (!confirm(`Xoá trường "${f.label}"?${n ? `\n${n} case đã có dữ liệu – dữ liệu được giữ lại nhưng không hiển thị.` : ''}`)) return;
    S.fields = S.fields.filter(x => x !== f); save(); render(); toast('Đã xoá trường ' + f.label, 'ok');
  },
  'bf-toggle': el => { const v = S.fieldCfg[el.dataset.k]; if (v.lock) return; v[el.dataset.p] = !v[el.dataset.p]; if (el.dataset.p === 'visible' && !v.visible) v.required = false; save(); render(); }
});

/* ================================================================ extra events */
document.addEventListener('change', e => {
  const t = e.target; const k = t.dataset.chg;
  if (k === 'audit-cat') { UI.auditCat = t.value; render(); return; }
  if (k === 'pol-test') { UI.polTest = t.value; render(); return; }
  if (k === 'tpl-kind') { tplKindVis(); return; }
  if (k === 'tpl-ch') { tplLivePreview(); return; }
  if (k === 'fld-type') { $('#fld-opts').style.display = t.value === 'select' ? '' : 'none'; return; }
  if (k === 'em-tpl') {
    const tp = S.templates.find(x => x.id === t.value); if (!tp) return;
    const c = mval('cs') ? getCase(mval('cs')) : null; const cu = cust(window.__em.custId);
    $('#em-sj').value = fillTpl(tp.subject || '', c, { cu }); $('#em-bd').value = fillTpl(tp.body, c, { cu }); return;
  }
  if (t.dataset.emfile) {
    processFiles(t.files).then(out => { window.__em.att.push(...out); const box = $('#em-att'); if (box) box.innerHTML = window.__em.att.map(a => `<span class="att">${KIND_ICON[mediaKind(a)]} ${esc(a.name)} <span class="muted">${fmtSize(a.size)}</span></span>`).join(' '); });
    t.value = ''; return;
  }
  if (t.dataset.bf) { const v = S.fieldCfg[t.dataset.bf]; const lb = t.value.trim(); if (!lb) { t.value = v.label; return; } v.label = lb; save(); toast('Đã đổi nhãn: ' + lb, 'ok'); return; }
  // SLA policy editor (draft lives in UI.polDraft until "Lưu policy")
  const p = UI.polDraft; if (!p) return;
  if (t.dataset.pol) {
    const key = t.dataset.pol; p[key] = t.type === 'checkbox' ? t.checked : t.value;
    if (key === 'metric' && p.metric === 'first_response') p.reminders = [];
    render(); return;
  }
  if (t.dataset.pc !== undefined) {
    const i = Number(t.dataset.pc), pk = t.dataset.pk, cnd = p.conds[i]; const F = condFields();
    if (pk === 'field') { const f = F.find(x => x.key === t.value); cnd.field = t.value; cnd.op = opsFor(f.kind)[0]; cnd.value = f.kind === 'enum' ? String((f.options[0] || [''])[0]) : f.kind === 'bool' ? 'true' : ''; }
    else if (pk === 'op') { cnd.op = t.value; if (t.value === 'in' && !Array.isArray(cnd.value)) cnd.value = cnd.value !== '' && cnd.value != null ? [String(cnd.value)] : []; if (t.value !== 'in' && Array.isArray(cnd.value)) cnd.value = cnd.value[0] || ''; }
    else if (pk === 'valin') cnd.value = [...document.querySelectorAll(`[data-pc="${i}"][data-pk="valin"]:checked`)].map(x => x.value);
    else cnd.value = t.value;
    render(); return;
  }
  if (t.dataset.pr !== undefined) {
    const r = p.reminders[Number(t.dataset.pr)], pk = t.dataset.pk;
    if (pk === 'to') r.to = [...document.querySelectorAll(`[data-pr="${t.dataset.pr}"][data-pk="to"]:checked`)].map(x => x.value);
    else if (pk === 'pct') r.pct = Math.max(1, Math.min(200, Number(t.value) || 1));
    else r[pk] = t.value;
    render();
  }
});
document.addEventListener('input', e => {
  const t = e.target;
  if (t.id === 'tpl-b' || t.id === 'tpl-sj') { tplLivePreview(); return; }
  if (t.id === 'merge-q') { const q = t.value.trim().toLowerCase().replace(/^#/, ''); document.querySelectorAll('#overlay .pick[data-hay]').forEach(l => { l.style.display = !q || l.dataset.hay.includes(q) ? '' : 'none'; }); }
});
document.addEventListener('focusin', e => { if (e.target.id === 'tpl-sj' || e.target.id === 'tpl-b') UI.tplField = e.target.id; });
// drag & drop media into the conversation / composer / files tab
document.addEventListener('dragover', e => { const z = e.target.closest && e.target.closest('[data-drop]'); if (!z) return; e.preventDefault(); z.classList.add('drag'); });
document.addEventListener('dragleave', e => { const z = e.target.closest && e.target.closest('[data-drop]'); if (z) z.classList.remove('drag'); });
document.addEventListener('drop', e => {
  const z = e.target.closest && e.target.closest('[data-drop]'); if (!z) return;
  e.preventDefault(); z.classList.remove('drag');
  if (e.dataTransfer && e.dataTransfer.files.length) handleFiles(z.dataset.drop, e.dataTransfer.files, z.dataset.dropMode || 'pending');
});

/* ================================================================ boot */
load();
render();
setInterval(() => tick(false), 5000);
window.HyperCRM = { get state() { return S; }, reset: () => A.reset() };

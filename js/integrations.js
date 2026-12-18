/* Hyper CRM – Cấu hình tích hợp (v3)
   · Màn hình riêng cho Admin: danh sách kênh tiếp nhận + hệ thống doanh nghiệp
   · Thêm kênh tích hợp mới không cần code: connector, xác thực, webhook/polling, xử lý tin đến, mapping trường
   · Kiểm tra kết nối (giả lập), gửi tin thử, bật/tắt, sửa, xoá, nhật ký tích hợp
   Loaded after app.js and before features.js (features.js boots the app). Mọi kết nối đều là giả lập. */
'use strict';

/* ================================================================ constants */
const SYSTEM_INT = ['oms', 'idm', 'the1'];                       // hệ thống doanh nghiệp (không phải kênh)
const BUILTIN_ORIGIN = { xorcom: 'Hotline', zalo: 'Zalo', fb: 'Facebook', msg: 'Messenger', tiktok: 'TikTok', mail: 'Email', goapp: 'GO! App', gmb: 'Google Review' };
const BUILTIN_META = {
  xorcom: { cat: 'Voice / Hotline', method: 'webhook', brand: 'Tất cả' }, zalo: { cat: 'Social / Chat', method: 'webhook', brand: 'GO!, Tops' },
  fb: { cat: 'Social / Chat', method: 'webhook', brand: 'GO!, Tops' }, msg: { cat: 'Social / Chat', method: 'webhook', brand: 'GO!, Tops' },
  tiktok: { cat: 'Marketplace', method: 'polling', brand: 'GO!' }, mail: { cat: 'Email', method: 'polling', brand: 'Tất cả' },
  goapp: { cat: 'Webform / API', method: 'polling', brand: 'GO!' }, gmb: { cat: 'Review', method: 'polling', brand: 'Tất cả' }
};
const CONNECTORS = {
  instagram: { label: 'Instagram (Meta Graph API)', cat: 'Social / Chat', origin: 'Instagram', name: 'Instagram – GO! Việt Nam', short: 'IG', color: '#e1306c', method: 'webhook', reply: 'Instagram Direct', channel: 'Offline', idLabel: 'Instagram Business Account ID', sop: true },
  shopee: { label: 'Shopee Chat (Open Platform)', cat: 'Marketplace', origin: 'Shopee', name: 'Shopee Mall – GO! Official', short: 'S', color: '#ee4d2d', method: 'polling', reply: 'Shopee Chat', channel: 'Online', idLabel: 'Shop ID / Partner ID', sop: true },
  grab: { label: 'GrabMart Merchant', cat: 'Marketplace', origin: 'GrabMart', name: 'GrabMart – Tops Market', short: 'Gr', color: '#00b14f', method: 'webhook', reply: 'Grab Merchant chat', channel: 'Online', idLabel: 'Merchant ID', sop: true },
  appreview: { label: 'App Store / Google Play review', cat: 'Review', origin: 'App Review', name: 'Đánh giá app GO! (iOS / Android)', short: '★', color: '#6366f1', method: 'polling', reply: 'Trả lời review trên store', channel: 'Online', idLabel: 'App ID / Package name', sop: true },
  lazada: { label: 'Lazada IM (Open Platform)', cat: 'Marketplace', origin: 'Lazada', name: 'LazMall – GO!', short: 'Lz', color: '#0f146d', method: 'polling', reply: 'Lazada IM', channel: 'Online', idLabel: 'Seller ID' },
  email: { label: 'Hộp thư email khác (IMAP / Microsoft Graph)', cat: 'Email', origin: 'Email B2B', name: 'Hộp thư khách hàng doanh nghiệp', short: '@B', color: '#0d9488', method: 'polling', reply: 'Email', channel: 'Offline', idLabel: 'Địa chỉ hộp thư' },
  webform: { label: 'Web form / Landing page', cat: 'Webform / API', origin: 'Web form', name: 'Form góp ý trên website', short: 'W', color: '#0ea5e9', method: 'webhook', reply: 'Email', channel: 'Online', idLabel: 'Form ID', noToken: true },
  custom: { label: 'Webhook / REST API tuỳ chỉnh', cat: 'Webform / API', origin: '', name: '', short: 'API', color: '#475569', method: 'webhook', reply: 'API callback', channel: 'Offline', idLabel: 'Client ID (tuỳ chọn)', optId: true }
};
const MAP_DEFAULT = [
  ['sender.id', 'Mã khách trên kênh → tra cứu IDM'], ['sender.name', 'Tên khách hàng'], ['sender.phone', 'Số điện thoại'],
  ['message.text', 'Nội dung tin nhắn / Mô tả case'], ['message.attachments[]', 'File đính kèm'], ['message.timestamp', 'Thời gian nhận'], ['order_id', 'Số đơn hàng (Order no.)']
];
const BRANDS = ['Tất cả', 'GO!', 'Tops', 'mini go!'];
const ST_LABEL = { connected: ['🟢', 'Đã kết nối'], untested: ['🟡', 'Chưa kiểm tra'], off: ['⚪', 'Đang tắt'], error: ['🔴', 'Lỗi kết nối'] };

/* ================================================================ helpers */
const isChannel = i => !SYSTEM_INT.includes(i.id);
const originOf = i => i.origin || BUILTIN_ORIGIN[i.id] || null;
const intByOrigin = o => (S.integrations || []).find(i => isChannel(i) && originOf(i) === o);
const intStatus = i => !i.on ? 'off' : (i.status || 'connected');
function intChannel(o) { const i = intByOrigin(o); return i && i.channel ? i.channel : null; }
function intStore(o) { const i = intByOrigin(o); return i && i.store ? i.store : null; }
function intAutoAckOff(o) { const i = intByOrigin(o); return !!(i && i.autoAck === false); }
function channelOff(o) { const i = intByOrigin(o); return !!(i && !i.on); }
function intLog(text) { S.intLog = S.intLog || []; S.intLog.unshift({ at: now(), by: me().name, text }); S.intLog = S.intLog.slice(0, 40); }
const rndTok = n => Array.from({ length: n }, () => 'abcdefghijkmnpqrstuvwxyz23456789'[Math.floor(Math.random() * 32)]).join('');
const hookUrl = origin => `https://hypercrm.centralretail.example/api/hooks/${slugify(origin || 'kenh-moi').replace(/_/g, '-') || 'kenh-moi'}`;

/* Kênh tự tạo được đăng ký vào D.ORIGINS → xuất hiện ở bộ lọc, báo cáo, SLA rule, giả lập, tạo case thủ công */
function syncOrigins() {
  if (!S || !S.integrations) return;
  Object.keys(D.ORIGINS).forEach(k => { if (D.ORIGINS[k].custom && !S.integrations.some(i => i.custom && i.origin === k)) delete D.ORIGINS[k]; });
  S.integrations.filter(i => i.custom).forEach(i => { D.ORIGINS[i.origin] = { short: i.short, color: i.color, replyVia: i.replyVia || i.name, custom: true }; });
}
const _render = render;
render = function () { syncOrigins(); return _render.apply(this, arguments); };

/* Kênh đang tắt → tin nhắn không vào CRM */
const _simRun = simRun;
simRun = function (sc) {
  if (channelOff(sc.origin)) { toast(`Kênh ${sc.origin} đang tắt trong Cấu hình tích hợp – tin nhắn không được đưa vào CRM`, 'err'); return; }
  return _simRun(sc);
};

/* ================================================================ page */
function pgIntegrations() {
  const chans = S.integrations.filter(isChannel), syss = S.integrations.filter(i => !isChannel(i));
  const wk = 7 * 864e5;
  const cnt = o => S.cases.filter(c => c.origin === o && now() - c.createdAt < wk).length;
  const active = chans.filter(i => intStatus(i) === 'connected').length;
  const row = i => {
    const o = originOf(i); const st = ST_LABEL[intStatus(i)]; const meta = i.custom ? i : { ...BUILTIN_META[i.id], ...i };
    return `<tr><td><div class="row"><div class="lg-s" style="background:${i.color}">${esc(i.short)}</div><div><b>${esc(i.name)}</b>${i.custom ? ' <span class="badge gp-Normal">Mới</span>' : ''}<div class="muted small">Origin: ${esc(o)} · ${esc(i.desc || '')}</div></div></div></td>
      <td class="small">${esc(meta.cat || '—')}<div class="muted">${meta.method === 'polling' ? `Polling ${meta.pollMin || 5} phút` : 'Webhook (push)'}</div></td>
      <td class="small">${esc(meta.brand || 'Tất cả')}</td>
      <td class="small">${i.store ? esc(store(i.store).name) : '<span class="muted">Theo nội dung tin</span>'}<div class="muted">${i.autoAck === false ? 'Không auto-reply' : 'Có auto-reply xác nhận'}</div></td>
      <td><b>${cnt(o)}</b></td>
      <td class="small" style="white-space:nowrap">${st[0]} ${st[1]}${i.lastTest ? `<div class="muted">test ${rel(i.lastTest)}</div>` : ''}</td>
      <td><button class="toggle ${i.on ? 'on' : ''}" data-act="int-toggle" data-id="${i.id}" title="Bật / tắt kênh"></button></td>
      <td style="white-space:nowrap"><button class="btn sm" data-act="int-edit" data-id="${i.id}">Sửa</button> <button class="btn sm" data-act="int-try" data-id="${i.id}" ${i.on && o !== 'Hotline' ? '' : 'disabled'} title="Giả lập một tin nhắn đến từ kênh này">Gửi tin thử</button>${i.custom ? ` <button class="btn sm ghost" data-act="int-del" data-id="${i.id}">Xoá</button>` : ''}</td></tr>`;
  };
  return `<div class="page-h"><h1>Cấu hình tích hợp</h1><span class="sub">Admin · kết nối kênh tiếp nhận & hệ thống doanh nghiệp với Hyper CRM, không cần code</span><div class="right"><button class="btn primary" data-act="int-new">${ic('plus')}Thêm kênh tích hợp</button></div></div>
    <div class="grid g4" style="margin-bottom:14px">${kpi('Kênh đang hoạt động', `${active}/${chans.length}`, 'Kênh tiếp nhận tin nhắn, cuộc gọi', 'var(--green)', 'inbox')}${kpi('Hệ thống doanh nghiệp', `${syss.filter(i => i.on).length}/${syss.length}`, 'OMS · IDM · The1', null, 'link')}${kpi('Case từ kênh (7 ngày)', S.cases.filter(c => now() - c.createdAt < wk && c.origin !== 'Outbound').length, 'Tự tạo qua Integration Hub', null, 'list')}${kpi('Kênh mới đã thêm', chans.filter(i => i.custom).length, 'Tạo trên màn hình này', '#2563eb', 'plus')}</div>
    <div class="card"><div class="card-h">${ic('inbox')}Kênh tiếp nhận <span class="muted small" style="font-weight:400">· tin đến từ kênh đang bật sẽ tự tạo case (lọc spam → gắn case đang mở → tạo case → phân loại → phân công)</span></div>
      <div class="card-b" style="padding:0;overflow:auto"><table class="tbl"><thead><tr><th>Kênh</th><th>Loại · cách nhận</th><th>Thương hiệu</th><th>Xử lý tin đến</th><th>Case 7 ngày</th><th>Trạng thái</th><th>Bật</th><th></th></tr></thead><tbody>${chans.map(row).join('')}</tbody></table></div></div>
    <div class="grid g2" style="margin-top:14px">
      <div class="card"><div class="card-h">${ic('link')}Hệ thống doanh nghiệp</div><div class="card-b grid" style="gap:10px">${syss.map(i => `<div class="int-card"><div class="lg" style="background:${i.color}">${esc(i.short)}</div><div style="flex:1"><b>${esc(i.name)}</b><div class="muted small">${esc(i.desc)}</div><div class="small">${i.on ? '🟢 Đã kết nối · sync ' + rel(now() - 120000) : '⚪ Chưa kết nối'}</div></div><button class="toggle ${i.on ? 'on' : ''}" data-act="int-toggle" data-id="${i.id}"></button></div>`).join('')}</div></div>
      <div class="card"><div class="card-h">${ic('clock')}Nhật ký tích hợp</div><div class="card-b">${(S.intLog || []).length ? `<table class="tbl"><tbody>${S.intLog.slice(0, 12).map(l => `<tr><td class="small muted" style="white-space:nowrap">${fmtT(l.at)}</td><td class="small">${esc(l.text)}</td><td class="small muted">${esc(l.by)}</td></tr>`).join('')}</tbody></table>` : '<div class="empty">Chưa có thay đổi nào. Thêm kênh, kiểm tra kết nối hoặc bật/tắt kênh sẽ được ghi lại ở đây.</div>'}</div></div>
    </div>`;
}

/* ================================================================ editor (wizard trong modal) */
function intEditor(id) {
  const i = id ? S.integrations.find(x => x.id === id) : null;
  const builtin = i && !i.custom;
  const hasCases = i && S.cases.some(c => c.origin === originOf(i));
  const connKey = i ? (i.connector || '') : 'instagram';
  const P = i ? { ...(builtin ? BUILTIN_META[i.id] : {}), ...i, origin: originOf(i) } : { ...CONNECTORS.instagram, connector: 'instagram', brand: 'GO!', pollMin: 5, autoAck: true, store: '', replyVia: CONNECTORS.instagram.reply, webhook: hookUrl('Instagram'), verify: rndTok(16), mapping: MAP_DEFAULT.map(m => m[0]) };
  if (builtin) { P.webhook = P.webhook || hookUrl(P.origin); P.verify = P.verify || '••••••••'; P.mapping = P.mapping || MAP_DEFAULT.map(m => m[0]); P.replyVia = P.replyVia || (D.ORIGINS[P.origin] || {}).replyVia; }
  window.__int = { id: i ? i.id : null, builtin, tested: !!(i && i.status === 'connected'), conn: connKey };
  const C = CONNECTORS[connKey] || {};
  const lockId = builtin || hasCases;
  const sel = (name, opts, v, extra = '') => `<select name="${name}" ${extra}>${opts.map(o => { const [val, lb] = Array.isArray(o) ? o : [o, o]; return `<option value="${esc(val)}" ${String(v) === String(val) ? 'selected' : ''}>${esc(lb)}</option>`; }).join('')}</select>`;
  const body = `
    ${!i ? `<div class="banner info" style="margin:0 0 12px">Các kênh có trong SOP nhưng chưa có trong Excel requirement: Instagram, Grab / Shopee, App Review – chọn sẵn trong danh sách connector.</div>` : ''}
    ${builtin ? `<div class="banner warn" style="margin:0 0 12px">Kênh có sẵn của Phase 1: tên kênh, connector và thông tin xác thực do IT quản lý. Admin chỉnh được mô tả, thương hiệu và cách xử lý tin đến.</div>` : ''}
    <div class="int-sec"><h4>1 · Thông tin kênh</h4>
      <div class="f2"><div class="field"><label>Connector / nền tảng <span class="req">*</span></label>${builtin ? `<input value="${esc(P.cat)} · có sẵn (Phase 1)" disabled>` : sel('conn', Object.entries(CONNECTORS).map(([k, v]) => [k, v.label + (v.sop ? ' · SOP' : '')]), connKey, 'data-chg="int-conn"' + (hasCases ? ' disabled' : ''))}</div>
        <div class="field"><label>Loại kênh</label><input name="cat" value="${esc(P.cat)}" disabled></div></div>
      <div class="f2"><div class="field"><label>Tên hiển thị <span class="req">*</span></label><input name="name" value="${esc(P.name || '')}" placeholder="VD: Instagram – GO! Việt Nam"></div>
        <div class="field"><label>Tên kênh trên case (Case Origin) <span class="req">*</span></label><input name="origin" id="int-origin" value="${esc(P.origin || '')}" placeholder="VD: Instagram" ${lockId ? 'disabled' : ''}>${hasCases && !builtin ? '<div class="muted small">Kênh đã có case – không đổi được tên Origin</div>' : ''}</div></div>
      <div class="f3"><div class="field"><label>Thương hiệu / OA</label>${sel('brand', BRANDS, P.brand || 'Tất cả')}</div>
        <div class="field"><label>Ký hiệu (1–3 ký tự)</label><input name="short" maxlength="3" value="${esc(P.short || '')}" ${builtin ? 'disabled' : ''}></div>
        <div class="field"><label>Màu</label><input name="color" type="color" value="${esc(P.color && P.color.length === 7 ? P.color : '#475569')}" ${builtin ? 'disabled' : ''}></div></div>
      <div class="field"><label>Mô tả</label><input name="desc" value="${esc(P.desc || '')}" placeholder="VD: DM + comment trên tài khoản Instagram GO!"></div>
    </div>
    <div class="int-sec"><h4>2 · Kết nối & xác thực</h4>
      <div class="f2"><div class="field"><label>Cách nhận dữ liệu</label>${sel('method', [['webhook', 'Webhook – nền tảng đẩy tin về CRM'], ['polling', 'Polling – CRM định kỳ lấy tin']], P.method || 'webhook', 'data-chg="int-method"' + (builtin ? ' disabled' : ''))}</div>
        <div class="field" id="int-poll" style="${(P.method || 'webhook') === 'polling' ? '' : 'display:none'}"><label>Chu kỳ polling</label>${sel('pollMin', [[1, '1 phút'], [5, '5 phút'], [15, '15 phút'], [60, '60 phút']], P.pollMin || 5, builtin ? 'disabled' : '')}</div></div>
      <div id="int-wh-box" style="${(P.method || 'webhook') === 'webhook' ? '' : 'display:none'}"><div class="f2"><div class="field"><label>Webhook URL (dán vào trang quản trị của nền tảng)</label><div class="row"><input id="int-wh" class="mono" value="${esc(P.webhook)}" readonly style="flex:1"><button class="btn sm" data-act="int-copy" data-t="int-wh">Copy</button></div></div>
        <div class="field"><label>Verify token</label><div class="row"><input id="int-vt" class="mono" value="${esc(P.verify)}" readonly style="flex:1"><button class="btn sm" data-act="int-copy" data-t="int-vt">Copy</button></div></div></div></div>
      ${builtin ? `<p class="muted small" style="margin:4px 0 0">Thông tin xác thực đang được IT quản lý trong vault – không hiển thị ở đây.</p>` : `<div class="f2"><div class="field"><label id="int-idl">${esc(C.idLabel || 'Account ID')}${C.optId ? '' : ' <span class="req">*</span>'}</label><input name="appId" value="${esc(P.appId || '')}" placeholder="Lấy từ trang quản trị của nền tảng"></div>
        <div class="field" id="int-tok" style="${C.noToken ? 'display:none' : ''}"><label>Access token / API key <span class="req">*</span></label><input name="token" type="password" autocomplete="new-password" placeholder="${i && i.tokenHint ? 'Để trống = giữ token hiện tại (' + esc(i.tokenHint) + ')' : 'Dán token do nền tảng cấp'}"><div class="muted small">Demo chỉ lưu 4 ký tự cuối để nhận diện; hệ thống thật lưu trong secret vault.</div></div></div>`}
      <div class="row" style="margin-top:6px"><button class="btn" data-act="int-test">${ic('zap')}Kiểm tra kết nối</button><span id="int-test-res" class="small">${i && i.status === 'connected' ? '🟢 Đã kết nối – kiểm tra lại nếu đổi thông tin xác thực' : ''}</span></div>
    </div>
    <div class="int-sec"><h4>3 · Xử lý tin đến</h4>
      <div class="f3"><div class="field"><label>Cửa hàng mặc định</label>${sel('store', [['', '— Nhận diện theo nội dung tin —'], ...S.stores.map(s => [s.id, s.name])], P.store || '')}</div>
        <div class="field"><label>Kênh mua hàng (Channel)</label>${sel('channel', ['Offline', 'Online'], P.channel || 'Offline')}</div>
        <div class="field"><label>Trả lời khách qua</label><input name="replyVia" value="${esc(P.replyVia || '')}" ${builtin ? 'disabled' : ''}></div></div>
      <label class="row small" style="gap:8px"><input type="checkbox" name="autoAck" ${P.autoAck === false ? '' : 'checked'}> Gửi auto-reply xác nhận tiếp nhận (theo template "Xác nhận tiếp nhận" / "Ngoài giờ làm việc")</label>
      <p class="muted small" style="margin:6px 0 0">Tin đến đi theo luồng chung: lọc spam → khách có case đang mở thì gắn vào case đó → tạo case → auto phân loại → phân công → tính SLA. Kênh mới tự xuất hiện trong bộ lọc, báo cáo, điều kiện SLA rule và form tạo case thủ công.</p>
    </div>
    <div class="int-sec"><h4>4 · Mapping trường dữ liệu</h4>
      <table class="tbl"><thead><tr><th>Trường trong payload của kênh</th><th></th><th>Trường trên CRM</th></tr></thead><tbody>${MAP_DEFAULT.map((m, k) => `<tr><td><input class="inp mono" name="map${k}" value="${esc((P.mapping || [])[k] ?? m[0])}" ${builtin ? 'disabled' : ''} style="width:100%"></td><td class="muted">→</td><td class="small">${m[1]}</td></tr>`).join('')}</tbody></table>
    </div>`;
  modal(i ? `${ic('link')} Sửa kênh tích hợp – ${esc(i.name)}` : `${ic('plus')} Thêm kênh tích hợp`, body, i ? 'Lưu thay đổi' : 'Lưu kênh', saveIntegration, { wide: true, cls: 'int-modal', noFocus: true });
}

function applyConnector(k) {
  const C = CONNECTORS[k]; if (!C) return; window.__int.conn = k; window.__int.tested = false;
  const f = n => $(`#overlay [name="${n}"]`);
  f('cat').value = C.cat; f('name').value = C.name; f('origin').value = C.origin; f('short').value = C.short; f('color').value = C.color;
  f('replyVia').value = C.reply; f('channel').value = C.channel; f('method').value = C.method; f('desc').value = '';
  $('#int-idl').innerHTML = esc(C.idLabel) + (C.optId ? '' : ' <span class="req">*</span>');
  $('#int-tok').style.display = C.noToken ? 'none' : '';
  methodVis(); $('#int-wh').value = hookUrl(C.origin); $('#int-vt').value = rndTok(16); $('#int-test-res').innerHTML = '';
}
function methodVis() { const m = $('#overlay [name="method"]').value; $('#int-poll').style.display = m === 'polling' ? '' : 'none'; $('#int-wh-box').style.display = m === 'webhook' ? '' : 'none'; }

function readIntForm() {
  const ctx = window.__int; const i = ctx.id ? S.integrations.find(x => x.id === ctx.id) : null;
  const v = n => mval(n);
  const out = { name: v('name'), desc: v('desc'), brand: v('brand'), store: v('store'), channel: v('channel'), autoAck: !!v('autoAck') };
  if (ctx.builtin) return { out, i, errs: out.name ? [] : ['Nhập tên hiển thị'] };
  Object.assign(out, { connector: ctx.conn, cat: v('cat'), origin: i && $('#int-origin').disabled ? i.origin : v('origin'), short: v('short'), color: v('color'), method: v('method'), pollMin: Number(v('pollMin')) || 5, replyVia: v('replyVia'), appId: v('appId'), webhook: $('#int-wh').value, verify: $('#int-vt').value, mapping: MAP_DEFAULT.map((m, k) => v('map' + k) || m[0]) });
  const tok = v('token'); const C = CONNECTORS[ctx.conn] || {};
  const errs = [];
  if (!out.name) errs.push('Nhập tên hiển thị');
  if (!out.origin) errs.push('Nhập tên kênh (Case Origin)');
  else if (Object.keys(D.ORIGINS).some(k => k.toLowerCase() === out.origin.toLowerCase() && !(i && i.origin === k))) errs.push(`Origin "${out.origin}" đã tồn tại – đặt tên khác`);
  if (!out.short) errs.push('Nhập ký hiệu kênh');
  if (!C.optId && !out.appId) errs.push(`Nhập ${C.idLabel || 'Account ID'}`);
  if (!C.noToken && !tok && !(i && i.tokenHint)) errs.push('Dán access token / API key');
  out._tok = tok;
  return { out, i, errs };
}

function saveIntegration() {
  const { out, i, errs } = readIntForm();
  if (errs.length) { toast(errs[0], 'err'); return false; }
  const ctx = window.__int; const tok = out._tok; delete out._tok;
  if (tok) out.tokenHint = '••••' + tok.slice(-4);
  if (i) {
    Object.assign(i, out);
    if (!ctx.builtin && !ctx.tested) i.status = 'untested';   // đổi thông tin xác thực mà chưa kiểm tra lại
    intLog(`Sửa kênh "${i.name}"`); save(); toast(`Đã lưu kênh ${i.name}`, 'ok');
    return;
  }
  const ok = ctx.tested;
  if (!ok && !confirm('Chưa kiểm tra kết nối thành công.\nLưu kênh ở trạng thái TẮT? (bật lại sau khi kiểm tra kết nối)')) return false;
  const n = { id: uid('int'), custom: true, on: ok, status: ok ? 'connected' : 'untested', lastTest: ok ? now() : null, createdAt: now(), ...out };
  S.integrations.splice(S.integrations.findIndex(x => !isChannel(x)), 0, n);  // đặt sau các kênh có sẵn, trước hệ thống doanh nghiệp
  intLog(`Thêm kênh "${n.name}" (Origin: ${n.origin}, ${CONNECTORS[n.connector].label})${ok ? ' – đã kết nối' : ' – lưu ở trạng thái tắt'}`);
  save(); toast(ok ? `Đã thêm kênh ${n.name} – tin nhắn từ kênh này sẽ tự tạo case` : `Đã lưu kênh ${n.name} (đang tắt)`, 'ok');
}

/* ================================================================ actions */
Object.assign(A, {
  'int-new': () => intEditor(null),
  'int-edit': el => intEditor(el.dataset.id),
  'int-toggle': el => {
    const i = S.integrations.find(x => x.id === el.dataset.id);
    if (!i.on && i.custom && i.status !== 'connected') { toast('Kênh chưa kiểm tra kết nối thành công – bấm Sửa › Kiểm tra kết nối trước khi bật', 'err'); return; }
    i.on = !i.on; intLog(`${i.on ? 'Bật' : 'Tắt'} ${isChannel(i) ? 'kênh' : 'tích hợp'} "${i.name}"`); save(); render();
    toast(i.on ? `Đã bật ${i.name}` : `Đã tắt ${i.name}${isChannel(i) ? ' – tin nhắn từ kênh này tạm dừng vào CRM' : ''}`, i.on ? 'ok' : '');
  },
  'int-del': el => {
    const i = S.integrations.find(x => x.id === el.dataset.id);
    const n = S.cases.filter(c => c.origin === i.origin).length;
    if (n) { toast(`Kênh đã có ${n} case – không xoá được để giữ lịch sử. Hãy tắt kênh thay vì xoá.`, 'err'); return; }
    if (S.slaPolicies.some(p => p.conds.some(k => k.field === 'origin' && [].concat(k.value).includes(i.origin)))) { toast('Kênh đang là điều kiện của SLA policy – gỡ điều kiện trước khi xoá', 'err'); return; }
    if (!confirm(`Xoá kênh "${i.name}"? Thao tác này không hoàn tác được.`)) return;
    S.integrations = S.integrations.filter(x => x !== i); intLog(`Xoá kênh "${i.name}"`); save(); render(); toast('Đã xoá kênh ' + i.name, 'ok');
  },
  'int-test': () => {
    const res = $('#int-test-res'); const { out, errs } = readIntForm(); const ctx = window.__int;
    if (errs.length) { res.innerHTML = `<span style="color:var(--red)">🔴 Không kết nối được: ${esc(errs[0])}</span>`; ctx.tested = false; return; }
    res.innerHTML = '<span class="muted">⏳ Đang kiểm tra…</span>';
    setTimeout(() => {
      const ms = 120 + Math.floor(Math.random() * 260);
      ctx.tested = true;
      const detail = out.method === 'polling' ? `lấy được 3 tin mẫu, polling mỗi ${out.pollMin} phút` : 'webhook đã xác minh (verify token khớp)';
      res.innerHTML = `<span style="color:var(--green)">🟢 Kết nối thành công · ${ms} ms · ${detail}</span>`;
      if (ctx.id) { const i = S.integrations.find(x => x.id === ctx.id); i.status = 'connected'; i.lastTest = now(); intLog(`Kiểm tra kết nối "${i.name}": thành công (${ms} ms)`); save(); }
      else intLog(`Kiểm tra kết nối kênh mới "${out.name}": thành công (${ms} ms)`);
    }, 700);
  },
  'int-copy': el => { const inp = $('#' + el.dataset.t); inp.select(); try { navigator.clipboard.writeText(inp.value); } catch (e) { /* ignore */ } toast('Đã copy', 'ok'); },
  'int-try': el => {
    const i = S.integrations.find(x => x.id === el.dataset.id); const o = originOf(i);
    const sample = { Instagram: 'Mình nhắn qua Instagram: mua bánh mì ở GO! Thăng Long hôm qua bị mốc, shop xử lý giúp mình nhé.', Shopee: 'Đơn Shopee của mình thiếu 1 thùng sữa, shop kiểm tra giúp. Mã đơn 240915ABC.', GrabMart: 'Đơn GrabMart giao trễ hơn 1 tiếng, rau bị dập hết.', 'App Review': '2 sao – app GO! hay bị lỗi khi thanh toán, trừ tiền rồi mà đơn không lên.' }[o] || `Tin nhắn thử từ kênh ${o}: sản phẩm mua ở cửa hàng bị lỗi, nhờ CSKH hỗ trợ.`;
    modal(`${ic('zap')} Gửi tin thử – ${esc(i.name)}`, `<p class="muted small" style="margin-top:0">Giả lập một tin nhắn đến từ kênh này đi qua Integration Hub: hệ thống sẽ tự tạo case (hoặc gắn vào case đang mở của khách), phân loại, phân công và gửi auto-reply theo cấu hình của kênh.</p><div class="field"><label>Nội dung</label><textarea name="trytext" rows="3">${esc(sample)}</textarea></div>`, 'Gửi', () => {
      const text = mval('trytext'); if (!text) { toast('Nhập nội dung', 'err'); return false; }
      setTimeout(() => simRun({ origin: o, text, store: i.store || undefined }), 0);
    });
  }
});

/* ================================================================ events */
document.addEventListener('change', e => {
  const k = e.target.dataset.chg;
  if (k === 'int-conn') applyConnector(e.target.value);
  else if (k === 'int-method') { methodVis(); window.__int.tested = false; }
});
document.addEventListener('input', e => {
  if (e.target.id === 'int-origin' && !window.__int.builtin) { $('#int-wh').value = hookUrl(e.target.value); window.__int.tested = false; }
  if (e.target.closest && e.target.closest('.int-modal') && ['appId', 'token'].includes(e.target.name)) { window.__int.tested = false; const r = $('#int-test-res'); if (r) r.innerHTML = '<span class="muted">Thông tin xác thực đã đổi – cần kiểm tra lại</span>'; }
});

/* ================================================================ nav */
NAV.push({ id: 'integrations', label: 'Cấu hình tích hợp', icon: 'link', roles: ['admin'] });

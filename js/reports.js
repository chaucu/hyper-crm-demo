/* Hyper CRM – Tạo mới báo cáo (v3)
   · Trình tạo báo cáo 5 bước, không cần code: chọn chỉ số → chia theo → lọc → kiểu hiển thị → lưu / chia sẻ / gửi định kỳ
   · Xem trước ngay khi chọn, câu mô tả báo cáo bằng lời, bấm vào một dòng để xem danh sách case
   · Báo cáo đã lưu + mẫu gợi ý trên trang Báo cáo
   Loaded after app.js and before features.js. */
'use strict';

/* ================================================================ definitions */
const RB_METRICS = {
  count: { label: 'Số case', hint: 'Đếm số case được tạo', icon: 'list', kind: 'count' },
  complaints: { label: 'Số khiếu nại', hint: 'Chỉ đếm case có Type = Complaint', icon: 'alert', kind: 'count' },
  breached: { label: 'Số case trễ SLA', hint: 'Case đã quá hạn xử lý (đang mở hoặc đã xong nhưng trễ)', icon: 'clock', kind: 'count' },
  slaRate: { label: 'Tỉ lệ đạt SLA', hint: 'Trong các case đã giải quyết, bao nhiêu % xong đúng hạn', icon: 'check', kind: 'pct' },
  frt: { label: 'Thời gian phản hồi đầu', hint: 'Trung bình từ lúc khách liên hệ đến lần trả lời đầu tiên (giờ làm việc)', icon: 'send', kind: 'dur' },
  resTime: { label: 'Thời gian giải quyết', hint: 'Trung bình từ lúc tạo case đến khi Solved (giờ làm việc)', icon: 'zap', kind: 'dur' },
  csat: { label: 'CSAT trung bình', hint: 'Điểm hài lòng trung bình khách chấm (1–5 sao)', icon: 'star', kind: 'score' },
  l3Rate: { label: 'Tỉ lệ Level 3', hint: '% case nghiêm trọng phải escalation', icon: 'shield', kind: 'pct' }
};
const RB_GROUPS = {
  none: { label: 'Không chia (1 con số)', hint: 'Ra một con số tổng' },
  origin: { label: 'Kênh liên hệ', hint: 'Hotline, Zalo, Facebook…' },
  store: { label: 'Cửa hàng', hint: 'GO! Hà Đông, Tops Thảo Điền…' },
  bu: { label: 'Thương hiệu', hint: 'GO!, Tops, mini go!' },
  type1: { label: 'Loại case', hint: 'Complaint, Inquiries…' },
  type2: { label: 'Loại chi tiết', hint: 'Complaint › Price…' },
  level: { label: 'Level', hint: 'L1, L2, L3' },
  status: { label: 'Trạng thái', hint: 'New, Open, Solved…' },
  agent: { label: 'Người xử lý', hint: 'Từng agent' },
  day: { label: 'Theo ngày', hint: 'Xu hướng từng ngày' },
  week: { label: 'Theo tuần', hint: 'Xu hướng từng tuần' }
};
const RB_RANGES = [['0', 'Hôm nay'], ['7', '7 ngày qua'], ['30', '30 ngày qua'], ['month', 'Tháng này'], ['all', 'Toàn bộ']];
const RB_CHARTS = { table: ['Bảng', 'list'], bar: ['Thanh ngang', 'chart'], col: ['Cột', 'chart'], donut: ['Tròn', 'grid'], kpi: ['Số lớn', 'zap'] };
const RB_SHARE = { me: 'Chỉ mình tôi', team: 'Team CSKH', mgmt: 'Quản lý (Manager, Head, President)' };
const RB_SCHED = { none: 'Không gửi', daily: 'Hằng ngày lúc 8:00', weekly: 'Thứ 2 hằng tuần lúc 8:00', monthly: 'Ngày 1 hằng tháng lúc 8:00' };
const RB_PALETTE = ['#2563eb', '#d71920', '#16a34a', '#d97706', '#7c3aed', '#0891b2', '#db2777', '#65a30d', '#ea580c', '#475569'];
const LV_COLORS = { 1: '#16a34a', 2: '#d97706', 3: '#d71920' };
const RB_PRESETS = [
  { name: 'Khiếu nại theo cửa hàng – 30 ngày', desc: 'Cửa hàng nào nhận nhiều khiếu nại nhất', metric: 'complaints', group: 'store', range: '30', chart: 'bar' },
  { name: 'Tỉ lệ đạt SLA theo kênh – 30 ngày', desc: 'Kênh nào đang xử lý chậm', metric: 'slaRate', group: 'origin', range: '30', chart: 'bar' },
  { name: 'Case mới theo ngày – 7 ngày', desc: 'Khối lượng công việc mỗi ngày', metric: 'count', group: 'day', range: '7', chart: 'col' },
  { name: 'CSAT theo người xử lý', desc: 'Mức hài lòng của khách với từng agent', metric: 'csat', group: 'agent', range: 'all', chart: 'table' },
  { name: 'Case theo trạng thái', desc: 'Bao nhiêu case đang chờ, đã xong', metric: 'count', group: 'status', range: 'all', chart: 'donut' },
  { name: 'Case trễ SLA theo Level', desc: 'Case quá hạn tập trung ở mức nào', metric: 'breached', group: 'level', range: '30', chart: 'col' }
];

/* ================================================================ data */
function rbNew(p = {}) {
  return { id: '', metric: 'count', group: 'origin', range: '30', origins: [], store: '', levels: [], statuses: [], chart: 'bar', name: '', autoName: true, desc: '', share: 'me', sched: 'none', rcpt: '', ...p };
}
function rbCases(r) {
  const t = now(); const d0 = new Date(t);
  const from = r.range === 'all' ? 0 : r.range === '0' ? new Date(d0.setHours(0, 0, 0, 0)).getTime() : r.range === 'month' ? new Date(d0.getFullYear(), d0.getMonth(), 1).getTime() : t - Number(r.range) * 864e5;
  return S.cases.filter(c => c.status !== 'Merged' && canSee(c) && c.createdAt >= from
    && (!r.origins.length || r.origins.includes(c.origin)) && (!r.store || c.store === r.store)
    && (!r.levels.length || r.levels.includes(String(c.level))) && (!r.statuses.length || r.statuses.includes(c.status)));
}
const gLbl = g => RB_GROUPS[g].label.toLowerCase().replace(/^theo /, '');
const avg = a => a.length ? a.reduce((x, y) => x + y, 0) / a.length : null;
function rbValue(m, list) {
  switch (m) {
    case 'count': return list.length;
    case 'complaints': return list.filter(c => c.type[0] === 'Complaint').length;
    case 'breached': return list.filter(c => { const i = slaInfo(c); return i.state === 'br' || (i.state === 'done' && !i.met); }).length;
    case 'slaRate': { const d = list.filter(c => c.times.solved); return d.length ? d.filter(c => slaInfo(c).met).length / d.length * 100 : null; }
    case 'frt': return avg(list.filter(c => c.firstResponseAt).map(c => bizBetween(c.createdAt, c.firstResponseAt)));
    case 'resTime': return avg(list.filter(c => c.times.solved).map(c => bizBetween(c.createdAt, c.times.solved)));
    case 'csat': return avg(list.filter(c => c.csat).map(c => c.csat.score));
    case 'l3Rate': return list.length ? list.filter(c => c.level === 3).length / list.length * 100 : null;
  }
  return null;
}
function rbFmt(m, v) {
  if (v === null || v === undefined) return '—';
  const k = RB_METRICS[m].kind;
  return k === 'pct' ? Math.round(v) + '%' : k === 'dur' ? fmtDur(v) : k === 'score' ? v.toFixed(2) + ' ★' : String(Math.round(v));
}
function monday(ts) { const d = new Date(ts); d.setHours(0, 0, 0, 0); const wd = (d.getDay() + 6) % 7; d.setDate(d.getDate() - wd); return d; }
function rbKey(g, c) {
  switch (g) {
    case 'none': return ['Tất cả', 0];
    case 'origin': return [c.origin, 0];
    case 'store': return [store(c.store).name, 0];
    case 'bu': return [c.bu || '—', 0];
    case 'type1': return [c.type[0] || 'Chưa phân loại', 0];
    case 'type2': return [c.type[0] ? c.type[0] + (c.type[1] ? ' › ' + c.type[1] : '') : 'Chưa phân loại', 0];
    case 'level': return ['Level ' + c.level, c.level];
    case 'status': return [c.status, ['New', 'Open', 'Pending', 'On Hold', 'Solved', 'Closed'].indexOf(c.status)];
    case 'agent': { const u = user(c.assignee); return [u ? u.name : 'Chưa phân công', 0]; }
    case 'day': { const d = new Date(c.createdAt); d.setHours(0, 0, 0, 0); return [`${pad(d.getDate())}/${pad(d.getMonth() + 1)}`, d.getTime()]; }
    case 'week': { const d = monday(c.createdAt); return [`Tuần ${pad(d.getDate())}/${pad(d.getMonth() + 1)}`, d.getTime()]; }
  }
  return ['—', 0];
}
function rbColor(g, label, k) {
  if (g === 'origin') return (D.ORIGINS[label] || {}).color || RB_PALETTE[k % 10];
  if (g === 'status') return ST_COLORS[label] || RB_PALETTE[k % 10];
  if (g === 'level') return LV_COLORS[label.slice(-1)] || RB_PALETTE[k % 10];
  if (['day', 'week', 'none'].includes(g)) return '#d71920';
  return RB_PALETTE[k % 10];
}
function rbRows(r) {
  const list = rbCases(r); const groups = {};
  list.forEach(c => { const [label, ord] = rbKey(r.group, c); (groups[label] = groups[label] || { label, ord, cases: [] }).cases.push(c); });
  let rows = Object.values(groups).map(gp => ({ ...gp, value: rbValue(r.metric, gp.cases) }));
  if (['day', 'week', 'level', 'status'].includes(r.group)) rows.sort((a, b) => a.ord - b.ord);
  else rows.sort((a, b) => (b.value ?? -1) - (a.value ?? -1));
  rows.forEach((x, k) => { x.color = rbColor(r.group, x.label, k); });
  return { list, rows, total: rbValue(r.metric, list) };
}
function rbSuggestName(r) {
  const rg = (RB_RANGES.find(x => x[0] === r.range) || [])[1] || '';
  return `${RB_METRICS[r.metric].label}${r.group !== 'none' ? ' theo ' + gLbl(r.group) : ''} – ${rg.toLowerCase()}`;
}
function rbSentence(r) {
  const rg = (RB_RANGES.find(x => x[0] === r.range) || [])[1].toLowerCase();
  const f = [];
  if (r.origins.length) f.push('kênh ' + r.origins.join(', ')); if (r.store) f.push(store(r.store).name);
  if (r.levels.length) f.push('Level ' + r.levels.join(', ')); if (r.statuses.length) f.push('trạng thái ' + r.statuses.join(', '));
  return `<b>${RB_METRICS[r.metric].label}</b>${r.group !== 'none' ? `, chia theo <b>${gLbl(r.group)}</b>` : ''}, tính trên các case tạo trong <b>${rg}</b>${f.length ? `, chỉ gồm <b>${esc(f.join(' · '))}</b>` : ', tất cả kênh và cửa hàng'}.`;
}
const rbChartOk = (r, ch) => !(ch === 'donut' && RB_METRICS[r.metric].kind !== 'count') && !(ch === 'kpi' && r.group !== 'none') && !(ch !== 'kpi' && ch !== 'table' && r.group === 'none');

/* ================================================================ charts */
function rbChart(r, data) {
  const { rows, total } = data; const fm = v => rbFmt(r.metric, v);
  if (!rows.length) return '<div class="empty">Không có case nào khớp bộ lọc. Thử chọn khoảng thời gian dài hơn hoặc bỏ bớt bộ lọc.</div>';
  const ch = rbChartOk(r, r.chart) ? r.chart : (r.group === 'none' ? 'kpi' : 'bar');
  if (ch === 'kpi') return `<div class="rb-kpi"><div class="n">${fm(total)}</div><div class="muted">${RB_METRICS[r.metric].label} · ${data.list.length} case</div></div>`;
  if (ch === 'table') return rbTable(r, data);
  const vals = rows.map(x => x.value || 0); const max = Math.max(1, ...vals);
  if (ch === 'bar') return `<div class="rb-bars">${rows.map(x => `<div class="rb-bar" data-act="rb-drill" data-k="${esc(x.label)}" title="Bấm để xem ${x.cases.length} case"><span class="ellipsis">${esc(x.label)}</span><div class="track"><i style="width:${(x.value || 0) / max * 100}%;background:${x.color}"></i></div><b>${fm(x.value)}</b></div>`).join('')}</div>`;
  if (ch === 'col') {
    const h = 170, w = Math.max(28, Math.min(56, 560 / rows.length - 14)), gap = 14, W = rows.length * (w + gap);
    return `<svg width="100%" viewBox="0 0 ${W} ${h + 40}" style="max-height:${h + 50}px">${rows.map((x, k) => { const bh = (x.value || 0) / max * h, X = k * (w + gap) + gap / 2; return `<g data-act="rb-drill" data-k="${esc(x.label)}" style="cursor:pointer"><title>${esc(x.label)}: ${fm(x.value)} (${x.cases.length} case)</title><rect x="${X}" y="${h - bh + 16}" width="${w}" height="${Math.max(bh, 1)}" rx="4" fill="${x.color}" opacity=".88"/><text x="${X + w / 2}" y="${h - bh + 11}" text-anchor="middle" font-size="11" font-weight="700">${esc(fm(x.value))}</text><text x="${X + w / 2}" y="${h + 32}" text-anchor="middle" font-size="10" fill="#8a93a3">${esc(x.label.length > 12 ? x.label.slice(0, 11) + '…' : x.label)}</text></g>`; }).join('')}</svg>`;
  }
  if (ch === 'donut') return donut(rows.map(x => ({ label: x.label, value: x.value || 0, color: x.color })), 170);
  return '';
}
function rbTable(r, data) {
  const totalCases = data.list.length;
  return `<table class="tbl"><thead><tr><th>${r.group === 'none' ? '' : esc(RB_GROUPS[r.group].label)}</th><th style="text-align:right">${esc(RB_METRICS[r.metric].label)}</th><th style="text-align:right">Số case</th><th style="width:30%">Tỉ trọng case</th></tr></thead><tbody>
    ${data.rows.map(x => `<tr class="click ${UI.rbDrill === x.label ? 'sel' : ''}" data-act="rb-drill" data-k="${esc(x.label)}"><td><span class="dotc" style="background:${x.color}"></span>${esc(x.label)}</td><td style="text-align:right"><b>${rbFmt(r.metric, x.value)}</b></td><td style="text-align:right">${x.cases.length}</td><td><div class="rb-share"><i style="width:${x.cases.length / Math.max(1, totalCases) * 100}%;background:${x.color}"></i></div></td></tr>`).join('')}
    ${r.group !== 'none' ? `<tr class="rb-total"><td>Tổng</td><td style="text-align:right"><b>${rbFmt(r.metric, data.total)}</b></td><td style="text-align:right">${totalCases}</td><td></td></tr>` : ''}</tbody></table>`;
}
function rbPreview(r, opts = {}) {
  const data = rbRows(r);
  const drill = UI.rbDrill && data.rows.find(x => x.label === UI.rbDrill);
  return `<div class="card"><div class="card-h">${ic('chart')}${esc(r.name || rbSuggestName(r))}<span class="right muted small">${data.list.length} case · cập nhật ${fmtHM(now())}</span></div>
    <div class="card-b"><div class="rb-sentence">${ic('info')}<span>${rbSentence(r)}</span></div>${rbChart(r, data)}
    ${r.chart !== 'table' && r.group !== 'none' && data.rows.length ? `<details class="rb-details"${opts.openTable ? ' open' : ''}><summary>Xem bảng số liệu</summary>${rbTable(r, data)}</details>` : ''}
    ${data.rows.length && r.group !== 'none' ? '<p class="muted small" style="margin:8px 0 0">💡 Bấm vào một thanh / một dòng để xem danh sách case của nhóm đó.</p>' : ''}</div></div>
    ${drill ? `<div class="card" style="margin-top:12px"><div class="card-h">${ic('list')}Case trong nhóm "${esc(drill.label)}" (${drill.cases.length})<span class="right"><button class="btn sm ghost" data-act="rb-drill" data-k="">Đóng</button></span></div>${caseTable(drill.cases.slice().sort((a, b) => b.createdAt - a.createdAt))}</div>` : ''}`;
}

/* ================================================================ pages */
function rbStep(n, title, hint, body) { return `<div class="rb-step"><div class="rb-num">${n}</div><div style="flex:1;min-width:0"><div class="rb-title">${title}</div><div class="muted small" style="margin-bottom:8px">${hint}</div>${body}</div></div>`; }
function pgReportNew(r0) {
  if (!UI.rb) { const ex = r0.id && (S.reports || []).find(x => x.id === r0.id); UI.rb = ex ? JSON.parse(JSON.stringify(ex)) : rbNew(); UI.rbDrill = null; }
  const r = UI.rb;
  if (r.autoName) r.name = rbSuggestName(r);
  const opt = (k, map, cur, extra = '') => Object.entries(map).map(([v, m]) => `<button class="rb-opt ${cur === v ? 'on' : ''}" data-act="rb-set" data-k="${k}" data-v="${v}" ${extra}>${m.icon ? ic(m.icon) : ''}<span><b>${m.label}</b><small>${m.hint}</small></span></button>`).join('');
  const chip = (k, v, label, on) => `<button class="chip ${on ? 'on' : ''}" data-act="rb-tog" data-k="${k}" data-v="${esc(v)}">${esc(label)}</button>`;
  const left = `<div class="card rb-form">
    ${rbStep(1, 'Bạn muốn xem chỉ số nào?', 'Chọn con số bạn cần theo dõi.', `<div class="rb-grid">${opt('metric', RB_METRICS, r.metric)}</div>`)}
    ${rbStep(2, 'Chia theo', 'Muốn so sánh giữa các kênh, cửa hàng… hay xem theo thời gian?', `<div class="rb-grid g3s">${opt('group', RB_GROUPS, r.group)}</div>`)}
    ${rbStep(3, 'Lọc dữ liệu', 'Không chọn gì = lấy tất cả.', `
      <div class="rb-filter"><label>Thời gian</label><div class="chips">${RB_RANGES.map(([v, l]) => `<button class="chip ${r.range === v ? 'on' : ''}" data-act="rb-set" data-k="range" data-v="${v}">${l}</button>`).join('')}</div></div>
      <div class="rb-filter"><label>Kênh</label><div class="chips">${Object.keys(D.ORIGINS).filter(o => o !== 'Outbound').map(o => chip('origins', o, o, r.origins.includes(o))).join('')}</div></div>
      <div class="rb-filter"><label>Cửa hàng</label><select class="inp" data-chg="rb" data-k="store"><option value="">Tất cả cửa hàng</option>${S.stores.map(s => `<option value="${s.id}" ${r.store === s.id ? 'selected' : ''}>${esc(s.name)}</option>`).join('')}</select></div>
      <div class="rb-filter"><label>Level</label><div class="chips">${['1', '2', '3'].map(l => chip('levels', l, 'Level ' + l, r.levels.includes(l))).join('')}</div></div>
      <div class="rb-filter"><label>Trạng thái</label><div class="chips">${['New', 'Open', 'Pending', 'On Hold', 'Solved', 'Closed'].map(s => chip('statuses', s, s, r.statuses.includes(s))).join('')}</div></div>`)}
    ${rbStep(4, 'Hiển thị dạng', 'Kiểu nào không phù hợp với lựa chọn ở trên sẽ bị làm mờ.', `<div class="chips">${Object.entries(RB_CHARTS).map(([v, [l, icn]]) => { const ok = rbChartOk(r, v); return `<button class="rb-ch ${r.chart === v ? 'on' : ''}" data-act="rb-set" data-k="chart" data-v="${v}" ${ok ? '' : 'disabled'} title="${ok ? '' : v === 'donut' ? 'Biểu đồ tròn chỉ dùng cho chỉ số đếm số lượng' : v === 'kpi' ? 'Số lớn chỉ dùng khi chọn “Không chia”' : 'Chọn “Chia theo” để vẽ biểu đồ'}">${ic(icn)}${l}</button>`; }).join('')}</div>`)}
    ${rbStep(5, 'Đặt tên & chia sẻ', 'Báo cáo được lưu vào mục "Báo cáo đã lưu" trên trang Báo cáo.', `
      <div class="field"><label>Tên báo cáo</label><input data-chg="rb" data-k="name" value="${esc(r.name)}"></div>
      <div class="field"><label>Mô tả ngắn (tuỳ chọn)</label><input data-chg="rb" data-k="desc" value="${esc(r.desc)}" placeholder="VD: Theo dõi hằng tuần trong họp giao ban CS"></div>
      <div class="f2"><div class="field"><label>Ai được xem</label><select data-chg="rb" data-k="share">${Object.entries(RB_SHARE).map(([v, l]) => `<option value="${v}" ${r.share === v ? 'selected' : ''}>${l}</option>`).join('')}</select></div>
        <div class="field"><label>Gửi email định kỳ</label><select data-chg="rb" data-k="sched">${Object.entries(RB_SCHED).map(([v, l]) => `<option value="${v}" ${r.sched === v ? 'selected' : ''}>${l}</option>`).join('')}</select></div></div>
      ${r.sched !== 'none' ? `<div class="field"><label>Gửi tới (email, cách nhau bởi dấu phẩy)</label><input data-chg="rb" data-k="rcpt" value="${esc(r.rcpt)}" placeholder="VD: cs-manager@centralretail.example"></div>` : ''}`)}
    </div>`;
  return `<div class="page-h"><a class="btn ghost sm" href="#/reports">← Báo cáo</a><h1>${r.id ? 'Sửa báo cáo' : 'Tạo mới báo cáo'}</h1><span class="sub">Chọn lần lượt 5 bước bên trái – kết quả hiện ngay bên phải</span>
      <div class="right"><button class="btn" data-act="rb-reset">Làm lại từ đầu</button><button class="btn" data-act="rb-export">${ic('download')}Xuất Excel</button><button class="btn primary" data-act="rb-save">${ic('check')}Lưu báo cáo</button></div></div>
    <div class="rb-wrap">${left}<div class="rb-right">${rbPreview(r)}</div></div>`;
}
function pgReportView(r0) {
  const rep = (S.reports || []).find(x => x.id === r0.id);
  if (!rep) return `<div class="empty">Không tìm thấy báo cáo. <a href="#/reports">Quay lại trang Báo cáo</a></div>`;
  return `<div class="page-h"><a class="btn ghost sm" href="#/reports">← Báo cáo</a><h1>${esc(rep.name)}</h1>${rep.desc ? `<span class="sub">${esc(rep.desc)}</span>` : ''}
      <div class="right"><button class="btn" data-act="rb-edit" data-id="${rep.id}">Sửa</button><button class="btn" data-act="rb-dup" data-id="${rep.id}">Nhân bản</button><button class="btn" data-act="rb-export" data-id="${rep.id}">${ic('download')}Xuất Excel</button><button class="btn ghost" data-act="rb-del" data-id="${rep.id}">Xoá</button></div></div>
    <div class="banner info" style="margin:0 0 12px">👥 ${RB_SHARE[rep.share]} · ✉ ${rep.sched === 'none' ? 'Không gửi email định kỳ' : RB_SCHED[rep.sched] + (rep.rcpt ? ' tới ' + esc(rep.rcpt) : '')} · Tạo bởi ${esc(rep.by || '—')} ${rep.at ? '· ' + fmtT(rep.at) : ''}</div>
    ${rbPreview(rep, { openTable: true })}`;
}
function savedReportsCard() {
  const mine = (S.reports || []).filter(x => x.share !== 'me' || x.byId === S.me);
  return `<div class="card" style="margin-bottom:14px"><div class="card-h">${ic('file')}Báo cáo của bạn<span class="right"><a class="btn primary sm" href="#/report-new">${ic('plus')}Tạo mới báo cáo</a></span></div><div class="card-b">
    ${mine.length ? `<div class="grid g3">${mine.map(x => `<a class="rb-tile" href="#/report/${x.id}"><b>${esc(x.name)}</b><span class="muted small">${esc(x.desc || RB_METRICS[x.metric].label + (x.group !== 'none' ? ' theo ' + gLbl(x.group) : ''))}</span><span class="small">${ic(RB_CHARTS[x.chart][1])} ${RB_CHARTS[x.chart][0]} · ${x.sched === 'none' ? 'Xem khi cần' : '✉ ' + RB_SCHED[x.sched]}</span></a>`).join('')}</div>`
      : `<p class="muted" style="margin:0 0 10px">Bạn chưa lưu báo cáo nào. Bắt đầu nhanh từ một mẫu bên dưới, hoặc bấm <b>Tạo mới báo cáo</b>.</p>`}
    <div class="muted small" style="margin:12px 0 6px;font-weight:700;text-transform:uppercase;letter-spacing:.04em">Mẫu gợi ý – bấm để mở và chỉnh</div>
    <div class="chips">${RB_PRESETS.map((p, k) => `<button class="chip" data-act="rb-preset" data-k="${k}" title="${esc(p.desc)}">${esc(p.name)}</button>`).join('')}</div></div></div>`;
}

/* inject into existing Báo cáo page + routing */
const _pgReports = pgReports;
pgReports = function () { const html = _pgReports.apply(this, arguments); const i = html.indexOf('<div class="grid g5"'); return i < 0 ? savedReportsCard() + html : html.slice(0, i) + savedReportsCard() + html.slice(i); };
const _pgRender2 = render;
render = function () {
  const r = parseRoute();
  if (r.page === 'report-new' || r.page === 'report') {
    if (!S) return;
    if (!['agent', 'manager', 'admin', 'head', 'president'].includes(role())) { location.hash = '#/dashboard'; return; }
    syncOrigins(); renderShell();
    const a = document.querySelector('.nav a[href="#/reports"]'); if (a) a.classList.add('active');
    $('#main').innerHTML = r.page === 'report' ? pgReportView(r) : pgReportNew(r);
    return;
  }
  return _pgRender2.apply(this, arguments);
};
window.addEventListener('hashchange', () => { const p = parseRoute().page; if (p !== 'report-new') { UI.rb = null; } UI.rbDrill = null; });

/* ================================================================ actions */
function rbCsv(r) {
  const data = rbRows(r);
  const q = v => `"${String(v).replace(/"/g, '""')}"`;
  const lines = [[RB_GROUPS[r.group].label, RB_METRICS[r.metric].label, 'Số case'].map(q).join(','), ...data.rows.map(x => [x.label, rbFmt(r.metric, x.value), x.cases.length].map(q).join(','))];
  if (r.group !== 'none') lines.push(['Tổng', rbFmt(r.metric, data.total), data.list.length].map(q).join(','));
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['\ufeff' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8' }));
  a.download = slugify(r.name || 'bao_cao') + '.csv'; a.click(); toast('Đã xuất file ' + a.download, 'ok');
}
Object.assign(A, {
  'rb-set': el => { const r = UI.rb; r[el.dataset.k] = el.dataset.v; if (el.dataset.k === 'group') { if (r.group === 'none') r.chart = 'kpi'; else if (['day', 'week'].includes(r.group)) r.chart = 'col'; else if (r.chart === 'kpi') r.chart = 'bar'; } if (!rbChartOk(r, r.chart)) r.chart = r.group === 'none' ? 'kpi' : 'bar'; UI.rbDrill = null; render(); },
  'rb-tog': el => { const arr = UI.rb[el.dataset.k]; const v = el.dataset.v; const i = arr.indexOf(v); i < 0 ? arr.push(v) : arr.splice(i, 1); UI.rbDrill = null; render(); },
  'rb-drill': el => { UI.rbDrill = UI.rbDrill === el.dataset.k || !el.dataset.k ? null : el.dataset.k; render(); },
  'rb-reset': () => { UI.rb = rbNew(); UI.rbDrill = null; render(); },
  'rb-preset': el => { UI.rb = rbNew({ ...RB_PRESETS[Number(el.dataset.k)], autoName: true }); UI.rbDrill = null; go('#/report-new'); },
  'rb-save': () => {
    const r = UI.rb; if (!r.name.trim()) { toast('Đặt tên cho báo cáo', 'err'); return; }
    if (r.sched !== 'none' && !r.rcpt.trim()) { toast('Nhập email người nhận báo cáo định kỳ', 'err'); return; }
    S.reports = S.reports || [];
    const out = JSON.parse(JSON.stringify({ ...r, name: r.name.trim(), autoName: false }));
    if (r.id) { const i = S.reports.findIndex(x => x.id === r.id); S.reports[i] = { ...S.reports[i], ...out }; }
    else { out.id = uid('r'); out.by = me().name; out.byId = S.me; out.at = now(); S.reports.unshift(out); }
    save(); UI.rb = null; toast(`Đã lưu báo cáo "${out.name}"${out.sched !== 'none' ? ' – email sẽ gửi ' + RB_SCHED[out.sched].toLowerCase() : ''}`, 'ok'); go('#/report/' + out.id);
  },
  'rb-export': el => { const r = el.dataset.id ? S.reports.find(x => x.id === el.dataset.id) : UI.rb; rbCsv(r); },
  'rb-edit': el => { UI.rb = JSON.parse(JSON.stringify(S.reports.find(x => x.id === el.dataset.id))); go('#/report-new'); },
  'rb-dup': el => { const x = S.reports.find(y => y.id === el.dataset.id); UI.rb = { ...JSON.parse(JSON.stringify(x)), id: '', name: x.name + ' (bản sao)', autoName: false }; go('#/report-new'); },
  'rb-del': el => { const x = S.reports.find(y => y.id === el.dataset.id); if (!confirm(`Xoá báo cáo "${x.name}"?`)) return; S.reports = S.reports.filter(y => y !== x); save(); toast('Đã xoá báo cáo', 'ok'); go('#/reports'); }
});
document.addEventListener('change', e => {
  const t = e.target; if (t.dataset.chg !== 'rb' || !UI.rb) return;
  UI.rb[t.dataset.k] = t.value; if (t.dataset.k === 'name') UI.rb.autoName = !t.value.trim();
  if (['store', 'sched', 'share', 'name'].includes(t.dataset.k)) render();
});

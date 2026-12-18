/* Hyper CRM – trợ giúp cho người mới (v3)
   · Màn hình chào mừng lần đầu mở (3 bước bắt đầu)
   · Khung "Trang này dùng để làm gì?" trên đầu mỗi trang, ẩn được
   · Nút ? trên thanh trên cùng: việc hằng ngày theo vai trò + giải thích thuật ngữ
   · Tooltip giải thích trên badge trạng thái, Level, nhóm ưu tiên và menu bên trái
   Loaded after app.js and before features.js. */
'use strict';

ICONS.info = '<circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/>';
ICONS.help = '<circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><line x1="12" y1="17" x2="12.01" y2="17"/>';

/* ================================================================ glossary (dùng cho tooltip + trang hướng dẫn) */
const BADGE_HELP = {
  New: 'Mới: case vừa được tạo, chưa ai xử lý',
  Open: 'Đang xử lý: agent đã nhận và đang làm',
  Pending: 'Chờ khách: đang đợi khách phản hồi / bổ sung thông tin',
  'On Hold': 'Tạm giữ: đang chờ bộ phận khác (cửa hàng, kho…)',
  Solved: 'Đã giải quyết: đã có phương án, chờ duyệt đóng',
  Closed: 'Đã đóng: quản lý đã duyệt, case kết thúc',
  Merged: 'Đã gộp vào một case khác',
  L1: 'Level 1 – Đơn giản: agent tự xử lý, hạn 1 giờ',
  L2: 'Level 2 – Cần xác minh: chuyển cửa hàng kiểm tra, hạn 4 giờ',
  L3: 'Level 3 – Nghiêm trọng (an toàn thực phẩm, truyền thông…): escalation ngay, hạn 24 giờ',
  Priority: 'Ưu tiên: khách VIP / B2B, cần xử lý trước',
  Risk: 'Rủi ro: có thể ảnh hưởng thương hiệu',
  Normal: 'Bình thường'
};
const GLOSSARY = [
  ['Case', 'Một yêu cầu / khiếu nại của khách. Mọi tin nhắn, cuộc gọi, email về cùng một vấn đề được gom vào một case.'],
  ['Kênh (Case Origin)', 'Nơi khách liên hệ: Hotline, Zalo, Facebook, Email… Tin đến từ kênh tự tạo case.'],
  ['Level 1 / 2 / 3', 'Mức độ nghiêm trọng. L1 agent tự xử lý (1h), L2 cần cửa hàng xác minh (4h), L3 nghiêm trọng phải escalation (24h).'],
  ['SLA', 'Thời hạn phải giải quyết case. Thanh màu trong danh sách cho biết còn bao lâu; hệ thống nhắc ở 25/50/75/100%.'],
  ['Escalation', 'Báo lên cấp cao hơn (CS-CX Manager, Head of Brand & Comm) khi case nghiêm trọng.'],
  ['Solved và Closed', 'Solved = đã giải quyết xong. Closed = quản lý đã duyệt đóng. Case chỉ kết thúc khi Closed.'],
  ['Macro / Template', 'Câu trả lời mẫu, chèn vào tin nhắn bằng 1 cú bấm; tự điền tên khách, mã case…'],
  ['Gộp case (Merge)', 'Khi một khách gửi cùng vấn đề qua nhiều kênh, gộp lại để xử lý một lần.'],
  ['CSAT', 'Điểm hài lòng khách chấm 1–5 sao sau khi case được giải quyết.'],
  ['Audit history', 'Nhật ký ai làm gì, lúc nào trên case – tách riêng khỏi phần trao đổi với khách.']
];
const ROLE_DAILY = {
  agent: [['Mở Inbox đa kênh', 'Xem tin nhắn mới từ mọi kênh ở một chỗ', '#/inbox'], ['Xử lý case của tôi', 'Sắp theo SLA còn lại – làm case sắp trễ trước', '#/cases?view=mine'], ['Trả lời khách bằng Macro', 'Trong case: chọn mẫu câu trả lời rồi bấm Gửi', '#/templates'], ['Chuyển Solved', 'Khi đã có phương án – hệ thống tự gửi khảo sát CSAT', '#/cases']],
  manager: [['Xem Dashboard team', 'Case sắp trễ / đã trễ SLA, agent nào đang quá tải', '#/dashboard'], ['Duyệt đóng case', 'Case Solved chờ bạn duyệt', '#/approvals'], ['Xem báo cáo', 'Tỉ lệ đạt SLA, CSAT theo agent, theo kênh', '#/reports'], ['Tạo báo cáo riêng', 'Chọn chỉ số và cách chia, lưu lại để xem hằng tuần', '#/report-new']],
  admin: [['Cấu hình hệ thống', 'SLA rule, trường thông tin, phân loại tự động, phân quyền', '#/settings'], ['Cấu hình tích hợp', 'Thêm / bật / tắt kênh tiếp nhận và hệ thống kết nối', '#/integrations'], ['Template', 'Quản lý auto-reply và email template', '#/templates'], ['Báo cáo', 'Theo dõi toàn hệ thống, tạo báo cáo mới', '#/reports']],
  store: [['Xem case của cửa hàng', 'Case CSKH chuyển xuống cần bạn xác minh', '#/cases'], ['Phản hồi xác minh', 'Mở case → ghi kết quả kiểm tra → gửi lại CSKH', '#/cases']],
  storemgr: [['Xem case của cửa hàng', 'Case đang chờ cửa hàng xác minh', '#/cases'], ['Theo dõi hạn xử lý', 'Case sắp trễ SLA hiện màu cam / đỏ', '#/dashboard']],
  head: [['Case Level 3', 'Case nghiêm trọng cần xác nhận phương án truyền thông', '#/cases'], ['Duyệt', 'Case chờ bạn duyệt', '#/approvals'], ['Báo cáo', 'Xu hướng khiếu nại, tỉ lệ L3', '#/reports']],
  president: [['Duyệt đóng case L3', 'Quyết định cuối với case nghiêm trọng', '#/approvals'], ['Báo cáo tổng', 'Tình hình CSKH toàn hệ thống', '#/reports']]
};
const PAGE_HELP = {
  dashboard: ['Tổng quan công việc của bạn', 'Các ô số liệu ở trên cùng cho biết việc cần làm ngay. Danh sách bên dưới đã sắp theo hạn SLA – làm từ trên xuống.', 'Bấm <b>Giả lập kênh</b> để thử nhận một tin nhắn / cuộc gọi của khách.'],
  inbox: ['Hộp thư chung của mọi kênh', 'Tin nhắn từ Zalo, Facebook, Email, Hotline… hiện chung ở đây, mỗi khách một dòng. Chọn một dòng để đọc và trả lời ngay bên phải.', 'Chấm đỏ = tin chưa đọc. Lọc theo kênh ở phía trên danh sách.'],
  cases: ['Danh sách tất cả case', 'Dùng các tab xem nhanh (Của tôi, Chưa phân công, Sắp trễ SLA…) hoặc bộ lọc. Bấm vào một dòng để mở case.', 'Tick ô vuông đầu dòng để phân công lại nhiều case cùng lúc.'],
  case: ['Chi tiết một case', 'Bên trái: tab <b>Trao đổi với khách hàng</b> (tin nhắn) và <b>Audit history</b> (nhật ký thao tác). Bên phải: thông tin case, SLA, khách hàng.', 'Đổi trạng thái ở khung bên phải. Chuyển <b>Solved</b> khi đã có phương án – hệ thống tự gửi khảo sát CSAT.'],
  approvals: ['Case chờ bạn duyệt đóng', 'Case đã Solved cần người có thẩm quyền xác nhận trước khi đóng (L1/L2: CS-CX Manager, L3: President).', 'Đọc phương án xử lý rồi bấm Duyệt hoặc Từ chối (case sẽ mở lại cho agent).'],
  customers: ['Khách hàng 360', 'Tra cứu khách theo tên, SĐT. Mở hồ sơ để xem toàn bộ lịch sử liên hệ, đơn hàng, điểm The1.', 'Gọi điện hoặc gửi email cho khách ngay trong hồ sơ.'],
  customer: ['Hồ sơ khách hàng', 'Toàn bộ case, cuộc gọi, email và đơn hàng của khách này ở một chỗ.', 'Bấm <b>Gọi</b> hoặc <b>Email</b> để liên hệ – lịch sử tự ghi vào hồ sơ.'],
  reports: ['Báo cáo & Dashboard', 'Phía trên là báo cáo bạn đã lưu và mẫu gợi ý; phía dưới là dashboard chung. Đổi khoảng thời gian / cửa hàng / kênh ở góc phải.', 'Cần con số khác? Bấm <b>Tạo mới báo cáo</b> – chọn 5 bước, không cần biết Excel.'],
  'report-new': ['Tạo báo cáo của riêng bạn', 'Đi lần lượt 5 bước bên trái. Kết quả bên phải thay đổi ngay khi bạn chọn, kèm một câu mô tả báo cáo bằng lời để bạn kiểm tra lại.', 'Chưa biết bắt đầu từ đâu? Quay lại trang Báo cáo và chọn một <b>mẫu gợi ý</b>.'],
  report: ['Báo cáo đã lưu', 'Số liệu luôn được tính lại theo dữ liệu mới nhất mỗi khi mở.', 'Bấm vào một dòng / một thanh để xem danh sách case phía sau con số.'],
  kb: ['Kho kiến thức', 'Chính sách, quy trình, câu trả lời chuẩn. Tìm theo từ khoá trước khi trả lời khách.', ''],
  templates: ['Mẫu câu trả lời', 'Macro = câu trả lời nhanh agent tự chọn. Auto-reply = tin hệ thống tự gửi. Email template = mẫu email.', 'Biến như <code>{{ten_khach}}</code> sẽ tự thay bằng thông tin thật khi gửi.'],
  settings: ['Cấu hình hệ thống (Admin)', 'Thay đổi quy tắc SLA, trường thông tin, phân loại tự động, phân công – không cần lập trình.', 'Mỗi thay đổi áp dụng ngay cho case mới.'],
  integrations: ['Kết nối kênh & hệ thống (Admin)', 'Danh sách kênh khách liên hệ và hệ thống được nối với CRM. Bấm <b>Thêm kênh tích hợp</b> để kết nối kênh mới.', 'Tắt một kênh = tin nhắn từ kênh đó tạm dừng vào CRM.']
};

/* ================================================================ state helpers */
const ux = () => (S.ux = S.ux || { helpOff: {}, onboarded: false, tips: true });

function helpStrip(page) {
  const h = PAGE_HELP[page]; const u = ux();
  if (!h || !u.tips || u.helpOff[page]) return '';
  return `<div class="help-strip">${ic('info')}<div style="flex:1"><b>${h[0]}</b><div>${h[1]}</div>${h[2] ? `<div class="tip">💡 ${h[2]}</div>` : ''}</div><button class="btn sm ghost" data-act="help-hide" data-p="${page}" title="Ẩn hướng dẫn của trang này">Đã hiểu, ẩn đi</button></div>`;
}

/* ================================================================ render hook */
const _gRender = render;
render = function () {
  const out = _gRender.apply(this, arguments);
  if (!S) return out;
  const tr = $('.top-right');
  if (tr && !tr.querySelector('[data-act="help"]')) tr.insertAdjacentHTML('afterbegin', `<button class="ui-switch" data-act="ui-switch" title="Đổi giao diện – lựa chọn được nhớ trên trình duyệt này">${ic('grid')}${isMin() ? 'Tối giản' : 'Cổ điển'}</button><button class="icon-btn help-btn" data-act="help" title="Hướng dẫn nhanh & giải thích thuật ngữ">${ic('help')}</button>`);
  document.querySelectorAll('.nav a').forEach(a => { const n = NAV.find(x => '#/' + x.id === a.getAttribute('href')); if (n && NAV_HINT[n.id]) a.title = NAV_HINT[n.id]; });
  const page = parseRoute().page; const main = $('#main');
  if (main && !main.querySelector('.help-strip')) { const s = helpStrip(page); if (s) { const ph = main.querySelector('.page-h'); ph ? ph.insertAdjacentHTML('afterend', s) : main.insertAdjacentHTML('afterbegin', s); } }
  document.querySelectorAll('.badge').forEach(b => { if (b.title) return; const t = b.textContent.trim(); if (BADGE_HELP[t]) b.title = BADGE_HELP[t]; });
  if (!ux().onboarded && !$('#overlay')) { ux().onboarded = true; save(); setTimeout(welcome, 50); }
  return out;
};
const NAV_HINT = {
  dashboard: 'Tổng quan: việc cần làm ngay, case sắp trễ SLA', inbox: 'Tin nhắn mới từ mọi kênh ở một chỗ', cases: 'Tất cả case – lọc, tìm, phân công',
  approvals: 'Case đã giải quyết chờ bạn duyệt đóng', customers: 'Tra cứu khách hàng và lịch sử liên hệ', reports: 'Số liệu, biểu đồ, tạo báo cáo riêng',
  kb: 'Chính sách và câu trả lời chuẩn', templates: 'Mẫu câu trả lời, auto-reply, email', settings: 'SLA, trường thông tin, phân loại, phân quyền', integrations: 'Kết nối kênh tiếp nhận và hệ thống khác'
};

/* ================================================================ modals */
function welcome() {
  const u = me();
  modal('👋 Chào mừng đến Hyper CRM', `<p style="margin-top:0">Hyper CRM gom mọi yêu cầu của khách từ <b>Hotline, Zalo, Facebook, Email…</b> về một chỗ, mỗi vấn đề là một <b>case</b>, có hạn xử lý (<b>SLA</b>) rõ ràng.</p>
    <div class="welcome-steps">
      <div><span>1</span><b>Chọn vai trò</b><small>Góc trên bên phải – mỗi vai trò thấy màn hình khác nhau. Bạn đang là <b>${esc(D.ROLE_LABEL[u.role])}</b>.</small></div>
      <div><span>2</span><b>Tạo tình huống thử</b><small>Trên Dashboard bấm <b>Giả lập kênh</b> để một khách nhắn tin / gọi điện tới.</small></div>
      <div><span>3</span><b>Mở case và xử lý</b><small>Trả lời khách, chuyển cửa hàng, chuyển Solved… mọi bước đều có hướng dẫn ngay trên trang.</small></div>
    </div>
    <p class="muted small">Cần trợ giúp bất cứ lúc nào: bấm nút <b>?</b> trên thanh trên cùng. Rê chuột lên các nhãn màu (trạng thái, Level) để xem giải thích.</p>
    <div class="row" style="justify-content:flex-end"><button class="btn" data-act="help">Xem hướng dẫn nhanh</button><button class="btn primary" data-act="close-modal">Bắt đầu sử dụng</button></div>`, null, null, { noFocus: true });
}
function helpModal() {
  const r = role(); const u = ux();
  const daily = ROLE_DAILY[r] || [];
  modal(`${ic('help')} Hướng dẫn nhanh`, `
    <h4 style="margin:0 0 8px">Việc hằng ngày của ${esc(D.ROLE_LABEL[r])}</h4>
    <div class="help-daily">${daily.map(([t, d, h], k) => `<a href="${h}" data-act="help-go" data-h="${h}"><span>${k + 1}</span><div><b>${t}</b><small>${d}</small></div>${ic('back')}</a>`).join('')}</div>
    <h4 style="margin:16px 0 8px">Giải thích thuật ngữ</h4>
    <dl class="gloss">${GLOSSARY.map(([t, d]) => `<dt>${t}</dt><dd>${d}</dd>`).join('')}</dl>
    <h4 style="margin:16px 0 8px">Ý nghĩa màu sắc</h4>
    <div class="chips">${['New', 'Open', 'Pending', 'On Hold', 'Solved', 'Closed'].map(s => `<span title="${BADGE_HELP[s]}">${stBadge(s)}</span>`).join('')} ${[1, 2, 3].map(l => `<span title="${BADGE_HELP['L' + l]}">${lvBadge(l)}</span>`).join('')}</div>
    <p class="muted small">Rê chuột lên từng nhãn để xem giải thích. Thanh SLA: xanh = còn thời gian, vàng/cam = sắp hết, đỏ = đã trễ.</p>
    <label class="row small" style="gap:8px;margin-top:12px"><input type="checkbox" data-act="help-tips" ${u.tips ? 'checked' : ''}> Hiện khung "Trang này dùng để làm gì?" trên mỗi trang</label>
    <div class="row" style="margin-top:10px"><button class="btn sm" data-act="help-welcome">Xem lại màn hình chào mừng</button><button class="btn sm" data-act="help-reset">Hiện lại hướng dẫn đã ẩn</button></div>`, null, null, { wide: true, noFocus: true });
}

/* giao diện Tối giản (mặc định) / Cổ điển – lưu riêng, không nằm trong dữ liệu demo nên Reset không ảnh hưởng */
const isMin = () => document.documentElement.classList.contains('ui-min');
function setUi(min) {
  document.documentElement.classList.toggle('ui-min', min);
  try { localStorage.setItem('hypercrm-ui', min ? 'min' : 'classic'); } catch (e) { /* ignore */ }
  render(); toast(min ? 'Đã chuyển sang giao diện Tối giản' : 'Đã chuyển về giao diện Cổ điển', 'ok');
}

Object.assign(A, {
  'ui-switch': () => setUi(!isMin()),
  help: () => helpModal(),
  'help-hide': el => { ux().helpOff[el.dataset.p] = true; save(); render(); toast('Đã ẩn. Bấm nút ? trên cùng để hiện lại.', 'ok'); },
  'help-go': el => { closeModal(); go(el.dataset.h); },
  'help-welcome': () => welcome(),
  'help-reset': () => { ux().helpOff = {}; ux().tips = true; save(); closeModal(); render(); toast('Đã hiện lại hướng dẫn trên các trang', 'ok'); }
});
document.addEventListener('change', e => { if (e.target.dataset.act === 'help-tips') { ux().tips = e.target.checked; save(); render(); } });

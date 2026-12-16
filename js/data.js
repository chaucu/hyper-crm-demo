/* Hyper CRM demo – master data & seed scenarios (fictional data for demo only) */
window.CRM_DATA = {

STORES: [
  {id:'s1', name:'GO! Hà Đông', bu:'GO!', region:'Miền Bắc'},
  {id:'s2', name:'GO! Thăng Long', bu:'GO!', region:'Miền Bắc'},
  {id:'s3', name:'GO! Biên Hòa', bu:'GO!', region:'Miền Nam'},
  {id:'s4', name:'GO! Cần Thơ', bu:'GO!', region:'Mekong'},
  {id:'s5', name:'GO! Đà Nẵng', bu:'GO!', region:'Miền Trung'},
  {id:'s6', name:'Tops Market Thảo Điền', bu:'Tops', region:'Miền Nam'},
  {id:'s7', name:'Tops Market An Phú', bu:'Tops', region:'Miền Nam'},
  {id:'s8', name:'mini go! Bến Tre', bu:'Minigo', region:'Mekong'},
  {id:'s9', name:'mini go! Long Xuyên', bu:'Minigo', region:'Mekong'},
  {id:'s10', name:'GO! Online (App/Web)', bu:'GO!', region:'Online'}
],

/* role: agent | manager | admin | store | storemgr | head | president */
USERS: [
  {id:'u1', name:'Phạm Thu Hà', role:'agent', online:true, color:'#2563eb'},
  {id:'u2', name:'Trần Minh Khoa', role:'agent', online:true, color:'#0891b2'},
  {id:'u3', name:'Lê Hoàng Anh', role:'agent', online:true, color:'#7c3aed'},
  {id:'u4', name:'Võ Thanh Tâm', role:'agent', online:false, color:'#db2777'},
  {id:'u5', name:'Đặng Mỹ Linh', role:'agent', online:true, color:'#059669'},
  {id:'u6', name:'Hoàng Quốc Việt', role:'manager', online:true, color:'#b45309'},
  {id:'u7', name:'Admin Hệ thống', role:'admin', online:true, color:'#374151'},
  {id:'u8', name:'Ngô Thị Lan', role:'store', store:'s1', online:true, color:'#9333ea'},
  {id:'u9', name:'Bùi Văn Phúc', role:'store', store:'s6', online:true, color:'#c026d3'},
  {id:'u10', name:'Lý Gia Hân', role:'store', store:'s3', online:true, color:'#4f46e5'},
  {id:'u15', name:'Phan Thanh Bình', role:'store', store:'s2', online:true, color:'#7e22ce'},
  {id:'u16', name:'Châu Ngọc Thảo', role:'store', store:'s4', online:true, color:'#6d28d9'},
  {id:'u17', name:'Trương Văn Dũng', role:'store', store:'s5', online:true, color:'#5b21b6'},
  {id:'u18', name:'Quách Mỹ Duyên', role:'store', store:'s7', online:true, color:'#a21caf'},
  {id:'u19', name:'La Hữu Tài', role:'store', store:'s8', online:true, color:'#86198f'},
  {id:'u20', name:'Vương Kim Liên', role:'store', store:'s9', online:true, color:'#701a75'},
  {id:'u21', name:'Ecom CS Team', role:'store', store:'s10', online:true, color:'#be185d'},
  {id:'u11', name:'Đỗ Trọng Nghĩa', role:'storemgr', store:'s1', online:true, color:'#0f766e'},
  {id:'u12', name:'Mai Phương Thảo', role:'head', online:true, color:'#be123c'},
  {id:'u13', name:'Food Retail President', role:'president', online:true, color:'#111827'}
],

ROLE_LABEL: {agent:'SSC CS Agent', manager:'CS-CX Manager', admin:'Admin', store:'Store CS', storemgr:'Store Manager', head:'Head of Brand & Comm', president:'Food Retail President'},

CUSTOMERS: [
  {id:'c1', name:'Nguyễn Thị Mai', phone:'0901 111 201', email:'mai.nguyen@example.com', segment:'B2C', the1:'Gold', zalo:true, city:'Hà Nội'},
  {id:'c2', name:'Trần Văn Hùng', phone:'0902 111 202', email:'hung.tran@example.com', segment:'B2C', the1:'Silver', city:'Đồng Nai'},
  {id:'c3', name:'Lê Thị Thu Trang', phone:'0903 111 203', email:'trang.le@example.com', segment:'B2C', the1:'Platinum', city:'TP.HCM'},
  {id:'c4', name:'Công ty TNHH Ánh Dương', phone:'0904 111 204', email:'purchasing@anhduong.example.com', segment:'B2B', the1:'—', city:'TP.HCM'},
  {id:'c5', name:'Phạm Quang Minh', phone:'0905 111 205', email:'minh.pham@example.com', segment:'B2C', the1:'Member', city:'Hà Nội'},
  {id:'c6', name:'Huỳnh Ngọc Bích', phone:'0906 111 206', email:'bich.huynh@example.com', segment:'B2C', the1:'Gold', city:'Cần Thơ'},
  {id:'c7', name:'Võ Minh Tuấn', phone:'0907 111 207', email:'tuan.vo@example.com', segment:'B2C', the1:'Member', city:'Đà Nẵng'},
  {id:'c8', name:'Đinh Thị Hồng', phone:'0908 111 208', email:'hong.dinh@example.com', segment:'B2C', the1:'Silver', city:'TP.HCM'},
  {id:'c9', name:'Bùi Thanh Sơn', phone:'0909 111 209', email:'son.bui@example.com', segment:'B2C', the1:'Member', city:'Bến Tre'},
  {id:'c10', name:'Nhà hàng Hương Quê', phone:'0910 111 210', email:'order@huongque.example.com', segment:'B2B', the1:'—', city:'Hà Nội'},
  {id:'c11', name:'Cao Thị Yến', phone:'0911 111 211', email:'yen.cao@example.com', segment:'B2C', the1:'Gold', city:'An Giang'},
  {id:'c12', name:'Lương Đức Thắng', phone:'0912 111 212', email:'thang.luong@example.com', segment:'B2C', the1:'Member', city:'Hà Nội'},
  {id:'c13', name:'Tạ Kim Ngân', phone:'0913 111 213', email:'ngan.ta@example.com', segment:'B2C', the1:'Silver', city:'TP.HCM'},
  {id:'c14', name:'Mạc Văn Lực', phone:'0914 111 214', email:'luc.mac@example.com', segment:'B2C', the1:'Member', city:'Đồng Nai'}
],

ORDERS: [
  {no:'OMS-24581301', cust:'c1', store:'s1', status:'Delivered', delivery:'Giao tận nhà', timeslot:'10:00–12:00', total:486000, daysAgo:1, items:'Sữa chua Vinamilk x6, Táo Envy 1kg, Bánh mì sandwich'},
  {no:'OMS-24581877', cust:'c1', store:'s1', status:'Delivered', delivery:'Click & Collect', timeslot:'17:00–19:00', total:1250000, daysAgo:9, items:'Gạo ST25 5kg, Dầu ăn 2L, Nước giặt 3.6kg'},
  {no:'OMS-24590112', cust:'c3', store:'s10', status:'Delivered – thiếu hàng', delivery:'Giao tận nhà', timeslot:'08:00–10:00', total:732000, daysAgo:0, items:'Táo Gala 1kg, Dầu ăn Neptune 1L, Thịt ba chỉ 500g, Rau cải 2 bó'},
  {no:'OMS-24590455', cust:'c4', store:'s7', status:'Processing', delivery:'B2B – xe tải', timeslot:'Ngày mai 07:00', total:18650000, daysAgo:0, items:'Nước suối 500ml x40 thùng, Cà phê hoà tan x20 hộp'},
  {no:'OMS-24577120', cust:'c6', store:'s4', status:'Delivered', delivery:'Tại quầy', timeslot:'—', total:215000, daysAgo:1, items:'Gà rán 6 miếng, Sushi combo'},
  {no:'OMS-24588820', cust:'c8', store:'s6', status:'Delivered', delivery:'Tại quầy', timeslot:'—', total:94000, daysAgo:2, items:'Nho mẫu đơn 500g'},
  {no:'OMS-24592001', cust:'c13', store:'s10', status:'Shipping', delivery:'Giao tận nhà', timeslot:'14:00–16:00', total:356000, daysAgo:0, items:'Tã em bé size L, Khăn ướt x3'},
  {no:'OMS-24570010', cust:'c10', store:'s2', status:'Delivered', delivery:'B2B – xe tải', timeslot:'—', total:9800000, daysAgo:6, items:'Thịt bò Úc 10kg, Rau củ các loại'},
  {no:'OMS-24585566', cust:'c2', store:'s3', status:'Delivered', delivery:'Tại quầy', timeslot:'—', total:389000, daysAgo:0, items:'Dầu ăn Simply 2L x2, Nước mắm'}
],

/* Origin = kênh liên hệ (Case Origin); Channel = Online/Offline (kênh mua hàng) – theo file theo dõi hiện tại */
ORIGINS: {
  'Hotline':       {short:'☎', color:'#16a34a', replyVia:'Gọi lại (Xorcom)'},
  'Zalo':          {short:'Z', color:'#0068ff', replyVia:'Zalo OA'},
  'Facebook':      {short:'f', color:'#1877f2', replyVia:'Facebook comment'},
  'Messenger':     {short:'M', color:'#a033ff', replyVia:'Messenger'},
  'TikTok':        {short:'♪', color:'#111111', replyVia:'TikTok Shop chat'},
  'Email':         {short:'@', color:'#0f766e', replyVia:'Email (crv.dvkh@)'},
  'GO! App':       {short:'GO', color:'#d71920', replyVia:'Email'},
  'Google Review': {short:'G', color:'#f59e0b', replyVia:'Google Business reply'},
  'Outbound':      {short:'↗', color:'#64748b', replyVia:'Gọi ra (35 số FPT)'}
},

TYPES: {
  'Complaint': {
    'Product quality': {'Fresh food':['Expired','Quality','Foreign object'], 'FMCG':['Expired','Quality','Packaging'], 'Non food':['Packaging','Defect']},
    'Price': {'Wrong price':[], 'Price info':[]},
    'Staff attitude': {'Cashier':[], 'Security':[], 'Delivery staff':[]},
    'Delivery': {'Missing item':[], 'Late delivery':[], 'Wrong item':[]},
    'Payment': {'Payment method':[], 'Refund':[]},
    'Product assortment': {'Unavailable product':[]},
    'Safety & Security': {'Food poisoning':[], 'Customer injury':[], 'Security incident':[]},
    'Store facility': {'Parking':[], 'Hygiene':[]}
  },
  'Inquiries': {
    'Invoice': {'VAT invoice':[]},
    'Exchange & Return': {'Return policy':[]},
    'Promotion': {'Promotion info':[]},
    'Price': {'Price info':[]},
    'Information': {'Store info':[], 'Job application':[]}
  },
  'Order': {
    'Order status': {'Tracking':[]},
    'Order changing': {'Product assortment':[], 'Timeslot':[]},
    'B2B': {'Bulk order':[]},
    'Cancel order': {'Cancel':[]}
  },
  'Survey': {'NPS': {'Outbound call':[]}},
  'Internal communication': {'Information': {'Store request':[]}},
  'Spam': {'Spam': {}}
},

/* Auto-classification rules (text) – thứ tự ưu tiên từ trên xuống */
RULES: [
  {id:'r1', name:'Ngộ độc thực phẩm', kw:['ngộ độc','đau bụng','nôn','tiêu chảy','ói'], type:['Complaint','Safety & Security','Food poisoning',''], level:3, group:'Risk', esc:'food', active:true},
  {id:'r2', name:'Khách bị thương', kw:['bị thương','té ngã','trượt ngã','chảy máu','va vào'], type:['Complaint','Safety & Security','Customer injury',''], level:3, group:'Risk', esc:'injury', active:true},
  {id:'r3', name:'Rủi ro truyền thông', kw:['báo chí','đăng báo','phóng viên','viral','kiện','luật sư','lên báo'], type:['Complaint','','',''], level:3, group:'Risk', esc:'media', active:true},
  {id:'r4', name:'Sai giá', kw:['sai giá','giá trên kệ','tính tiền sai','giá khác','tính sai'], type:['Complaint','Price','Wrong price',''], level:2, group:'Normal', active:true},
  {id:'r5', name:'Thái độ nhân viên', kw:['thái độ','thô lỗ','hỗn','quát','khó chịu'], type:['Complaint','Staff attitude','',''], level:2, group:'Normal', active:true},
  {id:'r6', name:'Chất lượng / hết hạn', kw:['hết hạn','hạn sử dụng','mốc','bị hư','ôi','thiu','dị vật','có sâu'], type:['Complaint','Product quality','Fresh food','Expired'], level:2, group:'Priority', active:true},
  {id:'r7', name:'Giao hàng thiếu / trễ', kw:['giao thiếu','thiếu hàng','chưa nhận','giao trễ','giao sai','thiếu 2','thiếu 1'], type:['Complaint','Delivery','Missing item',''], level:2, group:'Normal', active:true},
  {id:'r8', name:'Hóa đơn VAT', kw:['hóa đơn','hoá đơn','vat'], type:['Inquiries','Invoice','VAT invoice',''], level:1, group:'Normal', active:true},
  {id:'r9', name:'Đổi trả', kw:['đổi trả','đổi hàng','trả hàng','đổi size'], type:['Inquiries','Exchange & Return','Return policy',''], level:1, group:'Normal', active:true},
  {id:'r10', name:'Khuyến mãi', kw:['khuyến mãi','voucher','giảm giá','ưu đãi','chương trình'], type:['Inquiries','Promotion','Promotion info',''], level:1, group:'Normal', active:true},
  {id:'r11', name:'Đơn hàng B2B', kw:['số lượng lớn','công ty tôi cần đặt','b2b','báo giá'], type:['Order','B2B','Bulk order',''], level:1, group:'Normal', active:true},
  {id:'r12', name:'Tình trạng đơn', kw:['đơn hàng','mã đơn','đặt hàng','khi nào giao'], type:['Order','Order status','Tracking',''], level:1, group:'Normal', active:true},
  {id:'r13', name:'Tuyển dụng', kw:['tuyển dụng','ứng tuyển','việc làm'], type:['Inquiries','Information','Job application',''], level:1, group:'Normal', active:true}
],

/* Ma trận phân công L3 – SOP Step 10 */
ESC_MATRIX: {
  food:   {label:'Ngộ độc thực phẩm', lead:'Food Safety Director', support:'QA / QC / Commercial Manager'},
  injury: {label:'Khách hàng bị thương', lead:'Security Head', support:'Legal Director'},
  privacy:{label:'Bảo mật dữ liệu', lead:'Legal Director', support:'IT Director'},
  gov:    {label:'Cơ quan nhà nước / pháp lý', lead:'Legal Director', support:'PR (khi cần phát ngôn)'},
  media:  {label:'Truyền thông / PR / viral', lead:'PR Head', support:'Head of Brand & Communication'},
  other:  {label:'Khác', lead:'Do Head of Brand & Comm chỉ định', support:'—'}
},

/* kind: macro = trả lời nhanh (agent chèn tay) · auto = auto-reply theo trigger · email = email template (subject + body)
   trigger: '' = thủ công; created_in / created_off / solved / closed / store_sent / sla (xem TRIGGERS trong features.js) */
TEMPLATES: [
  {id:'t1', kind:'auto', trigger:'created_in', active:true, name:'Xác nhận tiếp nhận', channel:'Chat / Social', cat:'Auto-ack', body:'Dạ, CSKH Central Retail đã tiếp nhận yêu cầu của Quý khách {{ten_khach}} với mã #{{ma_case}}. Chúng tôi sẽ phản hồi trong thời gian sớm nhất. Cảm ơn Quý khách!'},
  {id:'t2', kind:'auto', trigger:'created_off', active:true, name:'Ngoài giờ làm việc', channel:'Chat / Social', cat:'Auto-ack', body:'Dạ, hiện ngoài giờ làm việc (8:00–21:00). Yêu cầu #{{ma_case}} của Quý khách đã được ghi nhận, CSKH sẽ liên hệ lại ngay khi bắt đầu ca làm việc.'},
  {id:'t3', kind:'macro', trigger:'', active:true, name:'Xin lỗi – sai giá', channel:'Tất cả', cat:'Complaint', body:'Dạ, chúng tôi thành thật xin lỗi Quý khách {{ten_khach}} về sự chênh lệch giá tại {{cua_hang}}. Bộ phận cửa hàng đang kiểm tra và sẽ hoàn lại phần chênh lệch cho Quý khách trong hôm nay.'},
  {id:'t4', kind:'macro', trigger:'', active:true, name:'Đã chuyển cửa hàng xác minh', channel:'Tất cả', cat:'Complaint', body:'Dạ, CSKH đã chuyển thông tin tới {{cua_hang}} để xác minh. Chúng tôi sẽ cập nhật kết quả cho Quý khách trước {{han_xu_ly}}.'},
  {id:'t5', kind:'macro', trigger:'', active:true, name:'Hướng dẫn xuất hóa đơn VAT', channel:'Email', cat:'Inquiries', body:'Kính gửi Quý khách {{ten_khach}},\nĐể xuất hóa đơn VAT, Quý khách vui lòng cung cấp: tên công ty, mã số thuế, địa chỉ, email nhận hóa đơn và ảnh chụp hóa đơn mua hàng. Hóa đơn điện tử sẽ được gửi trong 24 giờ làm việc.\nTrân trọng.'},
  {id:'t6', kind:'macro', trigger:'', active:true, name:'Chính sách đổi trả', channel:'Tất cả', cat:'Inquiries', body:'Dạ, Quý khách có thể đổi/trả sản phẩm trong vòng 7 ngày (hàng thực phẩm tươi sống trong 24 giờ) kèm hóa đơn mua hàng tại quầy Dịch vụ khách hàng của cửa hàng.'},
  {id:'t7', kind:'macro', trigger:'', active:true, name:'Kết quả xử lý', channel:'Tất cả', cat:'Resolution', body:'Dạ, về yêu cầu #{{ma_case}}: {{phuong_an}}. Quý khách vui lòng phản hồi nếu chưa hài lòng. Cảm ơn Quý khách đã đồng hành cùng chúng tôi!'},
  {id:'t8', kind:'auto', trigger:'solved', active:true, name:'Khảo sát CSAT', channel:'Chat / Social', cat:'Survey', body:'Yêu cầu #{{ma_case}} đã được giải quyết. Quý khách vui lòng dành 10 giây đánh giá mức độ hài lòng (1–5 sao): https://csat.example/{{ma_case}}'},
  {id:'e1', kind:'email', trigger:'created_in', active:true, name:'Email xác nhận tiếp nhận', channel:'Email', cat:'Auto-ack', subject:'[#{{ma_case}}] CSKH Central Retail đã tiếp nhận yêu cầu của Quý khách', body:'Kính gửi Quý khách {{ten_khach}},\n\nCSKH Central Retail đã tiếp nhận yêu cầu của Quý khách với mã #{{ma_case}}.\nChúng tôi sẽ phản hồi trước {{han_xu_ly}}.\n\nQuý khách vui lòng giữ nguyên tiêu đề email khi phản hồi để chúng tôi cập nhật vào đúng yêu cầu.\n\nTrân trọng,\nBộ phận Chăm sóc khách hàng'},
  {id:'e2', kind:'email', trigger:'solved', active:true, name:'Email thông báo đã giải quyết + khảo sát', channel:'Email', cat:'Resolution', subject:'[#{{ma_case}}] Yêu cầu của Quý khách đã được giải quyết', body:'Kính gửi Quý khách {{ten_khach}},\n\nYêu cầu #{{ma_case}} đã được giải quyết với phương án: {{phuong_an}}.\n\nQuý khách vui lòng dành 10 giây đánh giá mức độ hài lòng: https://csat.example/{{ma_case}}\n\nTrân trọng,\nBộ phận Chăm sóc khách hàng'},
  {id:'e3', kind:'email', trigger:'sla', active:true, name:'Email nhắc SLA (nội bộ)', channel:'Email nội bộ', cat:'SLA', subject:'[SLA {{muc_sla}}] Case #{{ma_case}} – {{ten_khach}} – hạn {{han_xu_ly}}', body:'Chào {{nguoi_xu_ly}},\n\nCase #{{ma_case}} ({{cua_hang}}) đã dùng {{muc_sla}} thời gian SLA.\nHạn xử lý: {{han_xu_ly}}.\n\nVui lòng cập nhật case trên Hyper CRM.'},
  {id:'e4', kind:'email', trigger:'', active:true, name:'Phản hồi chính thức (sau review)', channel:'Email', cat:'Appeal', subject:'[#{{ma_case}}] Phản hồi chính thức về khiếu nại của Quý khách', body:'Kính gửi Quý khách {{ten_khach}},\n\nSau khi xem xét lại khiếu nại #{{ma_case}}, Central Retail xin gửi phản hồi chính thức như sau:\n{{phuong_an}}\n\nMọi thắc mắc Quý khách vui lòng liên hệ Hotline 1900 1880.\n\nTrân trọng,\nSenior Complaint Resolution Team'},
  {id:'e5', kind:'email', trigger:'', active:true, name:'Email hỏi thăm / chăm sóc', channel:'Email', cat:'Chăm sóc', subject:'Central Retail hỏi thăm Quý khách {{ten_khach}}', body:'Kính gửi Quý khách {{ten_khach}},\n\nCảm ơn Quý khách đã tin tưởng mua sắm tại {{cua_hang}}. Chúng tôi muốn hỏi thăm trải nghiệm gần đây của Quý khách…\n\nTrân trọng,\nBộ phận Chăm sóc khách hàng'}
],

/* SLA policy no-code: chạy từ trên xuống, policy đầu tiên khớp điều kiện (theo từng loại SLA) được áp dụng.
   Không khớp policy nào → dùng SLA mặc định theo Level. */
SLA_POLICIES: [
  {id:'p1', name:'L3 – Sự cố nghiêm trọng (kế hoạch ≤ 24h)', active:true, metric:'resolution', match:'all', calendar:'biz',
   conds:[{field:'level', op:'eq', value:'3'}], target:1440,
   reminders:[{pct:25, to:['assignee','head'], emails:'', tpl:'e3'}, {pct:50, to:['assignee','manager','head'], emails:'', tpl:'e3'}, {pct:75, to:['assignee','manager','head','storemgr'], emails:'', tpl:'e3'}, {pct:100, to:['assignee','manager','head','president'], emails:'legal@central.example', tpl:'e3'}],
   breachRisk:true},
  {id:'p2', name:'Khách B2B / VIP – Level 2 rút ngắn 2h', active:false, metric:'resolution', match:'all', calendar:'biz',
   conds:[{field:'level', op:'eq', value:'2'}, {field:'cf:vip', op:'is', value:'true'}], target:120,
   reminders:[{pct:50, to:['assignee','manager'], emails:'', tpl:'e3'}, {pct:100, to:['assignee','manager'], emails:'', tpl:'e3'}], breachRisk:true},
  {id:'p3', name:'L2 – Cửa hàng xác minh 4h', active:true, metric:'resolution', match:'all', calendar:'biz',
   conds:[{field:'level', op:'eq', value:'2'}], target:240,
   reminders:[{pct:25, to:['assignee'], emails:'', tpl:'e3'}, {pct:50, to:['assignee','manager'], emails:'', tpl:'e3'}, {pct:75, to:['assignee','manager','storemgr'], emails:'', tpl:'e3'}, {pct:100, to:['assignee','manager','storemgr'], emails:'', tpl:'e3'}], breachRisk:false},
  {id:'p4', name:'L1 – SSC CS xử lý trực tiếp 1h', active:true, metric:'resolution', match:'all', calendar:'biz',
   conds:[{field:'level', op:'eq', value:'1'}], target:60,
   reminders:[{pct:25, to:['assignee'], emails:'', tpl:'e3'}, {pct:50, to:['assignee','manager'], emails:'', tpl:'e3'}, {pct:75, to:['assignee','manager'], emails:'', tpl:'e3'}, {pct:100, to:['assignee','manager'], emails:'', tpl:'e3'}], breachRisk:false},
  {id:'p5', name:'Chat / Social – phản hồi đầu ≤ 15 phút', active:true, metric:'first_response', match:'all', calendar:'biz',
   conds:[{field:'origin', op:'in', value:['Zalo','Facebook','Messenger','TikTok']}], target:15, reminders:[], breachRisk:false},
  {id:'p6', name:'Email – phản hồi đầu ≤ 4 giờ', active:true, metric:'first_response', match:'all', calendar:'biz',
   conds:[{field:'origin', op:'eq', value:'Email'}], target:240, reminders:[], breachRisk:false}
],

/* Trường thông tin của case. Trường hệ thống: đổi nhãn / ẩn / bắt buộc. Trường tuỳ chỉnh: thêm, sửa, xoá, sắp xếp. */
FIELD_CFG: {
  subject:{label:'Tiêu đề', visible:true, required:true, lock:true},
  store:{label:'Cửa hàng', visible:true, required:true, lock:true},
  channel:{label:'Channel', visible:true, required:false},
  group:{label:'Group case', visible:true, required:false},
  orderNo:{label:'Mã đơn hàng (OMS)', visible:true, required:false},
  item:{label:'Thông tin sản phẩm (khiếu nại chất lượng)', visible:true, required:false, lock:true},
  description:{label:'Mô tả', visible:true, required:false}
},
CUSTOM_FIELDS: [
  {key:'compensation', label:'Hình thức bồi hoàn', type:'select', options:['Hoàn tiền','Voucher','Đổi sản phẩm','Quà xin lỗi','Không bồi hoàn'], required:false, active:true, help:'Bắt buộc chọn trước khi Solved nếu bật "Bắt buộc"'},
  {key:'refund_amount', label:'Số tiền hoàn / bồi hoàn (đ)', type:'number', options:[], required:false, active:true, help:''},
  {key:'vip', label:'Khách VIP / KOL', type:'checkbox', options:[], required:false, active:true, help:'Dùng làm điều kiện SLA policy'},
  {key:'contact_pref', label:'Kênh khách muốn được liên hệ lại', type:'select', options:['Gọi điện','Zalo','Email','SMS'], required:false, active:true, help:''},
  {key:'callback_at', label:'Hẹn gọi lại lúc', type:'date', options:[], required:false, active:true, help:''}
],

KB: [
  {id:'k1', cat:'Chính sách', title:'Chính sách đổi trả hàng hóa', tags:['đổi trả','return'], body:'• Hàng thực phẩm khô, hóa mỹ phẩm, gia dụng: đổi/trả trong 7 ngày, còn nguyên tem, kèm hóa đơn.\n• Thực phẩm tươi sống: trong 24 giờ.\n• Hàng điện máy: theo chính sách bảo hành của hãng.\n• Không áp dụng: hàng khuyến mãi xả kho, hàng đã qua sử dụng.\nScript L1: xác nhận ngày mua → hướng dẫn mang sản phẩm + hóa đơn ra quầy DVKH.'},
  {id:'k2', cat:'Chính sách', title:'Quy trình xuất hóa đơn VAT', tags:['vat','hóa đơn'], body:'1. Thu thập: tên công ty, MST, địa chỉ, email, ảnh hóa đơn.\n2. Kiểm tra hóa đơn trong vòng 30 ngày.\n3. Gửi yêu cầu cho bộ phận Kế toán cửa hàng.\n4. Hóa đơn điện tử gửi trong 24 giờ làm việc.\nĐây là case Level 1 – SSC CS xử lý trực tiếp.'},
  {id:'k3', cat:'Script', title:'Script xử lý khiếu nại sai giá (Level 2)', tags:['sai giá','price'], body:'1. Xin lỗi khách, ghi nhận: sản phẩm, giá trên kệ, giá tính tiền, ảnh kệ/hóa đơn.\n2. Phân loại Level 2 → chuyển Store CS xác minh (SLA 4h).\n3. Nếu đúng sai giá: hoàn chênh lệch + quà xin lỗi theo chính sách.\n4. Store điều chỉnh nhãn giá, báo cáo nguyên nhân.'},
  {id:'k4', cat:'Script', title:'Khiếu nại chất lượng sản phẩm – thông tin bắt buộc', tags:['chất lượng','hết hạn','item code'], body:'Bắt buộc ghi nhận: tên sản phẩm, barcode, ITEM CODE (bắt buộc – SOP Step 3), ngày mua, cửa hàng, ảnh sản phẩm/nhãn HSD.\nNếu khách có biểu hiện sức khỏe → phân loại lại Level 3 ngay.'},
  {id:'k5', cat:'Escalation', title:'Ma trận escalation Level 3', tags:['l3','escalation'], body:'Ngộ độc thực phẩm → Lead: Food Safety Director · Support: QA/QC/Commercial\nKhách bị thương → Security Head · Legal Director\nBảo mật dữ liệu → Legal Director · IT Director\nCơ quan nhà nước → Legal Director · PR\nTruyền thông/viral → PR Head · Head of Brand & Comm\nKế hoạch xử lý ≤ 24h, đóng case ≤ 3–5 ngày. Đóng L3 cần Food Retail President duyệt.'},
  {id:'k6', cat:'Thông tin chung', title:'Giờ hoạt động & kênh liên hệ', tags:['hotline','giờ'], body:'Hotline 1900 1880 (8:00–21:00 hằng ngày)\nEmail: crv.dvkh@ (hộp thư DVKH)\nZalo OA: GO! Việt Nam, Tops Market\nSLA tính theo giờ làm việc 8:00–21:00.'}
],

INTEGRATIONS: [
  {id:'xorcom', name:'Xorcom PBX', desc:'Hotline 1900 1880 · 35 số outbound FPT · IVR CSAT', color:'#16a34a', short:'☎', on:true},
  {id:'zalo', name:'Zalo OA', desc:'OA GO! · OA Tops · ZNS', color:'#0068ff', short:'Z', on:true},
  {id:'fb', name:'Facebook Fanpage', desc:'Post / comment (Graph API)', color:'#1877f2', short:'f', on:true},
  {id:'msg', name:'Messenger', desc:'Chat (Messenger Platform)', color:'#a033ff', short:'M', on:true},
  {id:'tiktok', name:'TikTok Shop', desc:'Chat / đánh giá đơn', color:'#111', short:'♪', on:true},
  {id:'mail', name:'Outlook – crv.dvkh@', desc:'Microsoft Graph Mail', color:'#0f766e', short:'@', on:true},
  {id:'goapp', name:'GO! App / Web', desc:'Form → email parser', color:'#d71920', short:'GO', on:true},
  {id:'oms', name:'OMS (Omni)', desc:'Tra cứu đơn hàng', color:'#7c3aed', short:'OMS', on:true},
  {id:'idm', name:'IDM / E.E', desc:'Hồ sơ khách hàng master', color:'#0891b2', short:'ID', on:true},
  {id:'the1', name:'The1 Portal (Salesforce)', desc:'Loyalty · chuyển case', color:'#00a1e0', short:'T1', on:false},
  {id:'gmb', name:'Google Review', desc:'Business profile reviews (phase 2?)', color:'#f59e0b', short:'G', on:true}
],

/* Kịch bản cho bộ giả lập tin nhắn đến */
SCENARIOS: [
  {label:'Sản phẩm hết hạn', origin:'Zalo', store:'s2', text:'Chào shop, mình vừa mua hộp sữa chua ở GO! Thăng Long sáng nay, về mở ra thì thấy đã hết hạn sử dụng từ 2 ngày trước. Mình gửi hình kèm theo.', att:'sua-chua-hsd.jpg'},
  {label:'Sai giá tại quầy', origin:'Messenger', store:'s3', text:'Giá trên kệ nước giặt ghi 159k mà ra quầy tính tiền 189k, nhân viên bảo do hệ thống. Vậy là sai giá à? Mình mua ở GO! Biên Hòa.'},
  {label:'Ngộ độc thực phẩm', origin:'Hotline', store:'s5', text:'Cả nhà tôi bị đau bụng, nôn ói sau khi ăn hộp sushi mua tối qua ở GO! Đà Nẵng. Tôi cần siêu thị giải thích ngay.'},
  {label:'Xuất hóa đơn VAT', origin:'Email', store:'s7', text:'Kính gửi CSKH, công ty tôi cần xuất hóa đơn VAT cho bill mua hàng ngày hôm qua tại Tops Market An Phú. Thông tin công ty đính kèm.', att:'thong-tin-cong-ty.pdf'},
  {label:'Khách trượt ngã – dọa đăng báo', origin:'Facebook', store:'s1', text:'Siêu thị gì mà để khách trượt ngã chảy máu ở khu hàng tươi sống không ai hỗ trợ. Tôi sẽ đăng báo cho mọi người biết!'},
  {label:'Giao thiếu hàng', origin:'GO! App', store:'s10', text:'Đơn hàng giao thiếu 2 sản phẩm: 1 túi táo và 1 chai dầu ăn. Mong được hoàn tiền sớm.'},
  {label:'Thái độ nhân viên', origin:'TikTok', store:'s8', text:'Nhân viên bảo vệ ở mini go! Bến Tre nói chuyện rất thô lỗ khi mình gửi xe.'},
  {label:'Hỏi khuyến mãi', origin:'Zalo', oa:'Tops', store:'s6', text:'Cuối tuần này Tops có chương trình khuyến mãi trái cây nhập khẩu không ạ?'},
  {label:'Review 2 sao', origin:'Google Review', store:'s9', text:'★★☆☆☆ Quầy thu ngân đông, chỉ mở 2 quầy, chờ gần 20 phút.'}
],

/* Seed cases. ago = phút làm việc trước "bây giờ" (case đang mở) hoặc days = số ngày trước (case lịch sử). */
SEEDS: [
  {cust:'c1', origin:'Zalo', store:'s1', ch:'Offline', type:['Complaint','Product quality','Fresh food','Expired'], level:2, group:'Priority', status:'Pending', ago:150, agent:'u1',
   subject:'Sữa chua hết hạn khi mua tại GO! Hà Đông', item:{name:'Sữa chua Vinamilk có đường 100g', barcode:'8934673000123', code:'102938'}, order:'OMS-24581301',
   msgs:[['in','Mình mua lốc sữa chua ở GO! Hà Đông hôm qua, về mở ra thấy hạn sử dụng đã qua 3 ngày. Con mình ăn 1 hộp rồi, hiện chưa thấy gì nhưng mình rất lo.','sua-chua-hsd.jpg'],
         ['out','Dạ CSKH thành thật xin lỗi chị Mai. Chị cho em xin mã đơn và ảnh nhãn hạn sử dụng để em chuyển cửa hàng kiểm tra ngay ạ. Bé hiện có biểu hiện gì bất thường không chị?'],
         ['in','Mã đơn OMS-24581301. Bé vẫn bình thường.']],
   storeTask:{status:'Acknowledged', note:'Kiểm tra lô sữa chua trên kệ và hoàn tiền cho khách', nextUpd:45}},
  {cust:'c2', origin:'Hotline', store:'s3', ch:'Offline', type:['Complaint','Price','Wrong price',''], level:2, group:'Normal', status:'Open', ago:205, agent:'u2',
   subject:'Sai giá dầu ăn Simply 2L tại GO! Biên Hòa', order:'OMS-24585566', csatIVR:null,
   msgs:[['in','[Cuộc gọi 4:12] Khách phản ánh dầu ăn Simply 2L trên kệ giá 119.000đ nhưng tính tiền 145.000đ, mua 2 chai.'],
         ['note','Đã chuyển Store CS GO! Biên Hòa qua CRM, chờ kết quả.']],
   storeTask:{status:'Responded', note:'Kiểm tra nhãn giá dầu ăn Simply 2L', cause:'Nhãn giá khuyến mãi tuần trước chưa được gỡ khỏi kệ.', action:'Đã gỡ nhãn, kiểm tra lại toàn bộ ngành hàng dầu ăn.', proposal:'Hoàn chênh lệch 52.000đ + voucher 50.000đ xin lỗi.'}},
  {cust:'c8', origin:'Facebook', store:'s6', ch:'Offline', type:['Complaint','Staff attitude','Cashier',''], level:2, group:'Normal', status:'Pending', ago:300, agent:'u3',
   subject:'Thu ngân Tops Thảo Điền thái độ không tốt',
   msgs:[['in','Nhân viên thu ngân quầy số 3 Tops Thảo Điền tối qua thái độ rất khó chịu, quát khách khi tôi hỏi lại tiền thừa. Mong siêu thị xem lại.']],
   storeTask:{status:'Sent', note:'Xác minh camera quầy 3 khoảng 19:30 tối qua'}},
  {cust:'c13', origin:'Email', store:'s7', ch:'Offline', type:['Inquiries','Invoice','VAT invoice',''], level:1, group:'Normal', status:'Open', ago:22, agent:'u1',
   subject:'Yêu cầu xuất hóa đơn VAT',
   msgs:[['in','Kính gửi CSKH,\nTôi cần xuất hóa đơn VAT cho hóa đơn mua hàng ngày 12/12 tại Tops Market An Phú, tổng 2.350.000đ. Thông tin công ty đính kèm.\nTrân trọng.','hoa-don-1212.pdf']]},
  {cust:'c5', origin:'Messenger', store:'s2', ch:'Offline', type:['Inquiries','Promotion','Promotion info',''], level:1, group:'Normal', status:'New', ago:6, agent:null,
   subject:'Hỏi chương trình khuyến mãi cuối năm',
   msgs:[['in','Shop ơi GO! Thăng Long có chương trình giảm giá đồ Tết chưa ạ?']]},
  {cust:'c3', origin:'GO! App', store:'s10', ch:'Online', type:['Complaint','Delivery','Missing item',''], level:2, group:'Normal', status:'Open', ago:95, agent:'u5',
   subject:'Đơn online giao thiếu 2 sản phẩm', order:'OMS-24590112',
   msgs:[['in','You received a message through GO! app\nHọ tên: Lê Thị Thu Trang\nNội dung: Đơn OMS-24590112 giao thiếu táo Gala 1kg và dầu ăn Neptune 1L. Đề nghị hoàn tiền.']]},
  {cust:'c11', origin:'Zalo', oa:'Tops', store:'s9', ch:'Offline', type:['Inquiries','Exchange & Return','Return policy',''], level:1, group:'Normal', status:'Solved', ago:80, solvedAfter:35, agent:'u2',
   subject:'Hỏi đổi nồi cơm điện bị lỗi',
   msgs:[['in','Mình mua nồi cơm điện tuần trước, nay bị lỗi không nấu được, đổi được không ạ?'],['out','Dạ chị mang sản phẩm kèm hóa đơn ra quầy DVKH để được đổi mới trong 7 ngày ạ.'],['in','Ok cảm ơn shop.']],
   csatSent:true},
  {cust:'c6', origin:'Hotline', store:'s4', ch:'Offline', type:['Complaint','Safety & Security','Food poisoning',''], level:3, group:'Risk', status:'Open', ago:320, agent:'u1',
   subject:'Nghi ngộ độc sau khi ăn gà rán – GO! Cần Thơ', order:'OMS-24577120',
   msgs:[['in','[Cuộc gọi 7:45] Khách cho biết 3 người trong gia đình đau bụng, tiêu chảy sau khi ăn gà rán và sushi mua tại GO! Cần Thơ chiều qua. Một người đã đi khám, có giấy khám bệnh.'],
         ['note','Đã escalate L3 ngay theo SOP. Đã xin ảnh hóa đơn + giấy khám.']],
   esc:{type:'food', confirmed:true}, csatIVR:2},
  {cust:'c7', origin:'Facebook', store:'s5', ch:'Offline', type:['Complaint','Store facility','Hygiene',''], level:3, group:'Risk', status:'Open', ago:40, agent:'u3',
   subject:'Khách đăng clip chuột ở khu bánh mì, dọa đăng báo',
   msgs:[['in','Tôi vừa quay được clip chuột chạy ở khu bánh mì GO! Đà Nẵng. Nếu siêu thị không giải thích tôi sẽ gửi báo chí!','clip-khu-banh-mi.mp4']],
   esc:{type:'media', confirmed:false}},
  {cust:'c4', origin:'Email', store:'s7', ch:'Online', type:['Order','B2B','Bulk order',''], level:1, group:'Normal', status:'Pending', ago:120, agent:'u5',
   subject:'Đặt hàng B2B nước suối 40 thùng', order:'OMS-24590455',
   msgs:[['in','Công ty tôi cần đặt 40 thùng nước suối và 20 hộp cà phê, giao sáng mai 7h tại văn phòng Quận 2.'],['out','Dạ CSKH đã tạo đơn OMS-24590455, nhờ anh/chị xác nhận địa chỉ xuất hóa đơn ạ.']]},
  {cust:'c12', origin:'Hotline', store:'s2', ch:'Offline', type:['Complaint','Product quality','FMCG','Quality'], level:2, group:'Priority', status:'Open', ago:30, agent:'u2',
   subject:'Bánh quy có mùi lạ – GO! Thăng Long', item:{name:'Bánh quy bơ Danisa 454g', barcode:'5701125000123', code:''},
   msgs:[['in','[Cuộc gọi 3:20] Khách phản ánh hộp bánh quy bơ mua ở GO! Thăng Long có mùi lạ, muốn đổi.']]},
  {cust:'c12', origin:'Zalo', store:'s2', ch:'Offline', type:['Complaint','Product quality','FMCG','Quality'], level:2, group:'Normal', status:'New', ago:8, agent:'u4',
   subject:'Bánh quy bơ bị mùi lạ',
   msgs:[['in','Em là khách vừa gọi hotline về hộp bánh quy bơ mùi lạ, em gửi hình qua Zalo nhé.','banh-quy.jpg']]},
  {cust:'c9', origin:'TikTok', store:'s8', ch:'Online', type:['Order','Order status','Tracking',''], level:1, group:'Normal', status:'Solved', ago:200, solvedAfter:25, agent:'u3',
   subject:'Hỏi tình trạng đơn TikTok Shop',
   msgs:[['in','Đơn TikTok của em đặt hôm qua khi nào giao vậy shop?'],['out','Dạ đơn đang được giao, dự kiến trước 17h hôm nay ạ.']], csat:5},
  {cust:'c10', origin:'Email', store:'s2', ch:'Online', type:['Complaint','Delivery','Late delivery',''], level:2, group:'Normal', status:'Solved', ago:360, solvedAfter:200, agent:'u5',
   subject:'Đơn B2B giao trễ 2 tiếng', order:'OMS-24570010',
   msgs:[['in','Đơn thịt bò cho nhà hàng giao trễ 2 tiếng ảnh hưởng ca trưa.'],['out','Dạ CSKH xin lỗi, cửa hàng đã xác nhận do xe hỏng, xin gửi voucher 500.000đ cho lần đặt sau.'],['in','Được, cảm ơn.']],
   storeTask:{status:'Responded', note:'Xác minh lý do giao trễ', cause:'Xe giao hàng hỏng giữa đường', action:'Bổ sung xe dự phòng cho khung giờ sáng', proposal:'Voucher 500.000đ'},
   csat:4, closureReq:true},
  {cust:'c14', origin:'Google Review', store:'s3', ch:'Offline', type:['Complaint','Store facility','Parking',''], level:1, group:'Normal', status:'Open', ago:50, agent:'u5',
   subject:'Review 2★: bãi xe quá tải',
   msgs:[['in','★★☆☆☆ Bãi giữ xe GO! Biên Hòa cuối tuần quá tải, phải chờ 15 phút mới gửi được xe.']]},
  /* ---- historical (closed) ---- */
  {cust:'c1', origin:'Hotline', store:'s1', ch:'Offline', type:['Inquiries','Information','Store info',''], level:1, group:'Normal', status:'Closed', days:6, solvedAfter:12, agent:'u1', subject:'Hỏi giờ mở cửa dịp lễ', msgs:[['in','Hỏi giờ mở cửa GO! Hà Đông dịp lễ.']], csat:5},
  {cust:'c2', origin:'Zalo', store:'s3', ch:'Offline', type:['Complaint','Price','Wrong price',''], level:2, group:'Normal', status:'Closed', days:5, solvedAfter:180, agent:'u2', subject:'Sai giá nước ngọt', msgs:[['in','Nước ngọt trên kệ 9.500đ, tính 11.000đ.']], csat:4},
  {cust:'c3', origin:'Email', store:'s6', ch:'Offline', type:['Complaint','Product quality','Fresh food','Quality'], level:2, group:'Priority', status:'Closed', days:5, solvedAfter:310, agent:'u3', subject:'Nho bị dập', msgs:[['in','Nho mua về bị dập nhiều.']], csat:3},
  {cust:'c5', origin:'Messenger', store:'s2', ch:'Offline', type:['Inquiries','Promotion','Promotion info',''], level:1, group:'Normal', status:'Closed', days:4, solvedAfter:20, agent:'u5', subject:'Hỏi voucher sinh nhật', msgs:[['in','Voucher sinh nhật dùng thế nào?']], csat:5},
  {cust:'c6', origin:'Facebook', store:'s4', ch:'Offline', type:['Complaint','Staff attitude','Security',''], level:2, group:'Normal', status:'Closed', days:4, solvedAfter:230, agent:'u1', subject:'Bảo vệ không hỗ trợ', msgs:[['in','Bảo vệ không hỗ trợ khách lớn tuổi.']], csat:4},
  {cust:'c8', origin:'Zalo', store:'s6', ch:'Offline', type:['Inquiries','Exchange & Return','Return policy',''], level:1, group:'Normal', status:'Closed', days:3, solvedAfter:40, agent:'u2', subject:'Đổi áo khác size', msgs:[['in','Đổi áo khác size được không?']], csat:5},
  {cust:'c9', origin:'Hotline', store:'s8', ch:'Offline', type:['Complaint','Payment','Refund',''], level:2, group:'Normal', status:'Closed', days:3, solvedAfter:260, agent:'u3', subject:'Chưa nhận hoàn tiền', msgs:[['in','Đã trả hàng 5 ngày chưa nhận hoàn tiền.']], csat:2},
  {cust:'c10', origin:'Email', store:'s2', ch:'Online', type:['Order','B2B','Bulk order',''], level:1, group:'Normal', status:'Closed', days:2, solvedAfter:50, agent:'u5', subject:'Báo giá rau củ tuần', msgs:[['in','Gửi báo giá rau củ tuần này.']], csat:5},
  {cust:'c11', origin:'TikTok', store:'s9', ch:'Online', type:['Order','Order status','Tracking',''], level:1, group:'Normal', status:'Closed', days:2, solvedAfter:15, agent:'u1', subject:'Hỏi đơn TikTok', msgs:[['in','Đơn khi nào giao?']], csat:4},
  {cust:'c13', origin:'GO! App', store:'s10', ch:'Online', type:['Complaint','Delivery','Wrong item',''], level:2, group:'Normal', status:'Closed', days:1, solvedAfter:200, agent:'u2', subject:'Giao sai loại tã', msgs:[['in','Giao tã size M thay vì L.']], csat:4},
  {cust:'c14', origin:'Messenger', store:'s3', ch:'Offline', type:['Spam','Spam','',''], level:1, group:'Normal', status:'Closed', days:1, solvedAfter:2, agent:'u5', subject:'Spam quảng cáo', msgs:[['in','Nhận làm SEO giá rẻ...']]},
  {cust:'c7', origin:'Outbound', store:'s5', ch:'Others', type:['Survey','NPS','Outbound call',''], level:1, group:'Normal', status:'Closed', days:1, solvedAfter:8, agent:'u3', subject:'Khảo sát NPS sau mua hàng', msgs:[['out','[Gọi ra 2:05] Khảo sát NPS: khách chấm 9/10.']], csat:5},
  {cust:'c12', origin:'Zalo', store:'s1', ch:'Offline', type:['Complaint','Product assortment','Unavailable product',''], level:1, group:'Normal', status:'Closed', days:0.4, solvedAfter:30, agent:'u1', subject:'Hết hàng sữa bột', msgs:[['in','Sữa bột Similac hết hàng 1 tuần nay.']], csat:3}
]
};

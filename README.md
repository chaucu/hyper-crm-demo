# Hyper CRM – Demo

Bản demo CRM chăm sóc khách hàng đa kênh (Hotline, Zalo, Facebook, Messenger, TikTok, Email, GO! App, Google Review).
Viết bằng HTML/CSS/JavaScript thuần, không cần build, không cần backend.

**Chạy:** mở `index.html` bằng Chrome/Edge, hoặc truy cập link GitHub Pages của repo.

Tính năng chính:
- Inbox đa kênh, tự tạo case từ tin nhắn / cuộc gọi, tự phân loại, tự phân công, auto-reply
- Quản lý case: trạng thái, Type Level 1–4, cảnh báo trùng, gộp case, file đính kèm, activity log
- Quy trình L1 / L2 (chuyển cửa hàng xác minh) / L3 (escalation & response team)
- SLA theo giờ làm việc, nhắc nhở 25/50/75/100%
- CSAT, yêu cầu & phê duyệt đóng case theo thẩm quyền, appeal
- Customer 360, báo cáo, xuất Excel, Knowledge Base, Template, cấu hình no-code

Cập nhật v2:
- Chi tiết case tách 2 tab: **Trao đổi với khách hàng** (tin nhắn, email, cuộc gọi, ghi chú nội bộ) và **Audit history** (sự kiện hệ thống, lọc theo loại, người thực hiện, xuất CSV)
- Upload ảnh / video / ghi âm / tài liệu trong case (đính kèm khi trả lời, kéo thả, tab Đính kèm có xem trước)
- Phân công lại case (từng case hoặc hàng loạt) kèm lý do và ghi chú bàn giao
- Gộp case từ màn hình case: tìm case cần gộp, chọn case chính, lấy Level cao nhất
- Template: tạo / sửa / xoá / nhân bản Macro, Auto-reply theo trigger, Email template (tiêu đề + nội dung, xem trước)
- Gọi & gửi email cho khách ngay trên màn hình Khách hàng 360; lịch sử liên hệ gộp tin đến, cuộc gọi, email
- SLA rule no-code: điều kiện (Level, kênh, loại case, cửa hàng, B2B, trường tuỳ chỉnh…), loại SLA (giải quyết / phản hồi đầu), thời gian, lịch, mốc nhắc + người nhận email + email template
- Trường thông tin: thêm / sửa / xoá / sắp xếp trường tuỳ chỉnh, đổi nhãn / ẩn / bắt buộc trường hệ thống – không cần code
- Đổi vai trò (Agent, CS-CX Manager, Admin, Store CS, Store Manager, Head of Brand & Comm, President) ở góc trên bên phải
- Nút ⚡ Giả lập: tạo tin nhắn / cuộc gọi đến và tua thời gian

> Toàn bộ dữ liệu là giả lập, lưu trong trình duyệt (localStorage). Các tích hợp (Xorcom, Zalo, OMS…) chỉ được mô phỏng.

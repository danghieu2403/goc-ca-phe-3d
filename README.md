# Góc Cà Phê 3D Online

Ứng dụng web không gian quán cà phê **3D Low-poly phong cách Xanh Rêu Specialty Coffee** chạy trực tiếp trên trình duyệt (laptop & điện thoại) — chỉ cần gửi đường link `/room/<mã-phòng>` là bạn bè bước vào quán, hóa thân thành nhân vật chibi, order cà phê cùng Barista, chọn bàn ngồi, nghe Lofi / Spotify / YouTube và trò chuyện cùng nhau.

## Tính năng nổi bật

- **Vào quán bằng Link (`/room/:roomId`):** Không cần tải app hay đăng ký tài khoản; nút **Mời bạn** sao chép ngay link phòng.
- **Không gian 3D Low-poly Xanh Rêu & Phong cảnh ngoài trời:**
  - Quầy bar pha chế specialty (máy xay cà phê, máy pha Espresso 2 group, trạm Pour-Over V60, máy đĩa vinyl Lofi) kèm nhân vật **Barista tương tác** vẫy tay chào và phục vụ order đồ uống.
  - Camera **xoay tự do 360°** ngang tầm mắt + nút chuyển nhanh sang **Nhập vai góc nhìn thứ nhất (`V`)**.
  - Khung cảnh phố nhỏ, vạch sang đường, đèn đường cổ điển, nhà phố sáng đèn, dãy núi xa và **Mặt trời Hoàng hôn** rực rỡ.
- **Tương tác nhập vai thực tế:**
  - Vào quán tay không → lại quầy Bar gặp Barista order 4 loại đồ uống (*Cà phê sữa đá, Matcha Latte, Cold Brew, Trà đào*).
  - Khi ngồi vào bàn, ly nước tự động đặt ngay ngắn trên mặt bàn.
  - 4 hoạt động tại bàn đồng bộ 3D: **Thư giãn**, **Dùng máy tính** (laptop trên bàn), **Đọc sách** (sách mở phẳng trên bàn), **Viết bài** (sổ tay + tay phải cầm bút viết).
- **Chat bong bóng thoại 3D + Gọi thoại không gian (Spatial Voice):**
  - Chat chữ nổi trên đầu nhân vật (`Enter`) + khung lịch sử.
  - Gọi thoại 3D WebRTC + Web Audio HRTF (`M`) — đứng gần nghe rõ, sang bàn xa tiếng nhỏ dần.
- **Nhạc Lofi, Spotify, YouTube & Thời tiết đồng bộ cả phòng:**
  - Đổi bầu trời **Nắng sáng / Hoàng hôn / Mưa chill** (kèm hạt mưa & tiếng mưa dịu êm).
  - 3 đĩa nhạc Lofi tổng hợp sẵn + dán link **Spotify** (bài hát/playlist/album) hoặc **YouTube** (đồng bộ theo giây + chỉnh âm lượng trong Mixer).

---

## Chạy trên máy cá nhân

```bash
npm install
npm run dev
```

- Web Client: `http://localhost:5173`
- Realtime Server: `http://localhost:3001` (Vite tự proxy `/socket.io` và `/api`)

## Build & Chạy Production (1 server duy nhất)

```bash
npm run build
npm start
```

Server Express ở cổng `3001` (hoặc biến môi trường `PORT`) sẽ tự động phục vụ cả giao diện 3D lẫn WebSocket Realtime.

---

## Deploy 24/7 Miễn Phí từ GitHub lên Render.com

Dự án đã có sẵn file `render.yaml` (chọn sẵn khu vực **Singapore** cho độ trễ thấp từ Việt Nam) và `Dockerfile`:

1. Tạo một repository mới (trống) trên [github.com/new](https://github.com/new), ví dụ `goc-ca-phe-3d`.
2. Đẩy mã nguồn từ thư mục dự án lên GitHub:
   ```bash
   git remote add origin https://github.com/<ten-github-cua-ban>/goc-ca-phe-3d.git
   git branch -M main
   git push -u origin main
   ```
3. Đăng nhập [render.com](https://render.com) bằng tài khoản GitHub → bấm **New +** → chọn **Blueprint** → chọn repo `goc-ca-phe-3d` → bấm **Apply**.
4. Chờ ~2–3 phút để Render build xong là bạn sẽ nhận được đường link **HTTPS vĩnh viễn** (VD: `https://goc-ca-phe-3d.onrender.com`), dùng được trọn vẹn cả **Micro gọi thoại 3D Spatial Voice** trên điện thoại lẫn laptop!

> **Lưu ý về gói Free của Render:** Nếu không có ai vào quán quá 15 phút, Render Free sẽ tạm ngủ và tự đánh thức trong ~30–50 giây khi có người đầu tiên mở link. Nếu muốn không bị ngủ giữa chừng, bạn có thể dùng dịch vụ ping miễn phí (như [UptimeRobot](https://uptimerobot.com) gọi định kỳ mỗi 10 phút vào `/api/health`) hoặc nâng lên gói trả phí/Railway.

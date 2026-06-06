# ChatTogether 💬

[![Node.js Version](https://img.shields.io/badge/node-%3E%3D%2018.0.0-blue.svg)](https://nodejs.org)
[![React Version](https://img.shields.io/badge/react-%5E19.0.0-blue.svg)](https://react.dev)
[![Socket.io](https://img.shields.io/badge/socket.io-v4.8-orange.svg)](https://socket.io)
[![Database](https://img.shields.io/badge/database-MongoDB-green.svg)](https://www.mongodb.com)

**ChatTogether** là một ứng dụng trò chuyện thời gian thực (real-time chat) hiện đại được lấy cảm hứng từ các nền tảng như Zalo và Messenger. Dự án được xây dựng dựa trên kiến trúc **MERN Stack** (MongoDB, Express, React, Node.js) và kết hợp với **WebSockets (Socket.io)** để đảm bảo đường truyền dữ liệu hai chiều nhanh, ổn định và có độ trễ cực thấp.

Repository này bao gồm cả mã nguồn **Backend (REST APIs & Real-time Server với Node.js)** và **Frontend (ReactJS với Vite)**.

---

## 🚀 Tính Năng Nổi Bật

### ⚡ Nhắn Tin & Tương Tác Thời Gian Thực (Real-Time)
*   **Nhắn tin tức thời:** Gửi và nhận tin nhắn cá nhân (1-1) và tin nhắn nhóm (Group Chat) ngay lập tức thông qua kết nối WebSocket ổn định.
*   **Thu hồi tin nhắn (Message Revocation):** Cho phép người dùng thu hồi tin nhắn đã gửi. Giao diện của cả 2 phía sẽ tự động chuyển thành dòng chữ in nghiêng màu xám *"Tin nhắn đã bị thu hồi"* thời gian thực và ẩn nội dung gốc.
*   **Trạng thái hoạt động (Presence System):** Tự động cập nhật trạng thái Online/Offline của người dùng thông qua sự kiện kết nối/ngắt kết nối Socket và lưu vết mốc thời gian hoạt động cuối cùng (`lastActive`).
*   **Chỉ báo đang gõ chữ (Typing Indicator):** Hiển thị động thông báo dạng `... đang nhập` kèm tên người dùng tương ứng trong phòng chat.
*   **Gửi Sticker & Ảnh:** Hỗ trợ gửi nhanh các sticker mẫu và hình ảnh trực quan qua Socket.io.

### 👥 Quản Lý Bạn Bè & Nhóm Chat nâng cao
*   **Tìm kiếm thông minh:** Tìm kiếm người dùng chính xác bằng số điện thoại đăng ký (`phoneNumber` độc nhất).
*   **Quy trình kết bạn hoàn chỉnh:** Gửi yêu cầu kết bạn, Chấp nhận/Từ chối và danh sách yêu cầu đang chờ (Pending).
*   **Thu hồi lời mời đã gửi (Sent Requests):** Người dùng có thể thu hồi lời mời kết bạn đã gửi, đồng thời badge chấm đỏ thông báo bên phía người nhận sẽ tự động giảm đi thời gian thực.
*   **Kiểm tra trạng thái mối quan hệ:** Tự động trả về trạng thái quan hệ giữa 2 user (`friends`, `pending_received`, `pending_sent`, `none`) để hiển thị động các nút chức năng phù hợp (Nhắn tin, Kết bạn, Thu hồi).
*   **Chat Nhóm:** Tạo cuộc hội thoại đa thành viên, quản lý quyền Trưởng nhóm (Admin) và hiển thị danh sách nhóm đã tham gia.

### 🛠️ Tối Ưu Hóa Trải Nghiệm Người Dùng (UX)
*   **Xóa cuộc trò chuyện một phía (Soft Delete):** Cho phép người dùng xóa lịch sử chat phía mình mà không ảnh hưởng đến dữ liệu tin nhắn của đối phương nhờ cơ chế mảng `deletedBy` trong MongoDB.
*   **Bộ lọc danh sách tức thì:** Tìm kiếm nhanh bạn bè và nhóm trực tiếp trên giao diện Client-side để phản hồi ngay lập tức mà không cần gọi API liên tục tới Server.
*   **Tìm kiếm tin nhắn trong khung chat:**
    *   Tìm kiếm từ khóa dạng so khớp một phần (partial match) không phân biệt chữ hoa/thường trực tiếp trên mảng tin nhắn hiện tại.
    *   Highlight (tô sáng) từ khóa trùng khớp trong các bong bóng chat.
    *   Hiển thị tổng số kết quả tìm thấy (ví dụ: 1/5) cùng 2 nút Mũi tên Lên/Xuống để điều hướng.
    *   Tự động cuộn màn hình mượt mà đến vị trí tin nhắn đang chọn bằng `useRef` và `scrollIntoView`.
*   **Định dạng thời gian thân thiện:** Tự động chuyển đổi mốc thời gian thành dạng tương đối (ví dụ: "5 phút trước", "Hôm qua", "2 giờ trước") bằng thư viện `date-fns`.

---

## 🛠️ Công Nghệ Sử Dụng

### Backend
*   **Runtime:** Node.js (v18+)
*   **Framework:** Express.js (RESTful APIs & Middlewares)
*   **Real-time Engine:** Socket.io (WebSockets)
*   **Database ODM:** Mongoose (MongoDB)
*   **Security:** JSON Web Token (JWT) cho Stateless Auth, mã hóa mật khẩu bằng Bcrypt
*   **Validation & Utilities:** Joi, Multer (Xử lý upload ảnh đại diện)

### Frontend
*   **Framework:** React 19 (Vite)
*   **Ngôn ngữ:** TypeScript / JavaScript
*   **Quản lý State:** Zustand (Quản lý State toàn cục gọn nhẹ, tối ưu hiệu năng)
*   **Styling:** Tailwind CSS / Vanilla CSS
*   **Form Validation:** React Hook Form + Zod (Ràng buộc dữ liệu biểu mẫu chặt chẽ)
*   **API Client:** Axios (Với bộ cấu hình Interceptors trung tâm)

---

## 📂 Cấu Trúc Thư Mục Dự Án

```text
ChatTogether/
├── backend/
│   ├── src/
│   │   ├── config/          # Cấu hình kết nối DB & biến môi trường
│   │   ├── controllers/     # Xử lý logic nghiệp vụ API
│   │   ├── middlewares/     # Middleware xác thực JWT & phân quyền
│   │   ├── models/          # Schemas Mongoose (User, Message, Conversation, FriendRequest)
│   │   ├── routes/          # Định nghĩa các routes RESTful API
│   │   ├── socket/          # Xử lý kết nối và sự kiện Socket.io (index.js)
│   │   └── index.js         # Khởi chạy Express Server & liên kết Socket.io
│   ├── package.json
│   └── .env.example
│
├── frontend/
│   ├── src/
│   │   ├── components/      # Các UI components tái sử dụng (MessageBubble, Sidebar, ChatWindow)
│   │   ├── hooks/           # Các Custom Hooks trong React
│   │   ├── store/           # Quản lý State toàn cục bằng Zustand
│   │   ├── App.jsx / App.tsx
│   │   └── main.jsx / main.tsx
│   ├── package.json
│   └── vite.config.js
```

---

## ⚙️ Hướng Dẫn Cài Đặt & Chạy Thử

### Yêu Cầu Hệ Thống
Hãy đảm bảo máy tính của bạn đã được cài đặt:
*   [Node.js](https://nodejs.org/) (v18.0.0 trở lên)
*   [MongoDB](https://www.mongodb.com/) (Chạy local hoặc sử dụng MongoDB Atlas)

---

### Bước 1: Cài đặt & Chạy Backend
1. Di chuyển vào thư mục backend:
   ```bash
   cd backend
   ```
2. Cài đặt các package cần thiết:
   ```bash
   npm install
   ```
3. Tạo file `.env` ở thư mục gốc của `backend/` dựa trên nội dung sau:
   ```env
   PORT=5000
   MONGO_URI=your_mongodb_connection_string
   JWT_SECRET=your_jwt_secret_key
   ```
4. Khởi chạy Server Backend ở chế độ phát triển:
   ```bash
   npm run dev # hoặc npm start
   ```

---

### Bước 2: Cài đặt & Chạy Frontend
1. Di chuyển vào thư mục frontend:
   ```bash
   cd ../frontend
   ```
2. Cài đặt các package cần thiết:
   ```bash
   npm install
   ```
3. Khởi chạy Server Frontend trên môi trường local:
   ```bash
   npm run dev
   ```
4. Mở trình duyệt và truy cập: `http://localhost:5173`.

---

## 🛡️ Thiết Kế Database (Cơ Sở Dữ Liệu)

Hệ thống được thiết kế với 4 Model chính có liên kết chặt chẽ với nhau:

*   **User Schema:** Lưu giữ thông tin người dùng, số điện thoại (`phoneNumber` duy nhất), mật khẩu mã hóa, ảnh đại diện, trạng thái hoạt động trực tuyến và thời gian online cuối cùng.
*   **Message Schema:** Lưu nội dung tin nhắn, ID cuộc hội thoại, ID người gửi, tệp đính kèm, trạng thái thu hồi (`isRevoked`), và mảng chứa danh sách ID người dùng đã đọc tin nhắn đó (`readBy`).
*   **Conversation Schema:** Quản lý thông tin cuộc trò chuyện cá nhân hoặc nhóm, danh sách admin nhóm, thành viên, và danh sách các user đã xóa cuộc trò chuyện này phía họ (`deletedBy`).
*   **FriendRequest Schema:** Lưu thông tin yêu cầu kết bạn gồm ID người gửi, ID người nhận và trạng thái phê duyệt (`pending`/`accepted`/`rejected`).

---

## 🔮 Định Hướng Nâng Cấp Trong Tương Lai
Kế hoạch tối ưu hóa hiệu năng hệ thống khi số lượng người dùng tăng cao:
*   [ ] **Redis Cache:** Lưu trữ tạm thời trạng thái trực tuyến của người dùng để giảm tần suất truy vấn MongoDB.
*   [ ] **Redis Pub/Sub (Socket.io Adapter):** Đồng bộ hóa kết nối Socket giữa nhiều Server chạy song song khi thực hiện scale-out hệ thống.
*   [ ] **Docker hóa:** Đóng gói toàn bộ mã nguồn Backend, Frontend và Database vào các Docker Containers để triển khai nhanh chóng.
*   [ ] **CI/CD Pipeline:** Tự động hóa kiểm thử mã nguồn với Jest/Supertest và tự động deploy ứng dụng thông qua GitHub Actions.

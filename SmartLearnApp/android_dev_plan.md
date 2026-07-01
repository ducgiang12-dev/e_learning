# SMARTLEARN ANDROID ROADMAP (KOTLIN + COMPOSE)

Tài liệu này cung cấp lộ trình chi tiết từng bước (Step-by-Step) để xây dựng ứng dụng Android đồng bộ hoàn toàn với Web SmartLearn.

## 1. Design System & Synchronization (Đồng bộ Giao diện)

Để App nhìn "xịn" và giống Web (Premium Modern), bạn cần cấu hình Theme ngay từ đầu.

### **Màu Sắc (Colors)**
Dựa trên `tailwind.config.mjs`, App cần dùng bộ màu sau trong `Color.kt`:

*   **Primary Blue**: `#1890ff` (Màu chủ đạo)
*   **Primary Teal**: `#00bcd4` (Màu phụ, dùng cho gradient)
*   **Gradient**: `Brush.linearGradient(colors = listOf(Color(0xFF1890FF), Color(0xFF00BCD4)))`
    *   *Sử dụng*: Nút bấm (Button), Header, Thanh loading.
*   **Background**: `#F9FAFB` (Gray-50 - Nền màn hình)
*   **Surface**: `#FFFFFF` (White - Nền thẻ Card)
*   **Text**: `#111827` (Gray-900 - Chữ chính), `#6B7280` (Gray-500 - Chữ mờ)

### **Typography (Font chữ)**
*   Dùng **Inter** hoặc **Roboto** (Google Fonts) để giống Web.

---

## 2. Tech Stack Recommend (Công nghệ)
*   **Language**: Kotlin 100%.
*   **UI**: Jetpack Compose (Material 3).
*   **Navigation**: Jetpack Navigation Compose.
*   **API Client**: Retrofit + OkHttp + Gson.
*   **Dependency Injection**: Hilt (Chuẩn Google).
*   **Image Loading**: Coil.
*   **Video**: Media3 Exoplayer (Để play video MP4) hoặc YouTube Android Player SDK.

---

## 3. Lộ Trình Phát Triển Chi Tiết (5 Pha)

### **PHA 1: KHỞI TẠO & XÁC THỰC (SETUP & AUTH)**
*Mục tiêu: Đăng nhập được, lưu Token và vào màn hình chính.*

#### **Bước 1.1: Base Project Structure**
*   Tạo các package: `data` (API, Model), `domain` (UseCase), `presentation` (Screen, ViewModel), `di` (Module).
*   Setup Retrofit Client với `Interceptor` để tự động thêm `Bearer Token` vào Header nếu đã đăng nhập.

#### **Bước 1.2: Splash Screen**
*   **UI**: Logo SmartLearn ở giữa, hiệu ứng Fade In.
*   **Logic**: Kiểm tra `DataStore` (Local Storage).
    *   Có Token -> Chuyển sang `MainScreen`.
    *   Không có Token -> Chuyển sang `LoginScreen`.

#### **Bước 1.3: Login & Register Screen**
*   **UI**:
    *   TextField bo tròn (OutlinedTextField).
    *   Nút "Đăng nhập" dùng **Gradient Blue-Teal**.
    *   Hình ảnh minh họa vector (dùng thư viện như Lottie cho đẹp).
*   **Logic**:
    *   API `POST /auth/login`.
    *   Lưu `accessToken` và `user_info` vào DataStore.

---

### **PHA 2: DASHBOARD & NAVIGATION (KHUNG SƯỜN)**
*Mục tiêu: Hiển thị danh sách khóa học và điều hướng mượt mà.*

#### **Bước 2.1: Navigation Bar**
*   Tạo `Scaffold` với `BottomBar` gồm 3 tab:
    1.  **Home** (Trang chủ)
    2.  **My Course** (Khóa học của tôi)
    3.  **Profile** (Cá nhân)

#### **Bước 2.2: Home Screen (Trang chủ)**
*   **Header**: "Xin chào, [Tên User]!" + Avatar (Coil).
*   **Banner**: Slide ảnh các khóa học nổi bật (HorizontalPager).
*   **List Khóa học**:
    *   Dùng `LazyVerticalGrid` (2 cột).
    *   **Course Card**:
        *   Hình ảnh Thumbnail (tỉ lệ 16:9).
        *   Tên khóa học (Bold).
        *   Badge độ khó (Basic: Xanh lá, Adv: Đỏ).
        *   Giá/Free.

#### **Bước 2.3: Profile Screen**
*   Hiển thị thông tin từ API `/users/me`.
*   Nút "Chỉnh sửa thông tin" (Mở Dialog hoặc màn hình Edit).
*   Nút "Đăng xuất" (Xóa Token -> Về màn Login).

---

### **PHA 3: TRẢI NGHIỆM HỌC TẬP (CORE FEATURE)**
*Mục tiêu: Xem nội dung khóa học, video bài giảng.*

#### **Bước 3.1: Course Detail Screen**
*   **Header Image**: Ảnh bìa khóa học to, có nút Back.
*   **Info Section**: Tên, Mô tả, Nút "Enroll Now" (nếu chưa học).
    *   Logic nút Enroll: Check `isEnrolled` từ API. Nếu false -> Hiện nút. Nếu true -> Hiện nút "Vào học".
*   **Lesson List**:
    *   `LazyColumn` danh sách bài học.
    *   Icon Lock (🔒) nếu chưa Enroll.
    *   Icon Play (▶️) nếu là Preview hoặc đã Enroll.

#### **Bước 3.2: Learning Screen (Màn hình học)**
*   **Video Player** (Trên cùng - Tỉ lệ 16:9):
    *   Nếu `video_provider` == 'youtube': Dùng `YouTubePlayerView`.
    *   Nếu `video_provider` == 'local': Dùng `ExoPlayer`.
*   **Content Tab** (Bên dưới):
    *   Hiển thị nội dung bài học. Dùng thư viện **Markdown Text** để render text đẹp như web.
*   **Exercise Tab**:
    *   Danh sách bài tập của bài này. Nút "Làm bài".

---

### **PHA 4: LUYỆN TẬP CODING (ADVANCED)**
*Mục tiêu: Code trực tiếp trên điện thoại và chấm điểm.*

#### **Bước 4.1: Code Editor Screen**
*   **UI**:
    *   Đề bài (WebView hoặc Text).
    *   Editor: Dùng thư viện `CodeView` (hỗ trợ Syntax Highlight) hoặc `TextField` đơn giản font Monospace.
*   **Input**: Khu vực nhập Code.
*   **Toolbar**: Nút "Run Code" (Play icon).

#### **Bước 4.2: Piston Integration**
*   Khi bấm Run:
    *   Gửi code lên API `/submissions`.
    *   Hiển thị Loading (CircularProgressIndicator).
*   **Result Dialog**:
    *   Nhận kết quả JSON.
    *   Nếu `success: true` -> Hiện Console Output màu xanh.
    *   Nếu `error` -> Hiện lỗi màu đỏ.

---

### **PHA 5: ĐỒNG BỘ & TỐI ƯU (POLISH)**
*Mục tiêu: App mượt, đẹp và ổn định.*

1.  **Dark Mode**: Cấu hình Theme Compose để tự đổi màu nền sang `#111827` (Gray-900) khi điện thoại để chế độ tối.
2.  **Shimmer Effect**: Khi đang load API danh sách khóa học, hiển thị khung xương (Skeleton) lấp lánh thay vì quay vòng tròn.
3.  **Pull to Refresh**: Kéo xuống để reload lại danh sách khóa học.
4.  **Error Handling**: Khi mất mạng hoặc lỗi Server, hiện màn hình "Oops" đẹp mắt + nút "Thử lại".

---

## 4. Gợi Ý Folder Structure (Clean Architecture)

```text
com.site.smartlearn
├── data
│   ├── api (Retrofit Service)
│   ├── model (Data Class JSON)
│   └── repository (Xử lý gọi API)
├── di (Hilt Modules)
├── domain
│   ├── model (Business Model)
│   └── usecase (Logic nghiệp vụ)
├── presentation
│   ├── theme (Color, Type, Shape)
│   ├── components (Button, Card, Input dùng chung)
│   ├── login
│   ├── home
│   ├── course_detail
│   └── code_editor
└── MainActivity.kt
```

## SV1: Phạm Ngọc Tuấn

- Công cụ: Claude
- Prompt chính: "làm S1-01", "làm S1-02", "làm S1-03", "làm S1-04", "làm S1-05", "làm S1-06", "làm S1-07", "làm S1-08", "làm s1-09", "làm s1-10", gửi ảnh lỗi để nhờ sửa
- Phần AI sinh: phần lớn HTML/JS của các màn hình SV1 và lệnh Git
- Phần tự làm, tự sửa:
  - Tự tạo nhánh theo từng task (feature/index, feature/courses, feature/myprogress...), tự commit theo chuẩn Conventional Commit và mở Pull Request vào dev.
  - Tự dán code vào từng tệp, đặt đúng thư mục (css/, js/), lưu và chạy thử trên Live Server.
  - Tự sửa lỗi đặt sai thư mục: courses.js nằm trong js/modules và db.json bị kéo nhầm vào js/, đã chuyển lại đúng chỗ.
  - Tự thêm bảng students vào db.json để form đăng ký ghi được dữ liệu.
  - Tự cài Node.js và xử lý lỗi PowerShell chặn npm/npx bằng Set-ExecutionPolicy.
  - Tự đọc code và chỉnh: màu chủ đạo, số bài giảng nổi bật, thông báo lỗi, tên nhãn trên giao diện.
  - Tự thêm/sửa:
    Sửa cho my-progress lưu ngày nộp bài (commit fix: save submission date của bạn đã có thật).
    Đổi tên nhánh, tên commit, link PR.
    Tự thử và đọc lỗi trong Console.
- Lỗi gặp phải: trang tự tải lại do Live Server theo dõi db.json; json-server beta không hiểu _limit; dữ liệu thử lọt vào db.json
- Cách kiểm chứng: chạy trên trình duyệt, thử từng chức năng
- Điều học được:
  - Quy trình Git: nhánh feature, commit nhỏ, Pull Request, review.
  - Dùng fetch/async-await gọi mock API (JSON Server) và xử lý 3 trạng thái tải/rỗng/lỗi.
  - Event delegation (closest) và cách tách hàm render khỏi dữ liệu.
  - Kiểm tra biểu mẫu bằng JavaScript và hiển thị lỗi bên dưới từng ô.
- Tính năng mock và thật: dữ liệu dùng json-server, chưa có đăng nhập thật
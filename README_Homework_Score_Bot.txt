KID5 — HOMEWORK SCORE BOT + GOOGLE SHEETS TRACKER

Trong ZIP có index.html, tất cả file HTML bài học, homework-score-bot.js và tracker.js.

Cách dùng:
1. Upload toàn bộ nội dung ZIP lên repository GitHub Pages KID5 (giữ các file cùng một thư mục).
2. Mở index.html, chọn bài học.
3. Nhập email và tên học viên ở bảng Submit homework.
4. Làm bài, xem điểm trên Homework Score Bot.
5. Nhấn SUBMIT HOMEWORK để gửi thông tin lên Google Sheets.

Dữ liệu gửi: email, tên học viên, khóa/folder (KID5), tên bài, điểm, tổng điểm, số câu đúng, số câu sai, thời gian nộp và URL bài.

Lưu ý:
- tracker.js đã được cấu hình bằng Google Apps Script Web App URL đã cung cấp.
- Trình duyệt không tự đọc email tài khoản Google đang đăng nhập; học viên cần nhập email.
- Bot lấy điểm từ kết quả mà Homework Score Bot đang đọc được trên từng trang. Vì cấu trúc chấm điểm giữa các bài không đồng nhất, hãy kiểm tra thử một vài bài trước khi dùng chính thức.
- Trường wrongAnswers hiện ghi số câu sai, không phải nội dung/ID chính xác từng câu sai vì các trang HTML chưa cung cấp dữ liệu câu sai theo một định dạng chung.
- Bài chỉ ghi âm bằng MediaRecorder mà không có nhận diện/chấm nói thì không tự sinh điểm speaking.


SPEAKING RECOGNITION (Chrome/Edge): speaking-recognition.js uses the browser Web Speech API to transcribe speech. Use HTTPS (GitHub Pages) and allow microphone. Each Record button starts recognition; Stop ends it. A correct/relevant answer earns +1. Wrong answers can be retried up to 5 attempts; after the fifth failed attempt the item is locked at 0. Short word tasks use target words found in nearby prompt text; longer answers use task-keyword relevance heuristics, not full semantic AI or phoneme-level pronunciation grading. Some custom recording controls or prompt layouts may need per-lesson tuning.

# Tomo - Everyday English

Web app tĩnh (PWA) luyện giao tiếp tiếng Anh hằng ngày trình độ A2-B1, dùng trực tiếp trên điện thoại và máy tính qua GitHub Pages mà không cần cài ứng dụng ngoài hay tạo tài khoản.

## Nội dung giáo trình

- **4 chủ đề giao tiếp đời thường:** Small Talk (chào hỏi và bắt chuyện), Food & Cafe (gọi nước, đi ăn và thanh toán), Getting Around (hỏi đường, đi lại và mua sắm), Plans & Help (rủ đi chơi, nhờ giúp đỡ và cảm ơn).
- **48 từ vựng cốt lõi** kèm ghi chú ngữ cảnh tự nhiên, ví dụ ngắn dễ nhớ và audio phát âm.
- **40 collocation và cụm câu nói quen thuộc** kèm bài tập điền từ và cảnh báo lỗi dịch sát tiếng Việt.
- **4 bài nghe hội thoại 2 vai đa giọng** (Mỹ, Anh, Úc) có ảnh minh họa đời thường, lời thoại chạy sáng theo tiếng, lặp từng câu, bấm vào từng từ để nhảy qua các câu chứa từ đó, ẩn lời và bật dịch Việt khi cần.
- **16 tình huống luyện nói tự nhiên** (tự nói có gợi ý từ khóa + chọn đáp án), kèm câu nên tránh.
- **Ôn tập lặp lại ngắt quãng (SRS)**, sổ từ tự thêm và sao lưu tiến độ bằng mã gọn giữa máy tính và điện thoại.

## Cập nhật nội dung và sinh lại audio

```powershell
# 1. Sửa hoặc thêm bài trong data/units/unit-t0N.json
# 2. Sinh audio MP3 mới (chỉ tạo phần thay đổi nhờ cache)
python scripts/build_audio.py
# 3. Biên dịch và kiểm tra toàn vẹn sang docs/data/content.json
python scripts/build_site.py
# 4. Chạy thử local
python -m http.server 8788 --directory docs
```

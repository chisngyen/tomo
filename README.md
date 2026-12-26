# Tomo - Everyday English

Web app tĩnh (PWA) luyện giao tiếp tiếng Anh hằng ngày trình độ A2-B1, dùng trực tiếp trên điện thoại và máy tính qua GitHub Pages mà không cần cài ứng dụng ngoài hay tạo tài khoản.

## Nội dung giáo trình

- **6 chủ đề giao tiếp đời thường (A2-B1):** Small Talk, Food & Cafe, Getting Around, Plans & Help, Work & Daily, Opinions & Vibes.
- **72 từ vựng cốt lõi A2-B1** kèm ghi chú ngữ cảnh tự nhiên, ví dụ ngắn dễ nhớ và audio phát âm.
- **60 collocation và cụm câu nói quen thuộc** kèm bài tập điền từ và cảnh báo lỗi dịch sát tiếng Việt.
- **6 bài nghe hội thoại 2 vai đa giọng** chia thành 2 đợt (3 bài/đợt), có ảnh minh họa đời thường, lời thoại chạy sáng theo tiếng, lặp từng câu, bấm vào từng từ để nhảy qua các câu chứa từ đó, ẩn lời và bật dịch Việt khi cần.
- **Luyện nói kiểu Messenger Chat** với 24 cặp hội thoại đời thường mở sẵn, chạm từng bong bóng nghe ngay, nút Che câu mình và chế độ Tập phản xạ tự động (dừng 4 giây cho bạn tự nói rồi phát câu mẫu).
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

# Front Desk English

Web app tĩnh (PWA) luyện tiếng Anh lễ tân khách sạn trình độ A2-B1, dùng trực tiếp trên điện thoại và máy tính qua GitHub Pages mà không cần cài ứng dụng ngoài hay tạo tài khoản.

## Nội dung giáo trình

- **8 ca trực theo đúng vòng đời khách hàng:** Đặt phòng, Nhận phòng (Check-in), Nghe tên và số qua điện thoại, Tiện ích và chỉ đường, Yêu cầu trong thời gian ở, Xử lý sự cố và phàn nàn (mô hình LAST), Đồ thất lạc và khẩn cấp, Thanh toán và trả phòng (Check-out).
- **96 từ vựng cốt lõi** kèm phiên âm IPA, ghi chú ngữ cảnh quầy lễ tân, ví dụ thật và audio phát âm.
- **80 collocation chuyên ngành** kèm bài tập điền động từ/giới từ và cảnh báo lỗi dịch sát tiếng Việt.
- **16 bài nghe hội thoại 2 vai đa giọng** (Anh, Mỹ, Úc, Ấn Độ), mỗi ca gồm 1 bài Cơ bản A2 và 1 bài Thực chiến B1, có lời thoại chạy sáng theo tiếng, lặp từng câu, ẩn lời, dịch Việt và câu hỏi nghe hiểu gắn câu bằng chứng.
- **32 tình huống phản xạ đứng quầy** so sánh câu hay dịch cộc với câu lịch sự chuẩn 5 sao, kèm chế độ chọn đáp án và tự nói.
- **Ôn tập lặp lại ngắt quãng (SRS)**, sổ từ ngoài quầy tự thêm, cẩm nang tra nhanh tiếng Việt/Anh và bảng đánh vần tên khách NATO (A-Z).

## Cập nhật nội dung và sinh lại audio

```powershell
# 1. Sửa hoặc thêm bài trong data/units/unit-0N.json
# 2. Sinh audio MP3 mới (chỉ tạo phần thay đổi nhờ cache)
python scripts/build_audio.py
# 3. Biên dịch và kiểm tra toàn vẹn sang docs/data/content.json
python scripts/build_site.py
# 4. Chạy thử local
python -m http.server 8788 --directory docs
```

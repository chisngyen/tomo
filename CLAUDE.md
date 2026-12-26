# front-desk-english

Web app tĩnh (PWA) học tiếng Anh lễ tân khách sạn trình độ A2-B1, host trên GitHub Pages từ thư mục `docs/`.

## Mục tiêu

Giúp người mới làm hoặc chuẩn bị làm lễ tân khách sạn luyện đủ 4 kỹ năng lõi tại quầy (từ vựng, collocation, nghe hội thoại đa giọng, phản xạ tình huống) ngay trên điện thoại và máy tính mà không cần cài thêm app.

## Chạy và cập nhật

- Soạn hoặc sửa nội dung bài học trong `data/units/unit-0N.json` và `data/nato.json`.
- Sinh audio MP3 và mốc thời gian lời thoại: `python scripts/build_audio.py`
- Gom dữ liệu và kiểm tra toàn vẹn sang `docs/`: `python scripts/build_site.py`
- Xem thử local: `python -m http.server 8788 --directory docs`
- Chạy kiểm thử tự động và chụp màn hình: `python tests/verify.py`
- Đẩy bản mới lên GitHub Pages: commit và `git push origin main`.

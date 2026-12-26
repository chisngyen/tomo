# tomo

Web app tĩnh (PWA) học giao tiếp tiếng Anh hằng ngày trình độ A2-B1, host trên GitHub Pages từ thư mục `docs/`.

## Mục tiêu

Giúp người học luyện 3 trụ cột giao tiếp thực tế (từ vựng & collocation theo lặp lại ngắt quãng, nghe hội thoại đời thường đa giọng, luyện nói phản xạ tình huống) ngay trên điện thoại và máy tính mà không cần cài thêm app.

## Chạy và cập nhật

- Soạn hoặc sửa nội dung bài học trong `data/units/unit-t0N.json`.
- Sinh audio MP3 và mốc thời gian lời thoại: `python scripts/build_audio.py`
- Gom dữ liệu và kiểm tra toàn vẹn sang `docs/`: `python scripts/build_site.py`
- Xem thử local: `python -m http.server 8788 --directory docs`
- Chạy kiểm thử tự động và chụp màn hình: `python tests/verify.py`
- Đẩy bản mới lên GitHub Pages: commit và `git push origin main`.

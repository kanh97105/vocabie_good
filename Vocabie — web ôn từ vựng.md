# Vocabie — web ôn từ vựng

## Chạy bằng VS Code

1. Tạo một thư mục, ví dụ `vocabie`.
2. Copy **5 file** vào cùng một thư mục:
   - `index.html`
   - `styles.css`
   - `app.js`
   - `vocabulary.js`
   - `vocabulary.json` (giữ làm file dữ liệu gốc, web không bắt buộc dùng trực tiếp file này)
3. Mở `index.html` bằng trình duyệt. Có thể cài extension **Live Server** trong VS Code rồi bấm chuột phải vào `index.html` → **Open with Live Server**.

## Có gì trong bản này?

- 4 dạng bài: chọn đáp án, ghép cặp, điền từ theo nghĩa, điền chữ còn thiếu.
- Chọn Unit, số câu mỗi lượt và chỉ ôn lại từ sai.
- Gợi ý, chấm điểm, streak, lưu số từ đã luyện và điểm cao nhất trên trình duyệt.
- Giao diện pastel hồng + xanh biển, responsive cho điện thoại.
- Đã nạp sẵn 344 từ không trùng nhau được lấy từ file Word.

## Lưu ý dữ liệu

File Word có 349 bản ghi, trong đó có 5 từ lặp (`carry out`, `throw away`, `apply for`, `look for`, `reliable`), nên file `vocabulary.js` giữ lại 344 từ duy nhất. Một vài cụm có dấu cách thừa trong file gốc đã được chuẩn hóa khi xuất dữ liệu.

Nếu muốn sửa hoặc thêm từ, chỉnh `vocabulary.json`, sau đó tạo lại `vocabulary.js` bằng lệnh:

```bash
python convert_vocab.py
```

Sau đó refresh trình duyệt.

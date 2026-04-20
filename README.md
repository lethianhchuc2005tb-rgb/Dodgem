
npx tsc -> chạy


## Luật chơi

- **⚫ Quân Đen** (cột trái) → di chuyển sang **phải**, thoát cạnh phải
- **⚪ Quân Trắng** (hàng dưới) → di chuyển **lên trên**, thoát cạnh trên
- Mỗi lượt di chuyển 1 quân sang ô trống liền kề
- Không được đi ngược chiều thoát
- Ai đưa hết quân ra ngoài **trước** → **THẮNG**
- Ai bị kẹt không có nước đi → **THUA**

## Phím tắt

| Phím | Chức năng |
|---|---|
| `E` | Cho quân đang chọn thoát ra |
| `Esc` | Bỏ chọn quân |

## Thuật toán AI

`ai.ts` triển khai **Minimax với Alpha-Beta Pruning**:
- Độ sâu tự động: 3×3 → depth 5, 4×4 → depth 4, 5×5 → depth 3
- Hàm đánh giá: so sánh số quân còn lại giữa 2 bên
- Cut-off α-β giúp cắt bỏ nhánh không cần thiết, tăng tốc đáng kể

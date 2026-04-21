## 🚀 Cách chạy chương trình

Mở terminal trong thư mục dự án (`Dodgem`) và chạy lệnh:

```bash
npm install --save-dev typescript
npx tsc

Mở game
    Mở file index.html bằng trình duyệt (Chrome/Firefox/Edge).
    Hoặc dùng Live Server trong VS Code: Chuột phải vào index.html → Open with Live Server.


Luật chơi chi tiết
    ⚫ Quân Đen: Được di chuyển 1 ô liền kề theo 3 hướng: Sang phải, Lên trên, Xuống dưới.
    ⚪ Quân Trắng : Được di chuyển 1 ô liền kề theo 3 hướng: Lên trên, Sang trái, Sang phải
    ⚫ Quân Đen (cột trái) → di chuyển sang phải, thoát cạnh phải
    ⚪ Quân Trắng (hàng dưới) → di chuyển lên trên, thoát cạnh trên
    Chỉ được di chuyển vào ô trống.
    Không được đi ngược chiều thoát (Quân Đen không được đi sang trái, Quân Trắng không được đi xuống dưới).
    Mỗi lượt chỉ di chuyển 1 quân.
    Ai đưa hết tất cả quân của mình ra ngoài trước → Thắng.
    Ai bị kẹt hoàn toàn (không còn nước đi hợp lệ) → Thua.
    Khi quân đang ở hàng/cột cần thoát, chọn quân đó rồi nhấn E hoặc nhấp đúp vào ô đó để thoát 

## Phím tắt

| Phím | Chức năng |
|---|---|
| `E` | Cho quân đang chọn thoát ra |
| `Esc` | Bỏ chọn quân |

Chế độ chơi

PvP (Player vs Player): Hai người chơi cùng máy (Black vs White)
PvA (Player vs AI): Người chơi cầm Black, AI cầm White
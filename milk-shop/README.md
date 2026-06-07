# MilkHouse - Website bán sữa

Website tĩnh dùng HTML, CSS và JavaScript thuần. Dữ liệu sản phẩm, tài khoản, giỏ hàng, đơn hàng và admin được mô phỏng bằng `localStorage`.

## Cách chạy

Mở `index.html` trong trình duyệt để vào website khách hàng.

## Tài khoản demo

Khách hàng:

- Email: `minhanh@example.com`
- Mật khẩu: `123456`
- Role: `customer`

Admin:

- Email: `admin@milkhouse.vn`
- Mật khẩu: `123456`
- Role: `admin`

Sample users có 1 tài khoản `admin` và 3 tài khoản `customer`; tất cả đều dùng mật khẩu `123456`.

## Phân quyền

- Công khai: `index.html`, `products.html`, `product-detail.html`, `auth.html`
- Tài khoản đã đăng nhập: `cart.html`, `checkout.html`, `orders.html`, thao tác thêm sản phẩm vào giỏ hàng
- Role `admin`: xem thêm link Admin trên header và truy cập `admin-dashboard.html`, `admin-products.html`, `admin-orders.html`, `admin-users.html`, `admin-reports.html`
- Role `customer`: không thấy link Admin và không truy cập được các trang quản trị

Nếu truy cập sai role, website sẽ tự chuyển về trang đăng nhập phù hợp và quay lại trang đang cần sau khi đăng nhập thành công.

## Các trang chính

- `index.html`: Trang chủ
- `products.html`: Danh mục sản phẩm, tìm kiếm, lọc và phân trang
- `product-detail.html`: Chi tiết sản phẩm
- `cart.html`: Giỏ hàng
- `checkout.html`: Thanh toán
- `orders.html`: Lịch sử đơn hàng
- `auth.html`: Đăng nhập chung cho admin/customer và đăng ký customer
- `admin-dashboard.html`: Dashboard admin
- `admin-products.html`: Quản lý sản phẩm
- `admin-orders.html`: Quản lý đơn hàng
- `admin-users.html`: Quản lý người dùng
- `admin-reports.html`: Báo cáo doanh thu

## Dữ liệu và hình ảnh

- Ảnh hero: `assets/milk-shop-hero.png`
- Ảnh sản phẩm thật: `assets/products/`
Tồn kho, lượt bán và một số giá trị vận hành là dữ liệu mô phỏng để website demo có thể thêm giỏ, thanh toán, quản trị đơn hàng và báo cáo.

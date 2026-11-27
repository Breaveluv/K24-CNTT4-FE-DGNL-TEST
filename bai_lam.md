# BÀI LÀM – ĐÁNH GIÁ NĂNG LỰC FRONTEND (K24)

- **Mã đề:** 01
- **Họ tên:**Nguyễn Việt Nam
- **Lớp:** K24-CNTT4
- **Link repository:** https://github.com/Breaveluv/K24-CNTT4-FE-DGNL-TEST
- **Hệ điều hành (Windows/macOS):** Windows
- **Mã commit P2 đã nộp trước phút 90 (gõ `git log --oneline -1`):** `6b790a7 Hoan thanh P1 va P2 - OfficeMart Admin (Muc 4.1, 4.2, 4.3)`
- **Phiên bản Node.js (gõ `node -v`):** v22.18.0

## 4.1. Giao diện danh sách sản phẩm

> Pha 1 – mức AI-0 (không dùng AI).

> Chấm trực tiếp trên mã nguồn thư mục officemart_admin. Đánh dấu `[x]` vào các mục đã làm để tự kiểm tra.

- [x] 4.1.1. Bố cục trang
- [x] 4.1.2. Bảng sản phẩm
- [x] 4.1.3. Định dạng dữ liệu
- [x] 4.1.4. Hiển thị trên điện thoại

## 4.2. Thêm, sửa, xoá sản phẩm qua API

> Pha 1 – mức AI-0 (không dùng AI).

> Chấm trực tiếp trên mã nguồn thư mục officemart_admin.

- [x] 4.2.1. Tải danh sách
- [x] 4.2.2. Form thêm sản phẩm
- [x] 4.2.3. Gửi form
- [x] 4.2.4. Sửa sản phẩm
- [x] 4.2.5. Xoá sản phẩm

## 4.3. Tìm kiếm, lọc và phân trang

> Pha 2 – mức AI-2 (được dùng AI, ghi nhật ký ở Mục 4.3.5).

> Mục 4.3.1 đến 4.3.3 và ý c của Mục 4.3.4 chấm trực tiếp trên mã nguồn.

- [x] 4.3.1. Tìm kiếm và lọc
- [x] 4.3.2. Phân trang
- [x] 4.3.3. Đồng bộ URL

### 4.3.4. Phản biện mã do AI sinh

#### a) Thao tác làm danh sách hiển thị sai

Các bước thao tác:

```text
1. Chạy API ở chế độ chậm bằng lệnh `npm run api:cham` (request GET /api/products có q bắt đầu bằng "ban" bị trễ 2,5 giây; các request khác trễ 0,1 giây) và mở trang danh sách dùng `src/ai/useProductSearch_ai.js`.
2. Gõ "ban" vào ô tìm kiếm để gửi request 1 (`GET /api/products?q=ban&page=1`).
3. Ngay sau đó (trước khi hết 2,5 giây), xoá "ban" và gõ "chuot" để gửi request 2 (`GET /api/products?q=chuot&page=1`).
4. Quan sát kết quả sau ~0,1 giây rồi chờ thêm khoảng 2,5 giây để request 1 phản hồi.
```

Kết quả hiển thị:

```text
Sau ~0,1 giây, bảng hiển thị đúng các sản phẩm "Chuột..." khớp với từ khoá "chuot". Tuy nhiên, khoảng 2 giây sau khi request 1 (`q=ban`) trả về muộn, bảng bị ghi đè thành các sản phẩm "Bàn phím...", "Bàn làm việc..." trong khi ô tìm kiếm và URL vẫn đang là "chuot".
```

Kết quả đúng:

```text
Bảng sản phẩm phải giữ nguyên danh sách sản phẩm khớp với từ khoá mới nhất "chuot" (chỉ hiển thị các sản phẩm Chuột và tổng số tương ứng). Request cũ `q=ban` phải bị huỷ (abort) hoặc bị bỏ qua kết quả khi trả về muộn.
```

#### b) Vì sao hook hiển thị sai

Hook `useProductSearch_ai.js` gặp lỗi tranh chấp bất đồng bộ (race condition) do không huỷ request trước đó bằng `AbortController` và không có điều kiện bỏ qua phản hồi cũ trong hàm cleanup của `useEffect`. Khi request cũ (`q=ban`, trễ 2,5 giây) hoàn tất sau request mới (`q=chuot`, trễ 0,1 giây), nó vẫn gọi `setData` và `setTotal` nên ghi đè lên kết quả mới nhất. Ngoài ra, khối `finally` luôn đặt `setLoading(false)` kể cả khi request cũ đã lỗi thời và dependency array thiếu `params.limit`.

#### c) Hook đã sửa

> Chấm trực tiếp trên file src/hooks/useProductSearch.js và trang danh sách.

### 4.3.5. Nhật ký dùng AI (giữ – sửa – loại bỏ)

> Ghi ít nhất 2 lần dùng AI có ảnh hưởng đến mã nộp. Không dùng AI trong Pha 2 thì xoá bảng và ghi "Không sử dụng AI trong Pha 2".

| Lần | Câu lệnh chính gửi cho AI | Đoạn mã hoặc ý AI đưa ra (file) | Quyết định (giữ/sửa/loại bỏ) | Lý do | Bằng chứng kiểm chứng (chạy thử gì, kết quả) |
|---|---|---|---|---|---|
| 1 | Sửa hook `useProductSearch` để tránh race condition khi tìm kiếm nhanh và hỗ trợ tải lại dữ liệu | Gợi ý dùng `AbortController` truyền `signal` vào `api.get('/products')` và cleanup `controller.abort()` trong `src/hooks/useProductSearch.js` | Sửa | Bổ sung kiểm tra `controller.signal.aborted` và `axios.isCancel(err)` để không báo lỗi giả khi huỷ request, không tắt `loading` sớm trong `finally`, trim từ khoá `q`, chuẩn hoá `page`/`limit` và thêm hàm `refetch` | Chạy test giả lập request `q=ban` trễ 180ms theo sau bởi `q=chuot` trễ 20ms: `signal.aborted` của `q=ban` là `true`, danh sách giữ nguyên kết quả `Chuột không dây M220` và không bị ghi đè |
| 2 | Viết cơ chế debounce tìm kiếm đồng bộ `useSearchParams` và xử lý biên phân trang (`page=-3`, `page=999`, nút xoá bộ lọc) | Đề xuất dùng custom hook `useDebounce` kết hợp `useEffect` đồng bộ `searchParams` trong `src/pages/ProductListPage.jsx` | Sửa | Khi nhấn `Xoá bộ lọc` hoặc Back/Forward, giá trị `debouncedSearch` cũ còn trễ 300ms có thể ghi ngược `q` cũ lên URL; đã sửa sang quản lý timer bằng `useRef` (`clearPendingSearch`) kết hợp `lastPushedQRef` và kẹp `page` về `1..totalPages` bằng `replace: true` | Chạy kiểm thử tự động với URL `/?q=ban&page=999`: `page` tự kẹp về trang cuối (`page=3` khi `total=25`), nhấn `Xoá bộ lọc` xoá sạch ô tìm kiếm và không bị ghi lại `q=ban` sau 350ms |

## Ghi chú (không tính điểm)

- **Từ khoá chỉ có khoảng trắng (`"   "`):** Tự động `trim()` trước khi đồng bộ lên URL và gửi API; không phát sinh request thừa và không lưu tham số `q` rỗng trên URL.
- **Tham số `page` không hợp lệ (`page=-3`, `page=0`, `page=abc`):** Hàm `parsePositiveInt` chuẩn hoá về `1` và làm sạch URL bằng `{ replace: true }`.
- **Tham số `page` vượt tổng số trang (`page=999`):** Sau khi nhận `total` từ API, tự động điều chỉnh về `Math.max(1, Math.ceil(total / 10))` bằng `{ replace: true }` để người dùng không bị kẹt ở trang rỗng.
- **Xoá sản phẩm cuối cùng trên trang `page > 1`:** Tự động lùi về `page - 1` sau khi xoá thành công thay vì ở lại trang trống.
- **Thay đổi tìm kiếm / danh mục / trạng thái:** Luôn đặt lại `page` về `1` để tránh hiển thị trang vượt quá số kết quả lọc mới.
- **Lỗi API (500 ở chế độ `api:loi`, 404 khi sửa ID không tồn tại, 409 trùng SKU):** Hiển thị thông báo lỗi cụ thể từ API, có nút `Thử lại` ở trang danh sách và hiển thị lỗi trực tiếp dưới trường `SKU` trên form.

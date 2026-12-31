# Hướng dẫn sử dụng: Giải Rubik 3x3

> Bản nháp. Viết theo phiên bản đầu tiên của trang.

Trang web này giúp bạn học giải khối Rubik 3x3 bằng khối 3D trên màn hình. Bạn xem từng nước xoay, tập theo trên khối thật, và có thể kết nối khối Rubik Bluetooth để khối 3D xoay theo tay bạn.

## Mục lục

1. [Mở trang](#1-mở-trang)
2. [Cầm khối đúng cách](#2-cầm-khối-đúng-cách)
3. [Làm quen với màn hình](#3-làm-quen-với-màn-hình)
4. [Xem một công thức](#4-xem-một-công-thức)
5. [Cách cơ bản: 7 bước](#5-cách-cơ-bản-7-bước)
6. [CFOP: 4 bước](#6-cfop-4-bước)
7. [Tập từ khối đã giải](#7-tập-từ-khối-đã-giải)
8. [Trigger nên học](#8-trigger-nên-học)
9. [Nhập khối của bạn](#9-nhập-khối-của-bạn)
10. [Kết nối khối thật qua Bluetooth](#10-kết-nối-khối-thật-qua-bluetooth)
11. [Khi gặp lỗi](#11-khi-gặp-lỗi)

## 1. Mở trang

Bạn cần:

- **Python** để chạy máy chủ trên máy tính.
- **Chrome hoặc Edge** nếu muốn kết nối khối Bluetooth.

Mở terminal trong thư mục `rubik-live` rồi chạy:

```powershell
python -m http.server 8125 --bind 127.0.0.1
```

Sau đó mở <http://localhost:8125>. Giữ cửa sổ terminal mở trong lúc dùng trang.

Đừng bấm đúp vào `index.html`: phần kết nối khối thật chỉ chạy khi trang được mở qua máy chủ.

## 2. Cầm khối đúng cách

Luôn cầm khối với **tâm vàng ở trên, tâm trắng ở dưới, tâm xanh lá hướng về phía bạn**. Ô giữa của mỗi mặt không bao giờ đổi chỗ, nên hãy nhìn ô giữa để biết đó là mặt nào.

Các công thức dùng ký hiệu sau:

| Ký hiệu | Nghĩa |
|---|---|
| `U` `D` `R` `L` `F` `B` | Xoay mặt trên, dưới, phải, trái, trước, sau 90° theo chiều kim đồng hồ, khi nhìn thẳng vào mặt đó |
| Có dấu `'` (ví dụ `R'`) | Xoay ngược chiều kim đồng hồ |
| Có số `2` (ví dụ `U2`) | Xoay 180° |
| `x` `y` `z` | Xoay cả khối trong tay, không xoay riêng mặt nào |
| `M` | Xoay lớp giữa, nằm giữa mặt trái và mặt phải |
| `r` `f` (chữ thường) | Xoay hai lớp cùng lúc |

Cách cơ bản chỉ xoay từng mặt (`U` `D` `R` `L` `F` `B`). Các ký hiệu `x`, `y`, `z`, `M`, `r`, `f` không dùng trong 7 bước đó; một số công thức CFOP mới cần đến.

Tab **Ký hiệu** có hình động cho từng ký hiệu. Nếu mới bắt đầu, bạn nên xem tab này trước.

## 3. Làm quen với màn hình

- **Phương pháp:** chọn **Cách cơ bản** hoặc **CFOP** ở đầu trang.
- **Các tab:** mỗi bước là một tab. **Ký hiệu** và **Khối của bạn** luôn có ở cả hai phương pháp.
- **Khối 3D:** kéo để xoay góc nhìn. Mũi tên trắng cho biết lớp đang xoay theo hướng nào.
- **Nhãn nước xoay:** nước hiện tại to và màu vàng ở giữa, nước trước ở bên trái và nước sắp tới ở bên phải, nhỏ và mờ hơn. Trên máy tính, nhãn nằm ở góc trên bên trái; trên điện thoại, ở góc dưới bên trái.
- **− / +:** thu nhỏ, phóng to.
- **Nhìn mặt sau / Góc chuẩn:** xem phía sau, hoặc quay về góc nhìn ban đầu.

**Trang bấm giờ:** bấm **Bấm giờ** ở đầu trang (chỉ có với khối 3x3), rồi bấm **Đăng nhập** và chọn tài khoản Google. Các bài học không cần đăng nhập.

1. Cầm khối đã giải với **trắng ở trên, xanh lá ở trước** (ngược với các bài học, vì đây là cách cầm của thi đấu quốc tế WCA). Xáo trộn theo công thức cho tới khi giống khối 3D. Muốn công thức khác, bấm **Đổi công thức**.
2. Bấm **phím cách** để bắt đầu 15 giây quan sát. Giữ phím cách rồi thả ra để bắt đầu giải, bấm lần nữa để dừng. Trên điện thoại, dùng nút vàng thay cho phím cách và chạm vào màn hình để dừng.
3. Nếu dùng khối thông minh, bấm **Kết nối khối** ở góc trên bên phải (trên điện thoại là biểu tượng Bluetooth). Khi khối đã xáo trộn đúng, bấm nút vàng hoặc phím cách như trên (trong phòng online, nút này là **Sẵn sàng**). Đồng hồ tự chạy khi bạn xoay nước đầu tiên và tự dừng khi giải xong.
4. Không muốn 15 giây quan sát, bấm **Quan sát 15 giây: bật** ở đầu trang để tắt. Khi đó, giữ rồi thả phím cách là đồng hồ chạy; với khối thông minh, sau khi thả đồng hồ chờ bạn xoay nước đầu tiên, không giới hạn thời gian. Đấu online luôn có 15 giây.

**Xem lại ván giải:** giải xong bằng khối thông minh, bấm **Xem lại**. Bảng chia ván giải thành Cross, bốn cặp F2L, OLL và PLL, cho biết mỗi phần mất bao lâu, bạn dừng nghĩ bao lâu trước nước đầu tiên và xoay bao nhiêu nước. Phần chậm nhất có màu vàng. Bấm một phần rồi bấm **Phát** để khối 3D phát lại phần đó, hoặc bấm tên tình huống (ví dụ **T-perm**) để xem hình và công thức ngay bên cạnh. Nếu bạn giải theo cách cơ bản, lớp cuối được tính là một phần.

Kỷ lục và các lần giải được lưu vào tài khoản, nên bạn xem được trên mọi thiết bị. Bấm vào tên của bạn ở đầu trang để xem **Kỷ lục** và **Thành tích**, đổi tên, đăng xuất hoặc xoá tài khoản. Xoá tài khoản là xoá vĩnh viễn mọi thời gian và ván giải đã lưu, nên trang sẽ hỏi lại một lần. Trong **Thành tích**, các ván giải bằng khối thông minh cũng có nút **Xem lại**.

**Đấu tập:** bấm **Đấu tập** để đấu với **Cái bóng của tôi**. Cái bóng có cùng công thức xáo trộn với bạn, giải theo CFOP bằng các công thức trong phần bài học, và nhanh gần bằng trung bình 12 lần giải gần nhất của bạn (bỏ lần nhanh nhất và chậm nhất), mỗi ván nhanh hoặc chậm hơn một chút. Khi bạn có ít nhất 10 lần giải theo CFOP bằng khối thông minh có lưu nước xoay, nó còn chia thời gian cho Cross, F2L, OLL và PLL giống bạn. Chơi được với khối thường (khối 3D lớn là của cái bóng) và khối thông minh (cái bóng ở khung nhỏ). Đồng hồ của cái bóng chạy cùng lúc với đồng hồ của bạn. Thời gian của bạn vẫn được lưu như bình thường, nên bạn càng nhanh thì cái bóng càng nhanh. Giải xong, bấm **Xem cái bóng giải** để xem lại từng bước và công thức của nó. Bấm **Thôi đấu** để quay lại bấm giờ thường; tỉ số sẽ tính lại từ đầu. Bạn cần có ít nhất một lần giải trước khi đấu.

**Đấu online:** cần hai người, mỗi người có một khối thông minh và một tài khoản. Một người bấm **Đấu online**, rồi **Tạo phòng mới**, bấm **Chép link** và gửi link cho người kia (hoặc đọc mã phòng để người kia nhập vào). Hai người nhận cùng một công thức xáo trộn. Khi khối đã xáo trộn đúng, mỗi người bấm **Sẵn sàng**; cả hai sẵn sàng thì trang đếm ngược 3 giây, rồi đến 15 giây quan sát. Bạn thấy khối của đối thủ xoay ở khung nhỏ. Xong một ván, bấm **Đấu lại** để chơi tiếp, hoặc **Rời phòng** để thoát.

**Biểu đồ tiến bộ:** trong **Thành tích**, bấm **Biểu đồ**. Mỗi chấm là một lần giải, đường màu cam là trung bình của 5 lần (bỏ lần nhanh nhất và chậm nhất), chấm vàng là kỷ lục, chấm rỗng là khối thường. Bấm vào một chấm để xem thời gian và mở **Xem lại**. Phần **Từng phần** cho biết trung bình bạn mất bao lâu cho Cross, F2L, OLL và PLL ở nửa số lần giải gần đây; vạch trắng là nửa trước đó, nên thanh cam ngắn hơn vạch trắng nghĩa là bạn đã nhanh hơn. Phần này cần ít nhất 10 lần giải bằng khối thông minh có lưu nước xoay, và chỉ tính 100 lần gần nhất. Nếu bạn giải theo cách cơ bản, trang chỉ tính được Cross và F2L.

**Kỷ lục chỉ tính các ván giải khi đã kết nối khối thông minh**, một mình hoặc đấu online, vì trang theo dõi được từng nước xoay. Giải bằng khối thường (bấm giờ bằng phím cách) vẫn được lưu và tính vào trung bình, nhưng không có bằng chứng nên không tính kỷ lục. Trong danh sách, các ván đó có ghi “khối thường”.

Trang nhớ phương pháp và tab bạn mở lần trước, trên cùng trình duyệt đó.

## 4. Xem một công thức

1. Chọn tab của bước bạn đang học.
2. Trong **Chọn tình huống**, bấm tình huống giống khối của bạn.
3. Bấm **▶ Phát** để xem cả công thức, hoặc **Tới ›** để xem từng nước.

| Nút | Phím tắt | Tác dụng |
|---|---|---|
| ▶ Phát / ❚❚ Dừng | Phím cách | Chạy hoặc dừng |
| Tới › | → | Tới một nước |
| ‹ Lùi | ← | Lùi một nước |
| ⟲ Về đầu | Home | Quay lại đầu tình huống |

Chọn tốc độ **Chậm**, **Vừa** hoặc **Nhanh** bên cạnh các nút.

Ở nhiều bước, các mảnh chưa cần để ý được tô xám. Bỏ chọn **Tô xám các mảnh chưa cần để ý ở bước này** nếu bạn muốn thấy đủ màu.

## 5. Cách cơ bản: 7 bước

Dành cho người mới. Làm lần lượt từ bước 1 đến bước 7.

| Bước | Tab | Mục tiêu |
|---|---|---|
| 1 | Dấu cộng trắng | Đưa 4 cạnh trắng xuống đáy, khớp màu với các tâm bên cạnh |
| 2 | Góc trắng | Hoàn thành tầng dưới |
| 3 | Tầng giữa | Đưa 4 cạnh không có màu vàng vào tầng giữa |
| 4 | Dấu cộng vàng | Tạo dấu cộng vàng ở mặt trên |
| 5 | Cạnh vàng | Đưa 4 cạnh vàng về đúng chỗ, khớp màu với các tâm bên cạnh |
| 6 | Góc đúng chỗ | Đưa 4 góc tầng trên về đúng vị trí |
| 7 | Xoay góc vàng | Xoay các góc cho vàng quay lên, giải xong khối |

Ở bước 7, giữ vàng ở trên và chỉ dùng `R' D' R D` cùng `U`. Hai tầng đã xong sẽ trông như bị phá giữa chừng. Đó là bình thường: cứ làm tiếp tới góc cuối, chúng sẽ tự về đúng chỗ.

## 6. CFOP: 4 bước

Dành cho người đã giải được bằng cách cơ bản và muốn giải nhanh hơn.

| Bước | Mục tiêu | Số trường hợp | Nên học trước |
|---|---|---|---|
| 1 Cross | Dấu cộng trắng, làm thẳng ở đáy | Làm bằng mắt | |
| 2 F2L | Hai tầng dưới, ghép từng cặp góc và cạnh | 41 | 4 |
| 3 OLL | Vàng cả mặt trên | 57 | 9 |
| 4 PLL | Đưa các mảnh tầng trên về đúng chỗ | 21 | 6 |

**Hai nhóm công thức**

- **Cơ bản:** nên học trước. Chỉ với nhóm này, bạn đã giải được mọi trường hợp của bước đó.
- **Nâng cao:** học thêm để giải nhanh hơn. Dòng màu cam trên thẻ cho biết cách thay bằng công thức cơ bản.

Với trường hợp nâng cao, chọn **Công thức riêng** để xem công thức của chính nó, hoặc **Ghép từ nhóm cơ bản** để xem cách thay.

**Cách đọc ảnh**

- **F2L:** ảnh 3D. Các mảnh có màu ở tầng trên và trong khe trước-phải là cặp cần ghép.
- **OLL:** tầng trên nhìn từ trên xuống, cạnh dưới của ảnh là mặt trước. Vạch vàng bên ngoài là ô vàng đang quay sang bên.
- **PLL:** cũng nhìn từ trên xuống. Mũi tên đen là góc, mũi tên xanh dương là cạnh.

## 7. Tập từ khối đã giải

Bạn có thể tập từng công thức F2L, OLL và PLL trên khối thật mà không cần chờ gặp đúng trường hợp đó.

1. Cầm khối đã giải, vàng ở trên, xanh lá ở trước.
2. Chọn một trường hợp, rồi chọn **Tập từ khối đã giải**.
3. Bấm **▶ Phát** và làm theo phần **1 · Chuẩn bị**. Khối 3D sẽ tự dừng khi xong phần này.
4. So khối của bạn với khối 3D, không cần để ý ô xám.
5. Bấm **▶ Phát** và làm theo phần **2 · Luyện công thức**.

Kết quả đúng sau khi tập:

- **F2L:** hai tầng dưới hoàn chỉnh, tầng trên có thể lộn xộn.
- **OLL:** mặt trên vàng hết, màu bên hông có thể chưa khớp.
- **PLL:** khối trở về đã giải.

Với F2L và OLL, bạn tập tiếp được luôn từ bước chuẩn bị, không cần giải lại cả khối. Chọn **Chỉ công thức** để trở về chế độ thường.

## 8. Trigger nên học

Trigger là một chuỗi ngắn, thường 3 đến 4 nước, mà tay bạn học thuộc như một động tác. Bấm **nút tròn màu tím có hình tia sét** ở đầu trang để xem bảng trigger.

Bốn trigger dùng trong cách cơ bản:

| Trigger | Các nước |
|---|---|
| Sexy | `R U R' U'` |
| Sexy trái | `F' U' F U` |
| Sune (bước 5, thêm `U` ở cuối) | `R U R' U R U2 R'` |
| Sexy dưới (chỉ ở bước 7) | `R' D' R D` |

Trong các công thức F2L, OLL và PLL, mỗi trigger được tô đúng màu của nó trong bảng. Chữ **(r)** sau tên nghĩa là cùng trigger đó nhưng xoay hai lớp bên phải.

## 9. Nhập khối của bạn

Tab **Khối của bạn** cho phép bạn tô khối 3D giống khối đang cầm.

1. Nếu màu khối của bạn khác màu trên trang, bấm **đổi màu** để chỉnh.
2. Chọn một màu, rồi bấm từng ô trên sơ đồ để tô. Ô giữa có dấu chấm và không đổi được.
3. Bấm **Kiểm tra khối**. Nếu có ô tô sai, trang sẽ cho biết lỗi.
4. Dùng các nút dưới khối 3D để xoay. **↶ Hoàn tác** lùi lại lần bấm vừa rồi, **Xáo trộn** trộn khối ngẫu nhiên.

Các nút khác: **Xoá để tô lại**, **Khối đã giải** và **Màu chuẩn**.

Trang chỉ kiểm tra khối và cho bạn xoay thử, chưa tự tìm lời giải cho khối bạn đã tô.

## 10. Kết nối khối thật qua Bluetooth

Trang hiện hỗ trợ khối thông minh **Xiaomi/Giiker** và **GAN i Carry 4**. Các khối GAN khác chưa được thử.

1. Mở trang bằng Chrome hoặc Edge và bật Bluetooth trên máy tính.
2. Tắt Bluetooth trên điện thoại, để điện thoại không giữ kết nối với khối.
3. Xoay khối vài nước để khối không ngủ.
4. Bấm **Kết nối khối thật**, rồi chọn khối trong cửa sổ của trình duyệt.
5. Khi trang báo **Đã kết nối**, hãy xoay khối thật: khối 3D sẽ xoay theo.

**Với khối GAN**, trang cần địa chỉ MAC của khối để đọc dữ liệu. Nếu trang hỏi, hãy nhập địa chỉ rồi bấm **Tiếp tục**. Trang sẽ nhớ địa chỉ này trên trình duyệt đó. Để tìm địa chỉ (nút **?** cạnh ô nhập cũng có các bước này):

1. Mở `edge://bluetooth-internals/#devices` (Edge) hoặc `chrome://bluetooth-internals/#devices` (Chrome).
2. Xoay khối vài nước, bấm **Start Scan** và tìm khối có tên bắt đầu bằng `GANic4`.
3. Chép dòng **Address**, ví dụ `AB:12:34:56:78:9A`.

GAN i Carry 4 không có con quay hồi chuyển, nên khối 3D xoay theo từng nước nhưng không nghiêng theo tay bạn.

**Nếu màu trên khối 3D không giống khối thật**, chọn một trong hai cách:

- Giải xong khối rồi bấm **Khối của tôi đã giải xong**.
- Tô màu theo khối thật rồi bấm **Kiểm tra khối**.

Khi đang kết nối, các nút xoay từng mặt trên màn hình bị khoá để khối 3D luôn khớp với khối thật. Bạn vẫn dùng được các nút xoay cả khối. Khối 3D chỉ xoay theo khối thật trong tab **Khối của bạn**.

## 11. Khi gặp lỗi

| Hiện tượng | Cách xử lý |
|---|---|
| Trang không mở được | Kiểm tra cửa sổ terminal còn chạy lệnh `python` không, rồi tải lại trang |
| Báo trình duyệt không hỗ trợ Bluetooth | Mở trang bằng Chrome hoặc Edge |
| Báo Bluetooth chỉ dùng được trên https hoặc localhost | Mở trang bằng địa chỉ `https` hoặc `localhost`, không dùng địa chỉ IP |
| Báo địa chỉ MAC có thể sai | Kiểm tra lại địa chỉ ở mục 10, rồi nhập lại |
| Không thấy khối trong danh sách | Xoay khối để đánh thức, tắt Bluetooth trên điện thoại, rồi bấm **Hiện mọi thiết bị** |
| Khối bị ngắt kết nối | Khối có thể đang ngủ. Xoay khối rồi bấm **Kết nối lại** |
| Màu trên màn hình không khớp | Đồng bộ lại như ở [mục 10](#10-kết-nối-khối-thật-qua-bluetooth) |
| Xoay một mặt mà màn hình không đổi, hoặc xoay sai hướng | Thử xoay riêng mặt đó 4 lần. Nếu chỉ một mặt bị, cảm biến của khối có thể hỏng |

Để xem khối đang gửi gì, mở mục **Chẩn đoán (diagnostic)** trong tab **Khối của bạn** rồi xoay khối. Bấm **Chép nhật ký** để chép lại nội dung.

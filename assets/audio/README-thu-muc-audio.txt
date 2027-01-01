THƯ MỤC AUDIO THUYẾT MINH GIỌNG NỮ — BẢO TÀNG SỐ VIỆT BẮC 1947
==================================================================

1. CÁCH SỬ DỤNG NHANH (PHƯƠNG ÁN 1 — THƯ MỤC FILE AUDIO GIỌNG NỮ)
------------------------------------------------------------------
- Đặt các file âm thanh giọng nữ (định dạng .mp3, .wav, .m4a hoặc .ogg)
  trực tiếp vào thư mục này (`assets/audio/`) với tên trùng đúng ID hiện vật
  bên dưới. Ví dụ:
    assets/audio/item-atk-hut.mp3
    assets/audio/item-camp-map.mp3
- Nếu file có tên khác (ví dụ `01-lan-na-nua.mp3`), chỉ cần khai báo ánh xạ
  trong mục `"files"` của `assets/audio/manifest.json`:
    "files": {
      "item-atk-hut": "01-lan-na-nua.mp3"
    }
- Nếu muốn đổi sang thư mục khác (ví dụ `assets/audio-nu/`), sửa `"basePath"`
  trong `assets/audio/manifest.json` hoặc `AUDIO_CONFIG.basePath` trong `js/data.js`.
- Khi một hiện vật chưa có file trong thư mục này, hệ thống tự động phát bằng
  giọng nữ trình duyệt (`Hoài My` / `Google Tiếng Việt`) và luôn giữ nguyên
  nút Play/Stop, phụ đề/mô tả và tự động dừng khi chuyển hiện vật.
  *(Phim trong rạp sử dụng trực tiếp video tư liệu `assets/video-viet-bac-1947.mp4`
  dài 05:12 kèm âm thanh gốc.)*

2. DANH SÁCH ĐẦY ĐỦ 23 HIỆN VẬT / TRANH TƯ LIỆU (artifacts)
------------------------------------------------------------------
[Phòng 1: Phòng Chiếu Phim Tư Liệu Lịch Sử]
- item-cinema-projector.mp3  : Máy chiếu phim nhựa 16mm lịch sử
- item-cinema-poster-1.mp3   : Áp phích phim: Đêm rời Hà Nội lên Việt Bắc

[Không gian 2 — Khu Tây: Căn cứ địa ATK]
- item-atk-hut.mp3           : Sa bàn Lán Nà Nưa & Phủ Chủ tịch ATK
- item-atk-bazooka.mp3       : Súng phóng lựu Bazooka & Đạn lõm Quân giới
- item-atk-radio.mp3         : Máy phát sóng Đài Tiếng nói Việt Nam & Điện đài ATK
- item-atk-press.mp3         : Máy in Typo quay tay & Báo Cứu Quốc chiến khu
- item-atk-lantern.mp3       : Đèn bão & Văn kiện Chỉ thị "Phá tan cuộc tiến công mùa đông"
- item-atk-wall-1.mp3        : Bức họa: Căn cứ Địa Việt Bắc — Thủ đô Gió Ngàn
- item-atk-wall-2.mp3        : Bức họa: Công binh xưởng trong hang đá Việt Bắc

[Không gian 2 — Khu Giữa: Chiến dịch Việt Bắc 1947]
- item-camp-map.mp3          : Sa bàn Bản đồ Chiến dịch Việt Bắc Thu - Đông 1947
- item-camp-boat.mp3         : Sa bàn Trận Pháo kích Sông Lô (Đoan Hùng — Khe Lau)
- item-camp-rifle.mp3        : Súng trường MAS-36 chiến lợi phẩm & K44 mặt trận Đường số 4
- item-camp-compass.mp3      : Địa bàn quân sự & Ống nhòm Chỉ huy Mặt trận Đường số 4
- item-camp-medal.mp3        : Huân chương Quân công & Thư khen Chiến sĩ Sông Lô
- item-camp-wall-1.mp3       : Bức họa: Chiến thắng Sông Lô Thu - Đông 1947
- item-camp-wall-2.mp3       : Bức họa: Phục kích Đèo Bông Lau — Đường số 4

[Không gian 2 — Khu Đông: Hậu phương & Chiến lợi phẩm]
- item-rear-parachute.mp3    : Vải dù & Balo quân Pháp thu tại Bắc Kạn (Chợ Đồn - Chợ Mới)
- item-rear-supply.mp3       : Gùi gạo tiếp tế & Bàn chông tre dân quân Việt Bắc
- item-rear-doc.mp3          : Sách "Bình dân học vụ" & Nhật ký Vườn không nhà trống
- item-rear-helmet.mp3       : Mũ Nan Ngụy Trang — Chiến dịch Việt Bắc 1947
- item-rear-drum.mp3         : Trống báo động dân quân & Cờ Quyết Thắng Việt Bắc
- item-rear-wall-1.mp3       : Bức họa: Dân công hỏa tuyến Việt Bắc trong đêm
- item-rear-wall-2.mp3       : Tư liệu: Toàn cảnh Chiến thắng Khe Lau & Bước ngoặt 1947

import type { BossCatalogEntry, BossId, BossState } from './types';

// V9 §3.2: Full 55 Regional Bosses (B1:16, F1:14, F2:12, F3:7, RF:6) + CH1_FINAL (VOID_01) = 56 Bosses
export const BOSS_CATALOG: Record<BossId, BossCatalogEntry> = {
  // === B1: TẦNG HẦM NGẦM (16 BOSS: BOSS_01 .. BOSS_16) ===
  BOSS_01: {
    id: 'BOSS_01', orderIndex: 1, floor: 'B1', roomId: 'B1_01', tier: 1, tierLabel: 'Tầng Hầm · B1_01',
    name: 'Lao Công Mù Bị Tha Hóa', maxHp: 2200, def: 30,
    phaseAttacks: 'Quét chổi diện rộng (360°), quăng xô nước độc làm chậm 40%',
    antiCheeseMechanic: 'Bất tử trong bóng tối; phải bật máy phát điện phụ để chiếu sáng mới đánh trúng.',
    dayUnlockTask: 'Sửa van áp suất bùn tại B1_01', style: 'brute', color: '#f97316', radius: 30,
  },
  BOSS_02: {
    id: 'BOSS_02', orderIndex: 2, floor: 'B1', roomId: 'B1_02', tier: 1, tierLabel: 'Tầng Hầm · B1_02',
    name: 'Kỹ Sư Điện Cao Thế Điên', maxHp: 1800, def: 20,
    phaseAttacks: 'Bắn dây điện giật liên hoàn, rải bẫy tụ điện phát nổ',
    antiCheeseMechanic: 'Né công thức cộng gộp: sát thương chí mạng vàoBoss kích phản đòn 20% giật ngược.',
    dayUnlockTask: 'Nối 4 mạch dây đồng màu ở B1_02', style: 'electric', color: '#facc15', radius: 28,
  },
  BOSS_03: {
    id: 'BOSS_03', orderIndex: 3, floor: 'B1', roomId: 'B1_03', tier: 1, tierLabel: 'Tầng Hầm · B1_03',
    name: 'Quái Vật Ống Nhiệt Sôi', maxHp: 2600, def: 45,
    phaseAttacks: 'Phun hơi nước bỏng làm mờ màn hình, đập búa sắt rung chấn',
    antiCheeseMechanic: 'Dưới 50% HP, xả hơi liên tục đốt sát thương theo giây nếu đứng quá gần.',
    dayUnlockTask: 'Xả van xả áp khẩn cấp tại B1_03', style: 'toxic', color: '#fb7185', radius: 32,
  },
  BOSS_04: {
    id: 'BOSS_04', orderIndex: 4, floor: 'B1', roomId: 'B1_04', tier: 1, tierLabel: 'Tầng Hầm · B1_04',
    name: 'Thực Thể Ống Cống B1', maxHp: 1950, def: 25,
    phaseAttacks: 'Triệu hồi xúc tu bùn đen trói chân, lặn ngụp trồi lên bất ngờ',
    antiCheeseMechanic: 'Không thể bị đẩy lùi; nếu ở lâu trong bùn bị trừ 2 INT/giây.',
    dayUnlockTask: 'Làm sạch lưới chắn rác B1_04', style: 'trapper', color: '#84cc16', radius: 30,
  },
  BOSS_05: {
    id: 'BOSS_05', orderIndex: 5, floor: 'B1', roomId: 'B1_05', tier: 1, tierLabel: 'Tầng Hầm · B1_05',
    name: 'Thủ Kho Sắt Vụn', maxHp: 2800, def: 60,
    phaseAttacks: 'Ném giàn giáo thép, dựng lô cốt chặn kỹ năng tầm xa',
    antiCheeseMechanic: 'Giáp sắt giảm 60% đạn từ xa; buộc phải áp sát phá giáp từ phía sau.',
    dayUnlockTask: 'Tìm chìa khóa xe nâng bị rơi tại B1_05', style: 'brute', color: '#94a3b8', radius: 33,
  },
  BOSS_06: {
    id: 'BOSS_06', orderIndex: 6, floor: 'B1', roomId: 'B1_06', tier: 2, tierLabel: 'Tầng Hầm · B1_06',
    name: 'Ác Linh Cán Bộ Văn Thư Mật', maxHp: 1650, def: 15,
    phaseAttacks: 'Ném giấy tờ sắc lẹm, gọi 4 bóng ma học bạ bao vây',
    antiCheeseMechanic: 'Tàng hình khi ngoài nón đèn pin; soi đèn đúng 2s mới hiện hình nhận sát thương.',
    dayUnlockTask: 'Xếp lại hồ sơ mật theo năm tại B1_06', style: 'caster', color: '#c084fc', radius: 28,
  },
  BOSS_07: {
    id: 'BOSS_07', orderIndex: 7, floor: 'B1', roomId: 'B1_07', tier: 2, tierLabel: 'Tầng Hầm · B1_07',
    name: 'Bác Sĩ Xác Chết', maxHp: 2100, def: 20,
    phaseAttacks: 'Phóng dao mổ tẩm độc, tự hồi phục HP nếu tiêu diệt con rối',
    antiCheeseMechanic: 'Nếu không dứt điểm trong 90s sẽ kích hoạt tự hủy toàn phòng.',
    dayUnlockTask: 'Đóng nắp các ngăn tủ lạnh B1_07', style: 'toxic', color: '#2dd4bf', radius: 29,
  },
  BOSS_08: {
    id: 'BOSS_08', orderIndex: 8, floor: 'B1', roomId: 'B1_08', tier: 2, tierLabel: 'Tầng Hầm · B1_08',
    name: 'Học Sinh Bị Bỏ Đói Năm 1998', maxHp: 1700, def: 10,
    phaseAttacks: 'Lao với tốc độ cực cao (300px/s), cắn hút máu hồi phục bản thân',
    antiCheeseMechanic: 'Tăng 50% tốc độ nếu người chơi cầm thức ăn (Hộp sữa) trong balo.',
    dayUnlockTask: 'Đưa một hộp sữa qua khe cửa B1_08', style: 'brute', color: '#ef4444', radius: 28,
  },
  BOSS_09: {
    id: 'BOSS_09', orderIndex: 9, floor: 'B1', roomId: 'B1_09', tier: 2, tierLabel: 'Tầng Hầm · B1_09',
    name: 'Cái Bóng Máy Chiếu Cũ', maxHp: 1850, def: 15,
    phaseAttacks: 'Chiếu ảnh ảo giác đánh lừa mắt, chớp sáng trắng làm mù 2s',
    antiCheeseMechanic: 'Mọi đòn đánh lên ảnh giả bị phản 30% sát thương vào người chơi.',
    dayUnlockTask: 'Thay bóng đèn chiếu phim cháy ở B1_09', style: 'mirror', color: '#e2e8f0', radius: 28,
  },
  BOSS_10: {
    id: 'BOSS_10', orderIndex: 10, floor: 'B1', roomId: 'B1_10', tier: 2, tierLabel: 'Tầng Hầm · B1_10',
    name: 'Rối Máy Nhạc Khúc Ma Ám', maxHp: 2050, def: 30,
    phaseAttacks: 'Phát sóng âm thanh vỡ kính trừ INT, nhảy xoay chém lưỡi dao',
    antiCheeseMechanic: 'Đánh trúng vào nhịp trống giúp nhân đôi sát thương gây ra.',
    dayUnlockTask: 'Lên dây cót máy hát đĩa than tại B1_10', style: 'acoustic', color: '#e879f9', radius: 30,
  },
  BOSS_11: {
    id: 'BOSS_11', orderIndex: 11, floor: 'B1', roomId: 'B1_11', tier: 2, tierLabel: 'Tầng Hầm · B1_11',
    name: 'Kẻ Thở Oxy Độc', maxHp: 2300, def: 35,
    phaseAttacks: 'Phun khói khí gas phủ kín phòng, kích nổ bằng tia lửa điện',
    antiCheeseMechanic: 'Không được dùng kỹ năng hỏa/điện trong phòng này nếu không muốn nổ cả sàn.',
    dayUnlockTask: 'Khóa van bình nén oxy rò rỉ ở B1_11', style: 'toxic', color: '#4ade80', radius: 30,
  },
  BOSS_12: {
    id: 'BOSS_12', orderIndex: 12, floor: 'B1', roomId: 'B1_12', tier: 2, tierLabel: 'Tầng Hầm · B1_12',
    name: 'Đống Tro Tàn Hóa Sinh', maxHp: 2150, def: 20,
    phaseAttacks: 'Phân tách thành 3 đống tro nhỏ khi còn 40% HP',
    antiCheeseMechanic: 'Bắt buộc tiêu diệt cả 3 mảnh trong vòng 10 giây, nếu không sẽ hợp nhất lại.',
    dayUnlockTask: 'Quét sạch đống tro đen tại B1_12', style: 'trapper', color: '#fb923c', radius: 30,
  },
  BOSS_13: {
    id: 'BOSS_13', orderIndex: 13, floor: 'B1', roomId: 'B1_13', tier: 2, tierLabel: 'Tầng Hầm · B1_13',
    name: 'Thực Tập Sinh Hóa Học Điên', maxHp: 1900, def: 15,
    phaseAttacks: 'Ném lọ axit ngẫu nhiên, uống thuốc biến khổng lồ tăng 100% ATK',
    antiCheeseMechanic: 'Có thể dùng kỹ năng phá vỡ lọ thuốc trên tay trước khi hắn uống.',
    dayUnlockTask: 'Đổ trung hòa dung dịch kiềm tại B1_13', style: 'toxic', color: '#a3e635', radius: 29,
  },
  BOSS_14: {
    id: 'BOSS_14', orderIndex: 14, floor: 'B1', roomId: 'B1_14', tier: 2, tierLabel: 'Tầng Hầm · B1_14',
    name: 'Đội Trưởng Đội Xây Dựng Ma', maxHp: 2700, def: 50,
    phaseAttacks: 'Đập búa tạ khoét nứt sàn nhà, gọi gạch đá rơi từ trần',
    antiCheeseMechanic: 'Các vết nứt sàn tồn tại đến cuối trận, thu hẹp dần chỗ đứng an toàn.',
    dayUnlockTask: 'Gỡ biển báo công trường nguy hiểm B1_14', style: 'brute', color: '#f59e0b', radius: 32,
  },
  BOSS_15: {
    id: 'BOSS_15', orderIndex: 15, floor: 'B1', roomId: 'B1_15', tier: 3, tierLabel: 'Tầng Hầm · B1_15',
    name: 'Vong Linh Thủ Quỹ Bị Oan', maxHp: 2400, def: 30,
    phaseAttacks: 'Bắn xu vàng sắc bén, khóa 1 vật phẩm túi đồ ngẫu nhiên',
    antiCheeseMechanic: 'Đòi hỏi phải trả lại thẻ nhân viên tìm thấy ở F1 để giảm 50% giáp của Boss.',
    dayUnlockTask: 'Ghi đủ bảng cân đối thu chi tại B1_15', style: 'caster', color: '#eab308', radius: 30,
  },
  BOSS_16: {
    id: 'BOSS_16', orderIndex: 16, floor: 'B1', roomId: 'B1_16', tier: 3, tierLabel: 'Tầng Hầm · B1_16',
    name: 'Bản Thể Đen Phòng Máy Bơm', maxHp: 3100, def: 45,
    phaseAttacks: 'Tạo sóng xung kích nước đẩy văng, bắn tia áp lực cắt ngang phòng',
    antiCheeseMechanic: 'Khiến toàn bộ tầng B1 mất điện tạm thời mỗi 25s trong giao tranh.',
    dayUnlockTask: 'Khởi động tuabin phụ lưu lượng nước B1_16', style: 'sentinel', color: '#38bdf8', radius: 34,
  },

  // === F1: TẦNG TRỆT (14 BOSS: BOSS_17 .. BOSS_30) ===
  BOSS_17: {
    id: 'BOSS_17', orderIndex: 17, floor: 'F1', roomId: 'F1_12', tier: 2, tierLabel: 'Tầng Trệt · F1_12',
    name: 'Tổng Giám Thị Khát Máu', maxHp: 2900, def: 40,
    phaseAttacks: 'Quất roi mây tầm xa, thổi còi triệu hồi 2 Sao Đỏ Biến Dị hỗ trợ',
    antiCheeseMechanic: 'Cấm tuyệt đối sử dụng Lướt [Q] khi đứng trong vùng ánh sáng đèn pin của hắn.',
    dayUnlockTask: 'Trộm chìa khóa phòng Giám Thị khi ông vắng mặt (F1_12)', style: 'sentinel', color: '#f43f5e', radius: 32,
  },
  BOSS_18: {
    id: 'BOSS_18', orderIndex: 18, floor: 'F1', roomId: 'F1_14', tier: 2, tierLabel: 'Tầng Trệt · F1_14',
    name: 'Y Tá Đêm Khuyên Nhủ', maxHp: 2250, def: 20,
    phaseAttacks: 'Phóng kim tiêm khổng lồ gây xuất huyết, tiêm thuốc ngủ trừ 20 INT',
    antiCheeseMechanic: 'Hồi máu rất nhanh nếu người chơi không phá hủy tủ thuốc y tế trước.',
    dayUnlockTask: 'Kiểm kê hạn sử dụng băng gạc tại F1_14', style: 'toxic', color: '#34d399', radius: 29,
  },
  BOSS_19: {
    id: 'BOSS_19', orderIndex: 19, floor: 'F1', roomId: 'F1_01', tier: 1, tierLabel: 'Tầng Trệt · F1_01',
    name: 'Bác Bảo Vệ Đêm Khuya', maxHp: 2500, def: 45,
    phaseAttacks: 'Quất dùi cui điện gây choáng 1.5s, chiếu pha đèn cao áp làm lóa mắt',
    antiCheeseMechanic: 'Tăng gấp đôi sát thương vào người chơi nếu mở đèn pin trực diện mặt bác.',
    dayUnlockTask: 'Giúp bác dọn lá khô sân trước F1_01', style: 'electric', color: '#fbbf24', radius: 31,
  },
  BOSS_20: {
    id: 'BOSS_20', orderIndex: 20, floor: 'F1', roomId: 'F1_02', tier: 1, tierLabel: 'Tầng Trệt · F1_02',
    name: 'Ma Sân Cờ Không Đầu', maxHp: 2100, def: 25,
    phaseAttacks: 'Kéo lê cột cờ quét ngang sân, triệu hồi bóng học sinh đứng nghiêm chào cờ',
    antiCheeseMechanic: 'Phải đứng im trong vòng tròn cờ khi có hiệu lệnh chào cờ để tránh đòn tất sát.',
    dayUnlockTask: 'Tháo lá cờ rách thay cờ mới ở F1_02', style: 'sentinel', color: '#e2e8f0', radius: 30,
  },
  BOSS_21: {
    id: 'BOSS_21', orderIndex: 21, floor: 'F1', roomId: 'F1_20', tier: 2, tierLabel: 'Tầng Trệt · F1_20',
    name: 'Đầu Bếp Bếp Chảo Khổng Lồ', maxHp: 3200, def: 50,
    phaseAttacks: 'Đập chảo gang gây sóng chấn động, vẩy dầu sôi trên khắp mặt sàn',
    antiCheeseMechanic: 'Miễn nhiễm sát thương mặt trước do mang tạp dề thép.',
    dayUnlockTask: 'Tìm công thức gia vị bí truyền tại F1_20', style: 'brute', color: '#f97316', radius: 33,
  },
  BOSS_22: {
    id: 'BOSS_22', orderIndex: 22, floor: 'F1', roomId: 'F1_28', tier: 2, tierLabel: 'Tầng Trệt · F1_28',
    name: 'Thủ Thư Căng-Tin Bị Nguyền', maxHp: 1950, def: 20,
    phaseAttacks: 'Bắn hàng loạt chai thủy tinh nước ngọt nổ mảnh, ném khay ăn sắt',
    antiCheeseMechanic: 'Các mảnh vỡ thủy tinh trên sàn gây chảy máu nếu không đi chậm [C].',
    dayUnlockTask: 'Sắp xếp khay cơm gọn gàng tại F1_28', style: 'trapper', color: '#38bdf8', radius: 29,
  },
  BOSS_23: {
    id: 'BOSS_23', orderIndex: 23, floor: 'F1', roomId: 'F1_40', tier: 2, tierLabel: 'Tầng Trệt · F1_40',
    name: 'Giáo Viên Chủ Nhiệm Cũ (Khối 10)', maxHp: 2450, def: 30,
    phaseAttacks: 'Triệu hồi sổ đầu bài ghi tên gây hiệu ứng câm lặng kỹ năng Z/X',
    antiCheeseMechanic: 'Buộc phải hạ gục trong 120s trước khi cả lớp bị biến thành Zombie.',
    dayUnlockTask: 'Nộp đủ bài tập nhóm 10A1–10A10 tại F1_40', style: 'caster', color: '#818cf8', radius: 30,
  },
  BOSS_24: {
    id: 'BOSS_24', orderIndex: 24, floor: 'F1', roomId: 'F1_44', tier: 2, tierLabel: 'Tầng Trệt · F1_44',
    name: 'Thần Chết Nhà Vệ Sinh Nữ', maxHp: 1800, def: 15,
    phaseAttacks: 'Bò lồm cồm tốc độ cao từ các buồng vệ sinh, thét gào trừ 30 INT',
    antiCheeseMechanic: 'Liên tục dịch chuyển tức thời qua các vũng nước đọng trên sàn.',
    dayUnlockTask: 'Đóng toàn bộ vòi nước chảy tràn F1_44', style: 'acoustic', color: '#c084fc', radius: 28,
  },
  BOSS_25: {
    id: 'BOSS_25', orderIndex: 25, floor: 'F1', roomId: 'F1_50', tier: 2, tierLabel: 'Tầng Trệt · F1_50',
    name: 'Huấn Luyện Viên Thể Hình Điên', maxHp: 3400, def: 55,
    phaseAttacks: 'Quăng tạ tay 20kg, húc lao xuyên tường sân tập',
    antiCheeseMechanic: 'Phải lừa hắn lao vào cột bê tông để tự làm choáng 3 giây.',
    dayUnlockTask: 'Xếp tạ theo cân nặng chuẩn ở F1_50', style: 'brute', color: '#fb923c', radius: 34,
  },
  BOSS_26: {
    id: 'BOSS_26', orderIndex: 26, floor: 'F1', roomId: 'F1_55', tier: 2, tierLabel: 'Tầng Trệt · F1_55',
    name: 'Vận Động Viên Bóng Chuyền Ma', maxHp: 2650, def: 30,
    phaseAttacks: 'Phát bóng nảy tường siêu tốc, nhảy đập bóng tạo sóng xung kích 360°',
    antiCheeseMechanic: 'Phải đánh trả lại quả bóng của hắn bằng đòn M1 để phá giáp.',
    dayUnlockTask: 'Bơm căng 5 quả bóng xẹp tại F1_55', style: 'brute', color: '#fb7185', radius: 30,
  },
  BOSS_27: {
    id: 'BOSS_27', orderIndex: 27, floor: 'F1', roomId: 'F1_56', tier: 3, tierLabel: 'Tầng Trệt · F1_56',
    name: 'Giáo Viên Thể Chất Ám Ảnh', maxHp: 3800, def: 60,
    phaseAttacks: 'Ép chạy bền (đứng im > 1.5s dính sát thương), ném còi siêu âm gây choáng',
    antiCheeseMechanic: 'Tăng gấp đôi sát thương gây ra theo tốc độ di chuyển hiện tại của người chơi.',
    dayUnlockTask: 'Hoàn thành bài kiểm tra chạy 3 vòng sân F1_56', style: 'acoustic', color: '#f43f5e', radius: 34,
  },
  BOSS_28: {
    id: 'BOSS_28', orderIndex: 28, floor: 'F1', roomId: 'F1_54', tier: 2, tierLabel: 'Tầng Trệt · F1_54',
    name: 'Diễn Viên Kịch Mất Trí', maxHp: 2350, def: 25,
    phaseAttacks: 'Thay 3 mặt nạ cảm xúc (Vui: Hồi máu, Giận: x2 ATK, Buồn: Trừ INT)',
    antiCheeseMechanic: 'Đánh trúng vào mặt nạ Buồn sẽ khiến Boss tự phát nổ sát thương lớn.',
    dayUnlockTask: 'Sắp xếp đạo cụ sân khấu theo kịch bản F1_54', style: 'mirror', color: '#e879f9', radius: 30,
  },
  BOSS_29: {
    id: 'BOSS_29', orderIndex: 29, floor: 'F1', roomId: 'F1_10', tier: 3, tierLabel: 'Tầng Trệt · F1_10',
    name: 'Phó Hiệu Trưởng Khắc Nghiệt', maxHp: 3500, def: 50,
    phaseAttacks: 'Triệu hồi nội quy vàng ép giới hạn vùng chạy, phóng bút mực đen xuyên người',
    antiCheeseMechanic: 'Vi phạm đứng ngoài vòng nội quy sẽ bị khóa toàn bộ kỹ năng 5s.',
    dayUnlockTask: 'Ký duyệt 10 tờ đơn xin phép giả ở F1_10', style: 'caster', color: '#facc15', radius: 33,
  },
  BOSS_30: {
    id: 'BOSS_30', orderIndex: 30, floor: 'F1', roomId: 'F1_35', tier: 2, tierLabel: 'Tầng Trệt · F1_35',
    name: 'Cái Bóng Bảng Phấn 10A5', maxHp: 2150, def: 20,
    phaseAttacks: 'Tạo bão bụi phấn che khuất màn hình, phóng thước gỗ dài 15m',
    antiCheeseMechanic: 'Dùng khăn lau bảng (tương tác M2) để xóa sạch đòn bão phấn.',
    dayUnlockTask: 'Lau sạch toàn bộ bảng đen lớp 10A5 (F1_35)', style: 'trapper', color: '#cbd5e1', radius: 29,
  },

  // === F2: TẦNG 2 (12 BOSS: BOSS_31 .. BOSS_42) ===
  BOSS_31: {
    id: 'BOSS_31', orderIndex: 31, floor: 'F2', roomId: 'F2_15', tier: 2, tierLabel: 'Tầng 2 · F2_15',
    name: 'Giáo Viên Vật Lý (Từ Trường)', maxHp: 2850, def: 35,
    phaseAttacks: 'Tạo hố đen hút người chơi, phóng tia từ trường điện cực âm/dương',
    antiCheeseMechanic: 'Giữ chặt khoảng cách; tiếp cận gần bị đẩy văng tức thì.',
    dayUnlockTask: 'Cân bằng 2 cực nam châm điện tại F2_15', style: 'electric', color: '#38bdf8', radius: 31,
  },
  BOSS_32: {
    id: 'BOSS_32', orderIndex: 32, floor: 'F2', roomId: 'F2_16', tier: 2, tierLabel: 'Tầng 2 · F2_16',
    name: 'Giáo Viên Hóa Học (Axit)', maxHp: 2700, def: 25,
    phaseAttacks: 'Ném bình thủy tinh chứa khí độc tím trừ INT, tạo vũng axit ăn mòn giáp DEF',
    antiCheeseMechanic: 'Đòn tấn công thường kích nổ khí độc gây sát thương lan.',
    dayUnlockTask: 'Pha chế dung dịch trung hòa pH=7 ở F2_16', style: 'toxic', color: '#a3e635', radius: 30,
  },
  BOSS_33: {
    id: 'BOSS_33', orderIndex: 33, floor: 'F2', roomId: 'F2_17', tier: 2, tierLabel: 'Tầng 2 · F2_17',
    name: 'Giáo Viên Sinh Học (Dây Leo)', maxHp: 3100, def: 40,
    phaseAttacks: 'Gọi rễ cây trói chân từ mặt sàn, rải bào tử nấm gây ngạt',
    antiCheeseMechanic: 'Hồi máu liên tục khi đứng gần các chậu cây cảnh trong phòng.',
    dayUnlockTask: 'Cắt tỉa rễ cây mọc lấn lối đi F2_17', style: 'trapper', color: '#22c55e', radius: 31,
  },
  BOSS_34: {
    id: 'BOSS_34', orderIndex: 34, floor: 'F2', roomId: 'F2_30', tier: 2, tierLabel: 'Tầng 2 · F2_30',
    name: 'Họa Sĩ Vẽ Bóng Tối', maxHp: 2500, def: 20,
    phaseAttacks: 'Tạt sơn đen làm đen thui 60% góc màn hình, triệu hồi tranh vẽ sống dậy',
    antiCheeseMechanic: 'Phải chạy ra khu vực vòi nước/dầu hỏa để rửa sạch lớp sơn đen.',
    dayUnlockTask: 'Rửa sạch cọ vẽ vương màu đen tại F2_30', style: 'mirror', color: '#e879f9', radius: 30,
  },
  BOSS_35: {
    id: 'BOSS_35', orderIndex: 35, floor: 'F2', roomId: 'F2_32', tier: 2, tierLabel: 'Tầng 2 · F2_32',
    name: 'Nghệ Sĩ Đàn Piano Gãy', maxHp: 2600, def: 25,
    phaseAttacks: 'Bắn sóng âm nốt nhạc xuyên tường, tạo vụ nổ âm thanh theo phách 4/4',
    antiCheeseMechanic: 'Nghe nhịp đếm ngược của đàn; né ở phách thứ 4 để tránh toàn bộ đòn.',
    dayUnlockTask: 'Chỉnh lại 3 phím đàn Piano bị kẹt ở F2_32', style: 'acoustic', color: '#c084fc', radius: 30,
  },
  BOSS_36: {
    id: 'BOSS_36', orderIndex: 36, floor: 'F2', roomId: 'F2_28', tier: 2, tierLabel: 'Tầng 2 · F2_28',
    name: 'Thủ Thư Câm Lặng Thư Viện', maxHp: 2950, def: 35,
    phaseAttacks: 'Khóa kỹ năng tạo tiếng động, lao tới chém nếu người chơi phát sóng âm >5m',
    antiCheeseMechanic: 'Độ khó tỷ lệ thuận với độ ồn; bắt buộc phải đi rón rén [C] để đánh lén.',
    dayUnlockTask: 'Xếp đúng 4 đầu sách kinh điển tại kệ số 3 (F2_28)', style: 'sentinel', color: '#f59e0b', radius: 31,
  },
  BOSS_37: {
    id: 'BOSS_37', orderIndex: 37, floor: 'F2', roomId: 'F2_05', tier: 2, tierLabel: 'Tầng 2 · F2_05',
    name: 'Giáo Viên Ngữ Văn (Mực Đen)', maxHp: 2400, def: 20,
    phaseAttacks: 'Phóng các câu văn nguyền rủa bào mòn thẳng INT, triệu hồi nhân vật văn học',
    antiCheeseMechanic: 'Nếu INT xuống dưới 30%, Boss biến thành bất tử trong 10 giây.',
    dayUnlockTask: 'Hoàn thành bài phân tích thơ trên bảng F2_05', style: 'caster', color: '#a855f7', radius: 30,
  },
  BOSS_38: {
    id: 'BOSS_38', orderIndex: 38, floor: 'F2', roomId: 'F2_08', tier: 2, tierLabel: 'Tầng 2 · F2_08',
    name: 'Giáo Viên Tiếng Anh (Phản Xạ)', maxHp: 2550, def: 25,
    phaseAttacks: 'Hô "FREEZE" / "RUN" (phản ứng trong 0.8s); làm sai nhận 100 sát thương sét',
    antiCheeseMechanic: 'Lệnh liên hoàn dồn dập hơn ở Phase 2 (dưới 50% HP).',
    dayUnlockTask: 'Nghe băng cassette dịch đúng 3 từ khóa F2_08', style: 'electric', color: '#38bdf8', radius: 30,
  },
  BOSS_39: {
    id: 'BOSS_39', orderIndex: 39, floor: 'F2', roomId: 'F2_35', tier: 1, tierLabel: 'Tầng 2 · F2_35',
    name: 'Thợ Mộc Máy Cưa Xưởng Gỗ', maxHp: 3300, def: 50,
    phaseAttacks: 'Quăng lưỡi cưa tròn bật tường liên hoàn, rải mùn cưa gây vấp ngã',
    antiCheeseMechanic: 'Phải dẫn dụ lưỡi cưa cắt đứt dây điện nối của máy chủ xưởng.',
    dayUnlockTask: 'Ngắt cầu dao máy cưa bàn công nghiệp ở F2_35', style: 'brute', color: '#f97316', radius: 33,
  },
  BOSS_40: {
    id: 'BOSS_40', orderIndex: 40, floor: 'F2', roomId: 'F2_42', tier: 1, tierLabel: 'Tầng 2 · F2_42',
    name: 'Giáo Viên Sử-Địa (Sa Bàn)', maxHp: 3050, def: 45,
    phaseAttacks: 'Tạo vết nứt địa chấn chia cắt sàn đấu, bắn mưa tên cổ đại',
    antiCheeseMechanic: 'Thu hẹp bản đồ theo thời gian thực thành 4 ô vuông nhỏ.',
    dayUnlockTask: 'Ghép 3 mảnh bản đồ rách trên sa bàn F2_42', style: 'trapper', color: '#eab308', radius: 31,
  },
  BOSS_41: {
    id: 'BOSS_41', orderIndex: 41, floor: 'F2', roomId: 'F2_48', tier: 2, tierLabel: 'Tầng 2 · F2_48',
    name: 'Thực Thể Vườn Kính Đột Biến', maxHp: 2800, def: 30,
    phaseAttacks: 'Hấp thụ ánh sáng mặt trời/trăng hồi máu, bắn gai hoa hồng xuyên giáp',
    antiCheeseMechanic: 'Phải phá vỡ các tấm kính trần (M1) để dập tắt ánh sáng hỗ trợ.',
    dayUnlockTask: 'Tưới nước héo bằng bình phun thuốc sâu F2_48', style: 'toxic', color: '#4ade80', radius: 31,
  },
  BOSS_42: {
    id: 'BOSS_42', orderIndex: 42, floor: 'F2', roomId: 'F2_20', tier: 2, tierLabel: 'Tầng 2 · F2_20',
    name: 'Lớp Trưởng Khối 11 Biến Chất', maxHp: 2300, def: 30,
    phaseAttacks: 'Phát lệnh gọi cả 30 bóng ma học sinh xung kích đồng loạt',
    antiCheeseMechanic: 'Gắn thẻ phạt khiến người chơi bị dính hiệu ứng chậm 30% toàn thời gian.',
    dayUnlockTask: 'Thu hồi toàn bộ sổ điểm danh lớp 11A tại F2_20', style: 'sentinel', color: '#fb7185', radius: 29,
  },

  // === F3: TẦNG 3 (7 BOSS: BOSS_43 .. BOSS_49) ===
  BOSS_43: {
    id: 'BOSS_43', orderIndex: 43, floor: 'F3', roomId: 'F3_05', tier: 3, tierLabel: 'Tầng 3 · F3_05',
    name: 'Giáo Viên Tin Học (Ma Trận Glitch)', maxHp: 3400, def: 40,
    phaseAttacks: 'Đảo phím WASD (W thành S, A thành D) trong 3s, quét tường lửa Firewall ngang sàn',
    antiCheeseMechanic: 'Tạo ra 2 phân thân mã nhị phân giống hệt, đánh nhầm sẽ bị hồi 10% máu cho Boss.',
    dayUnlockTask: 'Gõ lệnh OVERRIDE_ROOT trên máy chủ chính F3_05', style: 'electric', color: '#22d3ee', radius: 32,
  },
  BOSS_44: {
    id: 'BOSS_44', orderIndex: 44, floor: 'F3', roomId: 'F3_08', tier: 3, tierLabel: 'Tầng 3 · F3_08',
    name: 'Quản Trị Mạng Vô Diện (Server)', maxHp: 3700, def: 50,
    phaseAttacks: 'Bắn dây cáp mạng trói cứng, cắt nguồn ánh sáng phòng trong 10 giây',
    antiCheeseMechanic: 'Khi mất điện, mọi sát thương người chơi gây ra giảm 80%.',
    dayUnlockTask: 'Khởi động lại bộ định tuyến trung tâm F3_08', style: 'electric', color: '#06b6d4', radius: 33,
  },
  BOSS_45: {
    id: 'BOSS_45', orderIndex: 45, floor: 'F3', roomId: 'F3_12', tier: 2, tierLabel: 'Tầng 3 · F3_12',
    name: 'Giáo Viên Toán Học (Đại Số & Hình)', maxHp: 3200, def: 35,
    phaseAttacks: 'Bắn tia laser đường phân giác, mở vùng phương trình bậc hai (đứng sai nghiệm nổ 120 dmg)',
    antiCheeseMechanic: 'Ném khối cầu đa diện nảy bật tường liên tục suốt toàn trận.',
    dayUnlockTask: 'Giải hệ 3 phương trình bậc hai trên bảng F3_12', style: 'caster', color: '#818cf8', radius: 32,
  },
  BOSS_46: {
    id: 'BOSS_46', orderIndex: 46, floor: 'F3', roomId: 'F3_18', tier: 3, tierLabel: 'Tầng 3 · F3_18',
    name: 'Giám Thị Trưởng Khối 12', maxHp: 4100, def: 65,
    phaseAttacks: 'Triệu hồi rào chắn sắt chia đôi phòng, tung cú húc xuyên thấu',
    antiCheeseMechanic: 'Lập lá chắn miễn thương khi máu xuống mốc 75%, 50% và 25%.',
    dayUnlockTask: 'Xé bỏ tờ danh sách cấm thi tại văn phòng F3_18', style: 'sentinel', color: '#fb7185', radius: 34,
  },
  BOSS_47: {
    id: 'BOSS_47', orderIndex: 47, floor: 'F3', roomId: 'F3_22', tier: 3, tierLabel: 'Tầng 3 · F3_22',
    name: 'Bóng Ma Phòng Khảo Thí', maxHp: 2950, def: 25,
    phaseAttacks: 'Tạo áp lực đồng hồ đếm ngược 60s phải giải xong 5 câu đố, ném tập đề thi cắt da',
    antiCheeseMechanic: 'Cấm toàn bộ hồi máu từ kỹ năng hoặc vật phẩm trong phòng này.',
    dayUnlockTask: 'Niêm phong túi đựng đề thi quốc gia ở F3_22', style: 'caster', color: '#c084fc', radius: 30,
  },
  BOSS_48: {
    id: 'BOSS_48', orderIndex: 48, floor: 'F3', roomId: 'F3_26', tier: 3, tierLabel: 'Tầng 3 · F3_26',
    name: 'Kẻ Lưu Trữ Điểm Số', maxHp: 3350, def: 45,
    phaseAttacks: 'Xóa sạch chỉ số cộng thêm từ Trang bị trong 8 giây, triệu hồi kẹp giấy khổng lồ',
    antiCheeseMechanic: 'Trực tiếp sử dụng chính kỹ năng của nhân vật người chơi chống lại họ.',
    dayUnlockTask: 'Sửa điểm 0 thành 10 trong sổ cái F3_26', style: 'mirror', color: '#fbbf24', radius: 32,
  },
  BOSS_49: {
    id: 'BOSS_49', orderIndex: 49, floor: 'F3', roomId: 'F3_30', tier: 3, tierLabel: 'Tầng 3 · F3_30',
    name: 'Thực Thể Đài Phát Thanh', maxHp: 2800, def: 30,
    phaseAttacks: 'Phát tần số siêu âm rung lắc khung hình toàn tầng, gọi toàn bộ quái quanh tới hỗ trợ',
    antiCheeseMechanic: 'Bắt buộc phải đập vỡ 4 chiếc loa ở 4 góc phòng trước khi đánh Boss.',
    dayUnlockTask: 'Rút phích cắm micro đài phát thanh F3_30', style: 'acoustic', color: '#e879f9', radius: 31,
  },

  // === RF: SÂN THƯỢNG & MÁI NHÀ (6 BOSS: BOSS_50 .. BOSS_55) ===
  BOSS_50: {
    id: 'BOSS_50', orderIndex: 50, floor: 'RF', roomId: 'RF_02', tier: 3, tierLabel: 'Sân Thượng · RF_02',
    name: 'Bóng Ma Cửa Sân Thượng', maxHp: 3600, def: 45,
    phaseAttacks: 'Thổi gió bão đẩy văng nhân vật ra sát lan can, triệu hồi sét đánh điểm',
    antiCheeseMechanic: 'Nếu bị thổi văng khỏi lan can sẽ rơi thẳng xuống tầng 3 và mất 50% HP.',
    dayUnlockTask: 'Cắt ổ khóa rỉ sét cửa lên mái RF_02', style: 'sentinel', color: '#38bdf8', radius: 33,
  },
  BOSS_51: {
    id: 'BOSS_51', orderIndex: 51, floor: 'RF', roomId: 'RF_06', tier: 3, tierLabel: 'Sân Thượng · RF_06',
    name: 'Quái Vật Tháp Nước Gỉ', maxHp: 4500, def: 70,
    phaseAttacks: 'Phun vòi rồng áp lực cao, thả đỉa kim loại bám hút DEF liên tục',
    antiCheeseMechanic: 'Áp sát liên tục làm giảm tốc độ phun; nấp sau ống dẫn để tránh vòi rồng.',
    dayUnlockTask: 'Vặn mở van xả đáy bồn nước inox RF_06', style: 'brute', color: '#94a3b8', radius: 35,
  },
  BOSS_52: {
    id: 'BOSS_52', orderIndex: 52, floor: 'RF', roomId: 'RF_08', tier: 3, tierLabel: 'Sân Thượng · RF_08',
    name: 'Kẻ Canh Gác Cột Thu Lôi', maxHp: 3900, def: 50,
    phaseAttacks: 'Gọi sét đánh liên hoàn (5 tia/lần), tạo lưới điện từ cắt ngang mái nhà',
    antiCheeseMechanic: 'Các kỹ năng kim loại của nhân vật bị hút sét tăng 50% sát thương nhận vào.',
    dayUnlockTask: 'Nối dây tiếp đất chống sét tại RF_08', style: 'electric', color: '#facc15', radius: 33,
  },
  BOSS_53: {
    id: 'BOSS_53', orderIndex: 53, floor: 'RF', roomId: 'RF_10', tier: 3, tierLabel: 'Sân Thượng · RF_10',
    name: 'Học Sinh Tự Sát Năm 2005', maxHp: 3400, def: 30,
    phaseAttacks: 'Gây ám ảnh trừ 40 INT mỗi khi nhìn thẳng mặt hắn, lao ôm bom cảm tử',
    antiCheeseMechanic: 'Phải quay lưng lại (tắt đèn pin hướng về phía Boss) khi hắn hú lên.',
    dayUnlockTask: 'Đặt bó hoa cúc trắng cạnh lan can RF_10', style: 'acoustic', color: '#e2e8f0', radius: 31,
  },
  BOSS_54: {
    id: 'BOSS_54', orderIndex: 54, floor: 'RF', roomId: 'RF_12', tier: 3, tierLabel: 'Sân Thượng · RF_12',
    name: 'Thiên Văn Gia Điên Loạn', maxHp: 4200, def: 45,
    phaseAttacks: 'Triệu hồi thiên thạch lửa rơi từ bầu trời, bẻ cong ánh sáng làm loạn Minimap',
    antiCheeseMechanic: 'Phòng không có vật cản để nấp; đòi hỏi lướt Q né thiên thạch chính xác.',
    dayUnlockTask: 'Xoay kính thiên văn hướng về sao Bắc Đẩu RF_12', style: 'caster', color: '#818cf8', radius: 34,
  },
  BOSS_55: {
    id: 'BOSS_55', orderIndex: 55, floor: 'RF', roomId: 'RF_01', tier: 3, tierLabel: 'Sân Thượng · RF_01',
    name: 'Hộ Vệ Cổng Mái Toàn Trường', maxHp: 5500, def: 80,
    phaseAttacks: 'Hợp nhất sức mạnh sấm sét, gió bão & sóng âm từ toàn trường; hóa điên ở <20% HP',
    antiCheeseMechanic: 'Bất tử cho tới khi 54 Boss khác trên toàn trường đã bị hạ gục? Mở phong ấn khi phá khóa sân thượng.',
    dayUnlockTask: 'Tìm 3 mảnh dấu ấn mái trường trên các góc sân thượng (RF_01)', style: 'sentinel', color: '#f43f5e', radius: 38,
  },

  // === VOID_01: ĐẠI TRÙM CUỐI CHƯƠNG 1 ===
  CH1_FINAL: {
    id: 'CH1_FINAL', orderIndex: 56, floor: 'VOID', roomId: 'VOID_01', tier: 3, tierLabel: 'CH1_FINAL · Căn Phòng Không Tồn Tại',
    name: 'Bản Thể Hắc Ám (Corrupted Self)', maxHp: 8888, def: 75,
    phaseAttacks: 'Giai đoạn 1: Phản chiếu 1:1 chiêu Z/X/Q trong 0.1s. Giai đoạn 2 (<50%): Xúc tu Hư Vô, Khóa Hồi Máu, 5 Bóng Ma Linh Thú & Tia Chết Hư Vô Tận Diệt 360°!',
    antiCheeseMechanic: 'Bào mòn kép cả HP lẫn INT; bắt buộc dùng Q (I-frame) né tia quét 360° Hư Vô Tận Diệt.',
    dayUnlockTask: 'Đánh bại toàn bộ 55 Boss & thu thập 5 Chìa Khóa Không Tồn Tại vào VOID_01',
    style: 'mirror', color: '#f43f5e', radius: 36,
  },
};

export const REGIONAL_BOSS_IDS: BossId[] = Array.from({ length: 55 }, (_, i) =>
  (`BOSS_${String(i + 1).padStart(2, '0')}`) as BossId,
);

export const BOSS_ORDER: BossId[] = [...REGIONAL_BOSS_IDS, 'CH1_FINAL'];

export const BOSS_BY_ROOM_ID: Record<string, BossCatalogEntry> = Object.values(BOSS_CATALOG).reduce(
  (acc, b) => {
    acc[b.roomId] = b;
    return acc;
  },
  {} as Record<string, BossCatalogEntry>,
);

export function getSealedBossIds(unlockedBossIds: BossId[], quickArenaMode = false): BossId[] {
  if (quickArenaMode) return [];
  const unlockedSet = new Set(unlockedBossIds);
  return REGIONAL_BOSS_IDS.filter((id) => !unlockedSet.has(id));
}

export function createAllNightBosses(
  nextIdFn: () => number,
  defeatedBossIds: BossId[] = [],
  roomCenters: Record<string, { x: number; y: number }>,
): Record<BossId, BossState> {
  const defeatedSet = new Set(defeatedBossIds);
  const result = {} as Record<BossId, BossState>;

  for (const id of BOSS_ORDER) {
    const meta = BOSS_CATALOG[id];
    const isDefeated = defeatedSet.has(id);
    const center = roomCenters[meta.roomId] ?? { x: 400, y: 300 };
    result[id] = {
      id: nextIdFn(),
      bossKind: id,
      floor: meta.floor,
      tier: meta.tier,
      tierLabel: meta.tierLabel,
      name: meta.name,
      roomId: meta.roomId,
      active: false,
      defeated: isDefeated,
      x: center.x,
      y: center.y,
      vx: 0,
      vy: 0,
      radius: meta.radius,
      hp: isDefeated ? 0 : meta.maxHp,
      maxHp: meta.maxHp,
      def: meta.def,
      phase: 1,
      enrageTimer: id === 'BOSS_07' ? 90 : id === 'BOSS_23' || id === 'BOSS_47' ? 120 : 180,
      enraged: false,
      phaseTransitionTimer: 0,
      stunTimer: 0,
      hitFlash: 0,
      actionTimer: 1.8,
      basicAttackTimer: 1.6,
      warnings: [],
      chargeVx: 0,
      chargeVy: 0,
      chargeTimer: 0,
    };
  }

  return result;
}

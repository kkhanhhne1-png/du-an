import { BOSS_BY_ROOM_ID } from './bosses';
import type { EnemyArchetypeId, FloorId, RoomSpec168 } from './types';

function makeB1Rooms(): RoomSpec168[] {
  const names: Array<[string, string, string]> = [
    ['Hầm Bơm Bùn & Máy Phát Phụ', 'Bồn lọc bùn, máy phát phụ gỉ sét, đèn nhấp nháy', 'Bóng tối bất tử: bật đèn phụ để phá giáp BOSS_01'],
    ['Trạm Biến Áp Cao Thế Ngầm', 'Tủ tụ điện 22kV, cuộn dây đồng trần', 'Giật điện liên hoàn & bẫy tụ điện (BOSS_02)'],
    ['Phòng Lò Hơi & Ống Nhiệt', 'Nồi hơi áp suất, van xả hơi mù mịt', 'Phun hơi bỏng mờ mắt & rung chấn (BOSS_03)'],
    ['Hành Lang Ống Cống Thoát Nước', 'Sàn ngập bùn, lưới chắn rác', 'Xúc tu bùn trói chân & trừ INT (BOSS_04)'],
    ['Kho Vật Tư Sắt Vụn', 'Giàn giáo thép, xe nâng hỏng, thùng sắt', 'Giáp sắt giảm 60% sát thương tầm xa (BOSS_05)'],
    ['Kho Lưu Trữ Học Bạ Mật', 'Kệ sắt hồ sơ từ năm 1985–2010', 'Tàng hình ngoài nón đèn pin (BOSS_06)'],
    ['Phòng Bảo Quản Mẫu Sinh Hóa', 'Tủ lạnh y khoa âm độ, khay dao mổ', 'Giới hạn 90s trước khi tự hủy toàn phòng (BOSS_07)'],
    ['Xà Lim Kỷ Luật Cũ (1998)', 'Song sắt gỉ, khay cơm mốc, vết cào', 'Áp sát tốc độ 300px/s, hút máu (BOSS_08)'],
    ['Kho Máy Chiếu & Cuộn Phim', 'Máy chiếu 35mm, màn vải rách', 'Tạo ảnh ảo phản 30% sát thương (BOSS_09)'],
    ['Phòng Nhạc Cụ Hầm Bị Khóa', 'Máy hát đĩa than, kèn đồng méo', 'Nhịp trống x2 sát thương nếu đánh chuẩn (BOSS_10)'],
    ['Trạm Nén Khí Oxy Y Tế', 'Bình khí nén áp suất cao, khí gas rò', 'Cấm đòn điện/hỏa kẻo kích nổ cả phòng (BOSS_11)'],
    ['Lò Đốt Tài Liệu Hủy', 'Tro đen dày đặc, ống khói ngầm', 'Phân tách 3 mảnh tro ở 40% HP (BOSS_12)'],
    ['Phòng Pha Chế Hóa Chất Ngầm', 'Giá ống nghiệm axit đậm đặc', 'Phá lọ thuốc trên tay trước khi Boss uống (BOSS_13)'],
    ['Khu Bảo Trì Kết Cấu Móng', 'Cột bê tông nứt, búa tạ công trường', 'Vết nứt sàn vĩnh viễn thu hẹp chỗ đứng (BOSS_14)'],
    ['Hầm Két Quỹ Trường Cũ', 'Két sắt ngân hàng, sổ thu chi ố vàng', 'Bắn xu vàng & khóa vật phẩm túi đồ (BOSS_15)'],
    ['Trạm Bơm Nước Tổng & Cầu Thang B1', 'Tuabin khổng lồ, cầu thang lên Tầng Trệt & Chìa Khóa #2', 'Ngắt điện toàn tầng B1 mỗi 25s (BOSS_16)'],
  ];

  return names.map(([name, propsDesc, nightDesc], idx) => {
    const id = `B1_${String(idx + 1).padStart(2, '0')}`;
    const boss = BOSS_BY_ROOM_ID[id];
    return {
      id,
      index: idx + 1,
      floor: 'B1',
      wing: 'Tầng Hầm Kỹ Thuật (B1)',
      name,
      propsDesc,
      dayTaskDesc: boss ? boss.dayUnlockTask : 'Kiểm tra hệ thống kỹ thuật tầng hầm',
      nightDesc,
      bossId: boss?.id,
      enemyArchetype: idx % 2 === 0 ? 'acid_slime' : 'automaton',
      stairTarget: id === 'B1_16' ? 'F1_17' : undefined,
      nonExistentKeyId: id === 'B1_16' ? 'NonExistentKey_02' : undefined,
    };
  });
}

function makeF1Rooms(): RoomSpec168[] {
  const defs: Array<[string, string, string, string, EnemyArchetypeId, Partial<RoomSpec168>]> = [
    ['Cổng Chính & Bốt Bảo Vệ', 'Cổng Trường', 'Cổng sắt, bốt trực bảo vệ, bảng nội quy', 'Đèn cao áp & dùi cui điện (BOSS_19)', 'dark_supervisor', {}],
    ['Sân Cờ Trung Tâm', 'Cổng Trường', 'Cột cờ đá hoa cương, sân gạch rộng', 'Hiệu lệnh chào cờ tất sát (BOSS_20)', 'zombie', {}],
    ['Sảnh Đón Tiếp Khách (Lối Thoát)', 'Cổng Trường', 'Cửa kính lớn dẫn thẳng ra Cổng Chính', 'Điểm phá cổng thoát khỏi trường sau VOID_01!', 'zombie', {}],
    ['Nhà Xe Học Sinh', 'Cổng Trường', 'Hàng trăm xe đạp xếp dọc mái tôn', 'Xác sống phục kích giữa hàng xe', 'zombie', {}],
    ['Nhà Xe Giáo Viên', 'Cổng Trường', 'Bãi đỗ xe máy & ô tô cán bộ', 'Sao Đỏ Biến Dị tuần tra lén lút', 'mutated_prefect', {}],
    ['Phòng Văn Thư', 'Hành Chính F1', 'Tủ hồ sơ công văn, máy in cũ', 'Ác Linh Sách Cũ lẩn quanh giá tài liệu', 'grimoire', {}],
    ['Phòng Tài Vụ & Học Phí', 'Hành Chính F1', 'Quầy thu ngân, két bạc khóa mã', 'Sao Đỏ Biến Dị rình sau quầy', 'mutated_prefect', {}],
    ['Trạm Bảo Vệ Nội Khu', 'Hành Chính F1', 'Màn hình camera CRT, móc chìa khóa', 'Giám Thị Hắc Ám kiểm tra tuần tra', 'dark_supervisor', {}],
    ['Phòng Tiếp Phụ Huynh', 'Hành Chính F1', 'Bàn tiếp khách, cúp thành tích', 'Bóng Ma Bảng Đen xuyên tường', 'chalk_wraith', {}],
    ['Văn Phòng Phó Hiệu Trưởng', 'Hành Chính F1', 'Bàn gỗ lim, vòng nội quy vàng', 'Khóa toàn bộ kỹ năng nếu rời vòng nội quy (BOSS_29)', 'dark_supervisor', {}],
    ['Phòng Hội Đồng Sư Phạm', 'Hành Chính F1', 'Bàn họp dài 30 ghế, bảng kế hoạch', 'Bầy Xác Sống tụ tập quanh bàn họp', 'zombie', {}],
    ['Văn Phòng Ban Giám Thị', 'Hành Chính F1', 'Sổ Đầu Bài tổng hợp, còi tuần tra, roi mây', 'Trùm Giám Thị khóa Lướt [Q] (BOSS_17)', 'dark_supervisor', {}],
    ['Phòng Lưu Trữ Học Bạ F1', 'Hành Chính F1', 'Dãy tủ sắt đánh số theo khóa học', 'Ác Linh Sách Cũ phóng tập hồ sơ', 'grimoire', {}],
    ['Phòng Y Tế Học Đường (Điểm Hồi Tỉnh)', 'Hành Chính F1', 'Giường bệnh trắng, tủ thuốc cấp cứu', 'Điểm hồi tỉnh sáng hôm sau · Đêm: BOSS_18', 'acid_slime', { isMedSpawn: true }],
    ['Phòng Tư Vấn Tâm Lý', 'Hành Chính F1', 'Ghế sofa xám, máy ghi âm tĩnh mịch', 'Hồi nhẹ INT nhưng có Bóng Ma rình rập', 'chalk_wraith', {}],
    ['Phòng Đoàn – Đội Học Sinh', 'Hành Chính F1', 'Trống đội, cờ đỏ sao vàng, băng rôn', 'Sao Đỏ Biến Dị tụ tập đông đảo', 'mutated_prefect', {}],
    ['Sảnh Cầu Thang Xuống Tầng Hầm', 'Hành Chính F1', 'Cửa sắt nặng dẫn xuống B1_16', 'Kẻ Gác Cầu Thang canh lối xuống B1', 'stair_sentinel', { stairTarget: 'B1_16' }],
    ['Sảnh Căng-Tin Tổng Hợp', 'Căng-Tin F1', 'Dãy bàn ăn inox, máy bán nước tự động', 'Bầy Xác Sống đói khát lang thang', 'zombie', {}],
    ['Quầy Thu Ngân Căng-Tin', 'Căng-Tin F1', 'Máy tính tiền, rổ phiếu ăn', 'Mảnh thước kẻ & đồ ăn vặt hối lộ', 'zombie', {}],
    ['Bếp Chính Căng-Tin', 'Căng-Tin F1', 'Chảo gang lớn, bếp ga công nghiệp', 'Tạp dề thép chống đòn mặt trước (BOSS_21)', 'automaton', {}],
    ['Kho Lương Thực Khô', 'Căng-Tin F1', 'Bao tải gạo, thùng mì ăn liền', 'Xác Sống ẩn sau các kệ hàng', 'zombie', {}],
    ['Kho Đông Lạnh Thực Phẩm', 'Căng-Tin F1', 'Hơi lạnh bốc khói, móc treo inox', 'Làm chậm bước chạy do sàn đóng băng', 'acid_slime', {}],
    ['Khu Rửa Chén Bát Công Nghiệp', 'Căng-Tin F1', 'Bồn rửa thép, vòi xịt cao áp', 'Sàn trơn trượt giảm kiểm soát hướng', 'acid_slime', {}],
    ['Khu Sơ Chế Thực Phẩm', 'Căng-Tin F1', 'Bàn chặt inox, tủ dao thớt', 'Xác Sống Học Đường tấn công theo cặp', 'zombie', {}],
    ['Phòng Ăn Giáo Viên', 'Căng-Tin F1', 'Bàn ăn sạch, phích nước nóng', 'Giám Thị Hắc Ám nghỉ chân canh gác', 'dark_supervisor', {}],
    ['Khu Bàn Ăn Học Sinh A', 'Căng-Tin F1', '12 bộ bàn ghế dài sát cửa sổ', 'Bàn thấp che thân né tầm nhìn', 'zombie', {}],
    ['Khu Bàn Ăn Học Sinh B', 'Căng-Tin F1', 'Máy lọc nước, thùng rác phân loại', 'Sóng âm bước chân vang xa', 'zombie', {}],
    ['Quầy Giải Khát & Nước Ngọt', 'Căng-Tin F1', 'Tủ kính chai thủy tinh, khay sắt', 'Mảnh thủy tinh gây chảy máu nếu chạy (BOSS_22)', 'mutated_prefect', {}],
    ['Sân Sau Giao Hàng Căng-Tin', 'Căng-Tin F1', 'Thùng hàng gỗ, cửa cuốn sau', 'Vật liệu chế tạo & lối thoát hông', 'zombie', {}],
    ['Hành Lang Khối 10', 'Khối 10 (F1)', 'Bảng tin Khối 10, dãy tủ đồ (Locker)', 'Tủ Locker ẩn nấp khi bị Giám Thị săn', 'zombie', {}],
    ['Lớp 10A1 (Lớp Học Chính)', 'Khối 10 (F1)', '40 bộ bàn ghế, bục giảng, cửa trước & Cửa Sau Lén Lút', 'Vùng xuất phát ban ngày · Đêm có bàn ghế cản quái', 'chalk_wraith', { isHomeClass: true }],
    ['Lớp 10A2', 'Khối 10 (F1)', 'Bảng xanh bụi phấn, tủ sách lớp', 'Bóng Ma Bảng Đen đi xuyên vách lớp', 'chalk_wraith', {}],
    ['Lớp 10A3', 'Khối 10 (F1)', 'Cửa sổ nhìn ra sân cờ, quạt trần', 'Xác Sống Học Đường rải rác', 'zombie', {}],
    ['Lớp 10A4', 'Khối 10 (F1)', 'Góc học tập, bình hoa héo trên bàn GV', 'Bóng Ma Bảng Đen phun bụi phấn', 'chalk_wraith', {}],
    ['Lớp 10A5 (Bảng Phấn Ám Ảnh)', 'Khối 10 (F1)', 'Bảng phấn dày đặc chữ đỏ, khăn lau bảng', 'Bão bụi phấn & thước gỗ 15m (BOSS_30)', 'chalk_wraith', {}],
    ['Lớp 10A6', 'Khối 10 (F1)', 'Bàn ghế xếp lệch, cặp sách bỏ quên', 'Sao Đỏ Biến Dị kiểm tra vắng mặt', 'mutated_prefect', {}],
    ['Lớp 10A7', 'Khối 10 (F1)', 'Tủ đựng bài kiểm tra cũ', 'Ác Linh Sách Cũ ẩn trong tủ', 'grimoire', {}],
    ['Lớp 10A8', 'Khối 10 (F1)', 'Cửa hậu thông ra hành lang phụ', 'Lối vòng cắt đuôi Giám Thị', 'zombie', {}],
    ['Lớp 10A9', 'Khối 10 (F1)', 'Dãy bàn cuối tối om không đèn', 'Bóng Ma Bảng Đen rình trong bóng tối', 'chalk_wraith', {}],
    ['Lớp 10A10 (Phòng Chủ Nhiệm)', 'Khối 10 (F1)', 'Sổ Đầu Bài khổng lồ trên bục giảng', 'Khóa Z/X · Giới hạn 120s hạ Boss (BOSS_23)', 'dark_supervisor', {}],
    ['Sảnh Cầu Thang Đông (Lên F2)', 'Khối 10 (F1)', 'Cầu thang đá mài dẫn lên F2_01', 'Kẻ Gác Cầu Thang trấn giữ chiếu nghỉ', 'stair_sentinel', { stairTarget: 'F2_01' }],
    ['Sảnh Cầu Thang Tây (Lên F2)', 'Khối 10 (F1)', 'Cầu thang nối thẳng lên Thư Viện F2_02', 'Kẻ Gác Cầu Thang canh gác', 'stair_sentinel', { stairTarget: 'F2_02' }],
    ['Khu Vệ Sinh Nam Tầng 1', 'Thể Chất & WC', 'Dãy buồng đóng kín, bồn rửa tay', 'Sàn ướt gây tiếng bước chân vang', 'acid_slime', {}],
    ['Khu Vệ Sinh Nữ Tầng 1', 'Thể Chất & WC', 'Gương nứt, vòi nước chảy tràn', 'Dịch chuyển qua vũng nước (BOSS_24)', 'chalk_wraith', {}],
    ['Kho Dụng Cụ Lao Công F1', 'Thể Chất & WC', 'Cây lau nhà, xô nước, chổi tre', 'Chỗ ẩn nấp hẹp nhưng an toàn', 'zombie', {}],
    ['Phòng Thay Đồ Nam', 'Thể Chất & WC', 'Dãy tủ locker thép dài', 'Nhiều tủ đồ cất giữ vật tư', 'zombie', {}],
    ['Phòng Thay Đồ Nữ', 'Thể Chất & WC', 'Ghế băng gỗ, rèm vải phòng thay', 'Sao Đỏ Biến Dị rình sau rèm', 'mutated_prefect', {}],
    ['Kho Thiết Bị Thể Dục', 'Thể Chất & WC', 'Thảm nhảy cao, cột lưới, còi trọng tài', 'Cơ Khí Sắt Vụn bảo vệ kho', 'automaton', {}],
    ['Phòng Trọng Tài & Thống Kê', 'Thể Chất & WC', 'Bảng điểm điện tử, đồng hồ bấm giờ', 'Phát hiện manh mối tốc độ Boss Thể Dục', 'mutated_prefect', {}],
    ['Phòng Tập Gym & Tạ Đẩy', 'Thể Chất & WC', 'Giá tạ 20kg, cột bê tông lớn', 'Dụ Boss húc cột bê tông choáng 3s (BOSS_25)', 'automaton', {}],
    ['Sảnh Chờ Nhà Đa Năng', 'Thể Chất & WC', 'Tủ cúp giải điền kinh, ghế khán giả', 'Cảnh báo tiếng còi từ sân chính', 'zombie', {}],
    ['Sân Khấu Đa Năng (Chìa Khóa #3)', 'Thể Chất & WC', 'Bục phát biểu gỗ, màn nhung đỏ rách', 'Vị trí Chìa Khóa Không Tồn Tại #3 trong màn Đảo Ngược!', 'chalk_wraith', { nonExistentKeyId: 'NonExistentKey_03' }],
    ['Hậu Trường Sân Khấu', 'Thể Chất & WC', 'Dây kéo rèm, đèn pha sân khấu', 'Ánh đèn gắt làm lộ vị trí kẻ thù', 'mutated_prefect', {}],
    ['Phòng Kịch Nghệ Thuật F1', 'Thể Chất & WC', '3 mặt nạ Vui – Giận – Buồn treo tường', 'Đánh vào mặt nạ Buồn gây nổ Boss (BOSS_28)', 'grimoire', {}],
    ['Sân Bóng Chuyền Trong Nhà', 'Thể Chất & WC', 'Lưới cao, 5 quả bóng chuyền nảy tường', 'Đánh trả bóng bằng M1 để phá giáp (BOSS_26)', 'automaton', {}],
    ['Nhà Thi Đấu Thể Chất Chính', 'Thể Chất & WC', 'Sàn gỗ rộng mênh mông, vạch kẻ chạy bền', 'Đứng im >1.5s dính sát thương (BOSS_27)', 'dark_supervisor', {}],
  ];

  return defs.map(([name, wing, propsDesc, nightDesc, enemyArchetype, extra], idx) => {
    const id = `F1_${String(idx + 1).padStart(2, '0')}`;
    const boss = BOSS_BY_ROOM_ID[id];
    return {
      id,
      index: 16 + idx + 1,
      floor: 'F1',
      wing,
      name,
      propsDesc,
      dayTaskDesc: boss ? boss.dayUnlockTask : extra.isHomeClass ? 'Ngồi đúng chỗ điểm danh & lén trốn tiết' : 'Thu thập vật tư, manh mối & né Sao Đỏ',
      nightDesc,
      bossId: boss?.id,
      enemyArchetype,
      ...extra,
    };
  });
}

function makeF2Rooms(): RoomSpec168[] {
  const defs: Array<[string, string, string, string, EnemyArchetypeId, Partial<RoomSpec168>]> = [
    ['Chiếu Nghỉ Cầu Thang Đông F2', 'Thư Viện & Xã Hội', 'Cầu thang nối xuống F1_41', 'Kẻ Gác Cầu Thang canh chiếu nghỉ', 'stair_sentinel', { stairTarget: 'F1_41' }],
    ['Chiếu Nghỉ Cầu Thang Tây F2', 'Thư Viện & Xã Hội', 'Cầu thang nối xuống F1_42', 'Kẻ Gác Cầu Thang canh chiếu nghỉ', 'stair_sentinel', { stairTarget: 'F1_42' }],
    ['Phòng Đọc Tự Do Trung Tâm', 'Thư Viện & Xã Hội', 'Bàn gỗ dài có đèn đọc xanh lá', 'Ác Linh Sách Cũ bay lơ lửng', 'grimoire', {}],
    ['Phòng Tư Liệu Nghe Nhìn', 'Thư Viện & Xã Hội', 'Đầu đĩa băng từ, tai nghe phòng lab', 'Giọng đọc băng từ gây trừ INT', 'grimoire', {}],
    ['Phòng Chuyên Đề Ngữ Văn', 'Thư Viện & Xã Hội', 'Tủ tác phẩm văn học, bảng viết phấn trắng', 'Bào mòn INT liên tục · <30 INT Boss bất tử (BOSS_37)', 'grimoire', {}],
    ['Phòng Tự Học Nhóm Cách Âm A', 'Thư Viện & Xã Hội', 'Tường mút tiêu âm, 0% truyền sóng âm', 'Phòng cách âm tuyệt đối tránh tiếng động', 'chalk_wraith', {}],
    ['Phòng Tự Học Nhóm Cách Âm B', 'Thư Viện & Xã Hội', 'Vách kính mờ, bàn nhóm 4 người', 'Bóng Ma Bảng Đen phục kích', 'chalk_wraith', {}],
    ['Phòng Ngoại Ngữ Lab 1–2', 'Thư Viện & Xã Hội', 'Cabin tai nghe, loa phát lệnh', 'Hô FREEZE / RUN phản xạ trong 0.8s (BOSS_38)', 'mutated_prefect', {}],
    ['Phòng Giáo Viên Tầng 2', 'Khối 11 & KHTN', 'Bàn làm việc GV, tủ sổ điểm khối 11', 'Giám Thị Hắc Ám tuần tra gắt gao', 'dark_supervisor', {}],
    ['Phòng Nghỉ Giáo Viên Tầng 2', 'Khối 11 & KHTN', 'Ghế nghỉ, ấm trà nóng hồi sức', 'Khu vực hồi phục tạm giữa hành lang', 'zombie', {}],
    ['Trạm Y Tế Phụ Tầng 2', 'Khối 11 & KHTN', 'Tủ sơ cứu nhanh, băng gạc', 'Hộp sữa & thuốc giảm đau', 'acid_slime', {}],
    ['Lớp 11A1', 'Khối 11 & KHTN', '40 bàn học gỗ, bảng công thức Lý', 'Xác Sống Học Đường vây theo nhóm', 'zombie', {}],
    ['Lớp 11A2', 'Khối 11 & KHTN', 'Tủ sách tham khảo Khối 11', 'Bóng Ma Bảng Đen xuyên tường', 'chalk_wraith', {}],
    ['Lớp 11A3', 'Khối 11 & KHTN', 'Cửa sổ thông hành lang giữa', 'Sao Đỏ Biến Dị áp sát không tiếng động', 'mutated_prefect', {}],
    ['Phòng Thí Nghiệm Vật Lý (Từ Trường)', 'Khối 11 & KHTN', 'Cuộn nam châm điện, máy phát tĩnh điện', 'Hố đen hút-đẩy & tia từ trường (BOSS_31)', 'automaton', {}],
    ['Phòng Thí Nghiệm Hóa Học (Axit)', 'Khối 11 & KHTN', 'Dãy lọ axit bốc khói, bàn đá chịu nhiệt', 'Khí độc tím & vũng ăn mòn DEF (BOSS_32)', 'acid_slime', {}],
    ['Phòng Thí Nghiệm Sinh Học (Dây Leo)', 'Khối 11 & KHTN', 'Bể tiêu bản thực vật, rễ cây đột biến', 'Rễ cây trói chân & hồi máu gần chậu cây (BOSS_33)', 'acid_slime', {}],
    ['Kho Hóa Chất Đóng Kín F2', 'Khối 11 & KHTN', 'Kệ bình thủy tinh khóa thép', 'Quái Hóa Chất rò rỉ axit khắp sàn', 'acid_slime', {}],
    ['Phòng Cân Mẫu & Chuẩn Bị Lab', 'Khối 11 & KHTN', 'Cân tiểu ly, máy ly tâm mini', 'Thu thập mảnh đồng hồ cát & vật tư', 'acid_slime', {}],
    ['Lớp 11A10 (Lớp Trưởng Biến Chất)', 'Khối 11 & KHTN', 'Sổ điểm danh khối 11 trên bục', 'Triệu hồi bóng ma học sinh & giảm 30% SPD (BOSS_42)', 'dark_supervisor', {}],
    ['Lớp 11A4', 'Khối 11 & KHTN', 'Bàn thí nghiệm nhỏ, ghế đẩu', 'Xác Sống ẩn dưới gầm bàn', 'zombie', {}],
    ['Lớp 11A5', 'Khối 11 & KHTN', 'Bảng đen chi chít phương trình hóa', 'Bóng Ma Bảng Đen', 'chalk_wraith', {}],
    ['Lớp 11A6', 'Khối 11 & KHTN', 'Tủ dụng cụ trực nhật', 'Sao Đỏ Biến Dị rình góc cửa', 'mutated_prefect', {}],
    ['Lớp 11A7', 'Khối 11 & KHTN', 'Dãy tủ locker học sinh khối 11', 'Điểm ẩn nấp lý tưởng trên F2', 'zombie', {}],
    ['Lớp 11A8', 'Khối 11 & KHTN', 'Bản đồ khí hậu treo tường', 'Ác Linh Sách Cũ lượn quanh', 'grimoire', {}],
    ['Lớp 11A9', 'Khối 11 & KHTN', 'Quạt trần quay cọt kẹt', 'Xác Sống Học Đường', 'zombie', {}],
    ['Hành Lang Khoa Học Tự Nhiên', 'Khối 11 & KHTN', 'Tủ cứu hỏa & bình chữa cháy CO2', 'Vệt axit rải rác dọc hành lang', 'acid_slime', {}],
    ['Đại Sảnh Thư Viện 3 Tầng Kệ', 'Nghệ Thuật & Xưởng', 'Kệ Số 1–2–3 chắn hoàn toàn tia nhìn', 'Cấm tiếng ồn: phải đi rón rén [C] hạ BOSS_36', 'grimoire', {}],
    ['Kho Sách Cổ & Tư Liệu Mật', 'Nghệ Thuật & Xưởng', 'Sách da cổ, bản chép tay trường học', 'Trang Sách Cổ & manh mối cốt truyện', 'grimoire', {}],
    ['Phòng Mỹ Thuật Tạo Hình', 'Nghệ Thuật & Xưởng', 'Giá vẽ, thùng sơn đen, vòi nước rửa cọ', 'Tạt sơn mù 60% góc nhìn (BOSS_34)', 'chalk_wraith', {}],
    ['Phòng Trưng Bày Triển Lãm Tranh', 'Nghệ Thuật & Xưởng', 'Khung tranh sơn dầu có mắt nhìn theo', 'Tranh vẽ sống dậy truy đuổi', 'grimoire', {}],
    ['Phòng Âm Nhạc & Đàn Piano', 'Nghệ Thuật & Xưởng', 'Đại dương cầm gãy phím, máy đánh nhịp', 'Nổ sóng âm theo phách 4/4 (BOSS_35)', 'chalk_wraith', {}],
    ['Kho Lưu Trữ Nhạc Cụ', 'Nghệ Thuật & Xưởng', 'Trống cái, đàn guitar, sáo trúc', 'Tiếng vang dễ kích hoạt sóng âm lớn', 'mutated_prefect', {}],
    ['Phòng Máy Tính Tra Cứu Thư Viện', 'Nghệ Thuật & Xưởng', '10 máy tính tra mã sách cổ', 'Tra cứu công thức chế tạo', 'automaton', {}],
    ['Xưởng Gỗ & Máy Cưa Công Nghệ', 'Xưởng & Địa Sử', 'Máy cưa bàn, dây điện, mùn cưa trơn', 'Dụ lưỡi cưa cắt đứt dây điện (BOSS_39)', 'automaton', {}],
    ['Xưởng Thực Hành Cơ Khí F2', 'Xưởng & Địa Sử', 'Máy tiện, mỏ hàn thiếc, ê-tô thép', 'Cơ Khí Sắt Vụn tuần tra chậm nhưng trâu', 'automaton', {}],
    ['Phòng Thí Nghiệm Mạch Điện Tử', 'Xưởng & Địa Sử', 'Bảng mạch PCB, đồng hồ đo vôn', 'Nhặt cuộn dây điện chế tạo giáp', 'automaton', {}],
    ['Phòng Vẽ Kỹ Thuật', 'Xưởng & Địa Sử', 'Thước chữ T, bảng vẽ nghiêng', 'Mảnh thước kẻ & com-pa', 'chalk_wraith', {}],
    ['Kho Linh Kiện Cơ Khí', 'Xưởng & Địa Sử', 'Kệ bu-lông ốc vít, dầu máy', 'Cơ Khí Sắt Vụn tự hủy khi chết', 'automaton', {}],
    ['Khu Vệ Sinh Nam Tầng 2', 'Xưởng & Địa Sử', 'Gạch men trắng ố vàng', 'Bóng Ma Bảng Đen ẩn trong gương', 'acid_slime', {}],
    ['Khu Vệ Sinh Nữ Tầng 2', 'Xưởng & Địa Sử', 'Buồng khóa chốt từ bên trong', 'Ẩn nấp hoặc tránh vũng nước', 'acid_slime', {}],
    ['Phòng Truyền Thống Sử–Địa & Sa Bàn', 'Xưởng & Địa Sử', 'Sa bàn địa hình lớn, cung tên cổ', 'Vết nứt chia cắt sàn thành 4 ô (BOSS_40)', 'stair_sentinel', {}],
    ['Phòng Bản Đồ Địa Lý', 'Xưởng & Địa Sử', 'Quả địa cầu, cuộn bản đồ Việt Nam', 'Tìm 3 mảnh bản đồ rách', 'grimoire', {}],
    ['Phòng Học Chuyên Đề Lịch Sử', 'Xưởng & Địa Sử', 'Mô hình cổ vật trưng bày', 'Xác Sống Học Đường', 'zombie', {}],
    ['Hành Lang Xưởng Công Nghệ', 'Xưởng & Địa Sử', 'Bảng an toàn lao động, cầu dao phụ', 'Giám Thị Hắc Ám soi đèn dọc hành lang', 'dark_supervisor', {}],
    ['Cầu Thang Đông Tầng 2 (Lên F3)', 'Xưởng & Địa Sử', 'Cầu thang nối thẳng lên F3_10', 'Kẻ Gác Cầu Thang canh gác', 'stair_sentinel', { stairTarget: 'F3_10' }],
    ['Cầu Thang Tây Tầng 2 (Lên F3)', 'Xưởng & Địa Sử', 'Cầu thang nối thẳng lên F3_19', 'Kẻ Gác Cầu Thang canh gác', 'stair_sentinel', { stairTarget: 'F3_19' }],
    ['Vườn Sinh Học & Nhà Kính F2', 'Xưởng & Địa Sử', 'Kính trần trong suốt, dàn hoa hồng gai', 'Phá kính trần dập ánh sáng hồi máu (BOSS_41)', 'acid_slime', {}],
  ];

  return defs.map(([name, wing, propsDesc, nightDesc, enemyArchetype, extra], idx) => {
    const id = `F2_${String(idx + 1).padStart(2, '0')}`;
    const boss = BOSS_BY_ROOM_ID[id];
    return {
      id,
      index: 72 + idx + 1,
      floor: 'F2',
      wing,
      name,
      propsDesc,
      dayTaskDesc: boss ? boss.dayUnlockTask : 'Khảo sát phòng học & thu thập trang bị Tầng 2',
      nightDesc,
      bossId: boss?.id,
      enemyArchetype,
      ...extra,
    };
  });
}

function makeF3Rooms(): RoomSpec168[] {
  const defs: Array<[string, string, string, string, EnemyArchetypeId, Partial<RoomSpec168>]> = [
    ['Văn Phòng Hiệu Trưởng (Niêm Phong 4 Xiềng Xích)', 'Hành Chính Cao Cấp', 'Cửa gỗ lim cuốn 4 sợi xích năng lượng Hư Vô tím đen', 'Niêm phong tuyệt đối suốt Chương 1 (Teaser Chương 2)', 'stair_sentinel', { isPrincipal: true }],
    ['Phòng Bí Thư & Khe Nứt VOID_01', 'Hành Chính Cao Cấp', 'Bàn thư ký, bức tường méo mó giáp F3_01', 'Khai mở cánh cửa vào VOID_01 bằng 5 Chìa Khóa!', 'dark_supervisor', {}],
    ['Phòng Họp Cấp Cao Hội Đồng', 'Hành Chính Cao Cấp', 'Bàn tròn đá đen, đèn chùm tắt ngấm', 'Giám Thị Hắc Ám tuần tra dày đặc', 'dark_supervisor', {}],
    ['Hành Lang Tranh Sơn Mài (Chìa Khóa #1)', 'Hành Chính Cao Cấp', 'Bức tranh sơn mài rách lớn treo giữa vách', 'Vị trí Chìa Khóa Không Tồn Tại #1 khi Đảo Ngược!', 'mutated_prefect', { nonExistentKeyId: 'NonExistentKey_01' }],
    ['Phòng Tin Học 1 (Ma Trận Glitch)', 'Tin Học & Server', '30 dàn máy tính chớp tắt mã xanh', 'Đảo phím WASD 3s & tường lửa Firewall (BOSS_43)', 'automaton', {}],
    ['Phòng Tin Học 2', 'Tin Học & Server', 'Màn hình lỗi xanh, dây cáp chằng chịt', 'Cơ Khí Sắt Vụn tuần tra', 'automaton', {}],
    ['Phòng Tin Học 3', 'Tin Học & Server', 'Máy chiếu lập trình, bảng mã nhị phân', 'Sao Đỏ Biến Dị lẩn trong dãy bàn máy', 'mutated_prefect', {}],
    ['Phòng Máy Chủ Trung Tâm (Server Room)', 'Tin Học & Server', 'Tủ rack server phát sáng, cáp quang dày', 'Cắt điện giảm 80% sát thương gây ra (BOSS_44)', 'automaton', {}],
    ['Phòng Điều Khiển An Ninh Tầng 3', 'Tin Học & Server', 'Bảng theo dõi cửa khóa toàn trường', 'Tắt báo động & xem trạng thái tầng 3', 'dark_supervisor', {}],
    ['Chiếu Nghỉ Cầu Thang Đông F3', 'Tin Học & Server', 'Cầu thang nối xuống F2_46', 'Kẻ Gác Cầu Thang canh gác', 'stair_sentinel', { stairTarget: 'F2_46' }],
    ['Lớp 12A1 (Ôn Thi Chuyên Sâu)', 'Khối 12 (F3)', 'Tài liệu ôn thi chất cao như núi', 'Bóng Ma Bảng Đen', 'chalk_wraith', {}],
    ['Phòng Toán Học Chuyên Đề', 'Khối 12 (F3)', 'Compa khổng lồ, bảng hệ phương trình bậc 2', 'Laser phân giác & vùng nghiệm bậc 2 (BOSS_45)', 'chalk_wraith', {}],
    ['Lớp 12A2', 'Khối 12 (F3)', 'Ghế gỗ xếp ngăn nắp', 'Xác Sống Học Đường', 'zombie', {}],
    ['Lớp 12A3', 'Khối 12 (F3)', 'Bảng đen còn nguyên công thức tích phân', 'Bóng Ma Bảng Đen', 'chalk_wraith', {}],
    ['Lớp 12A4', 'Khối 12 (F3)', 'Tủ sách giáo khoa lớp 12', 'Ác Linh Sách Cũ', 'grimoire', {}],
    ['Lớp 12A5', 'Khối 12 (F3)', 'Góc học tập đầy giấy nháp', 'Sao Đỏ Biến Dị', 'mutated_prefect', {}],
    ['Lớp 12A6', 'Khối 12 (F3)', 'Dãy tủ locker cuối lớp', 'Điểm ẩn nấp an toàn trên F3', 'zombie', {}],
    ['Văn Phòng Giám Thị Khối 12', 'Khối 12 (F3)', 'Rào chắn sắt, danh sách cấm thi', 'Lá chắn miễn thương ở mốc 75/50/25% HP (BOSS_46)', 'dark_supervisor', {}],
    ['Chiếu Nghỉ Cầu Thang Tây F3', 'Khối 12 (F3)', 'Cầu thang nối xuống F2_47', 'Kẻ Gác Cầu Thang canh gác', 'stair_sentinel', { stairTarget: 'F2_47' }],
    ['Lớp 12A7', 'Khối 12 (F3)', 'Bàn học đôi, quạt treo tường', 'Xác Sống Học Đường', 'zombie', {}],
    ['Lớp 12A8', 'Khối 12 (F3)', 'Cửa sổ nhìn xuống sân trường', 'Bóng Ma Bảng Đen', 'chalk_wraith', {}],
    ['Phòng Khảo Thí & In Đề Thi', 'Khảo Thí & Phát Thanh', 'Máy photocopy công nghiệp, túi đề niêm phong', 'Cấm hồi máu & đếm ngược 60s (BOSS_47)', 'grimoire', {}],
    ['Kho Đề Thi Khóa Kép', 'Khảo Thí & Phát Thanh', 'Thùng thiếc khóa số', 'Rương tiếp tế vật phẩm hiếm', 'mutated_prefect', {}],
    ['Phòng Chấm Thi Trắc Nghiệm', 'Khảo Thí & Phát Thanh', 'Máy quét phiếu OMR, tập bài thi', 'Ác Linh Sách Cũ', 'grimoire', {}],
    ['Phòng Nghỉ Giáo Viên Tầng 3', 'Khảo Thí & Phát Thanh', 'Ghế bành, bình trà giữ nhiệt', 'Hồi phục nhẹ HP/INT', 'zombie', {}],
    ['Phòng Lưu Trữ Điểm Số', 'Khảo Thí & Phát Thanh', 'Sổ cái điểm số toàn trường, kẹp giấy lớn', 'Xóa chỉ số trang bị 8s & sao chép chiêu (BOSS_48)', 'dark_supervisor', {}],
    ['Lớp 12A9', 'Khảo Thí & Phát Thanh', 'Bục giảng cao, bảng phụ', 'Xác Sống Học Đường', 'zombie', {}],
    ['Lớp 12A10', 'Khảo Thí & Phát Thanh', 'Tủ lưu bút học sinh cuối cấp', 'Cứu bạn học bị kẹt', 'chalk_wraith', {}],
    ['Khu Vệ Sinh Tầng 3', 'Khảo Thí & Phát Thanh', 'Phòng rửa mặt, vòi nước lạnh', 'Sàn trơn & quái axit', 'acid_slime', {}],
    ['Đài Phát Thanh Toàn Trường', 'Khảo Thí & Phát Thanh', '4 loa công suất lớn, bàn mixer micro', 'Đập vỡ 4 loa trước khi đánh BOSS_49', 'mutated_prefect', {}],
    ['Phòng Thu Âm Tuyên Truyền', 'Khảo Thí & Phát Thanh', 'Micro thu âm, lớp mút tiêu âm', 'Ám ảnh âm thanh trừ INT', 'chalk_wraith', {}],
    ['Kho Loa & Dây Tín Hiệu', 'Khảo Thí & Phát Thanh', 'Cuộn dây loa, tăng âm cũ', 'Cuộn dây điện chế tạo giáp', 'automaton', {}],
    ['Cầu Thang Lên Sân Thượng Đông', 'Khảo Thí & Phát Thanh', 'Cửa sắt thoát hiểm dẫn lên RF_01', 'Kẻ Gác Cầu Thang trấn giữ lối lên mái', 'stair_sentinel', { stairTarget: 'RF_01' }],
    ['Cầu Thang Lên Sân Thượng Tây', 'Khảo Thí & Phát Thanh', 'Cầu thang thép dẫn lên RF_02', 'Kẻ Gác Cầu Thang canh gác', 'stair_sentinel', { stairTarget: 'RF_02' }],
    ['Ban Công Phía Tây Tầng 3', 'Khảo Thí & Phát Thanh', 'Lan can đá nhìn toàn cảnh sân thể chất', 'Gió rít mạnh, tầm nhìn thoáng', 'mutated_prefect', {}],
    ['Kho Kỹ Thuật Điều Hòa Tầng 3', 'Khảo Thí & Phát Thanh', 'Dàn nóng điều hòa, ống đồng', 'Cơ Khí Sắt Vụn', 'automaton', {}],
  ];

  return defs.map(([name, wing, propsDesc, nightDesc, enemyArchetype, extra], idx) => {
    const id = `F3_${String(idx + 1).padStart(2, '0')}`;
    const boss = BOSS_BY_ROOM_ID[id];
    return {
      id,
      index: 120 + idx + 1,
      floor: 'F3',
      wing,
      name,
      propsDesc,
      dayTaskDesc: boss ? boss.dayUnlockTask : extra.isPrincipal ? 'Quan sát 4 sợi xiềng xích Chương 2' : 'Điều tra Tầng 3 & mở khóa Boss',
      nightDesc,
      bossId: boss?.id,
      enemyArchetype,
      ...extra,
    };
  });
}

function makeRFRooms(): RoomSpec168[] {
  const defs: Array<[string, string, string, string, EnemyArchetypeId, Partial<RoomSpec168>]> = [
    ['Sảnh Cổng Mái Toàn Trường', 'Sân Thượng (RF)', 'Cửa thép mái Đông nối xuống F3_33, 3 dấu ấn mái', 'Hộ Vệ Mái hợp nhất sấm sét, gió & sóng âm (BOSS_55)', 'stair_sentinel', { stairTarget: 'F3_33' }],
    ['Cửa Sân Thượng Phía Tây', 'Sân Thượng (RF)', 'Ổ khóa rỉ sét nối xuống F3_34, lan can cao', 'Gió bão đẩy văng khỏi lan can mất 50% HP (BOSS_50)', 'stair_sentinel', { stairTarget: 'F3_34' }],
    ['Hành Lang Lan Can Phía Bắc', 'Sân Thượng (RF)', 'Lan can sắt rỉ chạy dọc mái trường', 'Gió mạnh kèm Bóng Ma lượn quanh', 'chalk_wraith', {}],
    ['Trạm Pin Năng Lượng Mặt Trời', 'Sân Thượng (RF)', 'Dãy tấm pin mặt trời nghiêng 30°', 'Tia điện phóng giữa các tấm pin', 'automaton', {}],
    ['Hệ Thống Quạt Thông Gió Mái', 'Sân Thượng (RF)', 'Quạt hút công nghiệp quay ù ù', 'Sóng âm lớn át tiếng bước chân quái', 'automaton', {}],
    ['Tháp Nước Inox Khổng Lồ (Chìa Khóa #4)', 'Sân Thượng (RF)', 'Bồn nước inox cao 6m, van xả đáy', 'Vòi rồng áp lực cao (BOSS_51) & Chìa Khóa #4!', 'acid_slime', { nonExistentKeyId: 'NonExistentKey_04' }],
    ['Kho Vật Tư Chống Thấm Mái', 'Sân Thượng (RF)', 'Thùng sơn chống thấm, bạt che mưa', 'Thu thập vật tư hiếm trên sân thượng', 'zombie', {}],
    ['Khu Cột Thu Lôi Trung Tâm', 'Sân Thượng (RF)', 'Cột đồng thu sét, dây tiếp đất', 'Sét đánh 5 tia/lần & lưới điện từ (BOSS_52)', 'automaton', {}],
    ['Vườn Treo Thực Vật Sân Thượng', 'Sân Thượng (RF)', 'Giàn cây dây leo che nắng', 'Rễ cây & bào tử độc từ F2 tràn lên', 'acid_slime', {}],
    ['Lõi Cột Cờ Chính Sân Thượng (Chìa Khóa #5)', 'Sân Thượng (RF)', 'Bệ cột cờ tối cao, bó hoa cúc trắng', 'Quay lưng tắt đèn pin khi Boss hú (BOSS_53) & Chìa Khóa #5!', 'mutated_prefect', { nonExistentKeyId: 'NonExistentKey_05' }],
    ['Trạm Phát Sóng PA Mái Nhà', 'Sân Thượng (RF)', 'Loa phóng thanh hướng xuống toàn sân trường', 'Phát còi báo động khi bước vào giai đoạn Đảo Ngược', 'dark_supervisor', {}],
    ['Đài Quan Sát Thiên Văn Trường', 'Sân Thượng (RF)', 'Mái vòm mở trời đêm, kính thiên văn cổ', 'Mưa thiên thạch không có vật cản nấp (BOSS_54)', 'grimoire', {}],
  ];

  return defs.map(([name, wing, propsDesc, nightDesc, enemyArchetype, extra], idx) => {
    const id = `RF_${String(idx + 1).padStart(2, '0')}`;
    const boss = BOSS_BY_ROOM_ID[id];
    return {
      id,
      index: 156 + idx + 1,
      floor: 'RF',
      wing,
      name,
      propsDesc,
      dayTaskDesc: boss ? boss.dayUnlockTask : 'Kiểm tra hạ tầng sân thượng',
      nightDesc,
      bossId: boss?.id,
      enemyArchetype,
      ...extra,
    };
  });
}

export const ROOMS_168: RoomSpec168[] = [
  ...makeB1Rooms(),
  ...makeF1Rooms(),
  ...makeF2Rooms(),
  ...makeF3Rooms(),
  ...makeRFRooms(),
];

export const ROOM_SPEC_BY_ID: Record<string, RoomSpec168> = ROOMS_168.reduce(
  (acc, r) => {
    acc[r.id] = r;
    return acc;
  },
  {} as Record<string, RoomSpec168>,
);

export const ROOMS_BY_FLOOR: Record<'B1' | 'F1' | 'F2' | 'F3' | 'RF', RoomSpec168[]> = {
  B1: ROOMS_168.filter((r) => r.floor === 'B1'),
  F1: ROOMS_168.filter((r) => r.floor === 'F1'),
  F2: ROOMS_168.filter((r) => r.floor === 'F2'),
  F3: ROOMS_168.filter((r) => r.floor === 'F3'),
  RF: ROOMS_168.filter((r) => r.floor === 'RF'),
};

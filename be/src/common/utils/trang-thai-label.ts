/**
 * Ánh xạ các mã trạng thái enum sang nhãn tiếng Việt dễ hiểu cho thông báo lỗi.
 */
const TRANG_THAI_LABEL: Record<string, string> = {
  // Lớp học
  HOC_THU: 'Đang học thử',
  DANG_HOC: 'Đang học',
  TAM_DUNG: 'Tạm dừng',
  KET_THUC: 'Đã kết thúc',
  HUY: 'Đã hủy',
  // Buổi học
  CHUA_DIEN_RA: 'Chưa diễn ra',
  DA_DIEN_RA: 'Đã diễn ra',
  NGHI_CO_PHEP: 'Nghỉ có phép',
  NGHI_KHONG_PHEP: 'Nghỉ không phép',
  // Yêu cầu tìm gia sư
  MOI: 'Mới tiếp nhận',
  DANG_TIM_GS: 'Đang tìm gia sư',
  CHO_PH_CHON: 'Chờ phụ huynh chọn',
  CHO_GS_PHAN_HOI: 'Chờ gia sư phản hồi',
  DANG_HOC_THU: 'Đang học thử',
  DA_TAO_LOP: 'Đã tạo lớp',
  DA_HUY: 'Đã hủy',
  // Gia sư
  CHO_DUYET: 'Chờ duyệt',
  DANG_HOAT_DONG: 'Đang hoạt động',
  TU_CHOI: 'Từ chối',
  // Đề xuất / Xác nhận
  CHON: 'Đã chọn',
  NHAN: 'Đã nhận lời mời',
  PHAN_DOI: 'Phản đối',
  DA_XAC_NHAN: 'Đã xác nhận',
  CHO_XAC_NHAN: 'Chờ xác nhận',
  // Tài chính
  NHAP: 'Nháp',
  DA_PHAT_HANH: 'Đã phát hành',
  DA_THANH_TOAN: 'Đã thanh toán',
  DA_CHOT: 'Đã chốt',
  DA_CHI_TRA: 'Đã chi trả',
};

export function nhanTrangThai(ma: string): string {
  return TRANG_THAI_LABEL[ma] ?? ma;
}

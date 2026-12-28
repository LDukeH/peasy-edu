import { isAxiosError } from "axios";
import type { ErrorResponseDto } from "@/api/generated/model";

export interface ParsedApiError {
  statusCode?: number;
  message: string;
}

const ENUM_ERROR_LABELS: Record<string, string> = {
  HOC_THU: "Đang học thử",
  DANG_HOC: "Đang học",
  TAM_DUNG: "Tạm dừng",
  KET_THUC: "Đã kết thúc",
  HUY: "Đã hủy",
  CHUA_DIEN_RA: "Chưa diễn ra",
  DA_DIEN_RA: "Đã diễn ra",
  NGHI_CO_PHEP: "Nghỉ có phép",
  NGHI_KHONG_PHEP: "Nghỉ không phép",
  MOI: "Mới tiếp nhận",
  DANG_TIM_GS: "Đang tìm gia sư",
  CHO_PH_CHON: "Chờ phụ huynh chọn",
  CHO_GS_PHAN_HOI: "Chờ gia sư phản hồi",
  DANG_HOC_THU: "Đang học thử",
  DA_TAO_LOP: "Đã tạo lớp",
  DA_HUY: "Đã hủy",
  CHO_DUYET: "Chờ duyệt",
  DANG_HOAT_DONG: "Đang hoạt động",
  BI_TU_CHOI: "Bị từ chối",
  TU_CHOI: "Từ chối",
  CHON: "Đã chọn",
  NHAN: "Đã nhận",
  PHAN_DOI: "Phản đối",
  DA_XAC_NHAN: "Đã xác nhận",
  CHO_XAC_NHAN: "Chờ xác nhận",
  NHAP: "Nháp",
  DA_CHOT: "Đã chốt",
  DA_PHAT_HANH: "Đã phát hành",
  DA_THANH_TOAN: "Đã thanh toán",
  DA_CHI_TRA: "Đã chi trả",
};

const ENUM_TOKEN_REGEX = new RegExp(
  `\\b(${Object.keys(ENUM_ERROR_LABELS).join("|")})\\b`,
  "g",
);

export function humanizeApiErrorMessage(message: string): string {
  return message.replace(ENUM_TOKEN_REGEX, (token) => ENUM_ERROR_LABELS[token] ?? token);
}

export function extractApiError(
  error: unknown,
  fallback = "Đã có lỗi xảy ra. Vui lòng thử lại.",
): ParsedApiError {
  if (isAxiosError<ErrorResponseDto>(error)) {
    const statusCode = error.response?.status ?? error.response?.data?.statusCode;
    const rawMessage = error.response?.data?.message;

    if (Array.isArray(rawMessage) && rawMessage.length > 0) {
      return { statusCode, message: humanizeApiErrorMessage(rawMessage.join(" ")) };
    }
    if (typeof rawMessage === "string" && rawMessage.trim()) {
      return { statusCode, message: humanizeApiErrorMessage(rawMessage) };
    }

    if (statusCode === 401) {
      return { statusCode, message: "Tên đăng nhập hoặc mật khẩu chưa đúng." };
    }
    if (statusCode === 403) {
      return { statusCode, message: "Bạn không có quyền thực hiện thao tác này." };
    }
    if (statusCode === 409) {
      return { statusCode, message: "Dữ liệu đã tồn tại trong hệ thống." };
    }
    return { statusCode, message: fallback };
  }

  if (error instanceof Error && error.message) {
    return { message: error.message };
  }

  return { message: fallback };
}

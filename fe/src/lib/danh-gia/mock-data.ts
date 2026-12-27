/**
 * Mock adapter cho màn Đánh giá về tôi — Cổng gia sư (`/gia-su/danh-gia`) theo quyết định OQ-1A.
 * Không gọi `new Date()` khi render (tương thích Next.js Cache Components).
 * Sẵn sàng thay bằng Orval hooks khi BE bổ sung endpoint `/api/tutors/me/reviews`.
 */

export type ReviewPeriodKey = "ALL" | "30D" | "QUARTER" | "YEAR";

export interface TutorReviewCriteria {
  chuyenMon: number;
  dungGio: number;
  tanTam: number;
  traoDoiPhuHuynh: number;
}

export interface TutorReviewItem {
  id: string;
  nguoiDanhGia: string;
  vaiTro: "Phụ huynh" | "Học viên";
  lopMa: string;
  monLop: string;
  soSao: 1 | 2 | 3 | 4 | 5;
  ngayIso: string;
  ngayHienThi: string;
  kyMoc: Exclude<ReviewPeriodKey, "ALL">;
  nhanXet: string;
  tieuChi: TutorReviewCriteria;
  phanHoiGiaSu?: {
    noiDung: string;
    thoiGian: string;
  };
}

export const CRITERIA_LABELS: Array<{
  key: keyof TutorReviewCriteria;
  label: string;
}> = [
  { key: "chuyenMon", label: "Chuyên môn & giảng dạy" },
  { key: "dungGio", label: "Đúng giờ & tác phong" },
  { key: "tanTam", label: "Tận tâm & theo sát học viên" },
  { key: "traoDoiPhuHuynh", label: "Trao đổi với phụ huynh" },
];

export const MOCK_TUTOR_REVIEWS: TutorReviewItem[] = [
  {
    id: "rv-1",
    nguoiDanhGia: "Trần Thu Hà",
    vaiTro: "Phụ huynh",
    lopMa: "LP00824",
    monLop: "Toán 8",
    soSao: 5,
    ngayIso: "2026-11-22",
    ngayHienThi: "22/11/2026",
    kyMoc: "30D",
    nhanXet:
      "Cô Minh Anh giảng bài rất dễ hiểu, kiên nhẫn chữa từng lỗi đại số cho bé Nam. Sau 1 tháng điểm kiểm tra 15 phút của bé tăng từ 6,5 lên 8,5.",
    tieuChi: { chuyenMon: 5, dungGio: 5, tanTam: 5, traoDoiPhuHuynh: 5 },
    phanHoiGiaSu: {
      noiDung:
        "Cảm ơn chị Hà đã tin tưởng và phối hợp nhắc bé ôn bài ở nhà. Em sẽ tiếp tục kèm kỹ phần hình học cho kỳ thi cuối kỳ ạ.",
      thoiGian: "22/11/2026 · 21:15",
    },
  },
  {
    id: "rv-2",
    nguoiDanhGia: "Trương Văn Hải",
    vaiTro: "Phụ huynh",
    lopMa: "LP00031",
    monLop: "Toán 7",
    soSao: 5,
    ngayIso: "2026-11-18",
    ngayHienThi: "18/11/2026",
    kyMoc: "30D",
    nhanXet:
      "Gia sư luôn đến đúng giờ, chuẩn bị sẵn phiếu bài tập phân loại theo năng lực của bé Hân và gửi báo cáo sau mỗi buổi rất chi tiết.",
    tieuChi: { chuyenMon: 5, dungGio: 5, tanTam: 5, traoDoiPhuHuynh: 5 },
  },
  {
    id: "rv-3",
    nguoiDanhGia: "Nguyễn Thị Lan",
    vaiTro: "Phụ huynh",
    lopMa: "LP00792",
    monLop: "Toán 6",
    soSao: 4,
    ngayIso: "2026-11-10",
    ngayHienThi: "10/11/2026",
    kyMoc: "30D",
    nhanXet:
      "Cô dạy chắc kiến thức, bé hợp tác học tốt. Gia đình mong cô tăng thêm bài tập tự luyện cuối tuần để bé quen tốc độ làm bài kiểm tra.",
    tieuChi: { chuyenMon: 5, dungGio: 5, tanTam: 4, traoDoiPhuHuynh: 4 },
  },
  {
    id: "rv-4",
    nguoiDanhGia: "Lê Minh Châu",
    vaiTro: "Học viên",
    lopMa: "LP00771",
    monLop: "Toán 9",
    soSao: 5,
    ngayIso: "2026-10-28",
    ngayHienThi: "28/10/2026",
    kyMoc: "QUARTER",
    nhanXet:
      "Cô hướng dẫn cách phân tích đề hình học rất trực quan, em không còn sợ dạng chứng minh tứ giác nội tiếp nữa.",
    tieuChi: { chuyenMon: 5, dungGio: 5, tanTam: 5, traoDoiPhuHuynh: 5 },
    phanHoiGiaSu: {
      noiDung:
        "Cô rất vui khi thấy Châu tự tin hơn ở phần hình học. Cố gắng giữ phong độ này cho kỳ thi tuyển sinh lớp 10 nhé!",
      thoiGian: "29/10/2026 · 08:40",
    },
  },
  {
    id: "rv-5",
    nguoiDanhGia: "Phạm Quốc Anh",
    vaiTro: "Phụ huynh",
    lopMa: "LP00740",
    monLop: "Toán 8",
    soSao: 5,
    ngayIso: "2026-10-05",
    ngayHienThi: "05/10/2026",
    kyMoc: "QUARTER",
    nhanXet:
      "Tác phong chuyên nghiệp, trao đổi cởi mở với phụ huynh về tiến độ từng tuần. Rất hài lòng.",
    tieuChi: { chuyenMon: 5, dungGio: 5, tanTam: 5, traoDoiPhuHuynh: 5 },
  },
  {
    id: "rv-6",
    nguoiDanhGia: "Đặng Thu Trang",
    vaiTro: "Phụ huynh",
    lopMa: "LP00698",
    monLop: "Toán 7",
    soSao: 4,
    ngayIso: "2026-09-14",
    ngayHienThi: "14/09/2026",
    kyMoc: "YEAR",
    nhanXet:
      "Chuyên môn tốt, cháu tiến bộ rõ ở phần đại số. Có một buổi đổi giờ hơi sát nhưng cô đã dạy bù đầy đủ.",
    tieuChi: { chuyenMon: 5, dungGio: 4, tanTam: 4, traoDoiPhuHuynh: 4 },
  },
  {
    id: "rv-7",
    nguoiDanhGia: "Hoàng Văn Dũng",
    vaiTro: "Phụ huynh",
    lopMa: "LP00655",
    monLop: "Toán 9",
    soSao: 3,
    ngayIso: "2026-08-20",
    ngayHienThi: "20/08/2026",
    kyMoc: "YEAR",
    nhanXet:
      "Kiến thức vững nhưng tốc độ giảng những buổi đầu hơi nhanh so với nền tảng của cháu, sau khi trao đổi cô đã điều chỉnh chậm lại phù hợp hơn.",
    tieuChi: { chuyenMon: 4, dungGio: 4, tanTam: 3, traoDoiPhuHuynh: 4 },
    phanHoiGiaSu: {
      noiDung:
        "Cảm ơn anh Dũng đã góp ý thẳng thắn. Em đã điều chỉnh tốc độ giảng và bổ sung thêm ví dụ nền tảng trước khi sang bài tập vận dụng.",
      thoiGian: "21/08/2026 · 10:00",
    },
  },
];

export function computeReviewSummary(reviews: TutorReviewItem[]) {
  const total = reviews.length;
  if (total === 0) {
    return {
      average: 0,
      total: 0,
      distribution: [5, 4, 3, 2, 1].map((star) => ({
        star,
        count: 0,
        percent: 0,
      })),
      criteria: CRITERIA_LABELS.map((c) => ({ ...c, average: 0 })),
    };
  }

  const avg =
    reviews.reduce((sum, r) => sum + r.soSao, 0) / total;

  const distribution = [5, 4, 3, 2, 1].map((star) => {
    const count = reviews.filter((r) => r.soSao === star).length;
    return {
      star,
      count,
      percent: Math.round((count / total) * 100),
    };
  });

  const criteria = CRITERIA_LABELS.map((c) => {
    const sum = reviews.reduce((acc, r) => acc + r.tieuChi[c.key], 0);
    return {
      ...c,
      average: Math.round((sum / total) * 10) / 10,
    };
  });

  return {
    average: Math.round(avg * 10) / 10,
    total,
    distribution,
    criteria,
  };
}

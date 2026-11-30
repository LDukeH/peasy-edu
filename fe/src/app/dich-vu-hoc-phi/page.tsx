"use client";

import React, { useState } from "react";
import Link from "next/link";
import { PublicNavbar } from "@/components/layout/public-navbar";
import { PublicFooter } from "@/components/layout/public-footer";
import { buttonClasses } from "@/components/ui/button";
import { SelectField } from "@/components/ui/field";

const GRADE_OPTIONS = [
  { label: "Tiểu học | Lớp 1–5", capHoc: "TIEU_HOC" },
  { label: "THCS | Lớp 6", capHoc: "THCS" },
  { label: "THCS | Lớp 7", capHoc: "THCS" },
  { label: "THCS | Lớp 8", capHoc: "THCS" },
  { label: "THCS | Lớp 9", capHoc: "THCS" },
  { label: "THPT | Lớp 10", capHoc: "THPT" },
  { label: "THPT | Lớp 11", capHoc: "THPT" },
  { label: "THPT | Lớp 12", capHoc: "THPT" },
] as const;

const SUBJECTS_BY_CAP: Record<string, string[]> = {
  TIEU_HOC: ["Piano", "Vẽ", "Cờ vua", "Kỹ năng sống"],
  THCS: ["Toán", "Ngữ văn", "Tiếng Anh", "Khoa học tự nhiên"],
  THPT: ["Toán", "Vật lý", "Hóa học", "Ngữ văn", "Tiếng Anh"],
};

export default function DichVuHocPhiPage() {
  const [grade, setGrade] = useState("THCS · Lớp 8");
  const [subject, setSubject] = useState("Toán");

  const selectedCapHoc =
    GRADE_OPTIONS.find((item) => item.label === grade)?.capHoc ?? "THCS";
  const subjectOptions =
    SUBJECTS_BY_CAP[selectedCapHoc] ?? SUBJECTS_BY_CAP.THCS;

  function handleGradeChange(nextGrade: string) {
    setGrade(nextGrade);
    const nextCap =
      GRADE_OPTIONS.find((item) => item.label === nextGrade)?.capHoc ?? "THCS";
    const allowed = SUBJECTS_BY_CAP[nextCap] ?? SUBJECTS_BY_CAP.THCS;
    if (!allowed.includes(subject)) {
      setSubject(allowed[0]);
    }
  }

  const requestHref = `/yeu-cau-tim-gia-su?capHoc=${encodeURIComponent(selectedCapHoc)}&mon=${encodeURIComponent(subject)}`;

  return (
    <div className="min-h-screen flex flex-col bg-[#f5f8fa] text-[#33465c]">
      <PublicNavbar />

      <main className="flex-1 py-10 lg:py-[56px] px-4 sm:px-8">
        <div className="mx-auto max-w-[1120px] flex flex-col gap-8">
          {/* Tiêu đề trang */}
          <h1 className="text-[28px] sm:text-[32px] font-semibold leading-[1.35] sm:leading-[44px] text-[#172b4d]">
            Một lộ trình phù hợp, một mức phí rõ ràng
          </h1>

          {/* 3 thẻ khung học phí theo cấp học */}
          <div id="bang-gia" className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {/* Tiểu học */}
            <div className="bg-white border border-[#dce4eb] rounded-[12px] p-6 flex flex-col gap-[18px]">
              <h2 className="text-base font-semibold leading-6 text-[#172b4d]">
                Tiểu học · Lớp 1–5
              </h2>
              <p className="text-2xl font-semibold leading-8 text-[#116f7c]">
                180.000–250.000 ₫
              </p>
              <div className="text-sm leading-[22px] text-[#33465c]">
                <p>
                  / buổi 90 phút · Năng khiếu và kỹ năng: Piano, Vẽ, Cờ vua, Kỹ
                  năng sống
                </p>
                <p>
                  Theo TT 29/2024/TT-BGDĐT, học viên tiểu học chỉ học môn năng
                  khiếu và kỹ năng.
                </p>
              </div>
            </div>

            {/* THCS — Highlighted #ddf2f4 */}
            <div className="bg-[#ddf2f4] border border-[#dce4eb] rounded-[12px] p-6 flex flex-col gap-[18px]">
              <h2 className="text-base font-semibold leading-6 text-[#172b4d]">
                THCS · Lớp 6–9
              </h2>
              <p className="text-2xl font-semibold leading-8 text-[#116f7c]">
                220.000–320.000 ₫
              </p>
              <div className="text-sm leading-[22px] text-[#33465c] space-y-5">
                <p>/ buổi 90 phút · Toán, Văn, Anh, KHTN</p>
                <p>
                  Củng cố kiến thức, bám sát chương trình và luyện phương pháp.
                  Hỗ trợ ôn chuyển cấp theo mục tiêu.
                </p>
              </div>
            </div>

            {/* THPT */}
            <div className="bg-white border border-[#dce4eb] rounded-[12px] p-6 flex flex-col gap-[18px]">
              <h2 className="text-base font-semibold leading-6 text-[#172b4d]">
                THPT · Lớp 10–12
              </h2>
              <p className="text-2xl font-semibold leading-8 text-[#116f7c]">
                280.000–400.000 ₫
              </p>
              <div className="text-sm leading-[22px] text-[#33465c] space-y-5">
                <p>/ buổi 90 phút · Toán, Lý, Hóa, Văn, Anh</p>
                <p>
                  Hệ thống kiến thức, luyện bài tập theo năng lực và chuẩn bị
                  cho các kỳ kiểm tra quan trọng.
                </p>
              </div>
            </div>
          </div>

          {/* Mọi lộ trình đều bao gồm */}
          <div className="bg-white border border-[#dce4eb] rounded-[12px] p-6 flex flex-col gap-[18px]">
            <h2 className="text-base font-semibold leading-6 text-[#172b4d]">
              Mọi lộ trình đều bao gồm
            </h2>
            <div className="overflow-x-auto rounded-[10px] border border-[#dce4eb]">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-[#f1f5f9] border-b border-[#e3e8f0]">
                    <th
                      scope="col"
                      className="h-9 px-3.5 font-semibold text-[#172b4d] w-1/2"
                    >
                      Nội dung
                    </th>
                    <th
                      scope="col"
                      className="h-9 px-3.5 font-normal text-[#52677d] w-1/2"
                    >
                      Gia đình nhận được
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#e3e8f0]">
                  <tr>
                    <td className="h-8 px-3.5 font-semibold text-[#172b4d]">
                      Gia sư đã xác minh
                    </td>
                    <td className="h-8 px-3.5 text-[#52677d]">
                      Đối chiếu văn bằng và kinh nghiệm trước khi đề xuất
                    </td>
                  </tr>
                  <tr>
                    <td className="h-8 px-3.5 font-semibold text-[#172b4d]">
                      Kế hoạch học cá nhân
                    </td>
                    <td className="h-8 px-3.5 text-[#52677d]">
                      Thống nhất nền tảng, mục tiêu và cách theo dõi tiến bộ
                    </td>
                  </tr>
                  <tr>
                    <td className="h-8 px-3.5 font-semibold text-[#172b4d]">
                      Báo cáo buổi học
                    </td>
                    <td className="h-8 px-3.5 text-[#52677d]">
                      Nội dung, nhận xét, bài tập và học liệu trong cổng gia
                      đình
                    </td>
                  </tr>
                  <tr>
                    <td className="h-8 px-3.5 font-semibold text-[#172b4d]">
                      Điều phối hỗ trợ
                    </td>
                    <td className="h-8 px-3.5 text-[#52677d]">
                      Theo dõi lịch, xác nhận buổi học và tiếp nhận phản hồi
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          {/* 2 cột: Đơn giá phụ thuộc gì & Chọn nhu cầu của gia đình */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5 items-start">
            <div className="bg-white border border-[#dce4eb] rounded-[12px] p-6 flex flex-col gap-[18px]">
              <h2 className="text-base font-semibold leading-6 text-[#172b4d]">
                Đơn giá phụ thuộc điều gì?
              </h2>
              <div className="text-sm leading-[22px] text-[#33465c] space-y-5">
                <p>
                  Môn và khối lớp, mục tiêu học, kinh nghiệm gia sư, thời lượng
                  và khu vực di chuyển. Trung tâm báo đơn giá cụ thể trước khi
                  gia đình chọn học thử.
                </p>
                <div>
                  <p>Ví dụ Toán 8. 2 buổi / tuần</p>
                  <p>8 buổi × 250.000 ₫ = 2.000.000 ₫ / tháng</p>
                </div>
                <p>
                  Chỉ tính buổi đã xác nhận: có mặt 100% · vắng có phép 0% ·
                  vắng không phép 50%. Không tự động thu tiền.
                </p>
              </div>
            </div>

            <div className="bg-white border border-[#dce4eb] rounded-[12px] p-6 flex flex-col gap-[18px] items-start">
              <h2 className="text-base font-semibold leading-6 text-[#172b4d] w-full">
                Chọn nhu cầu của gia đình
              </h2>

              <div className="w-full">
                <SelectField
                  label="Khối lớp"
                  value={grade}
                  onChange={(e) => handleGradeChange(e.target.value)}
                >
                  {GRADE_OPTIONS.map((opt) => (
                    <option key={opt.label} value={opt.label}>
                      {opt.label}
                    </option>
                  ))}
                </SelectField>
              </div>

              <div className="w-full">
                <SelectField
                  label="Môn học"
                  value={subject}
                  hint={
                    selectedCapHoc === "TIEU_HOC"
                      ? "Theo TT 29/2024/TT-BGDĐT, học viên tiểu học chỉ đăng ký môn năng khiếu và kỹ năng."
                      : undefined
                  }
                  onChange={(e) => setSubject(e.target.value)}
                >
                  {subjectOptions.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </SelectField>
              </div>

              <Link href={requestHref} className={buttonClasses("default")}>
                Nhận đề xuất gia sư phù hợp
              </Link>
            </div>
          </div>

          {/* Câu hỏi thường gặp */}
          <div className="bg-white border border-[#dce4eb] rounded-[12px] p-6 flex flex-col gap-[18px]">
            <h2 className="text-base font-semibold leading-6 text-[#172b4d]">
              Câu hỏi thường gặp
            </h2>
            <div className="text-sm leading-[22px] text-[#33465c] space-y-5">
              <div>
                <p className="font-semibold text-[#172b4d]">
                  Học thử có tính phí không?
                </p>
                <p>
                  Mức phí được báo và thống nhất trước; ví dụ Toán 8 là 250.000
                  ₫ / 90 phút.
                </p>
              </div>
              <div>
                <p className="font-semibold text-[#172b4d]">
                  Có thể đổi lịch không?
                </p>
                <p>
                  Gia đình đề nghị với trung tâm, gia sư và phụ huynh cùng xác
                  nhận lịch mới.
                </p>
              </div>
              <div>
                <p className="font-semibold text-[#172b4d]">
                  Có phí phát sinh không?
                </p>
                <p>
                  Mọi điều chỉnh phải được báo rõ và gia đình đồng ý trước khi
                  áp dụng.
                </p>
              </div>
            </div>
          </div>

          {/* Banner cuối */}
          <div className="bg-[#ddf2f4] border border-[#dce4eb] rounded-[12px] p-6 flex flex-col gap-[18px] items-start">
            <h2 className="text-base font-semibold leading-6 text-[#172b4d]">
              Chưa chắc con cần lộ trình nào?
            </h2>
            <p className="text-sm leading-[22px] text-[#33465c]">
              Điều phối viên sẽ trao đổi về mục tiêu, lịch rảnh và ngân sách để
              đề xuất tối đa 3 gia sư phù hợp.
            </p>
            <Link
              href="/yeu-cau-tim-gia-su"
              className={buttonClasses("default")}
            >
              Tư vấn nhu cầu học tập
            </Link>
          </div>
        </div>
      </main>

      <PublicFooter />
    </div>
  );
}

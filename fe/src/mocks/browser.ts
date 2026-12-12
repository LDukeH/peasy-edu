import { faker } from "@faker-js/faker";
import { setupWorker } from "msw/browser";
import { getPeasyEduAPIMock } from "@/api/generated/peasyApi.msw";
import { taiChinhHandlers } from "./tai-chinh-handlers";

// Cố định hạt giống: dữ liệu giả của các module khác không còn đổi ngẫu nhiên giữa các lần chạy.
faker.seed(20261212);

// Handler đứng trước được ưu tiên: Tài chính + phiên đăng nhập cố định ghi đè mock ngẫu nhiên.
export const worker = setupWorker(...taiChinhHandlers, ...getPeasyEduAPIMock());

if (typeof window !== "undefined") {
  const r = window.localStorage.getItem("peasy.mock.role") ?? "QUAN_LY";
  console.info(`[MOCK] Handler tài chính v2 đang chạy · vai trò hiện tại: ${r} · đổi vai trò tại /dev/vai-tro`);
}

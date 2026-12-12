"use client";

import { useSyncExternalStore } from "react";
import { ngayVN } from "./data";

const subscribe = () => () => {};
const getServerSnapshot = () => "";
const getSnapshot = () => ngayVN(new Date());

/**
 * Ngày hôm nay `YYYY-MM-DD` theo giờ Việt Nam; `""` ở lần render đầu (server)
 * để không đọc đồng hồ khi prerender (Cache Components).
 */
export function useHomNay(): string {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}

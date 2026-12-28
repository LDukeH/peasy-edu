"use client";

import {
  keepPreviousData,
  QueryClient,
  QueryClientProvider,
} from "@tanstack/react-query";
import { usePathname, useRouter } from "next/navigation";
import { ReactNode, useEffect, useState } from "react";
import { initMocks, isMockingEnabled } from "@/mocks/init";

const AUTH_ME_QUERY_KEY = ["/api/auth/me"] as const;
import {
  subscribeCrossTabAuthChange,
  writeCachedUser,
} from "@/lib/auth-cache";

const PUBLIC_ROUTES = [
  "/",
  "/login",
  "/register",
  "/dich-vu-hoc-phi",
  "/ho-so-gia-su",
  "/ung-tuyen-gia-su",
  "/yeu-cau-tim-gia-su",
];

export function AppProviders({ children }: { children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();

  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 30_000,
            gcTime: 5 * 60_000,
            placeholderData: keepPreviousData,
            retry: 1,
            refetchOnWindowFocus: false,
          },
        },
      }),
  );

  // Chế độ mock: chờ MSW khởi động xong rồi mới render, tránh gọi /api/auth/me trước khi mock sẵn sàng.
  const [mockReady, setMockReady] = useState(!isMockingEnabled);
  useEffect(() => {
    initMocks().finally(() => setMockReady(true));
  }, []);

  useEffect(() => {
    const clearClientSession = () => {
      queryClient.removeQueries({
        predicate: (q) => q.queryKey[0] !== "/api/auth/me",
      });
      queryClient.setQueryData(AUTH_ME_QUERY_KEY, null);
      const isPublic = PUBLIC_ROUTES.some((route) =>
        route === "/" ? pathname === "/" : pathname.startsWith(route),
      );
      if (!isPublic) {
        router.replace("/login");
      }
    };

    const handleUnauthorized = () => {
      writeCachedUser(null);
      clearClientSession();
    };

    const unsubscribeCrossTab = subscribeCrossTabAuthChange((kind) => {
      if (kind === "logout") {
        clearClientSession();
      } else {
        void queryClient.invalidateQueries({ queryKey: AUTH_ME_QUERY_KEY });
      }
    });

    window.addEventListener("auth:unauthorized", handleUnauthorized);
    return () => {
      unsubscribeCrossTab();
      window.removeEventListener("auth:unauthorized", handleUnauthorized);
    };
  }, [pathname, queryClient, router]);

  if (!mockReady) {
    return (
      <div className="flex min-h-screen items-center justify-center text-sm text-[#52677d]">
        Đang khởi động dữ liệu mock…
      </div>
    );
  }

  return (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
}

"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useEffect, useSyncExternalStore } from "react";
import {
  getAuthMeQueryKey,
  useAuthLogout,
  useAuthMe,
} from "@/api/generated/peasyApi";
import type { UserDto } from "@/api/generated/model";
import {
  broadcastAuthLogout,
  readCachedUser,
  subscribeCachedUser,
  writeCachedUser,
} from "@/lib/auth-cache";

const getServerSnapshot = (): UserDto | null => null;

export function useAuthSession(): {
  ready: boolean;
  /** True only after /api/auth/me finishes verifying the session (prevents pre-auth query leaks) */
  verified: boolean;
  user: UserDto | null;
  isLoading: boolean;
  isAuthenticated: boolean;
} {
  const cachedUser = useSyncExternalStore(
    subscribeCachedUser,
    readCachedUser,
    getServerSnapshot,
  );

  const { data, isPending, isError } = useAuthMe({
    query: {
      retry: false,
      staleTime: 60_000,
    },
  });

  const resolvedUser = isError ? null : (data ?? null);
  const user = isPending ? cachedUser : resolvedUser;
  const verified = !isPending;
  const ready = verified || cachedUser !== null;

  useEffect(() => {
    if (isPending) return;
    if (resolvedUser) {
      writeCachedUser(resolvedUser);
    } else {
      writeCachedUser(null);
    }
  }, [isPending, resolvedUser]);

  return {
    ready,
    verified,
    user,
    isLoading: isPending && !cachedUser,
    isAuthenticated: Boolean(user),
  };
}

export function useSignOut() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const logoutMutation = useAuthLogout();

  const signOut = async () => {
    try {
      await logoutMutation.mutateAsync();
    } catch {
      // Kể cả khi API lỗi vẫn dọn state client và quay về /login
    } finally {
      writeCachedUser(null);
      broadcastAuthLogout();
      queryClient.removeQueries({
        predicate: (q) => q.queryKey[0] !== "/api/auth/me",
      });
      queryClient.setQueryData(getAuthMeQueryKey(), null);
      router.replace("/login");
    }
  };

  return {
    signOut,
    isPending: logoutMutation.isPending,
  };
}

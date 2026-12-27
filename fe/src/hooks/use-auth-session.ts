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
import { isMockingEnabled } from "@/mocks/init";

const SESSION_HINT_COOKIE = "peasy_has_session";

function hasSessionHintCookie(): boolean {
  if (typeof document === "undefined") return false;
  return document.cookie
    .split(";")
    .some((part) => part.trim().startsWith(`${SESSION_HINT_COOKIE}=`));
}

export function clearSessionHintCookie(): void {
  if (typeof document === "undefined") return;
  document.cookie = `${SESSION_HINT_COOKIE}=; path=/; max-age=0; samesite=lax`;
}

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

  const shouldFetchMe =
    isMockingEnabled || cachedUser !== null || hasSessionHintCookie();

  const { data, isPending, isError } = useAuthMe({
    query: {
      enabled: shouldFetchMe,
      retry: false,
      staleTime: 60_000,
    },
  });

  const waitingForMe = shouldFetchMe && isPending;
  const resolvedUser = !shouldFetchMe || isError ? null : (data ?? null);
  const user = waitingForMe ? cachedUser : resolvedUser;
  const verified = !waitingForMe;
  const ready = verified || cachedUser !== null;

  useEffect(() => {
    if (waitingForMe) return;
    if (resolvedUser) {
      writeCachedUser(resolvedUser);
    } else if (cachedUser !== null) {
      writeCachedUser(null);
    }
  }, [waitingForMe, resolvedUser, cachedUser]);

  return {
    ready,
    verified,
    user,
    isLoading: waitingForMe && !cachedUser,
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
      clearSessionHintCookie();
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

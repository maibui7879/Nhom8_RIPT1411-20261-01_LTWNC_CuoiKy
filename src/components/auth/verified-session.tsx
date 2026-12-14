"use client";

import { useEffect } from "react";
import type { AuthUser } from "@/lib/types";
import { useAuthStore } from "@/store/auth-store";

export function useVerifiedSession(initialUser?: AuthUser) {
  useEffect(() => {
    // Seed only a pending initial session, never a logout or a newer login.
    const state = useAuthStore.getState();
    if (initialUser && state.loading && !state.session)
      state.setSession({ user: initialUser });
  }, [initialUser]);
}

// The standalone course editor and player render outside MainLayout.
export function VerifiedSession({ user }: { user: AuthUser }) {
  useVerifiedSession(user);
  return null;
}

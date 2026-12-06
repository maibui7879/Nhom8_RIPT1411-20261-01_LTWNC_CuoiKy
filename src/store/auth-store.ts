"use client";

import { create } from "zustand";
import type { ClientSession, UserRole } from "@/lib/types";

interface AuthState {
  session: ClientSession | null;
  loading: boolean;
  activeViewRole: UserRole | null;
  rolePromptDismissed: boolean;
  setSession: (session: ClientSession) => void;
  setActiveViewRole: (role: UserRole | null) => void;
  dismissRolePrompt: () => void;
  clearSession: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  session: null,
  loading: true,
  activeViewRole: null,
  rolePromptDismissed: false,
  setSession: (session) =>
    set((state) => {
      const cookieRole =
        typeof document !== "undefined"
          ? document.cookie
              .split("; ")
              .find((entry) => entry.startsWith("lumina_view_role="))
              ?.split("=")[1]
          : undefined;
      const canUseViewRole =
        cookieRole === "STUDENT" ||
        (session.user.role === "ADMIN" && cookieRole === "INSTRUCTOR") ||
        cookieRole === session.user.role;

      return {
        session: { user: session.user },
        loading: false,
        activeViewRole:
          state.activeViewRole ??
          (canUseViewRole ? (cookieRole as UserRole) : session.user.role),
      };
    }),
  setActiveViewRole: (role) => {
    if (typeof document !== "undefined") {
      if (role) {
        document.cookie = `lumina_view_role=${role}; path=/; max-age=86400; SameSite=Lax`;
      } else {
        document.cookie = "lumina_view_role=; path=/; max-age=0";
      }
    }
    set({ activeViewRole: role, rolePromptDismissed: true });
  },
  dismissRolePrompt: () => set({ rolePromptDismissed: true }),
  clearSession: () => {
    if (typeof document !== "undefined") {
      document.cookie = "lumina_view_role=; path=/; max-age=0";
    }
    set({
      session: null,
      loading: false,
      activeViewRole: null,
      rolePromptDismissed: false,
    });
  },
}));

// @vitest-environment node

import { beforeEach, describe, expect, it, vi } from "vitest";
import { authApi } from "@/features/auth/api";
import type { ClientSession } from "@/lib/types";
import { useAuthStore } from "@/store/auth-store";
import { authService, listenForSessionChanges } from "./auth.service";

vi.mock("@/features/auth/api", () => ({
  authApi: {
    login: vi.fn(),
    logout: vi.fn(),
  },
}));

const session: ClientSession = {
  user: {
    id: "user-1",
    email: "student@example.test",
    role: "STUDENT",
    status: "ACTIVE",
  },
};

describe("authService", () => {
  beforeEach(() => {
    useAuthStore.getState().clearSession();
    vi.mocked(authApi.login).mockReset();
    vi.mocked(authApi.logout).mockReset();
  });

  it("stores the session after a successful login", async () => {
    vi.mocked(authApi.login).mockResolvedValueOnce(session);

    await expect(
      authService.login({
        email: session.user.email,
        password: "example-password",
      }),
    ).resolves.toEqual(session);

    expect(useAuthStore.getState().session).toEqual(session);
  });

  it("notifies other tabs without restoring the session in the signing-in tab", async () => {
    const local = vi.fn();
    const unsubscribe = listenForSessionChanges(local);
    const other = new BroadcastChannel("lms-auth");
    const received = vi.fn();
    other.onmessage = (event) => received(event.data);
    try {
      vi.mocked(authApi.login).mockResolvedValueOnce(session);
      await authService.login({
        email: session.user.email,
        password: "example-password",
      });
      await vi.waitFor(() =>
        expect(received).toHaveBeenCalledWith("session-changed"),
      );
      expect(local).not.toHaveBeenCalled();
    } finally {
      other.close();
      unsubscribe?.();
    }
  });

  it("clears the local session while surfacing a logout failure", async () => {
    useAuthStore.getState().setSession(session);
    vi.mocked(authApi.logout).mockRejectedValueOnce(
      new Error("Gateway unavailable"),
    );

    await expect(authService.logout()).rejects.toThrow("Gateway unavailable");
    expect(useAuthStore.getState().session).toBeNull();
  });
});

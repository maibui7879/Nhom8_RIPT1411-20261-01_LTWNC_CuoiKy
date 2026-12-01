import { apiRequest } from "@/lib/api-client";
import type { ApiResponse, LoginInput } from "@/lib/types";
import type { AuthRegistrationUser } from "./types";
import { authRequest } from "@/lib/auth-client";

export interface RegisterInput {
  email: string;
  password: string;
  displayName: string;
}

export type OAuthProvider = "google" | "github";

export const authApi = {
  getOAuthUrl(provider: OAuthProvider) {
    return `/api/auth/oauth/start/${provider}`;
  },

  login(input: LoginInput) {
    return authRequest("login", input);
  },

  register(input: RegisterInput) {
    return apiRequest<ApiResponse<AuthRegistrationUser>, RegisterInput>(
      "/api/v1/auth/register",
      {
        body: input,
        method: "POST",
      },
    );
  },

  refresh() {
    return authRequest("refresh");
  },

  verifyEmail(input: { email: string; otp: string }) {
    return apiRequest<ApiResponse<AuthRegistrationUser>, typeof input>(
      "/api/v1/auth/verify-email",
      {
        body: input,
        method: "POST",
      },
    );
  },

  resendOtp(input: { email: string }) {
    return apiRequest<ApiResponse<{ message: string }>, typeof input>(
      "/api/v1/auth/resend-otp",
      {
        body: input,
        method: "POST",
      },
    );
  },

  forgotPassword(input: { email: string }) {
    return apiRequest<ApiResponse<{ message: string }>, typeof input>(
      "/api/v1/auth/forgot-password",
      {
        body: input,
        method: "POST",
      },
    );
  },

  resetPassword(input: { email: string; otp: string; newPassword: string }) {
    return apiRequest<ApiResponse<{ message: string }>, typeof input>(
      "/api/v1/auth/reset-password",
      {
        body: input,
        method: "POST",
      },
    );
  },

  logout() {
    return authRequest("logout");
  },

  logoutAll() {
    return authRequest("logout-all");
  },

  getPublicKey() {
    return apiRequest<ApiResponse<{ algorithm: "RS256"; publicKey?: string }>>(
      "/api/v1/auth/public-key",
    );
  },
};

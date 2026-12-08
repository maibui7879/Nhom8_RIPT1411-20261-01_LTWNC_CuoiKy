import { describe, expect, it } from "vitest";
import {
  forgotPasswordEmailSchema,
  otpSchema,
  registerSchema,
  resetPasswordSchema,
} from "./auth.schema";

describe("auth form schemas", () => {
  it("accepts valid registration data and trims the email", () => {
    const result = registerSchema.safeParse({
      displayName: "  Linh Nguyen  ",
      email: "  linh@example.com ",
      password: "password123",
      confirmPassword: "password123",
      acceptTerms: true,
    });

    expect(result.success).toBe(true);
    if (result.success) expect(result.data.email).toBe("linh@example.com");
  });

  it("rejects mismatched registration passwords", () => {
    const result = registerSchema.safeParse({
      displayName: "Linh Nguyen",
      email: "linh@example.com",
      password: "password123",
      confirmPassword: "different123",
      acceptTerms: true,
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues.map((issue) => issue.path)).toContainEqual([
        "confirmPassword",
      ]);
    }
  });

  it("requires accepting the terms during registration", () => {
    const result = registerSchema.safeParse({
      displayName: "Linh Nguyen",
      email: "linh@example.com",
      password: "password123",
      confirmPassword: "password123",
      acceptTerms: false,
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues.map((issue) => issue.path)).toContainEqual([
        "acceptTerms",
      ]);
    }
  });

  it("accepts only six-digit OTP codes with a valid email", () => {
    expect(
      otpSchema.safeParse({ email: "linh@example.com", otp: "123456" }).success,
    ).toBe(true);
    expect(
      otpSchema.safeParse({ email: "linh@example.com", otp: "12345x" }).success,
    ).toBe(false);
  });

  it("rejects an invalid password-reset email and mismatched new passwords", () => {
    expect(
      forgotPasswordEmailSchema.safeParse({ email: "not-an-email" }).success,
    ).toBe(false);
    expect(
      resetPasswordSchema.safeParse({
        newPassword: "password123",
        confirmPassword: "different123",
      }).success,
    ).toBe(false);
  });
});

import type { UserRole } from "@/lib/types";
/** Actual register/verify-email projection returned by Identity AuthService. */
export interface AuthRegistrationUser {
  id: string;
  email: string;
  displayName: string;
  role: UserRole;
  status: "ACTIVE" | "INACTIVE";
  avatarUrl: string | null;
  bio: string | null;
  createdAt: string;
  version: number;
}

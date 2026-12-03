import type { UserRole } from "@/lib/types";
export type {
  UserProfile,
  UpdateProfileRequest,
  PublicUserProfile,
  ChangePasswordRequest,
  AdminUserQuery,
  UpdateAccountStatusRequest,
  UpdateUserRoleRequest,
  UserAuditData,
} from "@/lib/contracts/identity";

// These endpoints are implemented in Identity but not yet described in its contract.
export type RoleRequestStatus = "PENDING" | "APPROVED" | "REJECTED";
export interface CreateRoleRequest {
  reason: string;
}
export interface ReviewRoleRequest {
  decision: "APPROVED" | "REJECTED";
  reviewNote?: string;
}
export interface RoleRequestData {
  id: string;
  userId: string;
  requestedRole: UserRole;
  reason: string;
  status: RoleRequestStatus;
  reviewedBy: string | null;
  reviewNote: string | null;
  reviewedAt: string | null;
  createdAt: string;
  updatedAt: string;
}
export interface AdminRoleRequestData extends Omit<
  RoleRequestData,
  "updatedAt"
> {
  version: number;
  user: {
    id: string;
    email: string;
    displayName: string;
    role: UserRole;
    status: "ACTIVE" | "INACTIVE";
    avatarUrl: string | null;
  } | null;
}

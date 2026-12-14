import type {
  UserProfile,
  UpdateProfileRequest,
  ChangePasswordRequest,
  AdminUserQuery,
  UpdateAccountStatusRequest,
  UpdateUserRoleRequest,
  UserAuditData,
  RoleRequestData,
  AdminRoleRequestData,
  CreateRoleRequest,
  ReviewRoleRequest,
  RoleRequestStatus,
} from "./types";
import type { PageData, PageQuery } from "@/lib/types";
import { authenticatedApiRequest } from "@/lib/api-client";
import type { ApiResponse } from "@/lib/types";
import type { UserSummary, PublicUserProfile } from "@/lib/contracts/identity";

export const usersApi = {
  getPublicProfile(userId: string) {
    return authenticatedApiRequest<ApiResponse<PublicUserProfile>>(
      `/api/v1/users/${encodeURIComponent(userId)}/profile`,
    );
  },
  getMe() {
    return authenticatedApiRequest<ApiResponse<UserProfile>>(
      "/api/v1/users/me",
      {},
    );
  },

  updateMe(input: UpdateProfileRequest) {
    return authenticatedApiRequest<ApiResponse<UserProfile>>(
      "/api/v1/users/me",
      { body: input, method: "PATCH" },
    );
  },

  getProfile() {
    return authenticatedApiRequest<ApiResponse<UserProfile>>(
      "/api/v1/users/me/profile",
      {},
    );
  },

  updateProfile(input: UpdateProfileRequest) {
    return authenticatedApiRequest<ApiResponse<UserProfile>>(
      "/api/v1/users/me/profile",
      { body: input, method: "PATCH" },
    );
  },

  deleteProfile() {
    return authenticatedApiRequest<ApiResponse<UserProfile>>(
      "/api/v1/users/me/profile",
      {
        method: "DELETE",
      },
    );
  },

  deactivateMe() {
    return authenticatedApiRequest<void>("/api/v1/users/me", {
      method: "DELETE",
    });
  },

  updatePassword(input: ChangePasswordRequest) {
    return authenticatedApiRequest<void, ChangePasswordRequest>(
      "/api/v1/users/me/password",
      { body: input, method: "POST" },
    );
  },

  getRoleRequests() {
    return authenticatedApiRequest<ApiResponse<RoleRequestData[]>>(
      "/api/v1/users/me/role-requests",
      {},
    );
  },

  createRoleRequest(input: CreateRoleRequest) {
    return authenticatedApiRequest<ApiResponse<RoleRequestData>>(
      "/api/v1/users/me/role-requests",
      {
        body: input,
        method: "POST",
      },
    );
  },
};

export const adminUsersApi = {
  list(query?: AdminUserQuery, signal?: AbortSignal) {
    return authenticatedApiRequest<ApiResponse<PageData<UserSummary>>>(
      "/api/v1/admin/users",
      {
        query,
        signal,
      },
    );
  },

  listAudits(userId: string, query?: PageQuery) {
    return authenticatedApiRequest<ApiResponse<PageData<UserAuditData>>>(
      `/api/v1/admin/users/${encodeURIComponent(userId)}/audit`,
      { query },
    );
  },

  updateRole(userId: string, input: UpdateUserRoleRequest) {
    return authenticatedApiRequest<ApiResponse<UserProfile>, typeof input>(
      `/api/v1/admin/users/${encodeURIComponent(userId)}/role`,
      { body: input, method: "PATCH" },
    );
  },

  updateStatus(userId: string, input: UpdateAccountStatusRequest) {
    return authenticatedApiRequest<ApiResponse<UserProfile>, typeof input>(
      `/api/v1/admin/users/${encodeURIComponent(userId)}/status`,
      { body: input, method: "PATCH" },
    );
  },

  listRoleRequests(query?: { status?: RoleRequestStatus }) {
    return authenticatedApiRequest<ApiResponse<AdminRoleRequestData[]>>(
      "/api/v1/admin/users/role-requests",
      { query },
    );
  },

  reviewRoleRequest(requestId: string, input: ReviewRoleRequest) {
    return authenticatedApiRequest<ApiResponse<RoleRequestData>>(
      `/api/v1/admin/users/role-requests/${encodeURIComponent(requestId)}/review`,
      { body: input, method: "PATCH" },
    );
  },
};

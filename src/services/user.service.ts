import type {
  UpdateProfileRequest,
  ChangePasswordRequest,
  CreateRoleRequest,
  AdminUserQuery,
  UpdateUserRoleRequest,
  UpdateAccountStatusRequest,
} from "@/features/users/types";
import { adminUsersApi, usersApi } from "@/features/users/api";
import { unwrapApiResponse } from "./api-result";

export const userService = {
  async getCurrentUser() {
    return unwrapApiResponse(usersApi.getMe());
  },

  async updateCurrentUser(input: UpdateProfileRequest) {
    return unwrapApiResponse(usersApi.updateMe(input));
  },

  async getMyProfile() {
    return unwrapApiResponse(usersApi.getProfile());
  },

  async updateMyProfile(input: UpdateProfileRequest) {
    return unwrapApiResponse(usersApi.updateProfile(input));
  },

  deleteMyProfile() {
    return usersApi.deleteProfile();
  },

  deactivateAccount() {
    return usersApi.deactivateMe();
  },

  updatePassword(input: ChangePasswordRequest) {
    return usersApi.updatePassword(input);
  },

  async getMyRoleRequests() {
    return unwrapApiResponse(usersApi.getRoleRequests());
  },

  async requestRole(input: CreateRoleRequest) {
    return unwrapApiResponse(usersApi.createRoleRequest(input));
  },

  async listUsers(query?: AdminUserQuery) {
    return unwrapApiResponse(adminUsersApi.list(query));
  },

  async changeUserRole(userId: string, input: UpdateUserRoleRequest) {
    return unwrapApiResponse(adminUsersApi.updateRole(userId, input));
  },

  async changeUserStatus(userId: string, input: UpdateAccountStatusRequest) {
    return unwrapApiResponse(adminUsersApi.updateStatus(userId, input));
  },
};

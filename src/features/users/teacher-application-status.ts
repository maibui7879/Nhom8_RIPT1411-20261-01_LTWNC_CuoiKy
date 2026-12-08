import type { UserRole } from "@/lib/types";
import type { RoleRequestData } from "./types";

export function getTeacherApplicationStatus(
  actualRole: UserRole | null | undefined,
  requests: readonly RoleRequestData[],
) {
  const accountHasInstructorRole =
    actualRole === "INSTRUCTOR" || actualRole === "ADMIN";
  const approvedRequest =
    requests.find(
      (request) =>
        request.requestedRole === "INSTRUCTOR" &&
        request.status.trim().toUpperCase() === "APPROVED",
    ) ?? null;
  const pendingRequest =
    requests.find(
      (request) =>
        request.requestedRole === "INSTRUCTOR" &&
        request.status.trim().toUpperCase() === "PENDING",
    ) ?? null;

  return {
    accountHasInstructorRole,
    approvedRequest,
    pendingRequest,
    applicationApproved: accountHasInstructorRole,
  };
}

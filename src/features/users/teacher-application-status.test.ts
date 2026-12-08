import { describe, expect, it } from "vitest";
import { getTeacherApplicationStatus } from "./teacher-application-status";
import type { RoleRequestData } from "./types";

function request(
  status: RoleRequestData["status"],
  reviewedAt: string | null = null,
): RoleRequestData {
  return {
    id: "request-1",
    userId: "user-1",
    requestedRole: "INSTRUCTOR",
    reason: "Test",
    status,
    reviewedBy: null,
    reviewNote: null,
    reviewedAt,
    createdAt: "2026-12-08T10:00:00.000Z",
    updatedAt: "2026-12-08T10:00:00.000Z",
  };
}

describe("getTeacherApplicationStatus", () => {
  it("does not grant approved status to a student whose role was not upgraded", () => {
    const result = getTeacherApplicationStatus("STUDENT", [
      request("APPROVED", "2026-12-08T11:00:00.000Z"),
    ]);

    expect(result.accountHasInstructorRole).toBe(false);
    expect(result.applicationApproved).toBe(false);
  });

  it("does not treat a rejected application as approved", () => {
    const result = getTeacherApplicationStatus("STUDENT", [
      request("REJECTED", "2026-12-08T11:00:00.000Z"),
    ]);

    expect(result.approvedRequest).toBeNull();
    expect(result.applicationApproved).toBe(false);
  });

  it("shows approved status only when the actual account role is instructor", () => {
    const result = getTeacherApplicationStatus("INSTRUCTOR", [
      request("APPROVED", "2026-12-08T11:00:00.000Z"),
    ]);

    expect(result.approvedRequest).not.toBeNull();
    expect(result.applicationApproved).toBe(true);
  });
});

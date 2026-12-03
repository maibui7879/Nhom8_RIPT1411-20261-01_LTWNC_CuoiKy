import { beforeEach, expect, it, vi } from "vitest";
import { learningService } from "@/services/learning.service";
import { courseService } from "@/services/course.service";
import {
  findCertificate,
  readCertificates,
  readEnrollments,
} from "../certificates-data";
import { certificate, enrollment, viewerId } from "./certificates.fixture";

vi.mock("@/services/learning.service", () => ({
  learningService: { getMyCertificates: vi.fn() },
}));
vi.mock("@/services/course.service", () => ({
  courseService: { listMyEnrollments: vi.fn() },
}));
const signal = () => new AbortController().signal;
beforeEach(() => vi.resetAllMocks());
it("CERT-03 accepts an empty account without inventing certificates", async () => {
  vi.mocked(learningService.getMyCertificates).mockResolvedValue({
    items: [],
    total: 0,
    page: 1,
    limit: 20,
  });
  expect((await readCertificates(viewerId, 1, 20, signal())).items).toEqual([]);
});
it.each(["ownership", "duplicate", "missing row", "wrong page"])(
  "CERT-03 rejects malformed list: %s",
  async (problem) => {
    const data = {
      items: [certificate(), certificate({ id: "second" })],
      total: 2,
      page: 1,
      limit: 20,
    };
    if (problem === "ownership") data.items[1].userId = "someone-else";
    if (problem === "duplicate") data.items[1].id = data.items[0].id;
    if (problem === "missing row") data.items.pop();
    if (problem === "wrong page") data.page = 2;
    vi.mocked(learningService.getMyCertificates).mockResolvedValue(data);
    await expect(readCertificates(viewerId, 1, 20, signal())).rejects.toThrow();
  },
);
it("CERT-03 finds a selected/replacement certificate beyond the first 100", async () => {
  vi.mocked(learningService.getMyCertificates)
    .mockResolvedValueOnce({
      items: Array.from({ length: 100 }, (_, i) =>
        certificate({ id: `c${i}` }),
      ),
      total: 101,
      page: 1,
      limit: 100,
    })
    .mockResolvedValueOnce({
      items: [certificate({ id: "replacement" })],
      total: 101,
      page: 2,
      limit: 100,
    });
  expect((await findCertificate(viewerId, "replacement", signal()))?.id).toBe(
    "replacement",
  );
  expect(learningService.getMyCertificates).toHaveBeenCalledTimes(2);
});
it.each(["changed total", "duplicate across pages"])(
  "CERT-03 refuses unstable scans: %s",
  async (problem) => {
    vi.mocked(learningService.getMyCertificates)
      .mockResolvedValueOnce({
        items: Array.from({ length: 100 }, (_, i) =>
          certificate({ id: `c${i}` }),
        ),
        total: 101,
        page: 1,
        limit: 100,
      })
      .mockResolvedValueOnce({
        items: [certificate({ id: "c0" })],
        total: problem === "changed total" ? 102 : 101,
        page: 2,
        limit: 100,
      });
    await expect(
      findCertificate(viewerId, "missing", signal()),
    ).rejects.toThrow();
  },
);
it("CERT-03 does not request data after cancellation", async () => {
  const controller = new AbortController();
  controller.abort();
  await expect(
    findCertificate(viewerId, "missing", controller.signal),
  ).rejects.toThrow();
  expect(learningService.getMyCertificates).not.toHaveBeenCalled();
});
it("CERT-01 retains only current non-cancelled enrollment snapshots", async () => {
  vi.mocked(courseService.listMyEnrollments).mockResolvedValue({
    items: [
      enrollment({ enrollmentId: "old", status: "CANCELLED" }),
      enrollment({ enrollmentId: "new", contentVersion: 2 }),
    ],
    total: 2,
    page: 1,
    limit: 100,
  });
  const rows = await readEnrollments(viewerId, signal());
  expect(rows.map((r) => r.enrollment.enrollmentId)).toEqual(["new"]);
  expect(rows[0].enrollment.contentVersion).toBe(2);
});
it.each(["foreign user", "course mismatch", "duplicate enrollment"])(
  "CERT-01 rejects invalid issuance roster: %s",
  async (problem) => {
    const rows = [enrollment()];
    if (problem === "foreign user") rows[0].enrollment.userId = "other";
    if (problem === "course mismatch") rows[0].enrollment.courseId = "other";
    if (problem === "duplicate enrollment") rows.push(enrollment());
    vi.mocked(courseService.listMyEnrollments).mockResolvedValue({
      items: rows,
      total: rows.length,
      page: 1,
      limit: 100,
    });
    await expect(readEnrollments(viewerId, signal())).rejects.toThrow();
  },
);

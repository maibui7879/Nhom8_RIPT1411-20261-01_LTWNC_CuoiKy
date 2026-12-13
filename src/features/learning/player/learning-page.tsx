import { notFound, redirect, unstable_rethrow } from "next/navigation";
import { ApiClientError } from "@/lib/api-client";
import { requireUser } from "@/lib/require-user";
import { paths } from "@/route/paths";
import { loadLearningPlayer } from "./player.server";
import { LearningPlayer } from "./learning-player";
import { PlayerUnavailable } from "./player-states";
import { learningErrorMessage } from "./player.utils";
import type { LearningPlayerData } from "./player.types";

export interface LearningPageProps {
  params: Promise<{ courseId: string }>;
  searchParams: Promise<{ item?: string | string[] }>;
}

export async function LearningPage({
  params,
  searchParams,
}: LearningPageProps) {
  const { courseId } = await params;
  const { item } = await searchParams;
  if (
    !/^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/i.test(courseId) ||
    Array.isArray(item)
  )
    notFound();
  const user = await requireUser(paths.learn(courseId, item), ["STUDENT"]);
  let data: LearningPlayerData;
  try {
    data = await loadLearningPlayer(courseId, user, item);
  } catch (error) {
    unstable_rethrow(error);
    if (error instanceof ApiClientError && error.code === "ENROLLMENT_REQUIRED")
      redirect(paths.course(courseId));
    if (error instanceof ApiClientError && error.status === 404) notFound();
    return (
      <PlayerUnavailable
        courseId={courseId}
        title="Chưa tải được bài học"
        message={learningErrorMessage(error)}
        requestId={
          error instanceof ApiClientError ? error.requestId : undefined
        }
      />
    );
  }
  if (data.versionMismatch)
    return (
      <PlayerUnavailable
        courseId={courseId}
        title="Phiên bản nội dung chưa đồng bộ"
        message="Giáo trình đang khác phiên bản ghi danh. Tải lại dữ liệu; nếu vẫn chưa khớp, vui lòng liên hệ giảng viên."
      />
    );
  return (
    <LearningPlayer
      key={`${data.selected?.item.id ?? "empty"}:${data.progress.enrollmentId}:${data.progress.contentVersion}:${data.progress.updatedAt}:${data.resume?.revision ?? 0}`}
      data={data}
    />
  );
}

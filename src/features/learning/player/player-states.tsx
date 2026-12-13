"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CircleAlert, RefreshCw } from "lucide-react";
import { paths } from "@/route/paths";
import "./player.css";

export function PlayerLoading() {
  return (
    <div className="learning-player-loading" role="status">
      <span>Đang tải bài học và tiến độ…</span>
      <div className="learning-player-skeleton" aria-hidden="true" />
    </div>
  );
}

export function PlayerUnavailable({
  title,
  message,
  courseId,
  requestId,
}: {
  title: string;
  message: string;
  courseId: string;
  requestId?: string;
}) {
  const router = useRouter();
  return (
    <main className="learning-player-unavailable">
      <CircleAlert size={28} aria-hidden="true" />
      <h1>{title}</h1>
      <p>{message}</p>
      {requestId && <p>Mã hỗ trợ: {requestId}</p>}
      <div>
        <button type="button" onClick={() => router.refresh()}>
          <RefreshCw size={16} aria-hidden="true" />
          Tải lại dữ liệu
        </button>
        <Link href={paths.course(courseId)}>Thông tin khóa học</Link>
        <Link href={paths.dashboard}>Về Dashboard</Link>
      </div>
    </main>
  );
}

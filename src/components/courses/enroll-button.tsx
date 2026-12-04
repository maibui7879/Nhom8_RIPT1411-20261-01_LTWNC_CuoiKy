"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { LoaderCircle } from "lucide-react";
import { useAlertModal } from "@/components/modals/alert-modal";
import { useAuth } from "@/components/auth/auth-provider";
import { courseService } from "@/services/course.service";
import { ApiClientError } from "@/lib/api-client";
import { loginForCourse, paths } from "@/route/paths";

export function EnrollButton({
  courseId,
  instructorId,
}: {
  courseId: string;
  instructorId?: string;
}) {
  const { user, loading } = useAuth();
  const router = useRouter();
  const { confirm } = useAlertModal();
  const lock = useRef(false);
  const [pending, setPending] = useState(false);
  const [enrolledUserId, setEnrolledUserId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  if (loading) return <p role="status">Đang kiểm tra phiên đăng nhập…</p>;
  if (!user)
    return (
      <Link href={loginForCourse(courseId)} className="shell-sign-in">
        Đăng nhập để ghi danh
      </Link>
    );
  if (instructorId?.toLowerCase() === user.id.toLowerCase())
    return <p>Bạn không thể ghi danh khóa học do mình tạo.</p>;
  if (user.status === "INACTIVE")
    return <p>Tài khoản chưa hoạt động không thể ghi danh.</p>;
  if (enrolledUserId === user.id)
    return (
      <div>
        <p role="status">Bạn đã ghi danh khóa học này.</p>
        <Link className="course-action" href={paths.learn(courseId)}>
          Vào học
        </Link>
      </div>
    );

  return (
    <div>
      <button
        type="button"
        className="course-action"
        disabled={pending}
        aria-busy={pending}
        aria-haspopup="dialog"
        onClick={async () => {
          if (lock.current) return;
          lock.current = true;
          try {
            const accepted = await confirm({
              title: "Xác nhận ghi danh",
              message: "Bạn muốn ghi danh khóa học này?",
              confirmLabel: "Ghi danh",
              cancelLabel: "Hủy",
            });
            if (!accepted) return;
            setPending(true);
            setError(null);
            let alreadyEnrolled = false;
            try {
              await courseService.enrollInCourse(courseId);
            } catch (cause) {
              if (
                cause instanceof ApiClientError &&
                cause.code === "ALREADY_ENROLLED"
              )
                alreadyEnrolled = true;
              else throw cause;
            }
            setEnrolledUserId(user.id);
            setPending(false);
            const startLearning = await confirm({
              title: alreadyEnrolled
                ? "Bạn đã ghi danh khóa học này"
                : "Ghi danh thành công",
              message: "Bạn muốn vào học ngay?",
              variant: "success",
              confirmLabel: "Học ngay",
              cancelLabel: "Để sau",
            });
            if (startLearning) router.push(paths.learn(courseId));
          } catch (cause) {
            if (cause instanceof ApiClientError && cause.status === 401)
              router.push(loginForCourse(courseId));
            else
              setError(
                cause instanceof Error
                  ? cause.message
                  : "Không thể ghi danh. Vui lòng thử lại.",
              );
          } finally {
            lock.current = false;
            setPending(false);
          }
        }}
      >
        {pending && (
          <LoaderCircle
            size={17}
            className="animate-spin motion-reduce:animate-none"
            aria-hidden="true"
          />
        )}
        {pending ? "Đang ghi danh…" : "Ghi danh khóa học"}
      </button>
      {error && (
        <p role="alert" className="auth-error mt-3">
          {error}
        </p>
      )}
    </div>
  );
}

import { Suspense } from "react";
import Link from "next/link";
import { unstable_rethrow } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import Loading from "@/app/loading";
import type { AdminRoleRequestData } from "@/features/users/types";
import { requireUser } from "@/lib/require-user";
import { serverApiRequest } from "@/lib/server-api";
import type { ApiResponse } from "@/lib/types";
import { paths } from "@/route/paths";
import TeacherRequestDetailClient from "./teacher-request-detail-client";

type Props = { params: Promise<{ requestId: string }> };

async function Detail({ params }: Props) {
  const { requestId } = await params;
  const [, response] = await Promise.all([
    requireUser(paths.teacherRequestDetail(requestId), ["ADMIN"]),
    serverApiRequest<ApiResponse<AdminRoleRequestData[]>>(
      "/api/v1/admin/users/role-requests",
    ).catch((error) => {
      unstable_rethrow(error);
      return null;
    }),
  ]);
  const request = response?.data.find((item) => item.id === requestId);
  if (!request) {
    return (
      <div className="mx-auto max-w-4xl space-y-4">
        <Link
          href={paths.teacherRequests}
          prefetch={false}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#00738c] hover:underline"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Quay lại danh sách yêu cầu</span>
        </Link>
        <div
          role="alert"
          className="rounded-2xl border border-[#f2c6cc] bg-[#fdf2f4] p-6 text-sm text-[#a02236]"
        >
          {response
            ? "Không tìm thấy hồ sơ đăng ký Giảng viên này."
            : "Không thể tải chi tiết hồ sơ. Vui lòng thử lại."}
        </div>
      </div>
    );
  }

  return <TeacherRequestDetailClient key={request.id} request={request} />;
}

export default function TeacherRequestDetailPage(props: Props) {
  return (
    <Suspense fallback={<Loading />}>
      <Detail {...props} />
    </Suspense>
  );
}

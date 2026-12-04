import { Suspense } from "react";
import { unstable_rethrow } from "next/navigation";
import { requireUser } from "@/lib/require-user";
import { paths } from "@/route/paths";
import { dashboardServer } from "@/services/dashboard.server";
import { courseService } from "@/services/course.service";
import { MyLearning } from "@/components/courses/my-learning";
import { LoadingSpinner } from "@/components/shared/loading-spinner";

export const metadata = { title: "Khóa học của tôi" };

async function Courses() {
  await requireUser(paths.myLearning, ["STUDENT", "INSTRUCTOR", "ADMIN"]);
  const { courses } = await dashboardServer.student();
  const items = await Promise.all(
    courses.map(async (course) => {
      const details = await courseService
        .getCourse(course.courseId)
        .catch((error) => {
          unstable_rethrow(error);
          return null;
        });
      return {
        ...course,
        thumbnailUrl: details?.thumbnailUrl ?? null,
        instructorId: details?.instructorId ?? null,
      };
    }),
  );
  return <MyLearning courses={items} />;
}

export default function MyLearningPage() {
  return (
    <Suspense fallback={<LoadingSpinner label="Đang tải khóa học của bạn…" />}>
      <Courses />
    </Suspense>
  );
}

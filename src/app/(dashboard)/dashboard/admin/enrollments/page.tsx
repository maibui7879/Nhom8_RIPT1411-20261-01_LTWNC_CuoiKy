import Link from "next/link";
import { Suspense } from "react";
import Loading from "@/app/loading";
import { requireUser } from "@/lib/require-user";
import { serverApiRequest } from "@/lib/server-api";
import type { ApiResponse, PageData } from "@/lib/types";
import styles from "./enrollment-statistics.module.css";

const path = "/dashboard/admin/enrollments";
export const metadata = { title: "Thống kê ghi danh" };
type Statistics = PageData<{
  id: string;
  title: string;
  enrollments: number;
}> & { totalEnrollments: number };

async function StatisticsTable({
  searchParams,
}: PageProps<"/dashboard/admin/enrollments">) {
  await requireUser(path, ["ADMIN"]);
  const raw = Number((await searchParams).page);
  const page = Number.isSafeInteger(raw) && raw > 0 && raw <= 100000 ? raw : 1;
  const { data } = await serverApiRequest<ApiResponse<Statistics>>(
    "/api/v1/admin/enrollment-statistics",
    { query: { page, limit: 20 } },
  );
  return (
    <main className="dashboard-page">
      <header className="dashboard-page-heading">
        <h1 id="enrollment-statistics-title">Thống kê ghi danh</h1>
        <p>
          {data.totalEnrollments} lượt ghi danh đang học hoặc đã hoàn thành,
          không tính lượt đã hủy.
        </p>
      </header>
      <div className={styles.tablePanel}>
        {data.items.length ? (
          <table
            className={styles.table}
            aria-labelledby="enrollment-statistics-title"
          >
            <thead>
              <tr>
                <th scope="col">Khóa học</th>
                <th scope="col">Ghi danh</th>
              </tr>
            </thead>
            <tbody>
              {data.items.map((course) => (
                <tr key={course.id}>
                  <th scope="row">{course.title}</th>
                  <td>{course.enrollments}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p className={styles.empty}>Không có khóa học ở trang này.</p>
        )}
      </div>
      {(page > 1 || page * data.limit < data.total) && (
        <nav aria-label="Phân trang thống kê" className={styles.pagination}>
          {page > 1 && (
            <Link href={`${path}?page=${page - 1}`}>Trang trước</Link>
          )}
          {page * data.limit < data.total && (
            <Link href={`${path}?page=${page + 1}`}>Trang sau</Link>
          )}
        </nav>
      )}
    </main>
  );
}

export default function EnrollmentStatisticsPage(
  props: PageProps<"/dashboard/admin/enrollments">,
) {
  return (
    <Suspense fallback={<Loading />}>
      <StatisticsTable {...props} />
    </Suspense>
  );
}

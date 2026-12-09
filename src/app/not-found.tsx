import Link from "next/link";

export default function NotFound() {
  return (
    <main className="not-found-page" aria-labelledby="not-found-title">
      <div className="not-found-content">
        <span className="not-found-code" aria-hidden="true">
          404
        </span>
        <h1 id="not-found-title">Không tìm thấy trang</h1>
        <p>Đường dẫn này không tồn tại hoặc trang đã được chuyển đi.</p>
        <Link className="page-status-action not-found-home-link" href="/">
          Về trang chủ
        </Link>
      </div>
    </main>
  );
}

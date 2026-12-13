import type { ReactNode } from "react";
import Link from "next/link";
import { connection } from "next/server";
import {
  BookOpen,
  CircleCheck,
  CircleX,
  History,
  RefreshCw,
} from "lucide-react";
import { ApiClientError } from "@/lib/api-client";
import type { CertificateVerificationData } from "@/lib/contracts/learning";
import { learningService } from "@/services/learning.service";
import { certificateDate, verificationLink } from "../certificates.utils";
import "./public-verification.css";

function VerificationFrame({ children }: { children: ReactNode }) {
  return (
    <div className="certificate-public-page">
      <a className="certificate-public-skip" href="#verification-content">
        Đến kết quả xác minh
      </a>
      <header className="certificate-public-header">
        <Link
          href="/"
          className="certificate-public-brand"
          aria-label="Lumina LMS — Trang chủ"
        >
          <BookOpen size={25} aria-hidden="true" />
          Lumina LMS
        </Link>
        <a href="/login" className="certificate-public-header-link">
          Đăng nhập
        </a>
      </header>
      <main id="verification-content" className="certificate-public-content">
        <h1>Xác minh chứng chỉ</h1>
        {children}
      </main>
    </div>
  );
}

function CodeForm({ code = "" }: { code?: string }) {
  return (
    <form
      className="certificate-public-form"
      action="/certificates/verify"
      method="get"
    >
      <label htmlFor="verification-code">Mã xác minh</label>
      <div className="certificate-public-form-row">
        <input
          id="verification-code"
          name="code"
          defaultValue={code}
          required
          pattern="[A-Za-z0-9_\-]{32}"
          maxLength={32}
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          aria-describedby="verification-code-help"
        />
        <button type="submit">Xác minh</button>
      </div>
      <p id="verification-code-help" className="certificate-public-help">
        Nhập mã gồm 32 ký tự được in trên chứng chỉ.
      </p>
    </form>
  );
}

export function PublicVerificationLoading() {
  return (
    <VerificationFrame>
      <p role="status" className="certificate-public-loading">
        Đang kiểm tra chứng chỉ…
      </p>
    </VerificationFrame>
  );
}

export function PublicVerificationStart() {
  return (
    <VerificationFrame>
      <CodeForm />
    </VerificationFrame>
  );
}

function verificationState(data: CertificateVerificationData) {
  if (data.status === "REVOKED")
    return {
      tone: "revoked",
      title: "Chứng chỉ đã thu hồi",
      description: "Chứng chỉ này không còn hợp lệ.",
      Icon: CircleX,
      showDetails: false,
    } as const;
  if (data.valid && data.status === "ACTIVE")
    return {
      tone: "active",
      title: "Chứng chỉ có hiệu lực",
      description: "Đây là chứng chỉ hiện hành do Lumina LMS cấp.",
      Icon: CircleCheck,
      showDetails: true,
    } as const;
  if (data.valid && data.status === "SUPERSEDED")
    return {
      tone: "historical",
      title: "Chứng chỉ đã được thay thế",
      description:
        "Đây là bằng chứng hoàn thành trước đây. Người học đã được cấp chứng chỉ cho phiên bản khóa học mới hơn.",
      Icon: History,
      showDetails: true,
    } as const;
  return {
    tone: "unknown",
    title: "Không tìm thấy chứng chỉ",
    description: "Kiểm tra lại mã xác minh hoặc liên kết bạn đã nhận.",
    Icon: CircleX,
    showDetails: false,
  } as const;
}

function VerificationResult({
  code,
  data,
}: {
  code: string;
  data: CertificateVerificationData;
}) {
  const state = verificationState(data);
  const Icon = state.Icon;
  return (
    <section
      className="certificate-public-result"
      aria-labelledby="verification-result-title"
    >
      <div
        className="certificate-public-status"
        data-tone={state.tone}
        role="status"
      >
        <Icon size={27} aria-hidden="true" />
        <div>
          <h2 id="verification-result-title">{state.title}</h2>
          <p>{state.description}</p>
        </div>
      </div>
      {state.showDetails && (
        <div className="certificate-public-details">
          <h3>{data.courseTitle || "Chứng chỉ hoàn thành khóa học"}</h3>
          <dl>
            {data.recipientName && (
              <div>
                <dt>Người nhận</dt>
                <dd>{data.recipientName}</dd>
              </div>
            )}
            {data.issuedAt && (
              <div>
                <dt>Ngày cấp</dt>
                <dd>{certificateDate(data.issuedAt)}</dd>
              </div>
            )}
            <div>
              <dt>Đơn vị cấp</dt>
              <dd>Lumina LMS</dd>
            </div>
          </dl>
        </div>
      )}
      <a className="certificate-public-refresh" href={verificationLink(code)}>
        <RefreshCw size={15} aria-hidden="true" /> Kiểm tra lại
      </a>
    </section>
  );
}

export async function PublicCertificateVerification({
  params,
}: {
  params: Promise<{ code?: string | string[] }>;
}) {
  await connection();
  const { code: raw } = await params;
  const code = typeof raw === "string" ? raw.trim() : "";
  if (!code) return <PublicVerificationStart />;
  let data: CertificateVerificationData | undefined;
  let error: string | undefined;
  if (!/^[A-Za-z0-9_-]{32}$/.test(code)) {
    data = {
      valid: false,
      status: null,
      courseTitle: null,
      recipientName: null,
      issuedAt: null,
    };
  } else {
    try {
      // No session, credentials or private certificate endpoint are needed here.
      data = await learningService.verifyCertificate(
        code,
        AbortSignal.timeout(12_000),
      );
    } catch (cause) {
      error =
        cause instanceof ApiClientError && cause.status === 429
          ? "Có quá nhiều yêu cầu. Vui lòng chờ một lát rồi kiểm tra lại."
          : "Chưa thể kết nối để xác minh. Vui lòng thử lại; hiện chưa có kết luận về chứng chỉ này.";
    }
  }
  return (
    <VerificationFrame>
      {data ? (
        <VerificationResult code={code} data={data} />
      ) : (
        <section className="certificate-public-error" role="alert">
          <h2>Chưa xác minh được chứng chỉ</h2>
          <p>{error}</p>
          <a
            className="certificate-public-refresh"
            href={verificationLink(code)}
          >
            <RefreshCw size={15} aria-hidden="true" /> Thử lại
          </a>
        </section>
      )}
      <CodeForm code={code} />
    </VerificationFrame>
  );
}

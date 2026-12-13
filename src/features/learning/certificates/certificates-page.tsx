"use client";
import { useState } from "react";
import {
  QueryClient,
  QueryClientProvider,
  useQuery,
  useQueryClient,
  useIsFetching,
} from "@tanstack/react-query";
import { RefreshCw } from "lucide-react";
import { toast } from "@/components/shared/toast";
import { certificateError } from "./certificates.utils";
import type { CertificateData } from "@/lib/contracts/learning";
import { readCertificates, findCertificate } from "./certificates-data";
import { CertificateList } from "./certificate-list";
import { CertificateDetail } from "./certificate-detail";
import { IssueCertificate } from "./issue-certificate";
import { CertificateError, CertificateLoading } from "./certificate-states";
import "./certificates.css";

interface Props {
  initialPage?: Awaited<ReturnType<typeof readCertificates>>;
  viewerId: string;
  initialCertificateId?: string;
  initialCourseId?: string;
}

export function CertificatesPage(props: Props) {
  const [client] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 15_000,
            gcTime: 60_000,
            retry: false,
            refetchOnWindowFocus: true,
          },
          mutations: { retry: false },
        },
      }),
  );
  return (
    <QueryClientProvider client={client}>
      <Workspace {...props} />
    </QueryClientProvider>
  );
}

function Workspace({
  initialPage,
  viewerId,
  initialCertificateId,
  initialCourseId,
}: Props) {
  const [page, setPage] = useState(1);
  const [selectedId, setSelectedId] = useState(initialCertificateId ?? "");
  const [issuedMessage, setIssuedMessage] = useState<string | null>(null);
  const client = useQueryClient();
  const key = ["learning-certificates", viewerId];
  const fetching = useIsFetching({ queryKey: key });
  async function refresh() {
    try {
      await client.refetchQueries(
        { queryKey: key, type: "active" },
        { throwOnError: true },
      );
      toast.success("Đã làm mới danh sách chứng chỉ.");
    } catch (error) {
      toast.error(certificateError(error));
    }
  }
  const list = useQuery({
    queryKey: [...key, "list", page],
    initialData: page === 1 ? initialPage : undefined,
    queryFn: ({ signal }) => readCertificates(viewerId, page, 20, signal),
  });
  const inPage = list.data?.items.find((c) => c.id === selectedId);
  const selectedQuery = useQuery({
    queryKey: [...key, "selected", selectedId],
    queryFn: ({ signal }) => findCertificate(viewerId, selectedId, signal),
    enabled: !!selectedId && !inPage && !list.isPending && !list.isError,
  });
  const certificate = selectedId
    ? (inPage ?? selectedQuery.data)
    : list.data?.items[0];
  function onIssued(certificate: CertificateData) {
    setIssuedMessage(
      `Chứng chỉ phiên bản ${certificate.contentVersion} đã sẵn sàng để xem và tải PDF.`,
    );
    setPage(1);
    setSelectedId(certificate.id);
    client.setQueryData([...key, "selected", certificate.id], certificate);
    void client.invalidateQueries({ queryKey: key });
  }
  const issue = (
    <IssueCertificate
      viewerId={viewerId}
      initialCourseId={initialCourseId}
      onIssued={onIssued}
    />
  );
  return (
    <div className="learning-certificates">
      <header className="certificates-heading">
        <h1>Chứng chỉ của tôi</h1>
        <button
          type="button"
          onClick={() => void refresh()}
          disabled={!!fetching}
        >
          <RefreshCw size={15} aria-hidden="true" />
          {fetching ? "Đang cập nhật…" : "Làm mới"}
        </button>
      </header>
      {issuedMessage && (
        <p className="certificates-success" role="status">
          {issuedMessage}
        </p>
      )}
      {list.isPending ? (
        <CertificateLoading />
      ) : list.isError ? (
        <CertificateError
          error={list.error}
          retry={() => void list.refetch()}
        />
      ) : (
        <>
          <CertificateList
            data={list.data}
            selectedId={certificate?.id ?? selectedId}
            selectedCertificate={certificate}
            onSelect={setSelectedId}
            onPage={(next) => {
              setPage(next);
              setSelectedId("");
            }}
          />
          {certificate ? (
            <CertificateDetail
              key={certificate.id}
              viewerId={viewerId}
              certificate={certificate}
              onSelect={setSelectedId}
            >
              {issue}
            </CertificateDetail>
          ) : selectedId && selectedQuery.isPending ? (
            <CertificateLoading>
              Đang tìm chứng chỉ trong danh sách của bạn…
            </CertificateLoading>
          ) : selectedId && selectedQuery.isError ? (
            <CertificateError
              error={selectedQuery.error}
              retry={() => void selectedQuery.refetch()}
            />
          ) : (
            <div className="certificates-empty-grid">
              <section className="certificates-panel certificates-empty">
                <h2>
                  {selectedId
                    ? "Không tìm thấy chứng chỉ"
                    : "Bạn chưa có chứng chỉ"}
                </h2>
                <p>
                  {selectedId
                    ? "Chứng chỉ không có trong danh sách của tài khoản này."
                    : "Chứng chỉ đã được cấp sẽ xuất hiện tại đây để bạn xem, tải PDF và xác minh."}
                </p>
                {selectedId && (
                  <button
                    type="button"
                    onClick={() => {
                      setPage(1);
                      setSelectedId("");
                    }}
                  >
                    Về danh sách chứng chỉ
                  </button>
                )}
                {!selectedId && list.data.total > 0 && (
                  <button type="button" onClick={() => setPage(1)}>
                    Về trang đầu
                  </button>
                )}
              </section>
              {issue}
            </div>
          )}
        </>
      )}
    </div>
  );
}

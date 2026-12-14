import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { learningService } from "@/services/learning.service";
import { certificateSignal } from "./certificates.utils";
import { preparePdfWorker } from "./certificate-pdf-renderer";

export type CertificatePdfState =
  | {
      url: string;
      bytes: number;
      pdf: Blob;
      worker: ReturnType<typeof preparePdfWorker>;
    }
  | { error: unknown }
  | null;
const PdfContext = createContext<{
  certificateId: string;
  state: CertificatePdfState;
  retry: () => void;
} | null>(null);
export const useCertificatePdf = () => useContext(PdfContext);

/** Preview and download controls share the exact same server bytes and Blob URL. */
export function CertificatePdfProvider({
  certificateId,
  children,
}: {
  certificateId: string;
  children: ReactNode;
}) {
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState<CertificatePdfState>(null);
  useEffect(() => {
    const controller = new AbortController();
    let active = true;
    let url: string | undefined;
    const worker = preparePdfWorker();
    void (async () => {
      try {
        const pdf = await learningService.downloadCertificate(
          certificateId,
          certificateSignal(controller.signal),
        );
        if (!pdf.size || (await pdf.slice(0, 5).text()) !== "%PDF-")
          throw new Error("Invalid PDF response");
        if (!active) return;
        url = URL.createObjectURL(
          pdf.type === "application/pdf"
            ? pdf
            : new Blob([pdf], { type: "application/pdf" }),
        );
        setState({ url, bytes: pdf.size, pdf, worker });
      } catch (error) {
        worker?.dispose();
        if (active && !controller.signal.aborted) setState({ error });
      }
    })();
    return () => {
      active = false;
      controller.abort();
      worker?.dispose();
      if (url) URL.revokeObjectURL(url);
    };
  }, [certificateId, attempt]);
  return (
    <PdfContext.Provider
      value={{
        certificateId,
        state,
        retry: () => {
          setState(null);
          setAttempt((value) => value + 1);
        },
      }}
    >
      {children}
    </PdfContext.Provider>
  );
}

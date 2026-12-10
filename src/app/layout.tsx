import type { Metadata } from "next";
import { Lexend } from "next/font/google";
import "./globals.css";
import "./styles/foundation.css";
import "./workspace.css";
import "./styles/data-tables.css";
import "./styles/not-found.css";
import "./density.css";
import { AuthProvider } from "@/components/auth/auth-provider";
import { Toaster } from "@/components/shared/toast";
import { AlertModalProvider } from "@/components/modals/alert-modal";
import { siteUrl } from "@/lib/site-url";

const lexend = Lexend({
  variable: "--font-lexend",
  subsets: ["latin", "vietnamese"],
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: siteUrl,
  title: {
    default: "LMS",
    template: "%s | LMS",
  },
  description: "Nền tảng học trực tuyến",
  openGraph: {
    type: "website",
    locale: "vi_VN",
    siteName: "LMS",
    title: "LMS",
    description: "Nền tảng học trực tuyến",
  },
  twitter: {
    card: "summary_large_image",
    title: "LMS",
    description: "Nền tảng học trực tuyến",
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="vi" className={`${lexend.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col">
        <AlertModalProvider>
          <AuthProvider>{children}</AuthProvider>
        </AlertModalProvider>
        <Toaster />
      </body>
    </html>
  );
}

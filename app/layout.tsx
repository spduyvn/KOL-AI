import type { Metadata } from "next";
import { Noto_Sans, Noto_Sans_JP } from "next/font/google";
import "./globals.css";
import { Toaster } from "@/components/ui/toaster";

const notoSans = Noto_Sans({
  subsets: ["latin", "vietnamese"],
  variable: "--font-ui"
});

const notoSansJp = Noto_Sans_JP({
  subsets: ["latin"],
  variable: "--font-ui-jp"
});

export const metadata: Metadata = {
  title: "AI KOL Management",
  description: "Hệ thống quản trị nội bộ cho AI KOL"
};

export default function RootLayout({
  children
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="vi">
      <body className={`${notoSans.variable} ${notoSansJp.variable} font-sans antialiased`}>
        {children}
        <Toaster />
      </body>
    </html>
  );
}
import AdminLayout from "@/components/layout/AdminLayout";
import type { Metadata } from "next";
import { Vazirmatn } from "next/font/google";
import "./globals.css";

/** وزیرمتن برای فارسی؛ افزودن ایران‌یکان با فایل محلی در صورت نیاز */
const vazirmatn = Vazirmatn({
  subsets: ["arabic", "latin"],
  variable: "--font-vazirmatn",
  display: "swap",
});

export const metadata: Metadata = {
  title: "پنل مدیریت تمیم",
  description: "مدیریت ادمین",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="fa"
      dir="rtl"
      className={`${vazirmatn.variable} h-full antialiased`}
    >
      <body className={`min-h-full ${vazirmatn.className}`}>
        <AdminLayout>{children}</AdminLayout>
      </body>
    </html>
  );
}

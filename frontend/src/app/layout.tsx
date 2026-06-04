import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "GEO Agent 管理系统",
  description: "一站式 AI 搜索可见性优化平台",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-CN">
      <body className="antialiased">
        {children}
      </body>
    </html>
  );
}

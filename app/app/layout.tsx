import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "答辩预演",
  description: "把项目材料贴进来，AI 找出会被老师攻击的点并逐条追问",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="zh-CN">
      <body className="min-h-screen bg-gray-50 text-gray-900 antialiased">{children}</body>
    </html>
  );
}

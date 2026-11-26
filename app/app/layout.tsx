import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "答辩预演",
  description: "把项目材料贴进来，AI 找出老师最可能攻击的点并逐条追问",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="zh-CN">
      <body className="wash min-h-screen font-sans-cn text-ink-900 antialiased">{children}</body>
    </html>
  );
}

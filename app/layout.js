export const metadata = {
  title: '小账本 · 看清每一笔',
  description: '清晰、轻量的本地记账应用',
};

export default function RootLayout({ children }) {
  return (
    <html lang="zh-CN">
      <body>{children}</body>
    </html>
  );
}

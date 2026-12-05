import { Suspense } from "react";
import { ChiTietLopTheoMa } from "@/components/lop/chi-tiet-lop";
import { seedLopState } from "@/lib/lop/data";

// Dự án bật Cache Components: khai báo sẵn các mã đã biết; lớp tạo mới được dựng khi truy cập.
export function generateStaticParams() {
  return seedLopState().lop.map((l) => ({ ma: l.ma }));
}

async function Content({ params }: { params: Promise<{ ma: string }> }) {
  const { ma } = await params;
  return <ChiTietLopTheoMa key={ma} ma={ma} />;
}

export default function ChiTietLopPage({ params }: { params: Promise<{ ma: string }> }) {
  return (
    <Suspense fallback={null}>
      <Content params={params} />
    </Suspense>
  );
}

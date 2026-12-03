import { Suspense } from "react";
import { TaoLopChinhThucTheoMa } from "@/components/lop/tao-lop-chinh-thuc";
import { YEU_CAU_ROWS } from "@/lib/yeu-cau/data";

// Dự án bật Cache Components: khai báo sẵn các mã đã biết để route [ma] được dựng tĩnh.
export function generateStaticParams() {
  return YEU_CAU_ROWS.map((r) => ({ ma: r.ma }));
}

async function Content({ params }: { params: Promise<{ ma: string }> }) {
  const { ma } = await params;
  return <TaoLopChinhThucTheoMa key={ma} ma={ma} />;
}

export default function TaoLopChinhThucPage({ params }: { params: Promise<{ ma: string }> }) {
  return (
    <Suspense fallback={null}>
      <Content params={params} />
    </Suspense>
  );
}

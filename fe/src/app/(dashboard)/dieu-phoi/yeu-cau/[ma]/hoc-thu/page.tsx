import { Suspense } from "react";
import { LenLichHocThuTheoMa } from "@/components/lop/len-lich-hoc-thu";
import { YEU_CAU_ROWS } from "@/lib/yeu-cau/data";

// Dự án bật Cache Components: khai báo sẵn các mã đã biết để route [ma] được dựng tĩnh.
export function generateStaticParams() {
  return YEU_CAU_ROWS.map((r) => ({ ma: r.ma }));
}

async function Content({ params }: { params: Promise<{ ma: string }> }) {
  const { ma } = await params;
  return <LenLichHocThuTheoMa key={ma} ma={ma} />;
}

export default function LenLichHocThuPage({ params }: { params: Promise<{ ma: string }> }) {
  return (
    <Suspense fallback={null}>
      <Content params={params} />
    </Suspense>
  );
}

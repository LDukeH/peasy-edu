import { Suspense } from "react";
import { ChiTietHocVien } from "@/components/ho-so/chi-tiet-hoc-vien";
import { HO_SO_ROWS } from "@/lib/yeu-cau/data";

export function generateStaticParams() {
  return HO_SO_ROWS.map((r) => ({ ma: r.ma }));
}

async function Content({ params }: { params: Promise<{ ma: string }> }) {
  const { ma } = await params;
  return <ChiTietHocVien key={ma} ma={ma} />;
}

export default function ChiTietHoSoPage({ params }: { params: Promise<{ ma: string }> }) {
  return (
    <Suspense fallback={null}>
      <Content params={params} />
    </Suspense>
  );
}

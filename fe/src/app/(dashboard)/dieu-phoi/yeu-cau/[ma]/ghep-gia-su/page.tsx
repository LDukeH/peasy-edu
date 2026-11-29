import { Suspense } from "react";
import { GhepGiaSu } from "@/components/yeu-cau/ghep-gia-su";
import { YEU_CAU_ROWS } from "@/lib/yeu-cau/data";

export function generateStaticParams() {
  return YEU_CAU_ROWS.map((r) => ({ ma: r.ma }));
}

async function Content({ params }: { params: Promise<{ ma: string }> }) {
  const { ma } = await params;
  return <GhepGiaSu key={ma} ma={ma} />;
}

export default function GhepGiaSuPage({ params }: { params: Promise<{ ma: string }> }) {
  return (
    <Suspense fallback={null}>
      <Content params={params} />
    </Suspense>
  );
}

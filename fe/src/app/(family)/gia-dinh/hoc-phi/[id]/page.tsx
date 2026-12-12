import { Suspense } from "react";
import { LoadingSkeleton } from "@/components/common/loading-skeleton";
import { ChiTietPhieuHocPhi } from "@/components/tai-chinh/chi-tiet-phieu-hoc-phi";

// Dự án bật Cache Components: khai báo một id mẫu để route [id] dựng được;
// các id khác được dựng khi truy cập (cùng cách với dieu-phoi/lop/[ma]).
export function generateStaticParams() {
  return [{ id: "1" }];
}

async function Content({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <ChiTietPhieuHocPhi key={id} idParam={id} mode="gia-dinh" />;
}

export default function GiaDinhChiTietPhieuHocPhiPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense fallback={<LoadingSkeleton variant="detail" />}>
      <Content params={params} />
    </Suspense>
  );
}

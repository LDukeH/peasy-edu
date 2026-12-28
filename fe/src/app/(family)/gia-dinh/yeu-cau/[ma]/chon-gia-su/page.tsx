import { Suspense } from "react";
import { LoadingSkeleton } from "@/components/common/loading-skeleton";
import { ChonGiaSuWorkspace } from "@/components/yeu-cau/chon-gia-su";

// Dự án bật Cache Components: khai báo sẵn mã đã biết; các mã tạo mới được dựng khi truy cập.
export function generateStaticParams() {
  return [{ ma: "YC01024" }];
}

async function Content({ params }: { params: Promise<{ ma: string }> }) {
  const { ma } = await params;
  return <ChonGiaSuWorkspace key={ma} ma={ma} />;
}

export default function GiaDinhYeuCauChonGiaSuPage({
  params,
}: {
  params: Promise<{ ma: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-[1180px] space-y-4">
          <LoadingSkeleton variant="card" count={3} />
        </div>
      }
    >
      <Content params={params} />
    </Suspense>
  );
}

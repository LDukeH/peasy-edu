import { Suspense } from "react";
import { XacNhanHocThuTheoMa } from "@/components/lop/gia-dinh-xac-nhan-hoc-thu";

// Dự án bật Cache Components: khai báo sẵn mã đã biết; các mã tạo mới được dựng khi truy cập.
export function generateStaticParams() {
  return [{ ma: "YC01024" }];
}

async function Content({ params }: { params: Promise<{ ma: string }> }) {
  const { ma } = await params;
  return <XacNhanHocThuTheoMa key={ma} ma={ma} />;
}

export default function GiaDinhXacNhanHocThuPage({ params }: { params: Promise<{ ma: string }> }) {
  return (
    <Suspense fallback={null}>
      <Content params={params} />
    </Suspense>
  );
}

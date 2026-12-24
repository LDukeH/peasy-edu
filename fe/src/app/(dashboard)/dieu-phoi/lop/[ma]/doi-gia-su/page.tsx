import { Suspense } from "react";
import { DoiGiaSu } from "@/components/lop/doi-gia-su";

// Dashboard chỉ hiển thị nội dung sau khi RoleGuard xác minh phiên.
export const instant = false;

type Props = { params: Promise<{ ma: string }> };

export function generateStaticParams() {
  return [{ ma: "LP00815" }];
}

async function Content({ params }: Props) {
  const { ma } = await params;
  return <DoiGiaSu ma={ma} key={ma} />;
}

export default function DoiGiaSuPage({ params }: Props) {
  return (
    <Suspense fallback={<p role="status">Đang tải lớp học…</p>}>
      <Content params={params} />
    </Suspense>
  );
}

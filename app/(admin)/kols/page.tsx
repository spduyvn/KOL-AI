import Link from "next/link";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { KOLTable } from "@/components/kols/kol-table";
import { listKols } from "@/services/kols";

export default async function KolsPage({
  searchParams
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const resolvedSearchParams = await searchParams;
  const data = await listKols(resolvedSearchParams);

  return (
    <div className="space-y-8">
      <PageHeader
        title="Danh sách AI KOL"
        description="Quản lý hồ sơ, persona, ngôn ngữ và trạng thái vận hành của từng AI KOL."
        action={
          <Link href="/kols/new">
            <Button>Tạo KOL</Button>
          </Link>
        }
      />
      {data.items.length ? (
        <KOLTable
          data={data.items}
          totalPages={data.totalPages}
          currentPage={data.page}
          initialFilters={{
            category: typeof resolvedSearchParams.category === "string" ? resolvedSearchParams.category : undefined,
            status: typeof resolvedSearchParams.status === "string" ? resolvedSearchParams.status : undefined,
            language: typeof resolvedSearchParams.language === "string" ? resolvedSearchParams.language : undefined,
            search: typeof resolvedSearchParams.search === "string" ? resolvedSearchParams.search : undefined
          }}
        />
      ) : (
        <EmptyState
          title="Không có AI KOL phù hợp"
          description="Hãy nới điều kiện lọc hoặc tạo một AI KOL mới để bắt đầu quản lý."
        />
      )}
    </div>
  );
}
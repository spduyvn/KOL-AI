import { notFound } from "next/navigation";
import { ContentForm } from "@/components/contents/content-form";
import { ContentTable } from "@/components/contents/content-table";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { CONTENT_DISABLED } from "@/lib/features";
import { listContents, listKols } from "@/services/kols";

export default async function ContentsPage({
  searchParams
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  if (CONTENT_DISABLED) {
    notFound();
  }

  const params = await searchParams;
  const data = await listContents(params);
  const kols = await listKols({ page: "1", pageSize: "50" });

  return (
    <div className="space-y-8">
      <PageHeader
        title="Nội dung đã tạo"
        description="Quản lý bài viết, caption, script và tiến trình duyệt nội dung của từng AI KOL."
      />
      <ContentForm kolOptions={kols.items.map((item) => ({ id: item.id, name: item.name }))} />
      {data.items.length ? (
        <ContentTable items={data.items} />
      ) : (
        <EmptyState
          title="Chưa có nội dung nào"
          description="Hãy tạo nội dung mới hoặc chạy seed để khởi tạo dữ liệu demo."
        />
      )}
    </div>
  );
}

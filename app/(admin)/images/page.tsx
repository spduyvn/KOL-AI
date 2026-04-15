import { ApplyProductToKOLScreen } from "@/components/ApplyProductToKOLScreen";
import { PageHeader } from "@/components/ui/page-header";
import { listKols } from "@/services/kols";

export default async function ImagesPage() {
  const kols = await listKols({ page: "1", pageSize: "50" });

  return (
    <div className="space-y-8">
      <PageHeader
        title="Apply Product"
        description="Generate a new KOL image by applying a product image onto a character image, with optional saving into a KOL gallery."
      />
      <ApplyProductToKOLScreen
        kols={kols.items.map((kol) => ({
          id: kol.id,
          name: kol.name,
          slug: kol.slug
        }))}
      />
    </div>
  );
}

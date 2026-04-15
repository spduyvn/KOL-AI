import { StudioScreen } from "@/components/kol-ai-studio/StudioScreen";
import { PageHeader } from "@/components/ui/page-header";
import { listKols } from "@/services/kols";

export default async function KOLAIStudioPage() {
  const kols = await listKols({ page: "1", pageSize: "50" });

  return (
    <div className="space-y-8">
      <PageHeader
        title="KOL AI Studio"
        description="Generate KOL images with a structured builder or a fully manual prompt flow."
      />
      <StudioScreen
        kols={kols.items.map((kol) => ({
          id: kol.id,
          name: kol.name,
          slug: kol.slug
        }))}
      />
    </div>
  );
}

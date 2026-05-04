import { ImageToVideoScreen } from "@/components/ImageToVideoScreen";
import { PageHeader } from "@/components/ui/page-header";
import { listKols } from "@/services/kols";

export default async function ImageToVideoPage() {
  const kols = await listKols({ page: "1", pageSize: "50" });

  return (
    <div className="space-y-8">
      <PageHeader
        title="Image to Video Generator"
        description="Generate short videos from one image, prompt guidance, and render settings."
      />
      <ImageToVideoScreen
        kols={kols.items.map((kol) => ({
          id: kol.id,
          name: kol.name,
          slug: kol.slug
        }))}
      />
    </div>
  );
}

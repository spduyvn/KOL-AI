"use client";

import { Download, Expand } from "lucide-react";
import { useMemo, useState } from "react";
import { ImagePreviewModal } from "@/components/kol-ai-studio/ImagePreviewModal";
import { Button } from "@/components/ui/button";

export type StudioGeneratedImage = {
  id: string;
  imageUrl: string;
  prompt: string;
  createdAt: string;
};

export function ImageGrid({ images }: { images: StudioGeneratedImage[] }) {
  const [previewImageId, setPreviewImageId] = useState<string | null>(null);
  const [brokenIds, setBrokenIds] = useState<Record<string, boolean>>({});
  const previewImage = useMemo(
    () => images.find((item) => item.id === previewImageId) ?? null,
    [images, previewImageId]
  );

  return (
    <>
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {images.map((image) => (
          <div key={image.id} className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
            <div className="relative aspect-square bg-slate-100">
              {brokenIds[image.id] || !image.imageUrl ? (
                <div className="flex h-full items-center justify-center px-4 text-center text-sm text-slate-500">
                  Image unavailable
                </div>
              ) : (
                <img
                  src={normalizeImageUrl(image.imageUrl)}
                  alt="Generated KOL AI Studio result"
                  className="h-full w-full object-cover"
                  onError={() => setBrokenIds((prev) => ({ ...prev, [image.id]: true }))}
                />
              )}
            </div>
            <div className="space-y-3 p-4">
              <p className="line-clamp-3 text-sm leading-6 text-slate-600">{image.prompt}</p>
              <p className="text-xs text-slate-400">{new Date(image.createdAt).toLocaleString()}</p>
              <div className="flex gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setPreviewImageId(image.id)}
                  disabled={Boolean(brokenIds[image.id]) || !image.imageUrl}
                >
                  <Expand className="mr-2 h-4 w-4" />
                  Preview
                </Button>
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => downloadImage(normalizeImageUrl(image.imageUrl))}
                  disabled={Boolean(brokenIds[image.id]) || !image.imageUrl}
                >
                  <Download className="mr-2 h-4 w-4" />
                  Download
                </Button>
              </div>
            </div>
          </div>
        ))}
      </div>

      <ImagePreviewModal
        imageUrl={previewImage ? normalizeImageUrl(previewImage.imageUrl) : ""}
        isOpen={Boolean(previewImage)}
        onClose={() => setPreviewImageId(null)}
      />
    </>
  );
}

function downloadImage(url: string) {
  const link = document.createElement("a");
  link.href = url;
  link.download = url.split("/").pop() || "kol-ai-studio-image";
  link.rel = "noopener noreferrer";
  link.click();
}

function normalizeImageUrl(url: string) {
  if (!url) {
    return "";
  }

  if (/^https?:\/\//i.test(url)) {
    return url;
  }

  return url.startsWith("/") ? url : `/${url}`;
}

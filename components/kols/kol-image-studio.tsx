"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/hooks/use-toast";
import { formatDate } from "@/lib/utils";
import {
  FORMAT_OPTIONS,
  KOL_FRAMING_OPTIONS,
  KOL_OUTFIT_PRESET_OPTIONS,
  QUALITY_OPTIONS
} from "@/utils/promptBuilder";

type ImageAsset = {
  id: string;
  imageUrl: string;
  prompt: string;
  finalPrompt: string;
  outfitPreset: string;
  framing: string;
  background: string | null;
  pose: string | null;
  lighting: string | null;
  visualStyle: string | null;
  quality: string;
  format: string;
  createdAt: string | Date;
};

type KolImageStudioProps = {
  kolId: string;
  kolName: string;
  baseImageUrl: string;
  imageAssets: ImageAsset[];
};

const DEFAULT_FORM = {
  prompt: "",
  outfitPreset: "casual",
  framing: "half_body",
  background: "",
  pose: "",
  lighting: "",
  visualStyle: "",
  quality: "high",
  format: "png"
};

export function KolImageStudio({
  kolId,
  kolName,
  baseImageUrl,
  imageAssets
}: KolImageStudioProps) {
  const [form, setForm] = useState(DEFAULT_FORM);
  const [assets, setAssets] = useState(imageAssets);
  const [isGenerating, setIsGenerating] = useState(false);
  const [selectedAssetId, setSelectedAssetId] = useState(imageAssets[0]?.id ?? "base");

  const selectedAsset =
    selectedAssetId === "base"
      ? null
      : assets.find((asset) => asset.id === selectedAssetId) ?? null;

  const handleChange = (field: keyof typeof DEFAULT_FORM, value: string) => {
    setForm((current) => ({
      ...current,
      [field]: value
    }));
  };

  const handleGenerate = async () => {
    if (!form.prompt.trim()) {
      toast({
        title: "Thiếu prompt",
        description: "Hãy mô tả outfit, bối cảnh hoặc style bạn muốn tạo.",
        variant: "destructive"
      });
      return;
    }

    setIsGenerating(true);

    try {
      const response = await fetch(`/api/kols/${kolId}/images`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify(form)
      });
      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message ?? "Không thể tạo ảnh cho KOL.");
      }

      if (result.asset) {
        setAssets((current) => [result.asset, ...current]);
        setSelectedAssetId(result.asset.id);
      }

      toast({
        title: "Đã tạo ảnh mới",
        description: "Ảnh đã được lưu trực tiếp vào hồ sơ KOL."
      });
    } catch (error) {
      toast({
        title: "Tạo ảnh thất bại",
        description: error instanceof Error ? error.message : "Không thể tạo ảnh cho KOL.",
        variant: "destructive"
      });
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <div className="grid gap-5 xl:grid-cols-[1.1fr_0.9fr]">
      <Card>
        <CardHeader>
          <CardTitle>KOL Image Studio</CardTitle>
          <CardDescription>
            Generate ảnh ngay trong hồ sơ KOL bằng base image cố định và prompt chỉ thay đổi outfit, pose, background, lighting, và style.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="grid gap-5 lg:grid-cols-[220px_minmax(0,1fr)]">
            <div className="space-y-3">
              <div className="relative aspect-[3/4] overflow-hidden rounded-3xl border border-teal-100 bg-slate-50">
                <Image
                  src={baseImageUrl}
                  alt={`${kolName} base identity`}
                  fill
                  className="object-cover"
                  unoptimized
                />
              </div>
              <div className="rounded-2xl border border-teal-100 bg-teal-50/50 p-4">
                <p className="text-sm font-semibold text-slate-900">Base identity reference</p>
                <p className="mt-2 text-sm leading-6 text-slate-600">
                  Mọi ảnh mới sẽ bám theo ảnh gốc này để giữ khuôn mặt, tóc, tỷ lệ cơ thể và nhận diện tổng thể ổn định.
                </p>
                <Link href={`/kols/${kolId}/edit`} className="mt-3 inline-flex text-sm font-semibold text-teal-700">
                  Cập nhật base image
                </Link>
              </div>
            </div>

            <div className="space-y-4">
              <div className="grid gap-4 md:grid-cols-2">
                <Field label="Outfit preset">
                  <Select
                    options={KOL_OUTFIT_PRESET_OPTIONS as unknown as Array<{ label: string; value: string }>}
                    value={form.outfitPreset}
                    onChange={(event) => handleChange("outfitPreset", event.target.value)}
                  />
                </Field>
                <Field label="Framing">
                  <Select
                    options={KOL_FRAMING_OPTIONS as unknown as Array<{ label: string; value: string }>}
                    value={form.framing}
                    onChange={(event) => handleChange("framing", event.target.value)}
                  />
                </Field>
                <Field label="Quality">
                  <Select
                    options={QUALITY_OPTIONS as unknown as Array<{ label: string; value: string }>}
                    value={form.quality}
                    onChange={(event) => handleChange("quality", event.target.value)}
                  />
                </Field>
                <Field label="Format">
                  <Select
                    options={FORMAT_OPTIONS as unknown as Array<{ label: string; value: string }>}
                    value={form.format}
                    onChange={(event) => handleChange("format", event.target.value)}
                  />
                </Field>
              </div>

              <Field label="Generation prompt">
                <Textarea
                  className="min-h-32"
                  value={form.prompt}
                  onChange={(event) => handleChange("prompt", event.target.value)}
                  placeholder="Ví dụ: confident standing pose, beige office set, modern glass office lobby, soft directional daylight, polished editorial realism"
                />
              </Field>

              <div className="grid gap-4 md:grid-cols-2">
                <Field label="Background">
                  <Input
                    value={form.background}
                    onChange={(event) => handleChange("background", event.target.value)}
                    placeholder="Beach, office, city street..."
                  />
                </Field>
                <Field label="Pose">
                  <Input
                    value={form.pose}
                    onChange={(event) => handleChange("pose", event.target.value)}
                    placeholder="Standing, walking, seated..."
                  />
                </Field>
                <Field label="Lighting">
                  <Input
                    value={form.lighting}
                    onChange={(event) => handleChange("lighting", event.target.value)}
                    placeholder="Soft daylight, studio rim light..."
                  />
                </Field>
                <Field label="Visual style">
                  <Input
                    value={form.visualStyle}
                    onChange={(event) => handleChange("visualStyle", event.target.value)}
                    placeholder="Editorial, cinematic, clean lifestyle..."
                  />
                </Field>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 text-sm leading-6 text-slate-600">
                The system locks identity to the base image and lets the prompt influence only clothing, pose, background, lighting, and style.
              </div>

              <div className="flex justify-end">
                <Button type="button" onClick={handleGenerate} disabled={isGenerating}>
                  {isGenerating ? "Đang generate..." : "Generate consistent image"}
                </Button>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Linked image library</CardTitle>
          <CardDescription>
            Base image và toàn bộ ảnh đã tạo đều được gắn với hồ sơ {kolName}.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="relative aspect-[4/5] overflow-hidden rounded-3xl border border-slate-200 bg-slate-50">
            <Image
              src={selectedAsset?.imageUrl ?? baseImageUrl}
              alt={selectedAsset ? `${kolName} generated asset` : `${kolName} base identity`}
              fill
              className="object-cover"
              unoptimized
            />
          </div>

          {selectedAsset ? (
            <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4">
              <div className="flex flex-wrap gap-2">
                <Badge>{selectedAsset.outfitPreset.replaceAll("_", " ")}</Badge>
                <Badge>{selectedAsset.framing.replaceAll("_", " ")}</Badge>
                <Badge>{selectedAsset.quality}</Badge>
              </div>
              <p className="text-sm leading-6 text-slate-700">{selectedAsset.prompt}</p>
              <p className="text-xs leading-5 text-slate-500">
                Saved {formatDate(selectedAsset.createdAt)}
              </p>
            </div>
          ) : (
            <div className="rounded-2xl border border-teal-100 bg-teal-50/50 p-4 text-sm leading-6 text-slate-600">
              Base image is selected. Generate the first variation to start the linked gallery.
            </div>
          )}

          <div className="grid gap-3 sm:grid-cols-3">
            <button
              type="button"
              onClick={() => setSelectedAssetId("base")}
              className={`overflow-hidden rounded-2xl border text-left transition ${
                selectedAssetId === "base"
                  ? "border-teal-300 ring-2 ring-teal-100"
                  : "border-slate-200"
              }`}
            >
              <div className="relative aspect-[3/4] bg-slate-50">
                <Image
                  src={baseImageUrl}
                  alt={`${kolName} base`}
                  fill
                  className="object-cover"
                  unoptimized
                />
              </div>
              <div className="p-3">
                <p className="text-sm font-semibold text-slate-900">Base image</p>
              </div>
            </button>

            {assets.map((asset) => (
              <button
                key={asset.id}
                type="button"
                onClick={() => setSelectedAssetId(asset.id)}
                className={`overflow-hidden rounded-2xl border text-left transition ${
                  selectedAssetId === asset.id
                    ? "border-teal-300 ring-2 ring-teal-100"
                    : "border-slate-200"
                }`}
              >
                <div className="relative aspect-[3/4] bg-slate-50">
                  <Image
                    src={asset.imageUrl}
                    alt={`${kolName} generated`}
                    fill
                    className="object-cover"
                    unoptimized
                  />
                </div>
                <div className="space-y-1 p-3">
                  <p className="text-sm font-semibold text-slate-900">{asset.outfitPreset.replaceAll("_", " ")}</p>
                  <p className="line-clamp-2 text-xs leading-5 text-slate-500">{asset.prompt}</p>
                </div>
              </button>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <Label>{label}</Label>
      <div className="mt-2">{children}</div>
    </div>
  );
}

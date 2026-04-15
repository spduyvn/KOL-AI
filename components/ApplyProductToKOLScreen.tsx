"use client";

import Image from "next/image";
import { Download, PackagePlus, ShoppingBag, Sparkles, UserRound } from "lucide-react";
import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/hooks/use-toast";
import { applyProductToCharacter } from "@/services/imageService";
import {
  FORMAT_OPTIONS,
  PRODUCT_TYPE_OPTIONS,
  QUALITY_OPTIONS,
  buildApplyProductPrompt,
  type GeneratedImageResult,
  type ImageFormat,
  type ImageQuality,
  type ProductType
} from "@/utils/promptBuilder";

type KolOption = {
  id: string;
  name: string;
  slug: string;
};

type ProductApplyHistoryItem = {
  id: string;
  imageUrl: string;
  productType: ProductType;
  prompt: string;
  kolName?: string;
  createdAt: string;
};

type ProductApplyOptions = {
  productType: ProductType;
  quality: ImageQuality;
  format: ImageFormat;
  prompt: string;
  kolId: string;
};

const DEFAULT_OPTIONS: ProductApplyOptions = {
  productType: "clothing",
  quality: "high",
  format: "png",
  prompt: "",
  kolId: ""
};

export function ApplyProductToKOLScreen({ kols }: { kols: KolOption[] }) {
  const [characterImage, setCharacterImage] = useState<File | null>(null);
  const [productImage, setProductImage] = useState<File | null>(null);
  const [options, setOptions] = useState<ProductApplyOptions>(DEFAULT_OPTIONS);
  const [result, setResult] = useState<(GeneratedImageResult & { assetId?: string; kolId?: string }) | null>(null);
  const [history, setHistory] = useState<ProductApplyHistoryItem[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);

  const selectedKol = useMemo(
    () => kols.find((kol) => kol.id === options.kolId) ?? null,
    [kols, options.kolId]
  );

  const promptPreview = useMemo(
    () =>
      buildApplyProductPrompt({
        productType: options.productType,
        userPrompt: options.prompt
      }),
    [options.productType, options.prompt]
  );

  const handleGenerate = async () => {
    if (!characterImage || !productImage) {
      const message = "Both character image and product image are required.";
      setError(message);
      toast({
        title: "Missing images",
        description: message,
        variant: "destructive"
      });
      return;
    }

    setError(null);
    setIsGenerating(true);

    try {
      const generated = await applyProductToCharacter({
        character_image: characterImage,
        product_image: productImage,
        product_type: options.productType,
        quality: options.quality,
        format: options.format,
        prompt: options.prompt,
        kolId: options.kolId || undefined
      });

      setResult(generated);
      setHistory((current) => [
        {
          id: `${Date.now()}-${generated.taskId ?? generated.url}`,
          imageUrl: generated.url,
          productType: options.productType,
          prompt: options.prompt.trim() || "No extra prompt",
          kolName: selectedKol?.name,
          createdAt: new Date().toISOString()
        },
        ...current
      ]);

      toast({
        title: "Product applied successfully",
        description: selectedKol
          ? `The generated result was also saved to ${selectedKol.name}.`
          : "The generated result is ready for preview and download."
      });
    } catch (generationError) {
      const message =
        generationError instanceof Error
          ? generationError.message
          : "Unable to apply product to character.";

      setError(message);
      toast({
        title: "Apply product failed",
        description: message,
        variant: "destructive"
      });
    } finally {
      setIsGenerating(false);
    }
  };

  const downloadResult = () => {
    if (!result?.url) {
      return;
    }

    const link = document.createElement("a");
    link.href = result.url;
    link.download = `kol-product-application.${result.format ?? "png"}`;
    link.rel = "noopener noreferrer";
    link.click();
  };

  return (
    <div className="space-y-6">
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.05fr)_minmax(340px,0.95fr)]">
        <Card className="overflow-hidden">
          <CardHeader className="border-b border-slate-100 bg-slate-50/80">
            <CardTitle>Apply Product To KOL Image</CardTitle>
            <CardDescription>
              Upload a character image and a product image, choose the product type, and generate a realistic product placement result.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6 p-6">
            <div className="grid gap-5 md:grid-cols-2">
              <UploadField
                label="Character image"
                helper="Upload the KOL or character image to preserve as the identity base."
                icon={<UserRound className="h-5 w-5" />}
                disabled={isGenerating}
                file={characterImage}
                onFileChange={setCharacterImage}
              />
              <UploadField
                label="Product image"
                helper="Upload the product image to apply onto or near the character."
                icon={<PackagePlus className="h-5 w-5" />}
                disabled={isGenerating}
                file={productImage}
                onFileChange={setProductImage}
              />
            </div>

            <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-4">
              <Field label="Product type">
                <Select
                  options={PRODUCT_TYPE_OPTIONS}
                  value={options.productType}
                  onChange={(event) => {
                    setOptions((current) => ({
                      ...current,
                      productType: event.target.value as ProductType
                    }));
                  }}
                  disabled={isGenerating}
                />
              </Field>
              <Field label="Quality">
                <Select
                  options={QUALITY_OPTIONS}
                  value={options.quality}
                  onChange={(event) => {
                    setOptions((current) => ({
                      ...current,
                      quality: event.target.value as ImageQuality
                    }));
                  }}
                  disabled={isGenerating}
                />
              </Field>
              <Field label="Format">
                <Select
                  options={FORMAT_OPTIONS}
                  value={options.format}
                  onChange={(event) => {
                    setOptions((current) => ({
                      ...current,
                      format: event.target.value as ImageFormat
                    }));
                  }}
                  disabled={isGenerating}
                />
              </Field>
              <Field label="Save to KOL">
                <Select
                  options={[
                    { label: "Do not save", value: "" },
                    ...kols.map((kol) => ({
                      label: kol.name,
                      value: kol.id
                    }))
                  ]}
                  value={options.kolId}
                  onChange={(event) => {
                    setOptions((current) => ({
                      ...current,
                      kolId: event.target.value
                    }));
                  }}
                  disabled={isGenerating}
                />
              </Field>
            </div>

            <Field label="Extra prompt">
              <Textarea
                className="min-h-28"
                value={options.prompt}
                onChange={(event) => {
                  setOptions((current) => ({
                    ...current,
                    prompt: event.target.value
                  }));
                }}
                placeholder="Optional: polished skincare ad, soft daylight, bag on left shoulder, lipstick close to lips..."
                disabled={isGenerating}
              />
            </Field>

            <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_280px]">
              <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                <p className="text-sm font-semibold text-slate-900">Prompt preview</p>
                <p className="mt-2 text-sm leading-6 text-slate-600">{promptPreview}</p>
              </div>
              <div className="rounded-2xl border border-teal-100 bg-teal-50 p-4 text-sm leading-6 text-slate-700">
                <p className="font-semibold text-slate-900">Behavior summary</p>
                <p className="mt-2">{getProductTypeSummary(options.productType)}</p>
                <p className="mt-3 text-xs text-slate-500">
                  Manual drag-and-drop placement is not included yet. This version focuses on guided AI placement and KOL library saving.
                </p>
              </div>
            </div>

            <div className="flex justify-end">
              <Button type="button" onClick={() => void handleGenerate()} disabled={isGenerating}>
                {isGenerating ? "Applying product..." : "Apply Product"}
              </Button>
            </div>
          </CardContent>
        </Card>

        <Card className="overflow-hidden">
          <CardHeader className="border-b border-slate-100 bg-slate-50/80">
            <CardTitle>Result Preview</CardTitle>
            <CardDescription>
              Review the generated image, then download it or continue iterating.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-5 p-6">
            <div className="relative aspect-[4/5] overflow-hidden rounded-3xl border border-dashed border-slate-200 bg-slate-50">
              {result?.url ? (
                <Image
                  src={result.url}
                  alt="Applied product result"
                  fill
                  className="object-cover"
                  unoptimized
                />
              ) : (
                <div className="flex h-full flex-col items-center justify-center gap-3 px-6 text-center text-sm text-slate-500">
                  <Sparkles className="h-8 w-8 text-slate-400" />
                  <p>
                    {isGenerating
                      ? "Generating a new product-applied image..."
                      : "Your generated result will appear here after both images are uploaded and the product is applied."}
                  </p>
                </div>
              )}
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-4">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-semibold text-slate-900">Download result</p>
                  <p className="text-xs text-slate-500">
                    {selectedKol && result?.assetId
                      ? `Saved to ${selectedKol.name} and ready to download.`
                      : "Download the current generated result."}
                  </p>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  onClick={downloadResult}
                  disabled={!result?.url || isGenerating}
                >
                  <Download className="mr-2 h-4 w-4" />
                  Download
                </Button>
              </div>
            </div>

            {error ? (
              <div className="rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
                {error}
              </div>
            ) : null}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="border-b border-slate-100 bg-slate-50/80">
          <CardTitle>Session History</CardTitle>
          <CardDescription>
            Recent product-application outputs generated in this browser session.
          </CardDescription>
        </CardHeader>
        <CardContent className="p-6">
          {history.length ? (
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
              {history.map((item) => (
                <div key={item.id} className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
                  <div className="relative aspect-[4/5] bg-slate-50">
                    <Image
                      src={item.imageUrl}
                      alt={`History ${item.productType}`}
                      fill
                      className="object-cover"
                      unoptimized
                    />
                  </div>
                  <div className="space-y-2 p-4">
                    <div className="inline-flex items-center gap-2 rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-700">
                      <ShoppingBag className="h-3.5 w-3.5" />
                      {item.productType.replaceAll("_", " ")}
                    </div>
                    <p className="line-clamp-3 text-sm leading-6 text-slate-700">{item.prompt}</p>
                    <p className="text-xs text-slate-500">
                      {item.kolName ? `Saved to ${item.kolName}` : "Not saved to a KOL"}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50 p-6 text-sm text-slate-500">
              No generated product applications yet in this session.
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function UploadField({
  label,
  helper,
  icon,
  disabled,
  file,
  onFileChange
}: {
  label: string;
  helper: string;
  icon: React.ReactNode;
  disabled: boolean;
  file: File | null;
  onFileChange: (file: File | null) => void;
}) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4">
      <div className="flex items-start gap-3">
        <div className="rounded-2xl bg-slate-100 p-3 text-slate-600">{icon}</div>
        <div className="min-w-0 flex-1">
          <Label>{label}</Label>
          <Input
            className="mt-3"
            type="file"
            accept="image/png,image/jpeg,image/webp"
            disabled={disabled}
            onChange={(event) => {
              onFileChange(event.target.files?.[0] ?? null);
            }}
          />
          <p className="mt-2 text-xs text-slate-500">{helper}</p>
          <p className="mt-3 truncate text-sm font-medium text-slate-700">
            {file?.name ?? "No file selected yet"}
          </p>
        </div>
      </div>
    </div>
  );
}

function Field({
  label,
  children
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <Label>{label}</Label>
      <div className="mt-2">{children}</div>
    </div>
  );
}

function getProductTypeSummary(productType: ProductType) {
  switch (productType) {
    case "clothing":
      return "Replaces or overlays wardrobe and tries to fit the product to the body, pose, and fabric behavior.";
    case "bag":
      return "Attaches the bag naturally to the hand or shoulder with scale and perspective matching.";
    case "cosmetic":
      return "Places the cosmetic product near the hand or face and can hint at subtle beauty effects.";
    case "small_item":
      return "Places a small object into the hand and encourages believable finger contact and grip.";
  }
}

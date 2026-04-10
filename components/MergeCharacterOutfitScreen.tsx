"use client";

import Image from "next/image";
import { Download, Shirt, Sparkles } from "lucide-react";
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
import { toast } from "@/hooks/use-toast";
import { mergeCharacterWithOutfit } from "@/services/imageService";
import {
  FORMAT_OPTIONS,
  MERGE_STYLE_OPTIONS,
  QUALITY_OPTIONS,
  buildMergeCharacterOutfitPrompt,
  type GeneratedImageResult,
  type ImageFormat,
  type ImageQuality,
  type MergeStyle
} from "@/utils/promptBuilder";

type MergeOptions = {
  quality: ImageQuality;
  format: ImageFormat;
  style: MergeStyle | "";
};

const DEFAULT_OPTIONS: MergeOptions = {
  quality: "medium",
  format: "png",
  style: "realistic"
};

export function MergeCharacterOutfitScreen() {
  const [characterImage, setCharacterImage] = useState<File | null>(null);
  const [outfitImage, setOutfitImage] = useState<File | null>(null);
  const [options, setOptions] = useState<MergeOptions>(DEFAULT_OPTIONS);
  const [result, setResult] = useState<GeneratedImageResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);

  const promptPreview = useMemo(
    () => buildMergeCharacterOutfitPrompt(options.style || undefined),
    [options.style]
  );

  const handleGenerate = async () => {
    if (!characterImage || !outfitImage) {
      const message = "Both character image and outfit image are required.";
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
      const generated = await mergeCharacterWithOutfit({
        character_image: characterImage,
        outfit_image: outfitImage,
        quality: options.quality,
        format: options.format,
        style: options.style || undefined
      });

      setResult(generated);
      toast({
        title: "Merge complete",
        description: "The merged character and outfit image is ready."
      });
    } catch (mergeError) {
      const message =
        mergeError instanceof Error ? mergeError.message : "Unable to merge character and outfit.";

      setError(message);
      toast({
        title: "Merge failed",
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
    link.download = `merged-character-outfit.${result.format ?? "png"}`;
    link.rel = "noopener noreferrer";
    link.click();
  };

  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1.1fr)_minmax(320px,0.9fr)]">
      <Card className="overflow-hidden">
        <CardHeader className="border-b border-slate-100 bg-slate-50/80">
          <CardTitle>MergeCharacterOutfitScreen</CardTitle>
          <CardDescription>
            Upload a base character image and a separate outfit image to generate a merged look.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6 p-6">
          <div className="grid gap-5 md:grid-cols-2">
            <UploadField
              label="Character Image"
              helper="Required. Use the person or face image you want to keep as the base identity."
              disabled={isGenerating}
              file={characterImage}
              onFileChange={setCharacterImage}
            />
            <UploadField
              label="Outfit Image"
              helper="Required. Upload the clothing image to transfer onto the base character."
              disabled={isGenerating}
              file={outfitImage}
              onFileChange={setOutfitImage}
            />
          </div>

          <div className="grid gap-5 md:grid-cols-3">
            <Field label="Quality">
              <Select
                options={QUALITY_OPTIONS}
                value={options.quality}
                onChange={(event) => {
                  setOptions((current) => ({ ...current, quality: event.target.value as ImageQuality }));
                }}
                disabled={isGenerating}
              />
            </Field>
            <Field label="Format">
              <Select
                options={FORMAT_OPTIONS}
                value={options.format}
                onChange={(event) => {
                  setOptions((current) => ({ ...current, format: event.target.value as ImageFormat }));
                }}
                disabled={isGenerating}
              />
            </Field>
            <Field label="Style">
              <Select
                options={MERGE_STYLE_OPTIONS}
                value={options.style}
                onChange={(event) => {
                  setOptions((current) => ({ ...current, style: event.target.value as MergeStyle }));
                }}
                disabled={isGenerating}
              />
            </Field>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
            <p className="text-sm font-semibold text-slate-900">Prompt preview</p>
            <p className="mt-2 text-sm leading-6 text-slate-600">{promptPreview}</p>
          </div>

          <div className="flex justify-end">
            <Button type="button" onClick={() => void handleGenerate()} disabled={isGenerating}>
              {isGenerating ? "Generating..." : "Generate"}
            </Button>
          </div>
        </CardContent>
      </Card>

      <Card className="overflow-hidden">
        <CardHeader className="border-b border-slate-100 bg-slate-50/80">
          <CardTitle>Output</CardTitle>
          <CardDescription>
            Review the merged result, then download the generated image when it is ready.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-5 p-6">
          <div className="relative aspect-square overflow-hidden rounded-3xl border border-dashed border-slate-200 bg-slate-50">
            {result?.url ? (
              <Image
                src={result.url}
                alt="Merged character outfit result"
                fill
                className="object-cover"
                unoptimized
              />
            ) : (
              <div className="flex h-full flex-col items-center justify-center gap-3 px-6 text-center text-sm text-slate-500">
                <Sparkles className="h-8 w-8 text-slate-400" />
                <p>
                  {isGenerating
                    ? "Generating merged character outfit image..."
                    : "The generated result will appear here after you upload both images and run the merge."}
                </p>
              </div>
            )}
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-sm font-semibold text-slate-900">Download result</p>
                <p className="text-xs text-slate-500">Save the final merged image locally.</p>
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
  );
}

function UploadField({
  label,
  helper,
  disabled,
  file,
  onFileChange
}: {
  label: string;
  helper: string;
  disabled: boolean;
  file: File | null;
  onFileChange: (file: File | null) => void;
}) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4">
      <div className="flex items-start gap-3">
        <div className="rounded-2xl bg-slate-100 p-3 text-slate-600">
          <Shirt className="h-5 w-5" />
        </div>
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

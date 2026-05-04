"use client";

import Image from "next/image";
import { useCallback, useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/hooks/use-toast";
import { createImageToVideoJob, getImageToVideoJobStatus, type ImageToVideoAspectRatio, type ImageToVideoMode } from "@/services/imageService";

type ImageAsset = {
  id: string;
  imageUrl: string;
  prompt: string;
};

type VideoAsset = {
  id: string;
  videoUrl: string;
  thumbnailUrl: string | null;
  prompt: string;
  duration: number;
  mode: string;
  aspectRatio?: ImageToVideoAspectRatio;
  createdAt: string;
};

type Props = {
  kolId: string;
  kolName: string;
  defaultPrompt: string;
  defaultNegativePrompt: string;
  defaultAspectRatio?: ImageToVideoAspectRatio;
  imageAssets: ImageAsset[];
  videoAssets: VideoAsset[];
};

const DURATION_OPTIONS = [
  { label: "3 seconds", value: "3" },
  { label: "5 seconds", value: "5" },
  { label: "10 seconds", value: "10" }
] as const;

const MODE_OPTIONS = [
  { label: "Standard", value: "standard" },
  { label: "Pro", value: "pro" },
  { label: "Fast", value: "fast" }
] as const;
const ASPECT_RATIO_OPTIONS = [
  { label: "📺 16:9", value: "16:9" },
  { label: "📱 9:16", value: "9:16" },
  { label: "⬜ 1:1", value: "1:1" }
] as const;

const MODEL_OPTIONS = [
  { label: "Kling Image2Video", value: "image2video" },
  { label: "Kling Image2Video Pro", value: "image2video-pro" }
] as const;

export function KolImageToVideo({
  kolId,
  kolName,
  defaultPrompt,
  defaultNegativePrompt,
  defaultAspectRatio = "16:9",
  imageAssets,
  videoAssets
}: Props) {
  const [selectedImageId, setSelectedImageId] = useState(imageAssets[0]?.id ?? "");
  const [prompt, setPrompt] = useState(defaultPrompt);
  const [negativePrompt, setNegativePrompt] = useState(defaultNegativePrompt);
  const [modelName, setModelName] = useState(MODEL_OPTIONS[0].value);
  const [duration, setDuration] = useState(5);
  const [mode, setMode] = useState<ImageToVideoMode>("standard");
  const [aspectRatio, setAspectRatio] = useState<ImageToVideoAspectRatio>(defaultAspectRatio);
  const [cfgScale, setCfgScale] = useState(7.5);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [jobId, setJobId] = useState<string | null>(null);
  const [status, setStatus] = useState<"idle" | "processing" | "done" | "failed">("idle");
  const [videoUrl, setVideoUrl] = useState<string | null>(videoAssets[0]?.videoUrl ?? null);
  const [isPreviewModalOpen, setIsPreviewModalOpen] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [history, setHistory] = useState<VideoAsset[]>(videoAssets);

  const pollStatus = useCallback(async (currentJobId: string) => {
    const result = await getImageToVideoJobStatus(currentJobId);

    if (result.status === "done") {
      setStatus("done");
      const generatedUrl = result.generated_video ?? null;
      setVideoUrl(generatedUrl);
      setErrorMessage(null);

      if (generatedUrl) {
        setHistory((current) => [
          {
            id: `job-${result.job_id}`,
            videoUrl: generatedUrl,
            thumbnailUrl: result.thumbnail_url ?? null,
            prompt,
            duration,
            mode,
            aspectRatio,
            createdAt: new Date().toISOString()
          },
          ...current
        ]);
      }

      return;
    }

    if (result.status === "failed") {
      setStatus("failed");
      setErrorMessage(result.error_message ?? "Generation failed.");
      return;
    }

    setStatus("processing");
  }, [aspectRatio, duration, mode, prompt]);

  useEffect(() => {
    if (!jobId || status !== "processing") {
      return;
    }

    const timer = setInterval(() => {
      void pollStatus(jobId);
    }, 4_000);

    return () => {
      clearInterval(timer);
    };
  }, [jobId, pollStatus, status]);

  const handleGenerate = async () => {
    if (!selectedImageId) {
      toast({
        title: "Missing source image",
        description: "Select one image from KOL gallery.",
        variant: "destructive"
      });
      return;
    }

    if (!prompt.trim()) {
      toast({
        title: "Missing prompt",
        description: "Prompt is required.",
        variant: "destructive"
      });
      return;
    }

    if (!isValidAspectRatio(aspectRatio)) {
      toast({
        title: "Invalid aspect ratio",
        description: "Aspect ratio must be 16:9, 9:16, or 1:1.",
        variant: "destructive"
      });
      return;
    }

    setIsSubmitting(true);
    setStatus("processing");
    setErrorMessage(null);

    try {
      const job = await createImageToVideoJob({
        prompt: prompt.trim(),
        negative_prompt: negativePrompt.trim(),
        model_name: modelName,
        duration,
        mode,
        cfg_scale: cfgScale,
        aspect_ratio: aspectRatio,
        save_to_kol: true,
        kol_id: kolId,
        source_image_id: selectedImageId
      });

      setJobId(job.job_id);
      await pollStatus(job.job_id);
      toast({
        title: "Generation started",
        description: "Video job submitted and linked to this KOL."
      });
    } catch (error) {
      setStatus("failed");
      setErrorMessage(error instanceof Error ? error.message : "Unable to start generation.");
      toast({
        title: "Image to video failed",
        description: error instanceof Error ? error.message : "Unable to start generation.",
        variant: "destructive"
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const selectedImage = imageAssets.find((asset) => asset.id === selectedImageId) ?? null;
  const openPreviewModal = () => {
    if (!videoUrl) {
      return;
    }

    setIsPreviewModalOpen(true);
  };

  return (
    <div className="grid gap-6 xl:grid-cols-[1.1fr_0.9fr]">
      <Card>
        <CardHeader>
          <CardTitle>KOL Image to Video</CardTitle>
          <CardDescription>
            Generate video using KOL gallery assets. Prompt defaults are prefilled from this KOL and remain editable.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          <Field label="Source image from KOL gallery">
            <div className="grid gap-3 sm:grid-cols-3">
              {imageAssets.length ? imageAssets.map((asset) => (
                <button
                  key={asset.id}
                  type="button"
                  onClick={() => setSelectedImageId(asset.id)}
                  className={`overflow-hidden rounded-2xl border text-left transition ${
                    selectedImageId === asset.id
                      ? "border-teal-300 ring-2 ring-teal-100"
                      : "border-slate-200"
                  }`}
                  disabled={isSubmitting || status === "processing"}
                >
                  <div className="relative aspect-[3/4] bg-slate-50">
                    <Image src={asset.imageUrl} alt="KOL source" fill className="object-cover" unoptimized />
                  </div>
                  <p className="line-clamp-2 p-3 text-xs text-slate-600">{asset.prompt || "KOL image"}</p>
                </button>
              )) : (
                <div className="col-span-full rounded-2xl border border-dashed border-slate-200 bg-slate-50 p-4 text-sm text-slate-500">
                  No KOL gallery images available.
                </div>
              )}
            </div>
          </Field>

          <Field label="Prompt">
            <Textarea
              className="min-h-28"
              value={prompt}
              disabled={isSubmitting || status === "processing"}
              onChange={(event) => setPrompt(event.target.value)}
            />
          </Field>

          <Field label="Negative prompt">
            <Textarea
              className="min-h-24"
              value={negativePrompt}
              disabled={isSubmitting || status === "processing"}
              onChange={(event) => setNegativePrompt(event.target.value)}
            />
          </Field>

          <div className="grid gap-4 md:grid-cols-4">
            <Field label="Model">
              <Select
                value={modelName}
                options={MODEL_OPTIONS}
                disabled={isSubmitting || status === "processing"}
                onChange={(event) => setModelName(event.target.value)}
              />
            </Field>
            <Field label="Duration">
              <Select
                value={String(duration)}
                options={DURATION_OPTIONS}
                disabled={isSubmitting || status === "processing"}
                onChange={(event) => setDuration(Number(event.target.value))}
              />
            </Field>
            <Field label="Mode">
              <Select
                value={mode}
                options={MODE_OPTIONS}
                disabled={isSubmitting || status === "processing"}
                onChange={(event) => setMode(event.target.value as ImageToVideoMode)}
              />
            </Field>
            <Field label="Aspect ratio">
              <Select
                value={aspectRatio}
                options={ASPECT_RATIO_OPTIONS}
                disabled={isSubmitting || status === "processing"}
                onChange={(event) => setAspectRatio(event.target.value as ImageToVideoAspectRatio)}
              />
            </Field>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
            <div className="flex items-center justify-between gap-3">
              <Label>CFG Scale</Label>
              <span className="text-xs text-slate-500">{cfgScale.toFixed(1)}</span>
            </div>
            <input
              type="range"
              min={1}
              max={20}
              step={0.5}
              className="mt-3 h-2 w-full cursor-pointer appearance-none rounded-lg bg-slate-200"
              value={cfgScale}
              disabled={isSubmitting || status === "processing"}
              onChange={(event) => setCfgScale(Number(event.target.value))}
            />
            <Input
              className="mt-3"
              type="number"
              min={1}
              max={20}
              step={0.5}
              value={cfgScale}
              disabled={isSubmitting || status === "processing"}
              onChange={(event) => setCfgScale(Number(event.target.value))}
            />
          </div>

          <div className="flex justify-end">
            <Button type="button" onClick={() => void handleGenerate()} disabled={isSubmitting || status === "processing"}>
              {status === "processing" ? "Generating..." : "Generate"}
            </Button>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Video Preview</CardTitle>
          <CardDescription>
            Latest generated result for {kolName}. Every run is saved into this KOL automatically.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex justify-end">
            <Button type="button" variant="outline" size="sm" onClick={openPreviewModal} disabled={!videoUrl}>
              Xem modal
            </Button>
          </div>
          <div
            className="relative w-full overflow-hidden rounded-3xl border border-slate-200 bg-slate-50"
            style={getAspectRatioStyle(aspectRatio)}
          >
            {videoUrl ? (
              <video src={videoUrl} controls className="h-full w-full object-cover" />
            ) : selectedImage ? (
              <Image src={selectedImage.imageUrl} alt="Selected source" fill className="object-cover opacity-70" unoptimized />
            ) : (
              <div className="flex h-full items-center justify-center px-6 text-center text-sm text-slate-500">
                Pick a source image to start.
              </div>
            )}
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-4 text-sm text-slate-700">
            <p>Status: {status === "idle" ? "Not started" : status}</p>
            {jobId ? <p className="mt-1 text-xs text-slate-500">Job ID: {jobId}</p> : null}
            {errorMessage ? <p className="mt-2 text-sm text-rose-700">{errorMessage}</p> : null}
          </div>

          <div className="space-y-3">
            <p className="text-sm font-semibold text-slate-900">KOL video history</p>
            {history.length ? history.slice(0, 6).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setVideoUrl(item.videoUrl)}
                className="w-full overflow-hidden rounded-2xl border border-slate-200 bg-white text-left"
              >
                <div className="grid grid-cols-[120px_1fr] gap-3 p-3">
                  <div className="relative aspect-video overflow-hidden rounded-xl bg-slate-100">
                    {item.thumbnailUrl ? (
                      <Image src={item.thumbnailUrl} alt="Video thumbnail" fill className="object-cover" unoptimized />
                    ) : (
                      <div className="flex h-full items-center justify-center text-xs text-slate-400">Video</div>
                    )}
                  </div>
                  <div>
                    <p className="line-clamp-2 text-sm text-slate-700">{item.prompt}</p>
                    <p className="mt-1 text-xs text-slate-500">{item.duration}s • {item.mode} • {item.aspectRatio ?? "16:9"}</p>
                  </div>
                </div>
              </button>
            )) : (
              <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50 p-4 text-sm text-slate-500">
                No saved videos yet for this KOL.
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {isPreviewModalOpen && videoUrl ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <button
            type="button"
            aria-label="Close preview"
            className="absolute inset-0 bg-black/70"
            onClick={() => setIsPreviewModalOpen(false)}
          />
          <div className="relative z-10 w-full max-w-5xl rounded-2xl border border-slate-700 bg-slate-950 p-4 shadow-2xl">
            <div className="mb-3 flex justify-end">
              <Button type="button" variant="outline" size="sm" onClick={() => setIsPreviewModalOpen(false)}>
                X
              </Button>
            </div>
            <div className="relative w-full overflow-hidden rounded-xl bg-black" style={getAspectRatioStyle(aspectRatio)}>
              <video src={videoUrl} controls autoPlay className="h-full w-full object-contain" />
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}

function isValidAspectRatio(value: string): value is ImageToVideoAspectRatio {
  return value === "16:9" || value === "9:16" || value === "1:1";
}

function getAspectRatioStyle(ratio: ImageToVideoAspectRatio): React.CSSProperties {
  switch (ratio) {
    case "16:9":
      return { aspectRatio: "16 / 9" };
    case "9:16":
      return { aspectRatio: "9 / 16" };
    case "1:1":
      return { aspectRatio: "1 / 1" };
  }
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <Label>{label}</Label>
      <div className="mt-2">{children}</div>
    </div>
  );
}

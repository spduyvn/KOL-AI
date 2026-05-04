"use client";

import Image from "next/image";
import { useEffect, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/hooks/use-toast";
import { createImageToVideoJob, getImageToVideoJobStatus, type ImageToVideoAspectRatio, type ImageToVideoMode } from "@/services/imageService";

type KolOption = {
  id: string;
  name: string;
  slug: string;
};

type Props = {
  kols: KolOption[];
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

export function ImageToVideoScreen({ kols }: Props) {
  const [image, setImage] = useState<File | null>(null);
  const [imagePreviewUrl, setImagePreviewUrl] = useState<string | null>(null);
  const [prompt, setPrompt] = useState("");
  const [negativePrompt, setNegativePrompt] = useState("");
  const [modelName, setModelName] = useState(MODEL_OPTIONS[0].value);
  const [duration, setDuration] = useState<number>(5);
  const [mode, setMode] = useState<ImageToVideoMode>("standard");
  const [aspectRatio, setAspectRatio] = useState<ImageToVideoAspectRatio>("16:9");
  const [cfgScale, setCfgScale] = useState(7.5);
  const [saveToKol, setSaveToKol] = useState(false);
  const [kolId, setKolId] = useState("");
  const [jobId, setJobId] = useState<string | null>(null);
  const [status, setStatus] = useState<"idle" | "processing" | "done" | "failed">("idle");
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [isPreviewModalOpen, setIsPreviewModalOpen] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const selectedKol = useMemo(
    () => kols.find((kol) => kol.id === kolId) ?? null,
    [kols, kolId]
  );

  useEffect(() => {
    if (!image) {
      setImagePreviewUrl(null);
      return;
    }

    const url = URL.createObjectURL(image);
    setImagePreviewUrl(url);

    return () => {
      URL.revokeObjectURL(url);
    };
  }, [image]);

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
  }, [jobId, status]);

  const handleGenerate = async () => {
    if (!image) {
      toast({
        title: "Missing image",
        description: "Upload an input image first.",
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

    if (![3, 5, 10].includes(duration)) {
      toast({
        title: "Invalid duration",
        description: "Duration must be 3, 5, or 10 seconds.",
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

    if (saveToKol && !kolId) {
      toast({
        title: "Missing KOL",
        description: "Select a KOL when Save to KOL is enabled.",
        variant: "destructive"
      });
      return;
    }

    setIsSubmitting(true);
    setStatus("processing");
    setErrorMessage(null);
    setVideoUrl(null);

    try {
      const job = await createImageToVideoJob({
        image,
        prompt: prompt.trim(),
        negative_prompt: negativePrompt.trim(),
        model_name: modelName,
        duration,
        mode,
        cfg_scale: cfgScale,
        aspect_ratio: aspectRatio,
        save_to_kol: saveToKol,
        kol_id: kolId || undefined
      });

      setJobId(job.job_id);
      await pollStatus(job.job_id);
      toast({
        title: "Generation started",
        description: "Video job is now processing."
      });
    } catch (error) {
      setStatus("failed");
      setErrorMessage(error instanceof Error ? error.message : "Unable to create job.");
      toast({
        title: "Image to video failed",
        description: error instanceof Error ? error.message : "Unable to create job.",
        variant: "destructive"
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  async function pollStatus(currentJobId: string) {
    const result = await getImageToVideoJobStatus(currentJobId);

    if (result.status === "done") {
      setStatus("done");
      setVideoUrl(result.generated_video ?? null);
      setErrorMessage(null);
      return;
    }

    if (result.status === "failed") {
      setStatus("failed");
      setErrorMessage(result.error_message ?? "Generation failed.");
      return;
    }

    setStatus("processing");
  }

  const openPreviewModal = () => {
    if (!videoUrl) {
      return;
    }

    setIsPreviewModalOpen(true);
  };

  return (
    <div className="grid gap-6 xl:grid-cols-[1.05fr_0.95fr]">
      <Card>
        <CardHeader>
          <CardTitle>Image to Video</CardTitle>
          <CardDescription>
            Upload one image, write prompt guidance, and generate a short video clip.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          <Field label="Upload image">
            <Input
              type="file"
              accept="image/png,image/jpeg,image/webp"
              disabled={isSubmitting || status === "processing"}
              onChange={(event) => {
                setImage(event.target.files?.[0] ?? null);
              }}
            />
          </Field>

          <Field label="Prompt">
            <Textarea
              className="min-h-28"
              value={prompt}
              disabled={isSubmitting || status === "processing"}
              onChange={(event) => setPrompt(event.target.value)}
              placeholder="Describe action, camera behavior, pacing, and consistency requirements."
            />
          </Field>

          <Field label="Negative prompt">
            <Textarea
              className="min-h-24"
              value={negativePrompt}
              disabled={isSubmitting || status === "processing"}
              onChange={(event) => setNegativePrompt(event.target.value)}
              placeholder="low quality, flicker, deformed face, identity change, unstable hands..."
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

          <div className="rounded-2xl border border-slate-200 bg-white p-4">
            <label className="flex items-center gap-3 text-sm text-slate-700">
              <input
                type="checkbox"
                checked={saveToKol}
                disabled={isSubmitting || status === "processing"}
                onChange={(event) => setSaveToKol(event.target.checked)}
              />
              Save to KOL
            </label>

            {saveToKol ? (
              <div className="mt-3">
                <Select
                  placeholder="Select KOL"
                  value={kolId}
                  options={kols.map((kol) => ({ label: kol.name, value: kol.id }))}
                  disabled={isSubmitting || status === "processing"}
                  onChange={(event) => setKolId(event.target.value)}
                />
              </div>
            ) : null}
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
          <CardTitle>Preview Result</CardTitle>
          <CardDescription>
            {selectedKol && saveToKol
              ? `Result will be linked to ${selectedKol.name}.`
              : "Generated output appears here when processing is complete."}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex justify-end">
            <Button type="button" variant="outline" size="sm" onClick={openPreviewModal} disabled={!videoUrl}>
              Xem modal
            </Button>
          </div>
          <div
            className="relative w-full overflow-hidden rounded-3xl border border-dashed border-slate-200 bg-slate-50"
            style={getAspectRatioStyle(aspectRatio)}
          >
            {videoUrl ? (
              <video src={videoUrl} controls className="h-full w-full object-cover" />
            ) : imagePreviewUrl ? (
              <Image src={imagePreviewUrl} alt="Input preview" fill className="object-cover opacity-70" />
            ) : (
              <div className="flex h-full items-center justify-center px-6 text-center text-sm text-slate-500">
                Upload an image and start generation.
              </div>
            )}
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-4 text-sm text-slate-700">
            <p>Status: {status === "idle" ? "Not started" : status}</p>
            {jobId ? <p className="mt-1 text-xs text-slate-500">Job ID: {jobId}</p> : null}
            {errorMessage ? <p className="mt-2 text-sm text-rose-700">{errorMessage}</p> : null}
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

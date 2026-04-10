"use client";

import Image from "next/image";
import { Download, ImagePlus, Sparkles, UserRoundSearch } from "lucide-react";
import { useState } from "react";
import { BuilderForm } from "@/components/BuilderForm";
import { PromptForm } from "@/components/PromptForm";
import { ReferenceForm } from "@/components/ReferenceForm";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle
} from "@/components/ui/card";
import { toast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import { generateImage } from "@/services/imageService";
import {
  buildPromptFromForm,
  type GeneratedImageResult,
  type ImageFormat,
  type ImageQuality
} from "@/utils/promptBuilder";

type ScreenMode = "prompt" | "builder" | "reference";

const MODES: Array<{
  id: ScreenMode;
  label: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  {
    id: "prompt",
    label: "Prompt only",
    description: "Write a full scene description and generate from text.",
    icon: Sparkles
  },
  {
    id: "builder",
    label: "Character builder",
    description: "Build a portrait prompt from structured character traits.",
    icon: UserRoundSearch
  },
  {
    id: "reference",
    label: "Prompt + image",
    description: "Guide the result with both a prompt and one reference image.",
    icon: ImagePlus
  }
];

export function CreateImagesScreen() {
  const [mode, setMode] = useState<ScreenMode>("prompt");
  const [result, setResult] = useState<GeneratedImageResult | null>(null);
  const [lastPrompt, setLastPrompt] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);

  const handleGenerate = async ({
    prompt,
    quality,
    format,
    referenceImage
  }: {
    prompt: string;
    quality: ImageQuality;
    format: ImageFormat;
    referenceImage?: File | null;
  }) => {
    setError(null);
    setIsGenerating(true);

    try {
      const generated = await generateImage({
        prompt,
        quality,
        format,
        reference_image: referenceImage ?? undefined
      });

      setResult(generated);
      setLastPrompt(prompt);
      toast({
        title: "Image generated",
        description: "Your nano-banana2 result is ready."
      });
    } catch (generationError) {
      const message =
        generationError instanceof Error
          ? generationError.message
          : "Unable to generate image right now.";

      setError(message);
      toast({
        title: "Generation failed",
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
    link.download = `generated-image.${result.format ?? "png"}`;
    link.rel = "noopener noreferrer";
    link.click();
  };

  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1.2fr)_minmax(320px,0.8fr)]">
      <Card className="overflow-hidden">
        <CardHeader className="border-b border-slate-100 bg-slate-50/80">
          <CardTitle>CreateImagesScreen</CardTitle>
          <CardDescription>
            Choose a generation flow, then send a prompt to the nano-banana2 pipeline.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6 p-6">
          <div className="grid gap-3 md:grid-cols-3">
            {MODES.map((item) => {
              const Icon = item.icon;
              const active = mode === item.id;

              return (
                <button
                  key={item.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setMode(item.id)}
                  className={cn(
                    "rounded-2xl border px-4 py-4 text-left transition",
                    active
                      ? "border-teal-200 bg-teal-50 shadow-sm"
                      : "border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50"
                  )}
                >
                  <Icon className={cn("h-5 w-5", active ? "text-teal-700" : "text-slate-500")} />
                  <p className="mt-4 text-sm font-semibold text-slate-900">{item.label}</p>
                  <p className="mt-1 text-xs leading-5 text-slate-500">{item.description}</p>
                </button>
              );
            })}
          </div>

          {mode === "prompt" ? <PromptForm disabled={isGenerating} onSubmit={handleGenerate} /> : null}
          {mode === "builder" ? (
            <BuilderForm disabled={isGenerating} onSubmit={handleGenerate} buildPrompt={buildPromptFromForm} />
          ) : null}
          {mode === "reference" ? <ReferenceForm disabled={isGenerating} onSubmit={handleGenerate} /> : null}
        </CardContent>
      </Card>

      <Card className="overflow-hidden">
        <CardHeader className="border-b border-slate-100 bg-slate-50/80">
          <CardTitle>Output</CardTitle>
          <CardDescription>
            Review the generated image, inspect the final prompt, and download the file.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-5 p-6">
          <div className="relative aspect-square overflow-hidden rounded-3xl border border-dashed border-slate-200 bg-slate-50">
            {result?.url ? (
              <Image
                src={result.url}
                alt="Generated result"
                fill
                className="object-cover"
                unoptimized
              />
            ) : (
              <div className="flex h-full items-center justify-center px-6 text-center text-sm text-slate-500">
                {isGenerating
                  ? "Generating image..."
                  : "No image generated yet. Submit one of the forms to see the result here."}
              </div>
            )}
          </div>

          <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-sm font-semibold text-slate-900">Latest prompt</p>
                <p className="text-xs text-slate-500">Final prompt sent to the API</p>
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
            <p className="text-sm leading-6 text-slate-600">
              {lastPrompt || "Prompt details will appear here after generation."}
            </p>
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

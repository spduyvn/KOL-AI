"use client";

import { Sparkles, SlidersHorizontal } from "lucide-react";
import { useEffect, useState } from "react";
import { BuilderForm } from "@/components/kol-ai-studio/BuilderForm";
import { ImageGrid, type StudioGeneratedImage } from "@/components/kol-ai-studio/ImageGrid";
import { PromptInput } from "@/components/kol-ai-studio/PromptInput";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Select } from "@/components/ui/select";
import { toast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import { generateAIStudioImages, getAIStudioHistory } from "@/services/imageService";
import type { ImageQuality } from "@/utils/promptBuilder";
import type { ManualStudioPromptValues, StudioBuilderValues } from "@/utils/kol-ai-studio";
import { buildStudioPrompt } from "@/utils/kol-ai-studio";

type Mode = "builder" | "manual";

const MODE_OPTIONS: Array<{
  id: Mode;
  label: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  {
    id: "builder",
    label: "Builder",
    description: "Generate from structured KOL attributes.",
    icon: SlidersHorizontal
  },
  {
    id: "manual",
    label: "Manual Prompt",
    description: "Write the exact prompt yourself.",
    icon: Sparkles
  }
];

type StudioScreenProps = {
  kols: Array<{ id: string; name: string; slug: string }>;
};

export function StudioScreen({ kols }: StudioScreenProps) {
  const [mode, setMode] = useState<Mode>("builder");
  const [isGenerating, setIsGenerating] = useState(false);
  const [results, setResults] = useState<StudioGeneratedImage[]>([]);
  const [history, setHistory] = useState<StudioGeneratedImage[]>([]);
  const [isLoadingHistory, setIsLoadingHistory] = useState(false);
  const [lastPrompt, setLastPrompt] = useState("");
  const [selectedKolId, setSelectedKolId] = useState("");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;

    void (async () => {
      setIsLoadingHistory(true);
      try {
        const items = await getAIStudioHistory({ kolId: selectedKolId || undefined });
        if (mounted) {
          setHistory(items);
        }
      } catch (historyError) {
        const message =
          historyError instanceof Error ? historyError.message : "Unable to load generated history.";
        if (mounted) {
          setError(message);
        }
      } finally {
        if (mounted) {
          setIsLoadingHistory(false);
        }
      }
    })();

    return () => {
      mounted = false;
    };
  }, [selectedKolId]);

  async function handleBuilderSubmit(values: StudioBuilderValues) {
    const validatedPrompt = buildStudioPrompt(values);

    await submitRequest({
      prompt: validatedPrompt,
      number_of_images: Number(values.numberOfImages),
      image_size: values.imageSize,
      quality: values.quality,
      kolId: selectedKolId || undefined
    });
  }

  async function handleManualSubmit(values: ManualStudioPromptValues) {
    if (!values.prompt.trim()) {
      setError("Prompt is required.");
      return;
    }

    await submitRequest({
      prompt: values.prompt.trim(),
      number_of_images: Number(values.numberOfImages),
      image_size: values.imageSize,
      quality: values.quality,
      kolId: selectedKolId || undefined
    });
  }

  async function submitRequest(payload: {
    prompt: string;
    number_of_images: number;
    image_size: string;
    quality: ImageQuality;
    kolId?: string;
  }) {
    setIsGenerating(true);
    setError(null);

    try {
      const response = await generateAIStudioImages(payload);
      setResults(response.images);
      setHistory((prev) => {
        const merged = [...response.images, ...prev];
        const seen = new Set<string>();
        return merged.filter((item) => {
          if (seen.has(item.id)) {
            return false;
          }

          seen.add(item.id);
          return true;
        });
      });
      setLastPrompt(response.prompt);
      toast({
        title: "Images generated",
        description: `${response.images.length} image(s) are ready.`
      });
    } catch (generationError) {
      const message =
        generationError instanceof Error ? generationError.message : "Unable to generate images right now.";

      setError(message);
      toast({
        title: "Generation failed",
        description: message,
        variant: "destructive"
      });
    } finally {
      setIsGenerating(false);
    }
  }

  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1.2fr)_minmax(320px,0.8fr)]">
      <Card className="overflow-hidden">
        <CardHeader className="border-b border-slate-100 bg-slate-50/80">
          <CardTitle>KOL AI Studio</CardTitle>
          <CardDescription>
            Build prompts from structured KOL traits or write your own prompt manually.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6 p-6">
          <div className="grid gap-3 md:grid-cols-2">
            {MODE_OPTIONS.map((item) => {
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

          <div>
            <p className="text-sm font-medium text-slate-900">Optional KOL context</p>
            <Select
              className="mt-2"
              value={selectedKolId}
              onChange={(event) => setSelectedKolId(event.target.value)}
              options={kols.map((kol) => ({
                label: `${kol.name} (${kol.slug})`,
                value: kol.id
              }))}
              placeholder="No KOL grouping"
              disabled={isGenerating}
            />
          </div>

          {mode === "builder" ? <BuilderForm disabled={isGenerating} onSubmit={handleBuilderSubmit} /> : null}
          {mode === "manual" ? <PromptInput disabled={isGenerating} onSubmit={handleManualSubmit} /> : null}
        </CardContent>
      </Card>

      <Card className="overflow-hidden">
        <CardHeader className="border-b border-slate-100 bg-slate-50/80">
          <CardTitle>Results</CardTitle>
          <CardDescription>
            Stored outputs are grouped by KOL when a KOL context is selected.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-5 p-6">
          <div className="rounded-2xl border border-slate-200 bg-white p-4">
            <div className="flex items-center justify-between gap-3">
              <p className="text-sm font-semibold text-slate-900">Latest prompt</p>
              <Button type="button" variant="outline" size="sm" disabled={isGenerating}>
                {isGenerating ? "Generating..." : "Ready"}
              </Button>
            </div>
            <p className="mt-3 text-sm leading-6 text-slate-600">
              {lastPrompt || "Generate images to see the final prompt used for the request."}
            </p>
          </div>

          {error ? (
            <div className="rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
              {error}
            </div>
          ) : null}

          {results.length ? (
            <ImageGrid images={results} />
          ) : (
            <div className="flex min-h-72 items-center justify-center rounded-3xl border border-dashed border-slate-200 bg-slate-50 px-6 text-center text-sm text-slate-500">
              {isGenerating ? "Generating images..." : "Generated images will appear here after processing."}
            </div>
          )}
        </CardContent>
      </Card>

      <Card className="xl:col-span-2">
        <CardHeader>
          <CardTitle>Generated History</CardTitle>
          <CardDescription>
            Persistent history of generated images, stored with prompt and created time.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {history.length ? (
            <ImageGrid images={history} />
          ) : (
            <div className="flex min-h-56 items-center justify-center rounded-3xl border border-dashed border-slate-200 bg-slate-50 px-6 text-center text-sm text-slate-500">
              {isLoadingHistory
                ? "Loading generated history..."
                : "No history available for the current selection."}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

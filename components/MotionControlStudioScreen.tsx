"use client";

import Image from "next/image";
import { Download, MoveRight, Play, Scissors, UserRoundCog, Video } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/hooks/use-toast";
import { replaceFace, generateMotionControlVideo } from "@/services/motionControlService";
import { cn } from "@/lib/utils";

type ExtractedFrame = {
  id: string;
  timestamp: number;
  dataUrl: string;
};

const MODE_OPTIONS = [
  { label: "Image mode", value: "image" },
  { label: "Video mode", value: "video" }
] as const;

export function MotionControlStudioScreen() {
  const videoRef = useRef<HTMLVideoElement | null>(null);

  const [sourceVideoFile, setSourceVideoFile] = useState<File | null>(null);
  const [sourceVideoUrl, setSourceVideoUrl] = useState<string | null>(null);
  const [sourceVideoDuration, setSourceVideoDuration] = useState(0);
  const [currentTime, setCurrentTime] = useState(0);
  const [intervalSeconds, setIntervalSeconds] = useState("0.5");
  const [isExtracting, setIsExtracting] = useState(false);
  const [frames, setFrames] = useState<ExtractedFrame[]>([]);
  const [selectedFrameId, setSelectedFrameId] = useState<string>("");

  const [targetFaceImage, setTargetFaceImage] = useState<File | null>(null);
  const [targetFacePreview, setTargetFacePreview] = useState<string | null>(null);
  const [blendStrength, setBlendStrength] = useState(80);
  const [isFaceReplacing, setIsFaceReplacing] = useState(false);
  const [faceResultUrl, setFaceResultUrl] = useState<string | null>(null);

  const [characterImageFile, setCharacterImageFile] = useState<File | null>(null);
  const [characterImagePreview, setCharacterImagePreview] = useState<string | null>(null);
  const [motionVideoFile, setMotionVideoFile] = useState<File | null>(null);
  const [motionVideoPreview, setMotionVideoPreview] = useState<string | null>(null);
  const [motionVideoDuration, setMotionVideoDuration] = useState(0);
  const [mode, setMode] = useState<"image" | "video">("image");
  const [prompt, setPrompt] = useState("");
  const [motionStrength, setMotionStrength] = useState(80);
  const [isGeneratingMotion, setIsGeneratingMotion] = useState(false);
  const [motionResultUrl, setMotionResultUrl] = useState<string | null>(null);
  const [motionStatusText, setMotionStatusText] = useState<string | null>(null);

  const selectedFrame = useMemo(
    () => frames.find((frame) => frame.id === selectedFrameId) ?? null,
    [frames, selectedFrameId]
  );

  useEffect(() => {
    if (!sourceVideoFile) {
      setSourceVideoUrl(null);
      return;
    }

    const url = URL.createObjectURL(sourceVideoFile);
    setSourceVideoUrl(url);

    return () => {
      URL.revokeObjectURL(url);
    };
  }, [sourceVideoFile]);

  useEffect(() => {
    if (!characterImageFile) {
      return;
    }

    const url = URL.createObjectURL(characterImageFile);
    setCharacterImagePreview(url);

    return () => {
      URL.revokeObjectURL(url);
    };
  }, [characterImageFile]);

  useEffect(() => {
    if (!motionVideoFile) {
      setMotionVideoPreview(null);
      return;
    }

    const url = URL.createObjectURL(motionVideoFile);
    setMotionVideoPreview(url);

    return () => {
      URL.revokeObjectURL(url);
    };
  }, [motionVideoFile]);

  useEffect(() => {
    if (!targetFaceImage) {
      setTargetFacePreview(null);
      return;
    }

    const url = URL.createObjectURL(targetFaceImage);
    setTargetFacePreview(url);

    return () => {
      URL.revokeObjectURL(url);
    };
  }, [targetFaceImage]);

  const handleExtractByInterval = async () => {
    const video = videoRef.current;
    const interval = Number(intervalSeconds);

    if (!video || !sourceVideoDuration) {
      toast({
        title: "Missing video",
        description: "Please upload a source video first.",
        variant: "destructive"
      });
      return;
    }

    if (!Number.isFinite(interval) || interval <= 0) {
      toast({
        title: "Invalid interval",
        description: "Frame interval must be greater than 0.",
        variant: "destructive"
      });
      return;
    }

    setIsExtracting(true);

    try {
      const timestamps = buildTimestamps(sourceVideoDuration, interval, 120);
      const nextFrames: ExtractedFrame[] = [];

      for (const timestamp of timestamps) {
        const frame = await captureFrame(video, timestamp);
        if (frame) {
          nextFrames.push(frame);
        }
      }

      if (!nextFrames.length) {
        throw new Error("No frames could be extracted.");
      }

      setFrames(nextFrames);
      setSelectedFrameId(nextFrames[0].id);
      setFaceResultUrl(null);
      toast({
        title: "Frames extracted",
        description: `${nextFrames.length} frame(s) are ready to review.`
      });
    } catch (error) {
      toast({
        title: "Extraction failed",
        description: error instanceof Error ? error.message : "Unable to extract frames.",
        variant: "destructive"
      });
    } finally {
      setIsExtracting(false);
    }
  };

  const handleCaptureManualFrame = async () => {
    const video = videoRef.current;
    if (!video) {
      return;
    }

    try {
      const frame = await captureFrame(video, currentTime);
      if (!frame) {
        return;
      }

      setFrames((previous) => [frame, ...previous]);
      setSelectedFrameId(frame.id);
      setFaceResultUrl(null);
      toast({
        title: "Frame captured",
        description: `Captured frame at ${formatTime(frame.timestamp)}.`
      });
    } catch (error) {
      toast({
        title: "Capture failed",
        description: error instanceof Error ? error.message : "Unable to capture the frame.",
        variant: "destructive"
      });
    }
  };

  const handleSendFrameToNextStep = () => {
    if (!selectedFrame) {
      return;
    }

    setCharacterImageFile(null);
    setCharacterImagePreview(selectedFrame.dataUrl);
    setFaceResultUrl(null);
    toast({
      title: "Frame selected",
      description: "Selected frame is ready for Face Replace and Motion Control."
    });
  };

  const handleFaceReplace = async () => {
    if (!selectedFrame) {
      toast({
        title: "No frame selected",
        description: "Please select one extracted frame first.",
        variant: "destructive"
      });
      return;
    }

    if (!targetFaceImage) {
      toast({
        title: "Missing target face",
        description: "Upload a target face image before running face replace.",
        variant: "destructive"
      });
      return;
    }

    setIsFaceReplacing(true);

    try {
      const frameFile = await sourceToFile(selectedFrame.dataUrl, "selected-frame.png", "image/png");
      const result = await replaceFace({
        frameImage: frameFile,
        targetFaceImage,
        blendStrength
      });

      setFaceResultUrl(result.url);
      toast({
        title: "Face replaced",
        description: "Face replacement is complete and ready for motion transfer."
      });
    } catch (error) {
      toast({
        title: "Face replace failed",
        description: error instanceof Error ? error.message : "Unable to replace face.",
        variant: "destructive"
      });
    } finally {
      setIsFaceReplacing(false);
    }
  };

  const useFaceResultForMotion = () => {
    if (!faceResultUrl) {
      return;
    }

    setCharacterImageFile(null);
    setCharacterImagePreview(faceResultUrl);
    toast({
      title: "Character image updated",
      description: "Face-replaced image will be used in Motion Control."
    });
  };

  const handleGenerateMotionVideo = async () => {
    if (!motionVideoFile) {
      toast({
        title: "Missing motion video",
        description: "Upload a motion reference video (3s to 30s).",
        variant: "destructive"
      });
      return;
    }

    if (motionVideoDuration && (motionVideoDuration < 3 || motionVideoDuration > 30)) {
      toast({
        title: "Invalid video duration",
        description: "Motion reference video must be between 3 and 30 seconds.",
        variant: "destructive"
      });
      return;
    }

    if (!characterImageFile && !characterImagePreview) {
      toast({
        title: "Missing character image",
        description: "Upload a character image or send a frame from Step 1/2.",
        variant: "destructive"
      });
      return;
    }

    setIsGeneratingMotion(true);
    setMotionResultUrl(null);
    setMotionStatusText(null);

    try {
      const resolvedCharacterImage =
        characterImageFile ??
        (characterImagePreview
          ? await sourceToFile(characterImagePreview, "motion-character.png", "image/png")
          : null);

      if (!resolvedCharacterImage) {
        throw new Error("Unable to resolve character image.");
      }

      const result = await generateMotionControlVideo({
        characterImage: resolvedCharacterImage,
        motionVideo: motionVideoFile,
        mode,
        prompt,
        motionStrength
      });

      setMotionResultUrl(result.videoUrl ?? null);
      setMotionStatusText(
        result.videoUrl
          ? "Video generation complete."
          : result.message || "Request submitted. Waiting provider callback or status poll."
      );

      toast({
        title: result.videoUrl ? "Video generated" : "Request submitted",
        description: result.videoUrl
          ? "Motion Control output is ready."
          : "Provider accepted the job. Check status message for task tracking."
      });
    } catch (error) {
      toast({
        title: "Motion control failed",
        description: error instanceof Error ? error.message : "Unable to generate motion video.",
        variant: "destructive"
      });
    } finally {
      setIsGeneratingMotion(false);
    }
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader className="border-b border-slate-100 bg-slate-50/80">
          <CardTitle>Step 1. Video Frame Extractor</CardTitle>
          <CardDescription>
            Upload an MP4/MOV video, scrub the timeline, extract frames by interval or manual capture, then select one frame.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-5 p-6">
          <div className="grid gap-5 lg:grid-cols-[minmax(0,1.1fr)_minmax(320px,0.9fr)]">
            <div className="space-y-4">
              <Field label="Source video (MP4, MOV)">
                <Input
                  type="file"
                  accept="video/mp4,video/quicktime"
                  onChange={(event) => {
                    const file = event.target.files?.[0] ?? null;
                    setSourceVideoFile(file);
                    setFrames([]);
                    setSelectedFrameId("");
                    setSourceVideoDuration(0);
                    setCurrentTime(0);
                    setFaceResultUrl(null);
                  }}
                />
              </Field>

              <div className="overflow-hidden rounded-2xl border border-slate-200 bg-black">
                {sourceVideoUrl ? (
                  <video
                    ref={videoRef}
                    src={sourceVideoUrl}
                    controls
                    className="h-auto w-full"
                    onLoadedMetadata={(event) => {
                      const duration = event.currentTarget.duration || 0;
                      setSourceVideoDuration(duration);
                    }}
                    onTimeUpdate={(event) => {
                      setCurrentTime(event.currentTarget.currentTime || 0);
                    }}
                  />
                ) : (
                  <div className="flex aspect-video items-center justify-center px-6 text-sm text-slate-300">
                    Upload a source video to preview timeline and extract frames.
                  </div>
                )}
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-4">
                <div className="flex items-center justify-between gap-3">
                  <Label className="text-sm font-semibold text-slate-900">Timeline scrub</Label>
                  <p className="text-xs text-slate-500">
                    {formatTime(currentTime)} / {formatTime(sourceVideoDuration)}
                  </p>
                </div>
                <input
                  type="range"
                  min={0}
                  max={sourceVideoDuration || 0}
                  step={0.01}
                  value={Math.min(currentTime, sourceVideoDuration || 0)}
                  className="mt-3 h-2 w-full cursor-pointer appearance-none rounded-lg bg-slate-200"
                  onChange={(event) => {
                    const video = videoRef.current;
                    const nextTime = Number(event.target.value);
                    setCurrentTime(nextTime);
                    if (video) {
                      video.currentTime = nextTime;
                    }
                  }}
                  disabled={!sourceVideoDuration}
                />
              </div>
            </div>

            <div className="space-y-4">
              <Field label="Extract interval (seconds)">
                <Input
                  value={intervalSeconds}
                  onChange={(event) => setIntervalSeconds(event.target.value)}
                  placeholder="0.5"
                />
              </Field>

              <div className="grid gap-3 sm:grid-cols-2">
                <Button type="button" onClick={() => void handleExtractByInterval()} disabled={isExtracting}>
                  <Scissors className="mr-2 h-4 w-4" />
                  {isExtracting ? "Extracting..." : "Extract By Interval"}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => void handleCaptureManualFrame()}
                  disabled={!sourceVideoUrl || isExtracting}
                >
                  <Play className="mr-2 h-4 w-4" />
                  Capture Current Frame
                </Button>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-600">
                <p className="font-semibold text-slate-900">Selected frame</p>
                <p className="mt-1">
                  {selectedFrame ? `At ${formatTime(selectedFrame.timestamp)}` : "No frame selected yet"}
                </p>
                <div className="mt-4 flex flex-wrap gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => downloadFile(selectedFrame?.dataUrl, "selected-frame.png")}
                    disabled={!selectedFrame}
                  >
                    <Download className="mr-2 h-4 w-4" />
                    Download
                  </Button>
                  <Button type="button" size="sm" onClick={handleSendFrameToNextStep} disabled={!selectedFrame}>
                    <MoveRight className="mr-2 h-4 w-4" />
                    Send To Next Step
                  </Button>
                </div>
              </div>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3 xl:grid-cols-6">
            {frames.length ? (
              frames.map((frame) => (
                <button
                  key={frame.id}
                  type="button"
                  onClick={() => setSelectedFrameId(frame.id)}
                  className={cn(
                    "overflow-hidden rounded-2xl border bg-white text-left transition",
                    selectedFrameId === frame.id
                      ? "border-teal-300 ring-2 ring-teal-200"
                      : "border-slate-200 hover:border-slate-300"
                  )}
                >
                  <div className="relative aspect-video bg-slate-100">
                    <Image src={frame.dataUrl} alt={`Frame ${formatTime(frame.timestamp)}`} fill className="object-cover" />
                  </div>
                  <p className="px-3 py-2 text-xs text-slate-600">{formatTime(frame.timestamp)}</p>
                </button>
              ))
            ) : (
              <div className="col-span-full rounded-2xl border border-dashed border-slate-200 bg-slate-50 p-4 text-sm text-slate-500">
                No extracted frames yet. Upload a video and run extraction.
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="border-b border-slate-100 bg-slate-50/80">
          <CardTitle>Step 2. Face Replace (Optional)</CardTitle>
          <CardDescription>
            Replace only the face region in the selected frame while preserving body, pose, lighting, and background.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-5 p-6">
          <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(320px,0.8fr)]">
            <div className="grid gap-5 md:grid-cols-2">
              <PreviewBox
                title="Selected frame"
                imageUrl={selectedFrame?.dataUrl || null}
                emptyText="Select one frame from Step 1."
              />
              <PreviewBox
                title="Target face image"
                imageUrl={targetFacePreview}
                emptyText="Upload a target face image."
              />
            </div>

            <div className="space-y-4">
              <Field label="Target face image">
                <Input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={(event) => setTargetFaceImage(event.target.files?.[0] ?? null)}
                />
              </Field>

              <div>
                <div className="flex items-center justify-between gap-3">
                  <Label>Face blend strength</Label>
                  <span className="text-xs text-slate-500">{blendStrength}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  step={1}
                  value={blendStrength}
                  className="mt-2 h-2 w-full cursor-pointer appearance-none rounded-lg bg-slate-200"
                  onChange={(event) => setBlendStrength(Number(event.target.value))}
                />
              </div>

              <div className="flex flex-wrap gap-2">
                <Button
                  type="button"
                  onClick={() => void handleFaceReplace()}
                  disabled={isFaceReplacing || !selectedFrame || !targetFaceImage}
                >
                  {isFaceReplacing ? "Replacing..." : "Run Face Replace"}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={useFaceResultForMotion}
                  disabled={!faceResultUrl}
                >
                  Use Result In Motion
                </Button>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-4">
            <div className="mb-3 flex items-center justify-between gap-3">
              <p className="text-sm font-semibold text-slate-900">Face replace output</p>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => downloadFile(faceResultUrl, "face-replaced-frame.png")}
                disabled={!faceResultUrl}
              >
                <Download className="mr-2 h-4 w-4" />
                Download
              </Button>
            </div>
            <div className="flex h-80 items-center justify-center overflow-hidden rounded-2xl border border-dashed border-slate-200 bg-slate-50 p-3">
              {faceResultUrl ? (
                <img
                  src={faceResultUrl}
                  alt="Face replace result"
                  className="max-h-full max-w-full rounded-xl object-contain"
                />
              ) : (
                <div className="flex h-full items-center justify-center px-6 text-center text-sm text-slate-500">
                  Run Face Replace to generate output image.
                </div>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="border-b border-slate-100 bg-slate-50/80">
          <CardTitle>Step 3. Motion Control</CardTitle>
          <CardDescription>
            Transfer motion from a 3s-30s reference video onto a character image while preserving identity stability.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-5 p-6">
          <div className="grid gap-5 lg:grid-cols-[minmax(0,1.1fr)_minmax(320px,0.9fr)]">
            <div className="space-y-5">
              <Field label="Character image (or use frame/result from previous steps)">
                <Input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={(event) => {
                    const file = event.target.files?.[0] ?? null;
                    setCharacterImageFile(file);
                    setCharacterImagePreview(null);
                  }}
                />
              </Field>

              <Field label="Motion reference video (3s - 30s, MP4/MOV)">
                <Input
                  type="file"
                  accept="video/mp4,video/quicktime"
                  onChange={(event) => {
                    const file = event.target.files?.[0] ?? null;
                    setMotionVideoFile(file);
                    setMotionVideoDuration(0);
                  }}
                />
              </Field>

              <div className="grid gap-5 md:grid-cols-2">
                <Field label="Mode">
                  <Select
                    options={MODE_OPTIONS}
                    value={mode}
                    onChange={(event) => setMode(event.target.value as "image" | "video")}
                  />
                </Field>
                <div>
                  <div className="flex items-center justify-between gap-3">
                    <Label>Motion strength</Label>
                    <span className="text-xs text-slate-500">{motionStrength}%</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    step={1}
                    value={motionStrength}
                    className="mt-2 h-2 w-full cursor-pointer appearance-none rounded-lg bg-slate-200"
                    onChange={(event) => setMotionStrength(Number(event.target.value))}
                  />
                </div>
              </div>

              <Field label="Prompt (optional)">
                <Textarea
                  className="min-h-24"
                  placeholder="Optional guidance for style, camera movement, or scene mood."
                  value={prompt}
                  onChange={(event) => setPrompt(event.target.value)}
                />
              </Field>

              <Button type="button" onClick={() => void handleGenerateMotionVideo()} disabled={isGeneratingMotion}>
                <Video className="mr-2 h-4 w-4" />
                {isGeneratingMotion ? "Generating..." : "Generate Motion Video"}
              </Button>
            </div>

            <div className="space-y-4">
              <div className="rounded-2xl border border-slate-200 bg-white p-4">
                <p className="text-sm font-semibold text-slate-900">Character preview</p>
                <div className="relative mt-3 aspect-[4/5] overflow-hidden rounded-2xl border border-dashed border-slate-200 bg-slate-50">
                  {characterImagePreview ? (
                    <Image src={characterImagePreview} alt="Character preview" fill className="object-cover" unoptimized />
                  ) : (
                    <div className="flex h-full items-center justify-center px-6 text-center text-sm text-slate-500">
                      Upload a character image or send selected frame.
                    </div>
                  )}
                </div>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-4">
                <p className="text-sm font-semibold text-slate-900">Motion reference preview</p>
                <div className="mt-3 overflow-hidden rounded-2xl border border-dashed border-slate-200 bg-black">
                  {motionVideoPreview ? (
                    <video
                      src={motionVideoPreview}
                      controls
                      className="h-auto w-full"
                      onLoadedMetadata={(event) => {
                        setMotionVideoDuration(event.currentTarget.duration || 0);
                      }}
                    />
                  ) : (
                    <div className="flex aspect-video items-center justify-center px-6 text-center text-sm text-slate-300">
                      Upload motion video to preview.
                    </div>
                  )}
                </div>
                <p className="mt-2 text-xs text-slate-500">
                  Duration: {motionVideoDuration ? `${motionVideoDuration.toFixed(2)}s` : "--"}
                </p>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-4">
            <div className="mb-3 flex items-center justify-between gap-3">
              <p className="text-sm font-semibold text-slate-900">Generated video</p>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => downloadFile(motionResultUrl, "motion-control-output.mp4")}
                disabled={!motionResultUrl}
              >
                <Download className="mr-2 h-4 w-4" />
                Download
              </Button>
            </div>

            {motionResultUrl ? (
              <div className="overflow-hidden rounded-2xl border border-slate-200 bg-black">
                <video src={motionResultUrl} controls className="h-auto w-full" />
              </div>
            ) : (
              <div className="flex min-h-40 items-center justify-center rounded-2xl border border-dashed border-slate-200 bg-slate-50 px-6 text-center text-sm text-slate-500">
                Generated video preview will appear here.
              </div>
            )}

            {motionStatusText ? (
              <div className="mt-3 rounded-2xl border border-slate-200 bg-slate-50 p-3 text-sm text-slate-700">
                <div className="flex items-start gap-2">
                  <UserRoundCog className="mt-0.5 h-4 w-4 shrink-0 text-slate-500" />
                  <p>{motionStatusText}</p>
                </div>
              </div>
            ) : null}
          </div>
        </CardContent>
      </Card>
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

function PreviewBox({
  title,
  imageUrl,
  emptyText
}: {
  title: string;
  imageUrl: string | null;
  emptyText: string;
}) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4">
      <p className="text-sm font-semibold text-slate-900">{title}</p>
      <div className="mt-3 flex h-72 items-center justify-center overflow-hidden rounded-2xl border border-dashed border-slate-200 bg-slate-50 p-3">
        {imageUrl ? (
          <img src={imageUrl} alt={title} className="max-h-full max-w-full rounded-xl object-contain" />
        ) : (
          <div className="flex h-full items-center justify-center px-4 text-center text-sm text-slate-500">
            {emptyText}
          </div>
        )}
      </div>
    </div>
  );
}

function formatTime(seconds: number) {
  if (!Number.isFinite(seconds) || seconds <= 0) {
    return "00:00.00";
  }

  const minute = Math.floor(seconds / 60)
    .toString()
    .padStart(2, "0");
  const second = Math.floor(seconds % 60)
    .toString()
    .padStart(2, "0");
  const centisecond = Math.floor((seconds % 1) * 100)
    .toString()
    .padStart(2, "0");
  return `${minute}:${second}.${centisecond}`;
}

function buildTimestamps(duration: number, interval: number, maxFrames: number) {
  const timestamps: number[] = [];
  for (let index = 0; index * interval <= duration; index += 1) {
    timestamps.push(Number((index * interval).toFixed(3)));
    if (timestamps.length >= maxFrames) {
      break;
    }
  }

  if (!timestamps.length || timestamps[timestamps.length - 1] < duration) {
    timestamps.push(Number(duration.toFixed(3)));
  }

  return timestamps;
}

async function captureFrame(video: HTMLVideoElement, time: number) {
  await seekVideo(video, time);

  const canvas = document.createElement("canvas");
  canvas.width = video.videoWidth;
  canvas.height = video.videoHeight;
  const context = canvas.getContext("2d");

  if (!context) {
    throw new Error("Unable to create canvas context.");
  }

  context.drawImage(video, 0, 0, canvas.width, canvas.height);
  return {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    timestamp: time,
    dataUrl: canvas.toDataURL("image/png")
  } as ExtractedFrame;
}

async function seekVideo(video: HTMLVideoElement, time: number) {
  if (Math.abs(video.currentTime - time) < 0.01) {
    return;
  }

  await new Promise<void>((resolve, reject) => {
    const onSeeked = () => {
      cleanup();
      resolve();
    };
    const onError = () => {
      cleanup();
      reject(new Error("Video seek failed."));
    };
    const cleanup = () => {
      video.removeEventListener("seeked", onSeeked);
      video.removeEventListener("error", onError);
    };

    video.addEventListener("seeked", onSeeked, { once: true });
    video.addEventListener("error", onError, { once: true });
    video.currentTime = Math.min(Math.max(time, 0), video.duration || time);
  });
}

async function sourceToFile(source: string, fileName: string, mimeType: string) {
  const response = await fetch(source);
  if (!response.ok) {
    throw new Error("Unable to load source image.");
  }

  const blob = await response.blob();
  return new File([blob], fileName, {
    type: blob.type || mimeType
  });
}

function downloadFile(url: string | null | undefined, fileName: string) {
  if (!url) {
    return;
  }

  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  link.rel = "noopener noreferrer";
  link.click();
}

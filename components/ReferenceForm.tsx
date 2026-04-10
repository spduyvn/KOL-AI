"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import {
  FORMAT_OPTIONS,
  QUALITY_OPTIONS,
  type ImageFormat,
  type ImageQuality
} from "@/utils/promptBuilder";

type ReferenceFormValues = {
  prompt: string;
  quality: ImageQuality;
  format: ImageFormat;
};

type ReferenceFormProps = {
  disabled?: boolean;
  onSubmit: (payload: {
    prompt: string;
    quality: ImageQuality;
    format: ImageFormat;
    referenceImage?: File | null;
  }) => Promise<void> | void;
};

export function ReferenceForm({ disabled, onSubmit }: ReferenceFormProps) {
  const [referenceImage, setReferenceImage] = useState<File | null>(null);
  const { register, handleSubmit } = useForm<ReferenceFormValues>({
    defaultValues: {
      prompt: "",
      quality: "medium",
      format: "png"
    }
  });

  return (
    <form
      className="space-y-5"
      onSubmit={handleSubmit(async (values) => {
        await onSubmit({
          ...values,
          referenceImage
        });
      })}
    >
      <div>
        <label className="text-sm font-medium text-slate-900">Prompt</label>
        <Textarea
          className="mt-2 min-h-36"
          placeholder="Describe how the output should transform or reuse the uploaded reference..."
          {...register("prompt", { required: true })}
          disabled={disabled}
        />
      </div>

      <div>
        <label className="text-sm font-medium text-slate-900">Reference image</label>
        <Input
          className="mt-2"
          type="file"
          accept="image/png,image/jpeg,image/webp"
          disabled={disabled}
          onChange={(event) => {
            setReferenceImage(event.target.files?.[0] ?? null);
          }}
        />
        <p className="mt-2 text-xs text-slate-500">Upload exactly one image to guide the result.</p>
      </div>

      <div className="grid gap-5 md:grid-cols-2">
        <div>
          <label className="text-sm font-medium text-slate-900">Quality</label>
          <Select className="mt-2" options={QUALITY_OPTIONS} {...register("quality")} disabled={disabled} />
        </div>
        <div>
          <label className="text-sm font-medium text-slate-900">Format</label>
          <Select className="mt-2" options={FORMAT_OPTIONS} {...register("format")} disabled={disabled} />
        </div>
      </div>

      <div className="flex justify-end">
        <Button type="submit" disabled={disabled || !referenceImage}>
          Generate
        </Button>
      </div>
    </form>
  );
}

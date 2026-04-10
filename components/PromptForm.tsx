"use client";

import { useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import {
  FORMAT_OPTIONS,
  QUALITY_OPTIONS,
  type ImageFormat,
  type ImageQuality
} from "@/utils/promptBuilder";

type PromptFormValues = {
  prompt: string;
  quality: ImageQuality;
  format: ImageFormat;
};

type PromptFormProps = {
  disabled?: boolean;
  onSubmit: (payload: {
    prompt: string;
    quality: ImageQuality;
    format: ImageFormat;
  }) => Promise<void> | void;
};

export function PromptForm({ disabled, onSubmit }: PromptFormProps) {
  const { register, handleSubmit } = useForm<PromptFormValues>({
    defaultValues: {
      prompt: "",
      quality: "medium",
      format: "jpg"
    }
  });

  return (
    <form
      className="space-y-5"
      onSubmit={handleSubmit(async (values) => {
        await onSubmit(values);
      })}
    >
      <div>
        <label className="text-sm font-medium text-slate-900">Prompt</label>
        <Textarea
          className="mt-2 min-h-36"
          placeholder="Describe the subject, composition, lighting, style, and mood..."
          {...register("prompt", { required: true })}
          disabled={disabled}
        />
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
        <Button type="submit" disabled={disabled}>
          Generate
        </Button>
      </div>
    </form>
  );
}

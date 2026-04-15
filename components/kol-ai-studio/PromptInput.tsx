"use client";

import { useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import type { ManualStudioPromptValues } from "@/utils/kol-ai-studio";
import {
  DEFAULT_MANUAL_STUDIO_VALUES,
  IMAGE_COUNT_OPTIONS,
  IMAGE_SIZE_OPTIONS,
  QUALITY_OPTIONS
} from "@/utils/kol-ai-studio";

type PromptInputProps = {
  disabled?: boolean;
  onSubmit: (values: ManualStudioPromptValues) => Promise<void> | void;
};

export function PromptInput({ disabled, onSubmit }: PromptInputProps) {
  const { register, handleSubmit } = useForm<ManualStudioPromptValues>({
    defaultValues: DEFAULT_MANUAL_STUDIO_VALUES
  });

  return (
    <form className="space-y-6" onSubmit={handleSubmit(async (values) => onSubmit(values))}>
      <div>
        <Label>Manual prompt</Label>
        <Textarea
          className="mt-2 min-h-40"
          placeholder="a 25-year-old Japanese female, 165cm, slim body, full body shot, black hair, fair skin, elegant mood, fashion style"
          {...register("prompt", { required: true })}
          disabled={disabled}
        />
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Field label="Number of images">
          <Select options={IMAGE_COUNT_OPTIONS} {...register("numberOfImages")} disabled={disabled} />
        </Field>
        <Field label="Image size">
          <Select options={IMAGE_SIZE_OPTIONS} {...register("imageSize")} disabled={disabled} />
        </Field>
        <Field label="Quality">
          <Select options={QUALITY_OPTIONS} {...register("quality")} disabled={disabled} />
        </Field>
      </div>

      <div className="flex justify-end">
        <Button type="submit" disabled={disabled}>
          Generate Images
        </Button>
      </div>
    </form>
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

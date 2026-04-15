"use client";

import { useMemo } from "react";
import { useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import type { StudioBuilderValues } from "@/utils/kol-ai-studio";
import {
  AGE_OPTIONS,
  COUNTRY_OPTIONS,
  DEFAULT_STUDIO_BUILDER_VALUES,
  GENDER_OPTIONS,
  IMAGE_COUNT_OPTIONS,
  QUALITY_OPTIONS,
  HAIR_COLOR_OPTIONS,
  IMAGE_SIZE_OPTIONS,
  SKIN_TONE_OPTIONS,
  buildStudioPrompt
} from "@/utils/kol-ai-studio";

type BuilderFormProps = {
  disabled?: boolean;
  onSubmit: (values: StudioBuilderValues) => Promise<void> | void;
};

export function BuilderForm({ disabled, onSubmit }: BuilderFormProps) {
  const { register, handleSubmit, watch } = useForm<StudioBuilderValues>({
    defaultValues: DEFAULT_STUDIO_BUILDER_VALUES
  });

  const values = watch();
  const promptPreview = useMemo(() => buildStudioPrompt(values), [values]);

  return (
    <form className="space-y-6" onSubmit={handleSubmit(async (formValues) => onSubmit(formValues))}>
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        <Field label="Country">
          <Select options={COUNTRY_OPTIONS} {...register("country")} disabled={disabled} />
        </Field>
        <Field label="Gender">
          <Select options={GENDER_OPTIONS} {...register("gender")} disabled={disabled} />
        </Field>
        <Field label="Age">
          <Select options={AGE_OPTIONS} {...register("age")} disabled={disabled} />
        </Field>
        <Field label="Height">
          <Input {...register("height")} disabled={disabled} placeholder="165 cm" />
        </Field>
        <Field label="Weight">
          <Input {...register("weight")} disabled={disabled} placeholder="52 kg" />
        </Field>
        <Field label="Hair color">
          <Select options={HAIR_COLOR_OPTIONS} {...register("hairColor")} disabled={disabled} />
        </Field>
        <Field label="Skin color">
          <Select options={SKIN_TONE_OPTIONS} {...register("skinColor")} disabled={disabled} />
        </Field>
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

      <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
        <p className="text-sm font-semibold text-slate-900">Structured prompt preview</p>
        <p className="mt-2 text-xs text-slate-500">
          Base-image defaults are fixed: full body shot, neutral pose, white studio background, simple jeans + plain t-shirt, soft even lighting.
        </p>
        <p className="mt-2 text-sm leading-6 text-slate-600">
          {promptPreview || "Select inputs to build the prompt."}
        </p>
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

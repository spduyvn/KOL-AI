"use client";

import { useMemo } from "react";
import { useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import {
  CAMERA_ANGLE_OPTIONS,
  CHARACTER_BUILDER_DEFAULTS,
  FORMAT_OPTIONS,
  FRAMING_OPTIONS,
  NATIONALITY_OPTIONS,
  QUALITY_OPTIONS,
  type BuilderFormValues,
  type ImageFormat,
  type ImageQuality
} from "@/utils/promptBuilder";

type BuilderFormProps = {
  disabled?: boolean;
  onSubmit: (payload: {
    prompt: string;
    quality: ImageQuality;
    format: ImageFormat;
    promptPreview: string;
  }) => Promise<void> | void;
  buildPrompt: (data: BuilderFormValues) => string;
};

export function BuilderForm({ disabled, onSubmit, buildPrompt }: BuilderFormProps) {
  const { register, handleSubmit, watch } = useForm<BuilderFormValues>({
    defaultValues: CHARACTER_BUILDER_DEFAULTS
  });

  const values = watch();
  const promptPreview = useMemo(() => buildPrompt(values), [buildPrompt, values]);

  return (
    <form
      className="space-y-6"
      onSubmit={handleSubmit(async (formValues) => {
        const prompt = buildPrompt(formValues);
        await onSubmit({
          prompt,
          quality: formValues.quality,
          format: formValues.format,
          promptPreview: prompt
        });
      })}
    >
      <div className="grid gap-5 md:grid-cols-2">
        <Field label="Nationality">
          <Select options={NATIONALITY_OPTIONS} {...register("nationality")} disabled={disabled} />
        </Field>
        <Field label="Gender">
          <Select
            options={[
              { label: "Male", value: "male" },
              { label: "Female", value: "female" }
            ]}
            {...register("gender")}
            disabled={disabled}
          />
        </Field>
        <Field label="Framing / Camera Angle">
          <Select options={FRAMING_OPTIONS} {...register("framing")} disabled={disabled} />
        </Field>
        <Field label="Camera angle">
          <Select options={CAMERA_ANGLE_OPTIONS} {...register("cameraAngle")} disabled={disabled} />
        </Field>
        <Field label="Hair style">
          <Input {...register("hairStyle")} disabled={disabled} placeholder="short, long, curly..." />
        </Field>
        <Field label="Hair color">
          <Input {...register("hairColor")} disabled={disabled} placeholder="black, brown, blonde..." />
        </Field>
        <Field label="Skin color">
          <Input {...register("skinColor")} disabled={disabled} placeholder="light, tan, brown..." />
        </Field>
        <Field label="Face shape">
          <Input {...register("faceShape")} disabled={disabled} placeholder="optional" />
        </Field>
        <Field label="Eye color">
          <Input {...register("eyeColor")} disabled={disabled} placeholder="brown, blue, hazel..." />
        </Field>
        <Field label="Eye shape">
          <Input {...register("eyeShape")} disabled={disabled} placeholder="round, almond..." />
        </Field>
        <Field label="Nose type">
          <Input {...register("noseType")} disabled={disabled} placeholder="small, high, sharp..." />
        </Field>
        <Field label="Mouth type">
          <Input {...register("mouthType")} disabled={disabled} placeholder="thin, full, smile..." />
        </Field>
        <Field label="Age range">
          <Input {...register("ageRange")} disabled={disabled} placeholder="optional" />
        </Field>
        <Field label="Expression">
          <Input {...register("expression")} disabled={disabled} placeholder="smiling, calm, confident..." />
        </Field>
        <Field label="Quality">
          <Select options={QUALITY_OPTIONS} {...register("quality")} disabled={disabled} />
        </Field>
        <Field label="Format">
          <Select options={FORMAT_OPTIONS} {...register("format")} disabled={disabled} />
        </Field>
      </div>

      <Field label="Prompt preview">
        <Textarea value={promptPreview} readOnly className="min-h-32 bg-slate-50" />
      </Field>

      <div className="flex justify-end">
        <Button type="submit" disabled={disabled}>
          Generate
        </Button>
      </div>
    </form>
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

"use client";

import Image from "next/image";
import { useState, useTransition } from "react";
import { useForm } from "react-hook-form";
import { KOLCategory, KOLStatus } from "@prisma/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/hooks/use-toast";
import { parseCommaSeparatedList } from "@/lib/utils";
import type { KOLFormValues } from "@/types";

const categoryOptions = [
  { label: "Tin tức", value: KOLCategory.news },
  { label: "Kinh tế", value: KOLCategory.economy },
  { label: "Spa", value: KOLCategory.spa },
  { label: "Marketing", value: KOLCategory.marketing },
  { label: "Khác", value: KOLCategory.other }
];

const statusOptions = [
  { label: "Nháp", value: KOLStatus.draft },
  { label: "Đang hoạt động", value: KOLStatus.active },
  { label: "Tạm dừng", value: KOLStatus.paused },
  { label: "Chờ duyệt", value: KOLStatus.under_review },
  { label: "Lưu trữ", value: KOLStatus.archived }
];

const genderOptions = [
  { label: "Nữ", value: "female" },
  { label: "Nam", value: "male" },
  { label: "Khác", value: "other" }
];

const expertiseOptions = [
  { label: "Cơ bản", value: "beginner" },
  { label: "Trung cấp", value: "intermediate" },
  { label: "Chuyên gia", value: "expert" }
];

function parseKnowledgeSources(input: string) {
  return input
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const [name, sourceType = "note", reference = "", tags = "", trustLevel = "medium", isActive = "true"] = line.split("|");

      return {
        name: name.trim(),
        sourceType: sourceType.trim(),
        reference: reference.trim(),
        tags: tags
          .split(",")
          .map((tag) => tag.trim())
          .filter(Boolean),
        trustLevel: trustLevel.trim(),
        isActive: isActive.trim().toLowerCase() !== "false"
      };
    });
}

function parseSocialAccounts(input: string) {
  return input
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const [platform = "other", handle = "", username = "", password = "", profileUrl = "", notes = "", isActive = "true"] = line.split("|");

      return {
        platform: platform.trim(),
        handle: handle.trim() || null,
        username: username.trim() || null,
        password: password.trim() || null,
        profileUrl: profileUrl.trim() || null,
        notes: notes.trim() || null,
        isActive: isActive.trim().toLowerCase() !== "false"
      };
    });
}

export function KOLForm({
  mode,
  kolId,
  defaultValues
}: {
  mode: "create" | "edit";
  kolId?: string;
  defaultValues: KOLFormValues;
}) {
  const [isPending, startTransition] = useTransition();
  const [isUploading, setIsUploading] = useState(false);
  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors }
  } = useForm<KOLFormValues>({ defaultValues });
  const avatarUrl = watch("avatarUrl");
  const baseImageUrl = watch("baseImageUrl");

  const uploadImage = async ({
    file,
    field,
    successTitle,
    successDescription
  }: {
    file?: File;
    field: "avatarUrl" | "baseImageUrl";
    successTitle: string;
    successDescription: string;
  }) => {
    if (!file) return;

    setIsUploading(true);
    const formData = new FormData();
    formData.append("file", file);

    try {
      const response = await fetch("/api/uploads", {
        method: "POST",
        body: formData
      });
      const result = await response.json();

      if (!response.ok) {
        toast({
          title: "Tải ảnh thất bại",
          description: result.message ?? "Không thể tải ảnh lên.",
          variant: "destructive"
        });
        return;
      }

      setValue(field, result.url, {
        shouldValidate: true,
        shouldDirty: true
      });
      toast({
        title: successTitle,
        description: successDescription
      });
    } catch {
      toast({
        title: "Tải ảnh thất bại",
        description: "Không thể tải ảnh lên.",
        variant: "destructive"
      });
    } finally {
      setIsUploading(false);
    }
  };

  const onSubmit = handleSubmit((values) => {
    const profile = {
      id: values.slug,
      persona: {
        name: {
          vi: values.personaNameVi,
          ja: values.personaNameJa
        },
        age: Number(values.personaAge),
        gender: values.personaGender,
        nationality: values.personaNationality,
        location: values.personaLocation,
        languages: parseCommaSeparatedList(values.personaLanguages)
      },
      archetype: {
        category: values.category,
        role: values.archetypeRole,
        expertise_level: values.archetypeExpertiseLevel,
        topics: parseCommaSeparatedList(values.archetypeTopics)
      },
      personality: {
        traits: parseCommaSeparatedList(values.personalityTraits),
        tone: {
          vi: values.personalityToneVi,
          ja: values.personalityToneJa
        },
        style: parseCommaSeparatedList(values.personalityStyle),
        values: parseCommaSeparatedList(values.personalityValues)
      },
      appearance: {
        description: values.appearanceDescription,
        style_keywords: parseCommaSeparatedList(values.appearanceStyleKeywords),
        signature: parseCommaSeparatedList(values.appearanceSignature)
      },
      content_strategy: {
        platforms: parseCommaSeparatedList(values.contentStrategyPlatforms),
        formats: parseCommaSeparatedList(values.contentStrategyFormats),
        pillars: parseCommaSeparatedList(values.contentStrategyPillars),
        posting_frequency: values.contentStrategyPostingFrequency
      },
      language_behavior: {
        vi: {
          style: values.languageBehaviorViStyle,
          common_phrases: parseCommaSeparatedList(values.languageBehaviorViPhrases)
        },
        ja: {
          style: values.languageBehaviorJaStyle,
          common_phrases: parseCommaSeparatedList(values.languageBehaviorJaPhrases)
        }
      },
      audience: {
        target_age: values.audienceTargetAge,
        interests: parseCommaSeparatedList(values.audienceInterests),
        pain_points: parseCommaSeparatedList(values.audiencePainPoints)
      },
      branding: {
        slogan: {
          vi: values.brandingSloganVi,
          ja: values.brandingSloganJa
        },
        hashtags: parseCommaSeparatedList(values.brandingHashtags)
      },
      monetization: {
        methods: parseCommaSeparatedList(values.monetizationMethods),
        categories: parseCommaSeparatedList(values.monetizationCategories)
      },
      ai_behavior: {
        content_rules: parseCommaSeparatedList(values.aiBehaviorContentRules),
        do_not: parseCommaSeparatedList(values.aiBehaviorDoNot),
        response_style: values.aiBehaviorResponseStyle
      }
    };

    const payload = {
      slug: values.slug,
      avatarUrl: values.avatarUrl,
      baseImageUrl: values.baseImageUrl,
      videoBasePrompt: values.videoBasePrompt,
      videoBaseNegativePrompt: values.videoBaseNegativePrompt,
      category: values.category,
      notes: values.notes,
      status: values.status,
      profile,
      languageProfiles: [
        { language: "vi", styleNotes: values.languageBehaviorViStyle },
        { language: "ja", styleNotes: values.languageBehaviorJaStyle }
      ],
      knowledgeSources: parseKnowledgeSources(values.knowledgeSourcesInput),
      socialAccounts: parseSocialAccounts(values.socialAccountsInput)
    };

    startTransition(() => {
      void (async () => {
        const response = await fetch(
          mode === "create" ? "/api/kols" : `/api/kols/${kolId}`,
          {
            method: mode === "create" ? "POST" : "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload)
          }
        );

        if (!response.ok) {
          toast({
            title: "Lưu thất bại",
            description: "Vui lòng kiểm tra lại dữ liệu biểu mẫu.",
            variant: "destructive"
          });
          return;
        }

        toast({
          title: mode === "create" ? "Tạo KOL thành công" : "Cập nhật KOL thành công",
          description: "Dữ liệu đã được lưu."
        });
        window.location.href = "/kols";
      })();
    });
  });

  return (
    <form onSubmit={onSubmit} className="space-y-6">
      <input
        type="hidden"
        {...register("avatarUrl", {
          required: "Ảnh đại diện là bắt buộc"
        })}
      />
      <input
        type="hidden"
        {...register("baseImageUrl", {
          required: "Base image là bắt buộc"
        })}
      />

      <Card>
        <CardHeader>
          <CardTitle>Persona</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-5 md:grid-cols-2">
          <Field label="Tên tiếng Việt">
            <Input {...register("personaNameVi", { required: true })} />
          </Field>
          <Field label="Tên tiếng Nhật">
            <Input {...register("personaNameJa", { required: true })} />
          </Field>
          <Field label="Slug">
            <Input {...register("slug", { required: true })} />
          </Field>
          <Field label="Danh mục">
            <Select options={categoryOptions} {...register("category")} />
          </Field>
          <Field label="Tuổi">
            <Input
              type="number"
              {...register("personaAge", {
                valueAsNumber: true,
                required: true
              })}
            />
          </Field>
          <Field label="Giới tính">
            <Select options={genderOptions} {...register("personaGender")} />
          </Field>
          <Field label="Quốc tịch">
            <Input {...register("personaNationality", { required: true })} />
          </Field>
          <Field label="Khu vực">
            <Input {...register("personaLocation", { required: true })} />
          </Field>
          <Field
            label="Ngôn ngữ hỗ trợ"
            helper="Nhập các mã ngôn ngữ, cách nhau bằng dấu phẩy. Ví dụ: vi, ja"
            className="md:col-span-2"
          >
            <Input {...register("personaLanguages", { required: true })} />
          </Field>
          <div className="md:col-span-2">
            <Label>Avatar</Label>
            <div className="mt-3 flex flex-col gap-4 rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-4 md:flex-row md:items-center">
              <div className="relative h-24 w-24 overflow-hidden rounded-2xl border border-slate-200 bg-white">
                {avatarUrl ? (
                  <Image
                    src={avatarUrl}
                    alt="Avatar"
                    fill
                    className="object-cover"
                    unoptimized
                  />
                ) : (
                  <div className="flex h-full items-center justify-center text-xs text-slate-400">
                    Chưa có ảnh
                  </div>
                )}
              </div>
              <div className="space-y-2">
                <Input
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/gif"
                  onChange={(event) =>
                    void uploadImage({
                      file: event.target.files?.[0],
                      field: "avatarUrl",
                      successTitle: "Tải ảnh thành công",
                      successDescription: "Avatar đã được cập nhật."
                    })
                  }
                  disabled={isUploading}
                />
                <p className="text-xs text-slate-500">
                  Hỗ trợ JPG, PNG, WEBP, GIF. Dung lượng tối đa 5MB.
                </p>
                {isUploading ? (
                  <p className="text-xs text-teal-700">Đang tải ảnh lên...</p>
                ) : null}
                {errors.avatarUrl ? (
                  <p className="text-xs text-rose-600">{errors.avatarUrl.message}</p>
                ) : null}
              </div>
            </div>
          </div>
          <div className="md:col-span-2">
            <Label>Base image identity</Label>
            <div className="mt-3 flex flex-col gap-4 rounded-2xl border border-dashed border-teal-200 bg-teal-50/40 p-4 md:flex-row md:items-center">
              <div className="relative h-28 w-24 overflow-hidden rounded-2xl border border-teal-100 bg-white">
                {baseImageUrl ? (
                  <Image
                    src={baseImageUrl}
                    alt="Base identity"
                    fill
                    className="object-cover"
                    unoptimized
                  />
                ) : (
                  <div className="flex h-full items-center justify-center px-2 text-center text-xs text-slate-400">
                    Chưa có base image
                  </div>
                )}
              </div>
              <div className="flex-1 space-y-2">
                <Input
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/gif"
                  onChange={(event) =>
                    void uploadImage({
                      file: event.target.files?.[0],
                      field: "baseImageUrl",
                      successTitle: "Base image đã sẵn sàng",
                      successDescription: "Ảnh gốc nhận diện đã được cập nhật."
                    })
                  }
                  disabled={isUploading}
                />
                <div className="flex flex-wrap gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() =>
                      setValue("baseImageUrl", avatarUrl, {
                        shouldValidate: true,
                        shouldDirty: true
                      })
                    }
                    disabled={!avatarUrl || isUploading}
                  >
                    Dùng avatar làm base image
                  </Button>
                </div>
                <p className="text-xs text-slate-500">
                  Ảnh này là mốc nhận diện cố định để giữ khuôn mặt, tỷ lệ cơ thể và kiểu tóc ổn định khi generate.
                </p>
                {errors.baseImageUrl ? (
                  <p className="text-xs text-rose-600">{errors.baseImageUrl.message}</p>
                ) : null}
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Archetype và Personality</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-5 md:grid-cols-2">
          <Field label="Vai trò">
            <Input {...register("archetypeRole", { required: true })} />
          </Field>
          <Field label="Mức chuyên môn">
            <Select options={expertiseOptions} {...register("archetypeExpertiseLevel")} />
          </Field>
          <Field
            label="Chủ đề chính"
            helper="Cách nhau bằng dấu phẩy"
            className="md:col-span-2"
          >
            <Textarea {...register("archetypeTopics", { required: true })} />
          </Field>
          <Field label="Tính cách" helper="Cách nhau bằng dấu phẩy">
            <Textarea {...register("personalityTraits", { required: true })} />
          </Field>
          <Field label="Phong cách thể hiện" helper="Cách nhau bằng dấu phẩy">
            <Textarea {...register("personalityStyle", { required: true })} />
          </Field>
          <Field label="Tone tiếng Việt">
            <Textarea {...register("personalityToneVi", { required: true })} />
          </Field>
          <Field label="Tone tiếng Nhật">
            <Textarea {...register("personalityToneJa", { required: true })} />
          </Field>
          <Field
            label="Giá trị cốt lõi"
            helper="Cách nhau bằng dấu phẩy"
            className="md:col-span-2"
          >
            <Textarea {...register("personalityValues", { required: true })} />
          </Field>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Appearance và Content Strategy</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-5 md:grid-cols-2">
          <Field label="Mô tả ngoại hình" className="md:col-span-2">
            <Textarea {...register("appearanceDescription", { required: true })} />
          </Field>
          <Field label="Từ khóa phong cách" helper="Cách nhau bằng dấu phẩy">
            <Textarea {...register("appearanceStyleKeywords", { required: true })} />
          </Field>
          <Field label="Dấu hiệu nhận diện" helper="Cách nhau bằng dấu phẩy">
            <Textarea {...register("appearanceSignature", { required: true })} />
          </Field>
          <Field label="Nền tảng hoạt động" helper="Cách nhau bằng dấu phẩy">
            <Textarea {...register("contentStrategyPlatforms", { required: true })} />
          </Field>
          <Field label="Định dạng nội dung" helper="Cách nhau bằng dấu phẩy">
            <Textarea {...register("contentStrategyFormats", { required: true })} />
          </Field>
          <Field
            label="Content pillars"
            helper="Cách nhau bằng dấu phẩy"
            className="md:col-span-2"
          >
            <Textarea {...register("contentStrategyPillars", { required: true })} />
          </Field>
          <Field label="Tần suất đăng" className="md:col-span-2">
            <Input {...register("contentStrategyPostingFrequency", { required: true })} />
          </Field>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Language Behavior và Audience</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-5 md:grid-cols-2">
          <Field label="Phong cách tiếng Việt">
            <Textarea {...register("languageBehaviorViStyle", { required: true })} />
          </Field>
          <Field label="Phong cách tiếng Nhật">
            <Textarea {...register("languageBehaviorJaStyle", { required: true })} />
          </Field>
          <Field label="Câu quen dùng tiếng Việt" helper="Cách nhau bằng dấu phẩy">
            <Textarea {...register("languageBehaviorViPhrases", { required: true })} />
          </Field>
          <Field label="Câu quen dùng tiếng Nhật" helper="Cách nhau bằng dấu phẩy">
            <Textarea {...register("languageBehaviorJaPhrases", { required: true })} />
          </Field>
          <Field label="Độ tuổi mục tiêu">
            <Input {...register("audienceTargetAge", { required: true })} />
          </Field>
          <Field label="Sở thích" helper="Cách nhau bằng dấu phẩy">
            <Textarea {...register("audienceInterests", { required: true })} />
          </Field>
          <Field
            label="Pain points"
            helper="Cách nhau bằng dấu phẩy"
            className="md:col-span-2"
          >
            <Textarea {...register("audiencePainPoints", { required: true })} />
          </Field>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Branding, Monetization và AI Behavior</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-5 md:grid-cols-2">
          <Field label="Slogan tiếng Việt">
            <Input {...register("brandingSloganVi", { required: true })} />
          </Field>
          <Field label="Slogan tiếng Nhật">
            <Input {...register("brandingSloganJa", { required: true })} />
          </Field>
          <Field label="Hashtags" helper="Cách nhau bằng dấu phẩy" className="md:col-span-2">
            <Textarea {...register("brandingHashtags", { required: true })} />
          </Field>
          <Field label="Hình thức kiếm tiền" helper="Cách nhau bằng dấu phẩy">
            <Textarea {...register("monetizationMethods", { required: true })} />
          </Field>
          <Field label="Ngành hàng phù hợp" helper="Cách nhau bằng dấu phẩy">
            <Textarea {...register("monetizationCategories", { required: true })} />
          </Field>
          <Field label="Quy tắc tạo nội dung" helper="Cách nhau bằng dấu phẩy">
            <Textarea {...register("aiBehaviorContentRules", { required: true })} />
          </Field>
          <Field label="Những điều không được làm" helper="Cách nhau bằng dấu phẩy">
            <Textarea {...register("aiBehaviorDoNot", { required: true })} />
          </Field>
          <Field label="Phong cách phản hồi" className="md:col-span-2">
            <Textarea {...register("aiBehaviorResponseStyle", { required: true })} />
          </Field>
          <Field label="Video base prompt" helper="Prompt mac dinh cho image-to-video cua KOL nay.">
            <Textarea className="min-h-40" {...register("videoBasePrompt")} />
          </Field>
          <Field label="Video base negative prompt" className="md:col-span-2" helper="Negative prompt mac dinh cho image-to-video cua KOL nay.">
            <Textarea className="min-h-32" {...register("videoBaseNegativePrompt")} />
          </Field>
          <Field label="Trạng thái">
            <Select options={statusOptions} {...register("status")} />
          </Field>
          <Field label="Ghi chú">
            <Textarea {...register("notes")} />
          </Field>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Tài khoản mạng xã hội</CardTitle>
        </CardHeader>
        <CardContent>
          <Field
            label="Mỗi tài khoản một dòng"
            helper="Định dạng: platform|handle|username|password|profileUrl|notes|active. Có thể bỏ trống username, password, profileUrl hoặc notes."
          >
            <Textarea className="min-h-36" {...register("socialAccountsInput")} />
          </Field>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Nguồn tri thức</CardTitle>
        </CardHeader>
        <CardContent>
          <Field
            label="Mỗi nguồn một dòng"
            helper="Định dạng: tên|loại|tham chiếu|tag1,tag2|độ tin cậy|active"
          >
            <Textarea
              className="min-h-40"
              {...register("knowledgeSourcesInput", { required: true })}
            />
          </Field>
        </CardContent>
      </Card>

      <div className="flex justify-end gap-3">
        <Button type="button" variant="outline" onClick={() => window.history.back()}>
          Hủy
        </Button>
        <Button type="submit" disabled={isPending || isUploading}>
          {mode === "create" ? "Tạo KOL" : "Lưu thay đổi"}
        </Button>
      </div>
    </form>
  );
}

function Field({
  label,
  children,
  error,
  helper,
  className
}: {
  label: string;
  children: React.ReactNode;
  error?: string;
  helper?: string;
  className?: string;
}) {
  return (
    <div className={className}>
      <Label>{label}</Label>
      <div className="mt-2">{children}</div>
      {helper ? <p className="mt-2 text-xs text-slate-400">{helper}</p> : null}
      {error ? <p className="mt-2 text-xs text-rose-600">{error}</p> : null}
    </div>
  );
}

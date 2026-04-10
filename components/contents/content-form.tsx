"use client";

import { useTransition } from "react";
import { useForm } from "react-hook-form";
import { ContentPlatform, ContentStatus, ContentType, LanguageCode } from "@prisma/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/hooks/use-toast";
import type { ContentFormValues } from "@/types";

const typeOptions = [
  { label: "Bài post", value: ContentType.post },
  { label: "Caption", value: ContentType.caption },
  { label: "Script", value: ContentType.script },
  { label: "Ý tưởng", value: ContentType.idea },
  { label: "Phản hồi", value: ContentType.reply }
];

const languageOptions = [
  { label: "Tiếng Việt", value: LanguageCode.vi },
  { label: "Tiếng Nhật", value: LanguageCode.ja }
];

const platformOptions = [
  { label: "Facebook", value: ContentPlatform.facebook },
  { label: "TikTok", value: ContentPlatform.tiktok },
  { label: "Instagram", value: ContentPlatform.instagram },
  { label: "X", value: ContentPlatform.x },
  { label: "Khác", value: ContentPlatform.other }
];

const statusOptions = [
  { label: "Nháp", value: ContentStatus.draft },
  { label: "Chờ duyệt", value: ContentStatus.pending_review },
  { label: "Đã duyệt", value: ContentStatus.approved },
  { label: "Từ chối", value: ContentStatus.rejected },
  { label: "Đã xuất bản", value: ContentStatus.published }
];

export function ContentForm({
  kolOptions
}: {
  kolOptions: Array<{ id: string; name: string }>;
}) {
  const [isPending, startTransition] = useTransition();
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors }
  } = useForm<ContentFormValues>({
    defaultValues: {
      kolId: kolOptions[0]?.id ?? "",
      title: "",
      contentType: ContentType.post,
      language: LanguageCode.vi,
      platform: ContentPlatform.facebook,
      generatedText: "",
      status: ContentStatus.draft,
      qualityScore: 80,
      riskFlag: false
    }
  });

  return (
    <Card>
      <CardHeader>
        <CardTitle>Tạo nội dung mới</CardTitle>
      </CardHeader>
      <CardContent>
        <form
          className="grid gap-5 md:grid-cols-2"
          onSubmit={handleSubmit((values) => {
            startTransition(() => {
              void (async () => {
                const response = await fetch("/api/contents", {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({
                    ...values,
                    qualityScore: Number(values.qualityScore),
                    riskFlag: Boolean(values.riskFlag)
                  })
                });

                if (!response.ok) {
                  toast({
                    title: "Tạo nội dung thất bại",
                    description: "Vui lòng kiểm tra lại dữ liệu.",
                    variant: "destructive"
                  });
                  return;
                }

                toast({ title: "Tạo nội dung thành công", description: "Nội dung mới đã vào quy trình xử lý." });
                reset();
                window.location.reload();
              })();
            });
          })}
        >
          <div>
            <Label>AI KOL</Label>
            <div className="mt-2">
              <Select options={kolOptions.map((item) => ({ label: item.name, value: item.id }))} {...register("kolId")} />
            </div>
          </div>
          <div>
            <Label>Tiêu đề</Label>
            <div className="mt-2">
              <Input {...register("title", { required: "Tiêu đề là bắt buộc" })} />
            </div>
            {errors.title ? <p className="mt-2 text-xs text-rose-600">{errors.title.message}</p> : null}
          </div>
          <div>
            <Label>Loại nội dung</Label>
            <div className="mt-2">
              <Select options={typeOptions} {...register("contentType")} />
            </div>
          </div>
          <div>
            <Label>Ngôn ngữ</Label>
            <div className="mt-2">
              <Select options={languageOptions} {...register("language")} />
            </div>
          </div>
          <div>
            <Label>Nền tảng</Label>
            <div className="mt-2">
              <Select options={platformOptions} {...register("platform")} />
            </div>
          </div>
          <div>
            <Label>Trạng thái</Label>
            <div className="mt-2">
              <Select options={statusOptions} {...register("status")} />
            </div>
          </div>
          <div>
            <Label>Điểm chất lượng</Label>
            <div className="mt-2">
              <Input type="number" min="0" max="100" {...register("qualityScore", { valueAsNumber: true })} />
            </div>
          </div>
          <div className="flex items-end gap-3">
            <input type="checkbox" className="h-4 w-4 rounded border-slate-300" {...register("riskFlag")} />
            <Label>Đánh dấu rủi ro</Label>
          </div>
          <div className="md:col-span-2">
            <Label>Nội dung đã tạo</Label>
            <div className="mt-2">
              <Textarea {...register("generatedText", { required: "Nội dung là bắt buộc" })} />
            </div>
            {errors.generatedText ? <p className="mt-2 text-xs text-rose-600">{errors.generatedText.message}</p> : null}
          </div>
          <div className="md:col-span-2 flex justify-end">
            <Button disabled={isPending}>Tạo nội dung</Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
"use client";

import { useTransition } from "react";
import { useForm } from "react-hook-form";
import { ContentStatus } from "@prisma/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/hooks/use-toast";

const statusOptions = [
  { label: "Chờ duyệt", value: ContentStatus.pending_review },
  { label: "Đã duyệt", value: ContentStatus.approved },
  { label: "Từ chối", value: ContentStatus.rejected },
  { label: "Đã xuất bản", value: ContentStatus.published }
];

type ReviewFormValues = {
  generatedContentId: string;
  reviewerName: string;
  reviewNote: string;
  status: ContentStatus;
};

export function ReviewForm({ defaultContentId }: { defaultContentId: string }) {
  const [isPending, startTransition] = useTransition();
  const {
    register,
    handleSubmit,
    formState: { errors },
    reset
  } = useForm<ReviewFormValues>({
    defaultValues: {
      generatedContentId: defaultContentId,
      reviewerName: "",
      reviewNote: "",
      status: ContentStatus.pending_review
    }
  });

  return (
    <Card>
      <CardHeader>
        <CardTitle>Gửi đánh giá</CardTitle>
      </CardHeader>
      <CardContent>
        <form
          className="grid gap-5 md:grid-cols-2"
          onSubmit={handleSubmit((values) => {
            startTransition(() => {
              void (async () => {
                const response = await fetch("/api/reviews", {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify(values)
                });

                if (!response.ok) {
                  toast({
                    title: "Gửi đánh giá thất bại",
                    description: "Không thể cập nhật quy trình duyệt.",
                    variant: "destructive"
                  });
                  return;
                }

                toast({ title: "Đã gửi đánh giá", description: "Trạng thái nội dung đã được cập nhật." });
                reset();
                window.location.reload();
              })();
            });
          })}
        >
          <div>
            <Label>Tên người duyệt</Label>
            <div className="mt-2">
              <Input {...register("reviewerName", { required: true })} />
            </div>
            {errors.reviewerName ? <p className="mt-2 text-xs text-rose-600">Vui lòng nhập tên người duyệt.</p> : null}
          </div>
          <div>
            <Label>Trạng thái</Label>
            <div className="mt-2">
              <Select options={statusOptions} {...register("status")} />
            </div>
          </div>
          <div className="md:col-span-2">
            <Label>Ghi chú duyệt</Label>
            <div className="mt-2">
              <Textarea {...register("reviewNote", { required: true })} />
            </div>
            {errors.reviewNote ? <p className="mt-2 text-xs text-rose-600">Vui lòng nhập ghi chú duyệt.</p> : null}
          </div>
          <input type="hidden" {...register("generatedContentId")} />
          <div className="md:col-span-2 flex justify-end">
            <Button disabled={isPending}>Gửi duyệt</Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
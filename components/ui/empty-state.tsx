import { Card, CardContent } from "@/components/ui/card";

export function EmptyState({
  title,
  description
}: {
  title: string;
  description: string;
}) {
  return (
    <Card>
      <CardContent className="flex min-h-48 flex-col items-center justify-center gap-3 text-center">
        <div className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">
          Chưa có dữ liệu
        </div>
        <div>
          <p className="text-lg font-semibold text-slate-900">{title}</p>
          <p className="mt-1 max-w-md text-sm text-slate-500">{description}</p>
        </div>
      </CardContent>
    </Card>
  );
}
import { cn } from "@/lib/utils";

const variants: Record<string, string> = {
  default: "bg-slate-100 text-slate-700",
  active: "bg-emerald-50 text-emerald-700",
  draft: "bg-slate-100 text-slate-700",
  paused: "bg-amber-50 text-amber-700",
  under_review: "bg-sky-50 text-sky-700",
  archived: "bg-rose-50 text-rose-700",
  pending_review: "bg-sky-50 text-sky-700",
  approved: "bg-emerald-50 text-emerald-700",
  rejected: "bg-rose-50 text-rose-700",
  published: "bg-violet-50 text-violet-700",
  flagged: "bg-rose-50 text-rose-700"
};

export function Badge({
  children,
  variant = "default",
  className
}: {
  children: React.ReactNode;
  variant?: string;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold capitalize",
        variants[variant] ?? variants.default,
        className
      )}
    >
      {children}
    </span>
  );
}

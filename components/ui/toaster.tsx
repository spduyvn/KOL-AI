"use client";

import { useEffect } from "react";
import { useToastStore } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";

export function Toaster() {
  const { toasts, removeToast } = useToastStore();

  useEffect(() => {
    if (!toasts.length) {
      return;
    }

    const timers = toasts.map((toast) =>
      window.setTimeout(() => {
        removeToast(toast.id);
      }, 3000)
    );

    return () => {
      timers.forEach((timer) => window.clearTimeout(timer));
    };
  }, [toasts, removeToast]);

  return (
    <div className="fixed right-4 top-4 z-50 flex w-full max-w-sm flex-col gap-3">
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className={cn(
            "rounded-2xl border border-white/70 bg-white px-4 py-3 shadow-xl",
            toast.variant === "destructive" && "border-rose-100 bg-rose-50"
          )}
        >
          <p className="text-sm font-semibold text-slate-900">{toast.title}</p>
          {toast.description ? <p className="mt-1 text-sm text-slate-500">{toast.description}</p> : null}
        </div>
      ))}
    </div>
  );
}

import type { Route } from "next";
import Link from "next/link";
import { Clapperboard, Images, LayoutDashboard, Sparkles, UsersRound, Video } from "lucide-react";
import { CONTENT_DISABLED } from "@/lib/features";
import { cn } from "@/lib/utils";

const navItems = [
  { href: "/dashboard", label: "Tong quan", icon: LayoutDashboard },
  { href: "/kols", label: "AI KOL", icon: UsersRound },
  { href: "/images", label: "Hinh anh", icon: Images },
  { href: "/image-to-video", label: "Image to Video", icon: Video },
  { href: "/kol-ai-studio", label: "KOL AI Studio", icon: Sparkles },
  { href: "/motion-control-studio", label: "Motion Control", icon: Clapperboard },
  { href: "/contents", label: "Noi dung", icon: Sparkles }
] as const satisfies ReadonlyArray<{ href: string; label: string; icon: typeof LayoutDashboard }>;

export function Sidebar({ pathname }: { pathname: string }) {
  const visibleNavItems = CONTENT_DISABLED ? navItems.filter((item) => item.href !== "/contents") : navItems;

  return (
    <aside className="hidden h-screen w-72 shrink-0 overflow-y-auto border-r border-white/60 bg-slate-950 px-5 py-6 text-white lg:sticky lg:top-0 lg:block">
      <div className="rounded-3xl bg-white/5 p-5">
        <p className="text-xs font-semibold uppercase tracking-[0.3em] text-teal-300">Quan tri noi bo</p>
        <h2 className="mt-3 text-2xl font-semibold">AI KOL Hub</h2>
        <p className="mt-2 text-sm text-slate-300">
          Quan ly persona, ngon ngu, nguon tri thuc va cac cong cu tao hinh cho AI KOL.
        </p>
      </div>
      <nav className="mt-8 space-y-2">
        {visibleNavItems.map((item) => {
          const isActive = pathname.startsWith(item.href);
          const Icon = item.icon;

          return (
            <Link
              key={item.href}
              href={item.href as Route}
              className={cn(
                "flex items-center gap-3 rounded-2xl px-4 py-3 text-sm font-medium text-slate-300 transition hover:bg-white/8 hover:text-white",
                isActive && "border border-teal-400/30 bg-teal-500/15 text-teal-100 shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]"
              )}
            >
              <Icon className="h-4 w-4" />
              {item.label}
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}

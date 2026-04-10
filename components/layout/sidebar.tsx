import Link from "next/link";
import { LayoutDashboard, Sparkles, UsersRound } from "lucide-react";
import { cn } from "@/lib/utils";

const navItems = [
  { href: "/dashboard", label: "Tổng quan", icon: LayoutDashboard },
  { href: "/kols", label: "AI KOL", icon: UsersRound },
  { href: "/contents", label: "Nội dung", icon: Sparkles }
];

export function Sidebar({ pathname }: { pathname: string }) {
  return (
    <aside className="hidden h-screen w-72 shrink-0 overflow-y-auto border-r border-white/60 bg-slate-950 px-5 py-6 text-white lg:sticky lg:top-0 lg:block">
      <div className="rounded-3xl bg-white/5 p-5">
        <p className="text-xs font-semibold uppercase tracking-[0.3em] text-teal-300">Quản trị nội bộ</p>
        <h2 className="mt-3 text-2xl font-semibold">AI KOL Hub</h2>
        <p className="mt-2 text-sm text-slate-300">
          Quản lý persona, ngôn ngữ, nguồn tri thức và quy trình vận hành nội dung.
        </p>
      </div>
      <nav className="mt-8 space-y-2">
        {navItems.map((item) => {
          const isActive = pathname.startsWith(item.href);
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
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

export function TopHeader() {
  return (
    <header className="sticky top-0 z-20 flex h-20 items-center justify-between border-b border-white/60 bg-[rgba(244,247,251,0.8)] px-6 backdrop-blur">
      <div>
        <p className="text-sm font-semibold text-slate-900">Bảng điều hành</p>
        <p className="text-sm text-slate-500">Quản trị nội bộ cho persona AI và quy trình kiểm duyệt nội dung</p>
      </div>
      <div className="rounded-full border border-white/70 bg-white px-4 py-2 text-sm font-medium text-slate-600 shadow-sm">
        Không gian quản trị
      </div>
    </header>
  );
}
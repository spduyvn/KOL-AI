import { BarMetricChart } from "@/components/dashboard/charts";
import { SummaryCard } from "@/components/dashboard/summary-card";
import { PageHeader } from "@/components/ui/page-header";
import { getDashboardMetrics } from "@/services/dashboard";

export default async function DashboardPage() {
  const metrics = await getDashboardMetrics();

  return (
    <div className="space-y-8">
      <PageHeader
        title="Tổng quan hệ thống"
        description="Theo dõi sức khỏe vận hành của AI KOL, tiến độ nội dung và trạng thái kiểm duyệt."
      />

      <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-5">
        <SummaryCard label="Tổng KOL" value={metrics.totalKOLs} hint="Tất cả persona chưa lưu trữ" />
        <SummaryCard label="KOL hoạt động" value={metrics.activeKOLs} hint="Đang được dùng trong vận hành" />
        <SummaryCard label="Nội dung chờ duyệt" value={metrics.pendingReviewContents} hint="Đang chờ reviewer xử lý" />
        <SummaryCard label="Đã xuất bản" value={metrics.publishedContents} hint="Đã lên kênh" />
        <SummaryCard label="Có cờ rủi ro" value={metrics.flaggedContents} hint="Cần xem xét thêm" />
      </div>

      <div className="grid gap-5 xl:grid-cols-3">
        <BarMetricChart
          title="KOL theo danh mục"
          data={metrics.kolsByCategory.map((item) => ({ label: item.category, total: item.total }))}
        />
        <BarMetricChart
          title="Nội dung theo trạng thái"
          data={metrics.contentsByStatus.map((item) => ({ label: item.status, total: item.total }))}
        />
        <BarMetricChart
          title="Nội dung theo ngôn ngữ"
          data={metrics.contentsByLanguage.map((item) => ({ label: item.language, total: item.total }))}
        />
      </div>
    </div>
  );
}
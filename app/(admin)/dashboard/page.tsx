import { BarMetricChart } from "@/components/dashboard/charts";
import { SummaryCard } from "@/components/dashboard/summary-card";
import { PageHeader } from "@/components/ui/page-header";
import { CONTENT_DISABLED } from "@/lib/features";
import { getDashboardMetrics } from "@/services/dashboard";

export default async function DashboardPage() {
  const metrics = await getDashboardMetrics();

  return (
    <div className="space-y-8">
      <PageHeader
        title="Tong quan he thong"
        description="Theo doi suc khoe van hanh cua AI KOL va trang thai tong quan cua he thong."
      />

      <div className={`grid gap-5 md:grid-cols-2 ${CONTENT_DISABLED ? "xl:grid-cols-2" : "xl:grid-cols-5"}`}>
        <SummaryCard label="Tong KOL" value={metrics.totalKOLs} hint="Tat ca persona dang duoc quan ly" />
        <SummaryCard label="KOL hoat dong" value={metrics.activeKOLs} hint="Dang duoc dung trong van hanh" />
        {!CONTENT_DISABLED ? <SummaryCard label="Noi dung cho duyet" value={metrics.pendingReviewContents} hint="Dang cho reviewer xu ly" /> : null}
        {!CONTENT_DISABLED ? <SummaryCard label="Da xuat ban" value={metrics.publishedContents} hint="Da len kenh" /> : null}
        {!CONTENT_DISABLED ? <SummaryCard label="Co co rui ro" value={metrics.flaggedContents} hint="Can xem xet them" /> : null}
      </div>

      <div className={`grid gap-5 ${CONTENT_DISABLED ? "xl:grid-cols-1" : "xl:grid-cols-3"}`}>
        <BarMetricChart
          title="KOL theo danh muc"
          data={metrics.kolsByCategory.map((item) => ({ label: item.category, total: item.total }))}
        />
        {!CONTENT_DISABLED ? (
          <BarMetricChart
            title="Noi dung theo trang thai"
            data={metrics.contentsByStatus.map((item) => ({ label: item.status, total: item.total }))}
          />
        ) : null}
        {!CONTENT_DISABLED ? (
          <BarMetricChart
            title="Noi dung theo ngon ngu"
            data={metrics.contentsByLanguage.map((item) => ({ label: item.language, total: item.total }))}
          />
        ) : null}
      </div>
    </div>
  );
}

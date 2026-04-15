import { CONTENT_DISABLED } from "@/lib/features";
import { prisma } from "@/lib/prisma";

export async function getDashboardMetrics() {
  if (CONTENT_DISABLED) {
    const [totalKOLs, activeKOLs, kolsByCategory] = await Promise.all([
      prisma.kOL.count({ where: { isArchived: false } }),
      prisma.kOL.count({ where: { isArchived: false, status: "active" } }),
      prisma.kOL.groupBy({
        by: ["category"],
        where: { isArchived: false },
        _count: { category: true }
      })
    ]);

    return {
      totalKOLs,
      activeKOLs,
      pendingReviewContents: 0,
      publishedContents: 0,
      flaggedContents: 0,
      kolsByCategory: kolsByCategory.map((row) => ({
        category: row.category,
        total: row._count.category
      })),
      contentsByStatus: [],
      contentsByLanguage: []
    };
  }

  const [totalKOLs, activeKOLs, pendingReviewContents, publishedContents, flaggedContents] =
    await prisma.$transaction([
      prisma.kOL.count({ where: { isArchived: false } }),
      prisma.kOL.count({ where: { isArchived: false, status: "active" } }),
      prisma.generatedContent.count({ where: { status: "pending_review" } }),
      prisma.generatedContent.count({ where: { status: "published" } }),
      prisma.generatedContent.count({ where: { riskFlag: true } })
    ]);

  const [kolsByCategory, contentsByStatus, contentsByLanguage] = await Promise.all([
    prisma.kOL.groupBy({
      by: ["category"],
      where: { isArchived: false },
      _count: { category: true }
    }),
    prisma.generatedContent.groupBy({
      by: ["status"],
      _count: { status: true }
    }),
    prisma.generatedContent.groupBy({
      by: ["language"],
      _count: { language: true }
    })
  ]);

  return {
    totalKOLs,
    activeKOLs,
    pendingReviewContents,
    publishedContents,
    flaggedContents,
    kolsByCategory: kolsByCategory.map((row) => ({
      category: row.category,
      total: row._count.category
    })),
    contentsByStatus: contentsByStatus.map((row) => ({
      status: row.status,
      total: row._count.status
    })),
    contentsByLanguage: contentsByLanguage.map((row) => ({
      language: row.language,
      total: row._count.language
    }))
  };
}

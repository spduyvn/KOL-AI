"use client";

import Link from "next/link";
import { useMemo, useState, useTransition } from "react";
import {
  createColumnHelper,
  flexRender,
  getCoreRowModel,
  useReactTable
} from "@tanstack/react-table";
import { KOLCategory, KOLStatus, LanguageCode } from "@prisma/client";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow
} from "@/components/ui/table";
import { formatDate } from "@/lib/utils";
import type { KOLListItem } from "@/types";
import { toast } from "@/hooks/use-toast";

const columnHelper = createColumnHelper<KOLListItem>();

const categoryOptions = [
  { label: "Tất cả danh mục", value: "" },
  { label: "Tin tức", value: KOLCategory.news },
  { label: "Kinh tế", value: KOLCategory.economy },
  { label: "Spa", value: KOLCategory.spa },
  { label: "Marketing", value: KOLCategory.marketing },
  { label: "Khác", value: KOLCategory.other }
];

const statusOptions = [
  { label: "Tất cả trạng thái", value: "" },
  { label: "Nháp", value: KOLStatus.draft },
  { label: "Đang hoạt động", value: KOLStatus.active },
  { label: "Tạm dừng", value: KOLStatus.paused },
  { label: "Chờ duyệt", value: KOLStatus.under_review },
  { label: "Lưu trữ", value: KOLStatus.archived }
];

const languageOptions = [
  { label: "Tất cả ngôn ngữ", value: "" },
  { label: "Tiếng Việt", value: LanguageCode.vi },
  { label: "Tiếng Nhật", value: LanguageCode.ja }
];

export function KOLTable({
  data,
  totalPages,
  currentPage,
  initialFilters
}: {
  data: KOLListItem[];
  totalPages: number;
  currentPage: number;
  initialFilters: Record<string, string | undefined>;
}) {
  const [isPending, startTransition] = useTransition();
  const [filters, setFilters] = useState({
    category: initialFilters.category ?? "",
    status: initialFilters.status ?? "",
    language: initialFilters.language ?? "",
    search: initialFilters.search ?? ""
  });

  const columns = useMemo(
    () => [
      columnHelper.accessor("avatarUrl", {
        header: "Avatar",
        cell: ({ row }) => (
          <img
            src={row.original.avatarUrl}
            alt={row.original.name}
            className="h-11 w-11 rounded-2xl border border-slate-100 bg-slate-50 object-cover"
          />
        )
      }),
      columnHelper.accessor("name", {
        header: "Tên",
        cell: ({ row }) => (
          <div>
            <p className="font-semibold text-slate-900">{row.original.name}</p>
            <p className="text-xs text-slate-500">{row.original.slug}</p>
          </div>
        )
      }),
      columnHelper.accessor("category", {
        header: "Danh mục",
        cell: (info) => <Badge>{info.getValue()}</Badge>
      }),
      columnHelper.display({
        id: "languages",
        header: "Ngôn ngữ",
        cell: ({ row }) => (
          <div className="flex flex-wrap gap-2">
            {row.original.languageProfiles.map((profile) => (
              <Badge key={profile.id}>{profile.language}</Badge>
            ))}
          </div>
        )
      }),
      columnHelper.accessor("status", {
        header: "Trạng thái",
        cell: (info) => <Badge variant={info.getValue()}>{info.getValue()}</Badge>
      }),
      columnHelper.display({
        id: "contentCount",
        header: "Số nội dung",
        cell: ({ row }) => row.original._count.generatedContents
      }),
      columnHelper.accessor("updatedAt", {
        header: "Cập nhật lần cuối",
        cell: (info) => formatDate(info.getValue())
      }),
      columnHelper.display({
        id: "actions",
        header: "Thao tác",
        cell: ({ row }) => (
          <div className="flex gap-2">
            <Link href={`/kols/${row.original.id}`}>
              <Button variant="secondary" size="sm">
                Xem
              </Button>
            </Link>
            <Link href={`/kols/${row.original.id}/edit`}>
              <Button variant="outline" size="sm">
                Sửa
              </Button>
            </Link>
            <ArchiveKolButton id={row.original.id} name={row.original.name} />
          </div>
        )
      })
    ],
    []
  );

  const table = useReactTable({
    data,
    columns,
    getCoreRowModel: getCoreRowModel()
  });

  const navigate = (page = 1, nextFilters = filters) => {
    startTransition(() => {
      const params = new URLSearchParams();
      if (nextFilters.category) params.set("category", nextFilters.category);
      if (nextFilters.status) params.set("status", nextFilters.status);
      if (nextFilters.language) params.set("language", nextFilters.language);
      if (nextFilters.search) params.set("search", nextFilters.search);
      params.set("page", page.toString());
      window.location.href = `/kols?${params.toString()}`;
    });
  };

  return (
    <Card>
      <CardContent className="space-y-5 p-6">
        <div className="grid gap-3 md:grid-cols-4">
          <Select
            value={filters.category}
            options={categoryOptions}
            onChange={(event) => setFilters((prev) => ({ ...prev, category: event.target.value }))}
          />
          <Select
            value={filters.status}
            options={statusOptions}
            onChange={(event) => setFilters((prev) => ({ ...prev, status: event.target.value }))}
          />
          <Select
            value={filters.language}
            options={languageOptions}
            onChange={(event) => setFilters((prev) => ({ ...prev, language: event.target.value }))}
          />
          <Input
            placeholder="Tìm theo tên hoặc slug"
            value={filters.search}
            onChange={(event) => setFilters((prev) => ({ ...prev, search: event.target.value }))}
          />
        </div>
        <div className="flex gap-3">
          <Button onClick={() => navigate()} disabled={isPending}>
            Áp dụng bộ lọc
          </Button>
          <Button
            variant="ghost"
            onClick={() => {
              const reset = { category: "", status: "", language: "", search: "" };
              setFilters(reset);
              navigate(1, reset);
            }}
          >
            Đặt lại
          </Button>
        </div>
        <div className="overflow-x-auto rounded-2xl border border-slate-100">
          <Table>
            <TableHeader>
              {table.getHeaderGroups().map((headerGroup) => (
                <TableRow key={headerGroup.id}>
                  {headerGroup.headers.map((header) => (
                    <TableHead key={header.id}>
                      {header.isPlaceholder
                        ? null
                        : flexRender(header.column.columnDef.header, header.getContext())}
                    </TableHead>
                  ))}
                </TableRow>
              ))}
            </TableHeader>
            <TableBody>
              {table.getRowModel().rows.map((row) => (
                <TableRow key={row.id}>
                  {row.getVisibleCells().map((cell) => (
                    <TableCell key={cell.id}>
                      {flexRender(cell.column.columnDef.cell, cell.getContext())}
                    </TableCell>
                  ))}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
        <div className="flex items-center justify-between">
          <p className="text-sm text-slate-500">
            Trang {currentPage} / {Math.max(totalPages, 1)}
          </p>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" disabled={currentPage <= 1} onClick={() => navigate(currentPage - 1)}>
              Trước
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={currentPage >= totalPages}
              onClick={() => navigate(currentPage + 1)}
            >
              Sau
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function ArchiveKolButton({ id, name }: { id: string; name: string }) {
  const [isPending, startTransition] = useTransition();

  return (
    <Button
      variant="ghost"
      size="sm"
      disabled={isPending}
      onClick={() => {
        if (!window.confirm(`Lưu trữ ${name}? Bản ghi vẫn được giữ lại nhưng sẽ ẩn khỏi danh sách hoạt động.`)) {
          return;
        }

        startTransition(() => {
          void (async () => {
            const response = await fetch(`/api/kols/${id}`, { method: "DELETE" });

            if (!response.ok) {
              toast({
                title: "Lưu trữ thất bại",
                description: "Không thể lưu trữ AI KOL này.",
                variant: "destructive"
              });
              return;
            }

            toast({ title: "Đã lưu trữ", description: `${name} đã được chuyển sang trạng thái lưu trữ.` });
            window.location.reload();
          })();
        });
      }}
    >
      Lưu trữ
    </Button>
  );
}
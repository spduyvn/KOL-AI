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
import { CONTENT_DISABLED } from "@/lib/features";
import { formatDate } from "@/lib/utils";
import type { KOLListItem } from "@/types";
import { toast } from "@/hooks/use-toast";

const columnHelper = createColumnHelper<KOLListItem>();

const categoryOptions = [
  { label: "Tat ca danh muc", value: "" },
  { label: "Tin tuc", value: KOLCategory.news },
  { label: "Kinh te", value: KOLCategory.economy },
  { label: "Spa", value: KOLCategory.spa },
  { label: "Marketing", value: KOLCategory.marketing },
  { label: "Khac", value: KOLCategory.other }
];

const statusOptions = [
  { label: "Tat ca trang thai", value: "" },
  { label: "Nhap", value: KOLStatus.draft },
  { label: "Dang hoat dong", value: KOLStatus.active },
  { label: "Tam dung", value: KOLStatus.paused },
  { label: "Cho duyet", value: KOLStatus.under_review },
  { label: "Luu tru", value: KOLStatus.archived }
];

const languageOptions = [
  { label: "Tat ca ngon ngu", value: "" },
  { label: "Tieng Viet", value: LanguageCode.vi },
  { label: "Tieng Nhat", value: LanguageCode.ja }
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

  const columns = useMemo(() => {
    // TanStack column defs become hard to express once a feature-flagged column is conditionally inserted.
    // Keep the write scope narrow here rather than refactoring the whole table typing surface.
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const primaryColumns: any[] = [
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
        header: "Ten",
        cell: ({ row }) => (
          <div>
            <p className="font-semibold text-slate-900">{row.original.name}</p>
            <p className="text-xs text-slate-500">{row.original.slug}</p>
          </div>
        )
      }),
      columnHelper.accessor("category", {
        header: "Danh muc",
        cell: (info) => <Badge>{info.getValue()}</Badge>
      }),
      columnHelper.display({
        id: "languages",
        header: "Ngon ngu",
        cell: ({ row }) => (
          <div className="flex flex-wrap gap-2">
            {row.original.languageProfiles.map((profile) => (
              <Badge key={profile.id}>{profile.language}</Badge>
            ))}
          </div>
        )
      }),
      columnHelper.accessor("status", {
        header: "Trang thai",
        cell: (info) => <Badge variant={info.getValue()}>{info.getValue()}</Badge>
      })
    ];

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const contentColumns: any[] = CONTENT_DISABLED
      ? []
      : [
          columnHelper.display({
            id: "contentCount",
            header: "So noi dung",
            cell: ({ row }) => row.original._count.generatedContents
          })
        ];

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const trailingColumns: any[] = [
      columnHelper.accessor("updatedAt", {
        header: "Cap nhat lan cuoi",
        cell: (info) => formatDate(info.getValue())
      }),
      columnHelper.display({
        id: "actions",
        header: "Thao tac",
        cell: ({ row }) => (
          <div className="flex gap-2">
            <Link href={`/kols/${row.original.id}`}>
              <Button variant="secondary" size="sm">
                Xem
              </Button>
            </Link>
            <Link href={`/kols/${row.original.id}/edit`}>
              <Button variant="outline" size="sm">
                Sua
              </Button>
            </Link>
            <ArchiveKolButton id={row.original.id} name={row.original.name} />
          </div>
        )
      })
    ];

    return [...primaryColumns, ...contentColumns, ...trailingColumns];
  }, []);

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
            placeholder="Tim theo ten hoac slug"
            value={filters.search}
            onChange={(event) => setFilters((prev) => ({ ...prev, search: event.target.value }))}
          />
        </div>
        <div className="flex gap-3">
          <Button onClick={() => navigate()} disabled={isPending}>
            Ap dung bo loc
          </Button>
          <Button
            variant="ghost"
            onClick={() => {
              const reset = { category: "", status: "", language: "", search: "" };
              setFilters(reset);
              navigate(1, reset);
            }}
          >
            Dat lai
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
              Truoc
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
        if (!window.confirm(`Luu tru ${name}? Ban ghi van duoc giu lai nhung se an khoi danh sach hoat dong.`)) {
          return;
        }

        startTransition(() => {
          void (async () => {
            const response = await fetch(`/api/kols/${id}`, { method: "DELETE" });

            if (!response.ok) {
              toast({
                title: "Luu tru that bai",
                description: "Khong the luu tru AI KOL nay.",
                variant: "destructive"
              });
              return;
            }

            toast({ title: "Da luu tru", description: `${name} da duoc chuyen sang trang thai luu tru.` });
            window.location.reload();
          })();
        });
      }}
    >
      Luu tru
    </Button>
  );
}

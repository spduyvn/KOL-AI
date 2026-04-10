import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow
} from "@/components/ui/table";
import { formatDate } from "@/lib/utils";
import type { ContentListItem } from "@/types";

export function ContentTable({
  items
}: {
  items: ContentListItem[];
}) {
  return (
    <Card>
      <CardContent className="p-0">
        <div className="overflow-x-auto rounded-3xl">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Tiêu đề</TableHead>
                <TableHead>KOL</TableHead>
                <TableHead>Loại</TableHead>
                <TableHead>Ngôn ngữ</TableHead>
                <TableHead>Nền tảng</TableHead>
                <TableHead>Trạng thái</TableHead>
                <TableHead>Chất lượng</TableHead>
                <TableHead>Rủi ro</TableHead>
                <TableHead>Cập nhật</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {items.map((item) => (
                <TableRow key={item.id}>
                  <TableCell>
                    <div>
                      <p className="font-semibold text-slate-900">{item.title}</p>
                      <p className="line-clamp-2 text-xs text-slate-500">{item.generatedText}</p>
                    </div>
                  </TableCell>
                  <TableCell>{item.kol.name}</TableCell>
                  <TableCell>
                    <Badge>{item.contentType}</Badge>
                  </TableCell>
                  <TableCell>{item.language}</TableCell>
                  <TableCell>{item.platform}</TableCell>
                  <TableCell>
                    <Badge variant={item.status}>{item.status}</Badge>
                  </TableCell>
                  <TableCell>{item.qualityScore}</TableCell>
                  <TableCell>
                    <Badge variant={item.riskFlag ? "flagged" : "default"}>
                      {item.riskFlag ? "Có cờ" : "Bình thường"}
                    </Badge>
                  </TableCell>
                  <TableCell>{formatDate(item.updatedAt)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </CardContent>
    </Card>
  );
}
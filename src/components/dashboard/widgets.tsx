import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";

export type Stats = { total: number; incoming: number; outgoing: number; by_status: Record<string, number>; by_department: { name: string; count: number }[] };
export const EMPTY_STATS: Stats = { total: 0, incoming: 0, outgoing: 0, by_status: {}, by_department: [] };

export function StatCard({ label, value, accent }: { label: string; value: number; accent?: boolean }) {
  return (
    <Card className={cn("border-l-4", accent ? "border-l-brand" : "border-l-primary")}>
      <CardHeader className="pb-1"><CardTitle className="text-xs font-medium uppercase text-muted-foreground">{label}</CardTitle></CardHeader>
      <CardContent><div className="text-2xl font-bold text-primary">{value}</div></CardContent>
    </Card>
  );
}
export function BarChartCard({ title, items }: { title: string; items: { label: string; value: number }[] }) {
  const max = Math.max(1, ...items.map((i) => i.value));
  return (
    <Card>
      <CardHeader><CardTitle>{title}</CardTitle></CardHeader>
      <CardContent className="space-y-3">
        {items.length === 0 && <p className="py-6 text-center text-sm text-muted-foreground">No data yet.</p>}
        {items.map((i) => (
          <div key={i.label}>
            <div className="mb-1 flex justify-between text-xs"><span>{i.label}</span><span className="font-medium">{i.value}</span></div>
            <div className="h-2 rounded bg-muted"><div className="h-2 rounded bg-brand" style={{ width: `${(i.value / max) * 100}%` }} /></div>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}

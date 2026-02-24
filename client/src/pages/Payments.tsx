import { useState } from "react";
import { useLocation } from "wouter";
import { trpc } from "@/lib/trpc";
import { formatMXNShort } from "@/lib/currency";
import { useLanguage } from "@/contexts/LanguageContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Search, FileText, ExternalLink } from "lucide-react";

export default function Payments() {
  const { t } = useLanguage();
  const [, setLocation] = useLocation();
  const [search, setSearch] = useState("");

  const { data: payments = [] } = trpc.payments.list.useQuery();
  const { data: parents = [] } = trpc.parents.list.useQuery();
  const parentMap = Object.fromEntries(parents.map((p: any) => [p.id, p]));

  const filtered = payments.filter((pmt: any) => {
    if (!search) return true;
    const parent = parentMap[pmt.parentId];
    return (
      (parent && `${parent.firstName} ${parent.lastName}`.toLowerCase().includes(search.toLowerCase())) ||
      (pmt.transactionReference ?? "").toLowerCase().includes(search.toLowerCase())
    );
  });

  const totalCollected = filtered.reduce((sum: number, pmt: any) => sum + parseFloat(pmt.amount), 0);

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">{t("payments.title")}</h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            {filtered.length} payments · Total: <span className="font-semibold text-green-700">{formatMXNShort(totalCollected)}</span>
          </p>
        </div>
      </div>

      <div className="relative max-w-sm">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input placeholder="Search by parent or reference..." value={search} onChange={(e) => setSearch(e.target.value)} className="pl-9" />
      </div>

      {filtered.length === 0 ? (
        <Card><CardContent className="py-12 text-center text-muted-foreground">No payments recorded yet.</CardContent></Card>
      ) : (
        <div className="space-y-2">
          {filtered.map((pmt: any) => {
            const parent = parentMap[pmt.parentId];
            return (
              <div key={pmt.id} className="flex items-center justify-between p-4 rounded-lg border bg-card hover:bg-muted/30 transition-colors">
                <div className="flex items-center gap-4 min-w-0">
                  <div className="w-9 h-9 rounded-full bg-green-100 flex items-center justify-center shrink-0">
                    <span className="text-green-700 text-xs font-bold">$</span>
                  </div>
                  <div className="min-w-0">
                    <p className="font-medium text-sm">{parent ? `${parent.firstName} ${parent.lastName}` : "Unknown"}</p>
                    <p className="text-xs text-muted-foreground capitalize">
                      {pmt.method.replace(/_/g, " ")} · {new Date(pmt.paidAt).toLocaleDateString()}
                      {pmt.transactionReference && ` · Ref: ${pmt.transactionReference}`}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <span className="font-bold text-green-700">{formatMXNShort(pmt.amount)}</span>
                  {pmt.receiptUrl && (
                    <a href={pmt.receiptUrl} target="_blank" rel="noopener noreferrer">
                      <Button variant="outline" size="sm" className="h-7 text-xs gap-1">
                        <FileText className="h-3 w-3" />Receipt
                      </Button>
                    </a>
                  )}
                  <Button variant="ghost" size="sm" className="h-7 text-xs" onClick={() => setLocation(`/invoices/${pmt.invoiceId}`)}>
                    View Invoice
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

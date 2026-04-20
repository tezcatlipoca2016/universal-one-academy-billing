import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { toast } from "sonner";
import { Receipt, Send, Loader2 } from "lucide-react";

interface SendReceiptDialogProps {
  paymentId: number;
  paymentAmount: string;       // formatted display string, e.g. "$1,500.00 MXN"
  paymentMethod: string;       // human-readable method label
  paymentDate: string;         // formatted date string
  parentName: string;
  parentEmail: string;
  invoiceNumber: string;
  trigger?: React.ReactNode;   // optional custom trigger button
}

const METHOD_LABELS: Record<string, string> = {
  stripe: "Credit/Debit Card",
  paypal: "PayPal",
  cash_app: "Cash App",
  dolla: "Dolla",
  bank_transfer: "Bank Transfer",
  cash: "Cash",
  other: "Other",
};

export function SendReceiptDialog({
  paymentId,
  paymentAmount,
  paymentMethod,
  paymentDate,
  parentName,
  parentEmail,
  invoiceNumber,
  trigger,
}: SendReceiptDialogProps) {
  const [open, setOpen] = useState(false);
  const [customMessage, setCustomMessage] = useState("");

  const sendMutation = trpc.payments.sendReceipt.useMutation({
    onSuccess: () => {
      toast.success(`Receipt sent to ${parentEmail}`);
      setOpen(false);
      setCustomMessage("");
    },
    onError: (err) => {
      toast.error(err.message || "Failed to send receipt");
    },
  });

  const handleSend = () => {
    sendMutation.mutate({
      paymentId,
      customMessage: customMessage.trim() || undefined,
    });
  };

  const methodLabel = METHOD_LABELS[paymentMethod] ?? paymentMethod;

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {trigger ?? (
          <Button variant="outline" size="sm" className="gap-1.5 text-xs">
            <Receipt className="h-3.5 w-3.5" />
            Send Receipt
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Receipt className="h-5 w-5 text-primary" />
            Send Payment Receipt
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          {/* Payment summary */}
          <div className="rounded-lg border bg-muted/30 p-4 space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Invoice</span>
              <span className="font-mono font-medium">{invoiceNumber}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Amount</span>
              <span className="font-bold text-green-700">{paymentAmount}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Method</span>
              <span>{methodLabel}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Date</span>
              <span>{paymentDate}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Recipient</span>
              <span className="truncate max-w-[200px]">{parentName} · {parentEmail}</span>
            </div>
          </div>

          {/* Custom message */}
          <div className="space-y-1.5">
            <Label htmlFor="customMessage">
              Custom Message <span className="text-muted-foreground text-xs">(optional)</span>
            </Label>
            <Textarea
              id="customMessage"
              placeholder="Add a personal note to this receipt email, e.g. 'Thank you for your prompt payment! See you next week.'"
              value={customMessage}
              onChange={(e) => setCustomMessage(e.target.value)}
              rows={3}
              className="resize-none text-sm"
            />
            <p className="text-xs text-muted-foreground">
              This message will appear in a highlighted box inside the receipt email.
            </p>
          </div>

          {/* Template note */}
          <p className="text-xs text-muted-foreground bg-blue-50 border border-blue-200 rounded p-2">
            💡 The email header and footer text can be customised in <strong>Settings → Receipt Template</strong>.
          </p>

          {/* Actions */}
          <div className="flex gap-2 justify-end">
            <Button variant="outline" onClick={() => setOpen(false)} disabled={sendMutation.isPending}>
              Cancel
            </Button>
            <Button onClick={handleSend} disabled={sendMutation.isPending} className="gap-2">
              {sendMutation.isPending ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Sending…
                </>
              ) : (
                <>
                  <Send className="h-4 w-4" />
                  Send Receipt
                </>
              )}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

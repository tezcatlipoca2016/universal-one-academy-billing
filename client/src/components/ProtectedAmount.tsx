import { useState, useRef, useEffect } from "react";
import { useAuth } from "@/_core/hooks/useAuth";
import { Eye, EyeOff, Lock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";

const FINANCIAL_PIN = "110413";
// Session-level PIN unlock — once entered correctly, stays unlocked for the session
let sessionUnlocked = false;

interface ProtectedAmountProps {
  value: string;       // The formatted amount string to display (e.g. "$15,000 MXN")
  className?: string;
  size?: "sm" | "md" | "lg";
}

/**
 * Shows a fully hidden amount for Admin users until PIN 110413 is entered.
 * Staff users see "••••••" and cannot reveal.
 * Super Admin always sees amounts without PIN.
 * Once unlocked in a session, all amounts stay visible until page reload.
 */
export function ProtectedAmount({ value, className = "", size = "md" }: ProtectedAmountProps) {
  const { user } = useAuth();
  const role = (user?.role as string) ?? "user";
  const isSuperAdmin = role === "super_admin";
  const isStaff = role === "staff";

  // Super admins always see amounts
  if (isSuperAdmin) {
    return <span className={className}>{value}</span>;
  }

  // Staff cannot see financial amounts at all
  if (isStaff) {
    return (
      <span className={`inline-flex items-center gap-1 text-muted-foreground ${className}`}>
        <Lock className="h-3 w-3" />
        <span className="tracking-widest">••••••</span>
      </span>
    );
  }

  // Admin: PIN-protected reveal
  return <PinProtectedAmount value={value} className={className} size={size} />;
}

function PinProtectedAmount({ value, className, size }: ProtectedAmountProps) {
  const [revealed, setRevealed] = useState(sessionUnlocked);
  const [open, setOpen] = useState(false);
  const [pin, setPin] = useState("");
  const [error, setError] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setTimeout(() => inputRef.current?.focus(), 100);
    }
  }, [open]);

  const handleReveal = () => {
    if (sessionUnlocked) {
      setRevealed(true);
      return;
    }
    setOpen(true);
  };

  const handleHide = () => {
    setRevealed(false);
  };

  const handlePinSubmit = () => {
    if (pin === FINANCIAL_PIN) {
      sessionUnlocked = true;
      setRevealed(true);
      setOpen(false);
      setPin("");
      setError(false);
    } else {
      setError(true);
      setPin("");
      setTimeout(() => setError(false), 1500);
    }
  };

  const sizeClass = size === "sm" ? "text-sm" : size === "lg" ? "text-xl font-bold" : "text-base";

  if (revealed) {
    return (
      <span className={`inline-flex items-center gap-1 group ${className}`}>
        <span className={sizeClass}>{value}</span>
        <button
          onClick={handleHide}
          className="opacity-0 group-hover:opacity-60 transition-opacity text-muted-foreground hover:text-foreground"
          title="Hide amount"
        >
          <EyeOff className="h-3.5 w-3.5" />
        </button>
      </span>
    );
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          onClick={handleReveal}
          className={`inline-flex items-center gap-1.5 transition-colors group ${className}`}
          title="Click to reveal (PIN required)"
        >
          {/* Fully opaque black bar — numbers completely invisible */}
          <span
            className={`relative inline-flex items-center ${sizeClass}`}
            aria-hidden="true"
          >
            {/* Hidden text for layout sizing */}
            <span className="invisible select-none pointer-events-none">{value}</span>
            {/* Solid overlay — completely hides the text */}
            <span
              className="absolute inset-0 rounded"
              style={{
                background: "linear-gradient(135deg, #1e293b 0%, #334155 100%)",
                filter: "blur(0px)",
              }}
            />
            {/* Lock icon centered on the bar */}
            <span className="absolute inset-0 flex items-center justify-center">
              <Lock className="h-3 w-3 text-slate-400 group-hover:text-slate-200 transition-colors" />
            </span>
          </span>
          <Eye className="h-3.5 w-3.5 text-muted-foreground opacity-50 group-hover:opacity-100 shrink-0 transition-opacity" />
        </button>
      </PopoverTrigger>
      <PopoverContent className="w-64 p-4" side="top">
        <div className="space-y-3">
          <div className="flex items-center gap-2 text-sm font-semibold">
            <Lock className="h-4 w-4 text-primary" />
            Enter PIN to reveal
          </div>
          <Input
            ref={inputRef}
            type="password"
            inputMode="numeric"
            maxLength={6}
            placeholder="••••••"
            value={pin}
            onChange={(e) => setPin(e.target.value.replace(/\D/g, ""))}
            onKeyDown={(e) => e.key === "Enter" && handlePinSubmit()}
            className={`text-center text-lg tracking-widest ${error ? "border-red-500 bg-red-50" : ""}`}
          />
          {error && (
            <p className="text-xs text-red-600 text-center">Incorrect PIN. Try again.</p>
          )}
          <div className="flex gap-2">
            <Button variant="outline" size="sm" className="flex-1" onClick={() => { setOpen(false); setPin(""); }}>
              Cancel
            </Button>
            <Button size="sm" className="flex-1" onClick={handlePinSubmit} disabled={pin.length !== 6}>
              Reveal
            </Button>
          </div>
          <p className="text-[10px] text-muted-foreground text-center">
            Once entered, all amounts stay visible this session.
          </p>
        </div>
      </PopoverContent>
    </Popover>
  );
}

import { useEffect } from "react";
import { useLocation } from "wouter";
import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { getLoginUrl } from "@/const";
import { Loader2, GraduationCap, DollarSign, Bell, FileText, Globe, Shield } from "lucide-react";

export default function Home() {
  const { user, loading, isAuthenticated } = useAuth();
  const [, setLocation] = useLocation();

  useEffect(() => {
    if (!loading && isAuthenticated) {
      setLocation("/dashboard");
    }
  }, [loading, isAuthenticated, setLocation]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (isAuthenticated) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* Header */}
      <header className="border-b bg-card/80 backdrop-blur-sm sticky top-0 z-10">
        <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg overflow-hidden bg-white flex items-center justify-center">
            <img src="https://files.manuscdn.com/user_upload_by_module/session_file/310419663029268014/rCXlmhFfcKjeWvxI.png" alt="Universal One Academy" className="w-full h-full object-contain" />
            </div>
            <div>
              <p className="font-bold text-sm leading-tight">Universal One</p>
              <p className="text-xs text-muted-foreground leading-tight">International Academy</p>
            </div>
          </div>
          <Button onClick={() => window.location.href = getLoginUrl()} className="gap-2">
            Staff Login
          </Button>
        </div>
      </header>

      {/* Hero */}
      <main className="flex-1">
        <section className="max-w-6xl mx-auto px-6 py-20 text-center">
          <div className="flex justify-center mb-6">
            <img src="https://files.manuscdn.com/user_upload_by_module/session_file/310419663029268014/rCXlmhFfcKjeWvxI.png" alt="Universal One International Academy" className="w-40 h-40 object-contain drop-shadow-lg" />
          </div>
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-primary/10 text-primary text-xs font-medium mb-6">
            <Shield className="h-3.5 w-3.5" />
            Secure Billing & Invoicing Platform
          </div>
          <h1 className="text-4xl md:text-5xl font-bold tracking-tight mb-4">
            Integrated Billing for<br />
            <span className="text-primary">Universal One International Academy</span>
          </h1>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto mb-8">
            Automated payment reminders, multi-method payments, bilingual receipts, and real-time financial projections — all in one platform.
          </p>
          <Button size="lg" onClick={() => window.location.href = getLoginUrl()} className="gap-2 px-8">
            <GraduationCap className="h-5 w-5" />
            Access Staff Portal
          </Button>
        </section>

        {/* Features */}
        <section className="max-w-6xl mx-auto px-6 pb-20">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              {
                icon: Bell,
                title: "Automated Reminders",
                desc: "7-day advance notice, due-day alerts, and every-3-day follow-ups until payment. Escalates to online-only classes at 30 days.",
              },
              {
                icon: DollarSign,
                title: "Multi-Method Payments",
                desc: "Accept Stripe, PayPal, Cash App, Dolla App, bank transfer, and cash — with one-click payment links for each parent.",
              },
              {
                icon: FileText,
                title: "Receipts & Thank You Letters",
                desc: "Auto-generated PDF receipts and personalized thank you letters in English and Spanish upon payment.",
              },
              {
                icon: Globe,
                title: "Bilingual (EN / ES)",
                desc: "Full English and Spanish interface toggle. All communications, receipts, and letters respect each parent's language preference.",
              },
              {
                icon: Shield,
                title: "Debt Status Tracking",
                desc: "Visual red debt indicators, status movement history, and escalation tracking so staff never need to chase payments manually.",
              },
              {
                icon: GraduationCap,
                title: "Quarterly Projections",
                desc: "Revenue forecasts, collection rates, and outstanding balance charts to keep administration informed every quarter.",
              },
            ].map((feature) => (
              <div key={feature.title} className="p-6 rounded-xl border bg-card hover:shadow-md transition-shadow">
                <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center mb-4">
                  <feature.icon className="h-5 w-5 text-primary" />
                </div>
                <h3 className="font-semibold mb-2">{feature.title}</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">{feature.desc}</p>
              </div>
            ))}
          </div>
        </section>
      </main>

      <footer className="border-t py-6 text-center text-xs text-muted-foreground">
        © {new Date().getFullYear()} Universal One International Academy. All rights reserved.
      </footer>
    </div>
  );
}

import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/NotFound";
import { Route, Switch } from "wouter";
import ErrorBoundary from "./components/ErrorBoundary";
import { ThemeProvider } from "./contexts/ThemeContext";
import { LanguageProvider } from "./contexts/LanguageContext";
import DashboardLayout from "./components/DashboardLayout";
import Dashboard from "./pages/Dashboard";
import Parents from "./pages/Parents";
import ParentDetail from "./pages/ParentDetail";
import Students from "./pages/Students";
import Invoices from "./pages/Invoices";
import InvoiceDetail from "./pages/InvoiceDetail";
import Payments from "./pages/Payments";
import Fees from "./pages/Fees";
import Reminders from "./pages/Reminders";
import Reports from "./pages/Reports";
import Templates from "./pages/Templates";
import BulkEmail from "./pages/BulkEmail";
import Scholarships from "./pages/Scholarships";
import AttendancePage from "./pages/Attendance";
import Team from "./pages/Team";
import JoinTeam from "./pages/JoinTeam";

function Router() {
  return (
    <DashboardLayout>
      <Switch>
        <Route path="/" component={Dashboard} />
        <Route path="/parents" component={Parents} />
        <Route path="/parents/:id" component={ParentDetail} />
        <Route path="/students" component={Students} />
        <Route path="/invoices" component={Invoices} />
        <Route path="/invoices/:id" component={InvoiceDetail} />
        <Route path="/payments" component={Payments} />
        <Route path="/fees" component={Fees} />
        <Route path="/reminders" component={Reminders} />
        <Route path="/reports" component={Reports} />
        <Route path="/templates" component={Templates} />
        <Route path="/bulk-email" component={BulkEmail} />
        <Route path="/scholarships" component={Scholarships} />
        <Route path="/attendance" component={AttendancePage} />
        <Route path="/team" component={Team} />
        <Route path="/404" component={NotFound} />
        <Route component={NotFound} />
      </Switch>
    </DashboardLayout>
  );
}

function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider defaultTheme="light">
        <LanguageProvider>
          <TooltipProvider>
            <Toaster richColors position="top-right" />
            {/* JoinTeam is outside DashboardLayout so it shows a clean invite page */}
            <Switch>
              <Route path="/join" component={JoinTeam} />
              <Route component={Router} />
            </Switch>
          </TooltipProvider>
        </LanguageProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}

export default App;

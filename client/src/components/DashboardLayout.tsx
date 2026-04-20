import { useAuth } from "@/_core/hooks/useAuth";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarTrigger,
  useSidebar,
} from "@/components/ui/sidebar";
import { getLoginUrl } from "@/const";
import { useLanguage } from "@/contexts/LanguageContext";
import { useIsMobile } from "@/hooks/useMobile";
import { trpc } from "@/lib/trpc";
import {
  AlertTriangle,
  BookOpen,
  CreditCard,
  FileText,
  Globe,
  LayoutDashboard,
  LogOut,
  PanelLeft,
  Receipt,
  Settings,
  Tag,
  Users,
  Bell,
  GraduationCap,
  Mail,
  MessageSquare,
  LayoutTemplate,
  Award,
  CalendarDays,
  Shield,
} from "lucide-react";
import { CSSProperties, useEffect, useRef, useState } from "react";
import { useLocation } from "wouter";
import { DashboardLayoutSkeleton } from "./DashboardLayoutSkeleton";

const SIDEBAR_WIDTH_KEY = "sidebar-width";
const DEFAULT_WIDTH = 260;
const MIN_WIDTH = 200;
const MAX_WIDTH = 400;

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const [sidebarWidth, setSidebarWidth] = useState(() => {
    const saved = localStorage.getItem(SIDEBAR_WIDTH_KEY);
    return saved ? parseInt(saved, 10) : DEFAULT_WIDTH;
  });
  const { loading, user } = useAuth();

  useEffect(() => {
    localStorage.setItem(SIDEBAR_WIDTH_KEY, sidebarWidth.toString());
  }, [sidebarWidth]);

  if (loading) return <DashboardLayoutSkeleton />;

  if (!user) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-background">
        <div className="flex flex-col items-center gap-8 p-8 max-w-md w-full">
          <div className="flex flex-col items-center gap-4">
            <div className="w-20 h-20 rounded-2xl overflow-hidden flex items-center justify-center bg-white shadow-md">
              <img src="https://files.manuscdn.com/user_upload_by_module/session_file/310419663029268014/rCXlmhFfcKjeWvxI.png" alt="Uni1 Billing App" className="w-full h-full object-contain" />
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-center">
              Uni1 Billing App
            </h1>
            <p className="text-sm text-muted-foreground text-center">
              Billing & Invoicing Platform — Sign in to continue
            </p>
          </div>
          <Button
            onClick={() => { window.location.href = getLoginUrl(); }}
            size="lg"
            className="w-full"
          >
            Sign In
          </Button>
        </div>
      </div>
    );
  }

  return (
    <SidebarProvider style={{ "--sidebar-width": `${sidebarWidth}px` } as CSSProperties}>
      <DashboardLayoutContent setSidebarWidth={setSidebarWidth}>
        {children}
      </DashboardLayoutContent>
    </SidebarProvider>
  );
}

function DashboardLayoutContent({
  children,
  setSidebarWidth,
}: {
  children: React.ReactNode;
  setSidebarWidth: (width: number) => void;
}) {
  const { user, logout } = useAuth();
  const [location, setLocation] = useLocation();
  const { state, toggleSidebar } = useSidebar();
  const isCollapsed = state === "collapsed";
  const [isResizing, setIsResizing] = useState(false);
  const sidebarRef = useRef<HTMLDivElement>(null);
  const isMobile = useIsMobile();
  const { language, setLanguage, t } = useLanguage();

  const { data: summary } = trpc.dashboard.summary.useQuery();
  const overdueCount = summary?.overdueCount ?? 0;
  const userRole = (user?.role as string) ?? "user";
  const isStaffUser = userRole === "staff";

  const allMenuItems = [
    { icon: LayoutDashboard, label: t("nav.dashboard"), path: "/", adminOnly: false },
    { icon: Users, label: t("nav.parents"), path: "/parents", adminOnly: false },
    { icon: GraduationCap, label: t("nav.students"), path: "/students", adminOnly: false },
    { icon: FileText, label: t("nav.invoices"), path: "/invoices", adminOnly: false },
    { icon: CreditCard, label: t("nav.payments"), path: "/payments", adminOnly: false },
    { icon: Tag, label: t("nav.fees"), path: "/fees", adminOnly: false },
    { icon: Bell, label: t("nav.reminders"), path: "/reminders", adminOnly: false },
    { icon: Mail, label: "Bulk Messaging", path: "/bulk-email", adminOnly: false },
    { icon: LayoutTemplate, label: "Templates", path: "/templates", adminOnly: false },
    { icon: Award, label: "Scholarships", path: "/scholarships", adminOnly: false },
    { icon: CalendarDays, label: "Attendance", path: "/attendance", adminOnly: false },
    { icon: Receipt, label: t("nav.reports"), path: "/reports", adminOnly: true },
    { icon: Shield, label: "Team", path: "/team", adminOnly: false },
  ];
  const menuItems = isStaffUser ? allMenuItems.filter((item) => !item.adminOnly) : allMenuItems;

  const activeMenuItem = menuItems.find((item) => item.path === location);

  useEffect(() => {
    if (isCollapsed) setIsResizing(false);
  }, [isCollapsed]);

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (!isResizing) return;
      const sidebarLeft = sidebarRef.current?.getBoundingClientRect().left ?? 0;
      const newWidth = e.clientX - sidebarLeft;
      if (newWidth >= MIN_WIDTH && newWidth <= MAX_WIDTH) setSidebarWidth(newWidth);
    };
    const handleMouseUp = () => setIsResizing(false);
    if (isResizing) {
      document.addEventListener("mousemove", handleMouseMove);
      document.addEventListener("mouseup", handleMouseUp);
      document.body.style.cursor = "col-resize";
      document.body.style.userSelect = "none";
    }
    return () => {
      document.removeEventListener("mousemove", handleMouseMove);
      document.removeEventListener("mouseup", handleMouseUp);
      document.body.style.cursor = "";
      document.body.style.userSelect = "";
    };
  }, [isResizing, setSidebarWidth]);

  return (
    <>
      <div className="relative" ref={sidebarRef}>
        <Sidebar collapsible="icon" className="border-r-0" disableTransition={isResizing}>
          <SidebarHeader className="h-16 justify-center border-b border-sidebar-border">
            <div className="flex items-center gap-3 px-2 w-full">
              <button
                onClick={toggleSidebar}
                className="h-8 w-8 flex items-center justify-center hover:bg-sidebar-accent rounded-lg transition-colors focus:outline-none shrink-0"
                aria-label="Toggle navigation"
              >
                <PanelLeft className="h-4 w-4 text-sidebar-foreground/60" />
              </button>
              {!isCollapsed && (
                <div className="flex items-center gap-2 min-w-0">
                  <div className="w-7 h-7 rounded overflow-hidden flex items-center justify-center bg-white shrink-0">
                    <img src="https://files.manuscdn.com/user_upload_by_module/session_file/310419663029268014/rCXlmhFfcKjeWvxI.png" alt="Logo" className="w-full h-full object-contain" />
                  </div>
                  <span className="font-bold text-xs text-sidebar-foreground truncate leading-tight">
                    Uni1 Billing App
                  </span>
                </div>
              )}
            </div>
          </SidebarHeader>

          <SidebarContent className="gap-0 py-2">
            <SidebarMenu className="px-2">
              {menuItems.map((item) => {
                const isActive = location === item.path || (item.path !== "/" && location.startsWith(item.path));
                const showBadge = item.path === "/parents" && overdueCount > 0;
                return (
                  <SidebarMenuItem key={item.path}>
                    <SidebarMenuButton
                      isActive={isActive}
                      onClick={() => setLocation(item.path)}
                      tooltip={item.label}
                      className="h-9 transition-all font-normal"
                    >
                      <item.icon className={`h-4 w-4 shrink-0 ${isActive ? "text-sidebar-primary" : "text-sidebar-foreground/70"}`} />
                      <span className="flex-1">{item.label}</span>
                      {showBadge && !isCollapsed && (
                        <Badge className="h-5 min-w-5 text-xs bg-red-500 text-white border-0 px-1.5">
                          {overdueCount}
                        </Badge>
                      )}
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                );
              })}
            </SidebarMenu>
          </SidebarContent>

          <SidebarFooter className="p-3 border-t border-sidebar-border">
            {/* Language toggle */}
            {!isCollapsed && (
              <div className="flex items-center gap-1 mb-2 px-1">
                <Globe className="h-3.5 w-3.5 text-sidebar-foreground/50 shrink-0" />
                <button
                  onClick={() => setLanguage("en")}
                  className={`text-xs px-2 py-0.5 rounded transition-colors ${language === "en" ? "bg-sidebar-primary text-sidebar-primary-foreground font-medium" : "text-sidebar-foreground/60 hover:text-sidebar-foreground"}`}
                >
                  EN
                </button>
                <button
                  onClick={() => setLanguage("es")}
                  className={`text-xs px-2 py-0.5 rounded transition-colors ${language === "es" ? "bg-sidebar-primary text-sidebar-primary-foreground font-medium" : "text-sidebar-foreground/60 hover:text-sidebar-foreground"}`}
                >
                  ES
                </button>
              </div>
            )}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button className="flex items-center gap-3 rounded-lg px-1 py-1 hover:bg-sidebar-accent transition-colors w-full text-left focus:outline-none">
                  <Avatar className="h-8 w-8 border border-sidebar-border shrink-0">
                    <AvatarFallback className="text-xs font-medium bg-sidebar-primary text-sidebar-primary-foreground">
                      {user?.name?.charAt(0).toUpperCase() ?? "U"}
                    </AvatarFallback>
                  </Avatar>
                  {!isCollapsed && (
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-medium text-sidebar-foreground truncate">{user?.name ?? "—"}</p>
                      <p className="text-xs text-sidebar-foreground/50 truncate">{user?.email ?? "—"}</p>
                    </div>
                  )}
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-48">
                <DropdownMenuItem onClick={() => setLocation("/settings")} className="cursor-pointer">
                  <Settings className="mr-2 h-4 w-4" />
                  Settings
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={logout} className="cursor-pointer text-destructive focus:text-destructive">
                  <LogOut className="mr-2 h-4 w-4" />
                  Sign out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </SidebarFooter>
        </Sidebar>

        <div
          className={`absolute top-0 right-0 w-1 h-full cursor-col-resize hover:bg-sidebar-primary/30 transition-colors ${isCollapsed ? "hidden" : ""}`}
          onMouseDown={() => { if (!isCollapsed) setIsResizing(true); }}
          style={{ zIndex: 50 }}
        />
      </div>

      <SidebarInset>
        {isMobile && (
          <div className="flex border-b h-14 items-center justify-between bg-background/95 px-4 backdrop-blur sticky top-0 z-40">
            <div className="flex items-center gap-3">
              <SidebarTrigger className="h-9 w-9 rounded-lg" />
              <span className="font-medium text-sm">{activeMenuItem?.label ?? "Menu"}</span>
            </div>
            {overdueCount > 0 && (
              <Badge className="bg-red-500 text-white border-0">
                <AlertTriangle className="h-3 w-3 mr-1" />
                {overdueCount} overdue
              </Badge>
            )}
          </div>
        )}
        <main className="flex-1 p-4 md:p-6">{children}</main>
      </SidebarInset>
    </>
  );
}

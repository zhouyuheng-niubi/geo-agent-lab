"use client";

import { useEffect, useState } from "react";
import { useRouter, usePathname } from "next/navigation";
import Link from "next/link";
import {
  LayoutDashboard,
  FolderKanban,
  Database,
  Bot,
  Activity,
  FileText,
  BarChart3,
  LogOut,
  ChevronLeft,
  Menu,
  FlaskConical,
  HeartPulse,
  CreditCard,
  Radar,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const NAV_ITEMS = [
  { href: "/dashboard", label: "仪表盘", icon: LayoutDashboard },
  { href: "/projects", label: "项目管理", icon: FolderKanban },
  { href: "/knowledge", label: "知识库", icon: Database },
  { href: "/agents", label: "Agent 管理", icon: Bot },
  { href: "/monitoring", label: "AI 监控", icon: Activity },
  { href: "/content", label: "内容优化", icon: FileText },
  { href: "/reports", label: "报告中心", icon: BarChart3 },
  { divider: true, label: "高级工具" },
  { href: "/simulator", label: "AI 搜索模拟器", icon: FlaskConical },
  { href: "/health", label: "GEO 健康体检", icon: HeartPulse },
  { href: "/competitor", label: "竞品情报雷达", icon: Radar },
  { href: "/billing", label: "用量与计费", icon: CreditCard },
] as const;

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [user, setUser] = useState<{ name: string; role: string } | null>(null);

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) {
      router.replace("/login");
      return;
    }
    try {
      const u = JSON.parse(localStorage.getItem("user") || "{}");
      setUser(u);
    } catch {
      router.replace("/login");
    }
  }, [router]);

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    router.replace("/login");
  };

  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-pulse text-muted-foreground">加载中...</div>
      </div>
    );
  }

  const sidebar = (
    <div className={cn("flex flex-col h-full bg-white/60 backdrop-blur-xl border-r border-blue-100 shadow-[4px_0_24px_rgba(6,182,212,0.05)] transition-all duration-300 relative z-10", collapsed ? "w-16" : "w-56")}>
      <div className="absolute inset-y-0 right-0 w-[1px] bg-gradient-to-b from-transparent via-cyan-500/20 to-transparent"></div>
      
      <div className="flex items-center gap-2 px-3 h-14 border-b border-blue-100 shrink-0">
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-blue-50 border border-blue-300/50 shadow-sm text-blue-600 font-bold text-sm tracking-widest">
          G<span className="text-[10px] text-cyan-200">A</span>
        </div>
        {!collapsed && <span className="font-bold text-sm truncate uppercase tracking-widest text-slate-900 drop-shadow-sm">GEO SYSTEM</span>}
        <Button variant="ghost" size="icon" className="ml-auto h-7 w-7 hidden md:flex text-blue-500 hover:text-slate-600 hover:bg-blue-50" onClick={() => setCollapsed(!collapsed)}>
          <ChevronLeft className={cn("h-4 w-4 transition-transform", collapsed && "rotate-180")} />
        </Button>
      </div>

      <nav className="flex-1 py-4 px-2 space-y-1 overflow-y-auto">
        {NAV_ITEMS.map((item, idx) => {
          if ("divider" in item) {
            return (
              <div key={`divider-${idx}`} className={cn("pt-4 pb-2", collapsed && "pt-2 pb-0")}>
                {!collapsed && (
                  <div className="flex items-center gap-2 px-2.5">
                    <span className="text-[9px] font-bold text-blue-600/70 uppercase tracking-[0.2em]">{item.label}</span>
                    <div className="h-[1px] flex-1 bg-gradient-to-r from-cyan-900/50 to-transparent"></div>
                  </div>
                )}
                {collapsed && <div className="mx-2 h-[1px] bg-cyan-900/30" />}
              </div>
            );
          }
          const active = pathname === item.href || (item.href !== "/dashboard" && pathname.startsWith(item.href));
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setMobileOpen(false)}
              className={cn(
                "flex items-center gap-3 px-2.5 py-2.5 rounded-md text-sm transition-all duration-200 group relative overflow-hidden",
                active 
                  ? "bg-blue-50 text-slate-600 font-medium border border-slate-200/50 shadow-inner" 
                  : "text-slate-400 hover:bg-blue-50 hover:text-slate-800"
              )}
            >
              {active && <div className="absolute left-0 top-0 bottom-0 w-[2px] bg-cyan-400 shadow-sm"></div>}
              <item.icon className={cn("h-4 w-4 shrink-0 transition-colors", active ? "text-blue-600" : "group-hover:text-blue-600")} />
              {!collapsed && <span className="truncate tracking-wide">{item.label}</span>}
            </Link>
          );
        })}
      </nav>

      <div className="border-t border-blue-100 p-3 shrink-0 bg-white/80">
        <div className={cn("flex items-center gap-3 px-2 py-2 rounded-lg border border-transparent hover:border-blue-100 hover:bg-blue-50 transition-all", collapsed && "justify-center px-0")}>
          <div className="relative h-8 w-8 shrink-0 rounded-md bg-blue-50 border border-slate-200 flex items-center justify-center text-xs font-bold text-blue-600">
            {user.name?.[0]?.toUpperCase() || "U"}
            <div className="absolute -bottom-0.5 -right-0.5 h-2 w-2 rounded-full bg-emerald-500 shadow-sm border border-[#030712]"></div>
          </div>
          {!collapsed && (
            <div className="flex-1 min-w-0">
              <p className="text-xs font-semibold text-slate-900 truncate tracking-wide">{user.name}</p>
              <p className="text-[10px] text-blue-600/80 font-mono tracking-wider">{user.role}</p>
            </div>
          )}
          <Button variant="ghost" size="icon" className={cn("h-7 w-7 shrink-0 text-slate-400 hover:text-red-400 hover:bg-red-950/30", collapsed && "hidden")} onClick={handleLogout} title="SYS.LOGOUT">
            <LogOut className="h-3.5 w-3.5" />
          </Button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex h-screen overflow-hidden bg-background">
      {/* Global Vignette / Tech Glow Base layer */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(6,182,212,0.03)_0%,rgba(3,7,18,0.8)_80%)] pointer-events-none z-0"></div>

      {mobileOpen && <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-40 md:hidden" onClick={() => setMobileOpen(false)} />}
      <aside className={cn("fixed inset-y-0 left-0 z-50 md:relative md:z-10 transition-transform md:translate-x-0", mobileOpen ? "translate-x-0" : "-translate-x-full md:translate-x-0")}>
        {sidebar}
      </aside>

      <div className="flex-1 flex flex-col min-w-0 overflow-hidden relative z-10">
        <header className="h-14 border-b border-blue-100 bg-white/50 backdrop-blur-md flex items-center px-6 gap-4 shrink-0 shadow-md relative">
          {/* Subtle scanning line underneath top header */}
          <div className="absolute bottom-0 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-cyan-500/40 to-transparent"></div>

          <Button variant="ghost" size="icon" className="h-8 w-8 md:hidden text-blue-500" onClick={() => setMobileOpen(true)}>
            <Menu className="h-4 w-4" />
          </Button>
          
          <div className="flex items-center gap-2">
            <div className="h-1.5 w-1.5 rounded-full bg-cyan-400 shadow-sm animate-pulse"></div>
            <h2 className="text-xs font-mono font-bold tracking-[0.2em] uppercase text-slate-800">
              SYS_PROC // {NAV_ITEMS.filter((i): i is typeof i & { href: string } => "href" in i).find((i) => pathname === i.href || (i.href !== "/dashboard" && pathname.startsWith(i.href)))?.label || "CORE"}
            </h2>
          </div>
          
          <div className="ml-auto flex items-center gap-4">
             <div className="hidden sm:flex items-center gap-2 px-3 py-1 rounded bg-blue-50 border border-blue-100">
               <span className="relative flex h-2 w-2">
                 <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-cyan-400 opacity-75"></span>
                 <span className="relative inline-flex rounded-full h-2 w-2 bg-cyan-500"></span>
               </span>
               <span className="text-[10px] text-blue-600 font-mono tracking-wider">NET_ONLINE</span>
             </div>
          </div>
        </header>

        <main className="flex-1 overflow-y-auto p-4 md:p-8 space-y-6">
          {children}
        </main>
      </div>
    </div>
  );
}

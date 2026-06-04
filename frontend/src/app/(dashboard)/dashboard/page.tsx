"use client";

import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Activity, FolderKanban, Database, Bot, TrendingUp, AlertTriangle,
  Sparkles, Search, FileText, BookOpen, BarChart3, Zap, ArrowRight,
  CheckCircle2, XCircle, ChevronRight, Globe,
} from "lucide-react";
import Link from "next/link";
import { projectApi, monitorApi } from "@/lib/api";
import type { DashboardStats, EngineInfo } from "@/types";

function cn(...classes: (string | false | undefined)[]) {
  return classes.filter(Boolean).join(" ");
}

const QUICK_ACTIONS = [
  { step: 1, label: "配置监控 Prompt", desc: "设置要追踪的 AI 问题", href: "/monitoring", icon: Search, color: "from-blue-500 to-cyan-500" },
  { step: 2, label: "运行多引擎监控", desc: "同时向多个 AI 引擎发送", href: "/monitoring", icon: Globe, color: "from-violet-500 to-purple-500" },
  { step: 3, label: "上传知识文档", desc: "构建品牌知识库", href: "/knowledge", icon: BookOpen, color: "from-emerald-500 to-teal-500" },
  { step: 4, label: "配置优化 Agent", desc: "定制 AI 回答策略", href: "/agents", icon: Bot, color: "from-orange-500 to-amber-500" },
  { step: 5, label: "优化品牌内容", desc: "提升 AI 可引用性", href: "/content", icon: FileText, color: "from-pink-500 to-rose-500" },
  { step: 6, label: "查看效果报告", desc: "追踪 GEO 优化效果", href: "/reports", icon: BarChart3, color: "from-indigo-500 to-blue-500" },
];

const ENGINE_COLORS: Record<string, string> = {
  deepseek: "#4F46E5",
  chatgpt: "#10A37F",
  gemini: "#4285F4",
  kimi: "#FF6B35",
  doubao: "#00D4AA",
  perplexity: "#1E40AF",
};

export default function DashboardPage() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [engines, setEngines] = useState<EngineInfo[]>([]);
  const [projects, setProjects] = useState<Array<{ id: string; name: string; industry?: string; brand_name?: string; created_at: string }>>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [projRes, engRes] = await Promise.all([
        projectApi.list(),
        monitorApi.engines(),
      ]);
      setProjects(projRes.data);
      setEngines(engRes.data);
      if (projRes.data.length > 0) {
        const overviewRes = await monitorApi.overview(projRes.data[0].id);
        setStats(overviewRes.data);
      }
    } catch (e) {
      console.error("Failed to load dashboard data", e);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="h-28 rounded-xl tech-glass animate-pulse border-blue-100" />
          ))}
        </div>
        <div className="grid lg:grid-cols-3 gap-4">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="h-64 rounded-xl tech-glass animate-pulse border-blue-100" />
          ))}
        </div>
      </div>
    );
  }

  const statCards = [
    { label: "项目数", value: stats?.total_projects ?? projects.length, icon: FolderKanban, color: "text-blue-600", bg: "bg-blue-50" },
    { label: "知识库条目", value: stats?.total_knowledge_items ?? 0, icon: Database, color: "text-emerald-600", bg: "bg-emerald-50" },
    { label: "Agent 数量", value: stats?.total_agents ?? 0, icon: Bot, color: "text-purple-400", bg: "bg-purple-950/40" },
    { label: "监控 Prompt", value: stats?.total_prompts_monitored ?? 0, icon: Activity, color: "text-amber-600", bg: "bg-amber-50" },
  ];

  const inclusionRate = stats?.avg_inclusion_rate ?? 0;

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-black tracking-wider text-transparent bg-clip-text bg-gradient-to-r from-blue-600 via-indigo-600 to-violet-600 drop-shadow-sm uppercase">
            GEO 控制台
          </h1>
          <p className="text-xs font-mono text-blue-500/80 mt-1 uppercase tracking-[0.3em]">AI 搜索引擎可见度监控枢纽</p>
        </div>
        <div className="tech-glass px-4 py-2 flex items-center gap-2 rounded-md border-blue-300/50 shadow-sm">
          <Sparkles className="h-4 w-4 text-blue-600 animate-pulse" />
          <span className="text-xs font-mono font-bold text-slate-800">
            {engines.filter(e => e.available).length} 引擎在线协同
          </span>
        </div>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6">
        {statCards.map((s) => (
          <div key={s.label} className="tech-glass rounded-xl p-5 relative overflow-hidden group">
            {/* Animated Glow overlay */}
            <div className="absolute inset-0 bg-gradient-to-br from-cyan-500/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
            
            <div className="flex items-center justify-between relative z-10">
              <div>
                <p className="text-[10px] text-blue-600/90 font-mono font-bold uppercase tracking-widest">{s.label}</p>
                <p className="text-3xl font-black mt-1 tracking-tight text-slate-900 drop-shadow-sm">{s.value}</p>
              </div>
              <div className={cn("h-12 w-12 rounded-xl flex items-center justify-center border border-transparent group-hover:border-current/30 transition-colors shadow-inner", s.bg, s.color)}>
                <s.icon className="h-6 w-6" />
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Main Content Grid */}
      <div className="grid lg:grid-cols-3 gap-6">
        {/* Left: AI Inclusion & Engine Performance */}
        <div className="lg:col-span-2 space-y-6">
          {/* Inclusion Rate Card */}
          <div className="tech-glass rounded-xl p-6 border-t-2 border-t-blue-500/50 shadow-sm relative overflow-hidden">
            {/* Background wireframe abstract */}
            <div className="absolute right-0 top-0 opacity-10 pointer-events-none">
              <Globe className="h-48 w-48 -mr-12 -mt-12 text-blue-600" />
            </div>

            <div className="flex items-center gap-2 mb-6">
              <TrendingUp className="h-5 w-5 text-blue-600" />
              <h2 className="text-sm font-bold text-slate-800 uppercase tracking-widest">品牌 AI 收录总览</h2>
            </div>

            {stats ? (
              <div className="space-y-6 relative z-10">
                <div className="flex items-end gap-8">
                  <div>
                    <p className="text-[10px] text-blue-600 font-mono tracking-widest uppercase">平均收录命中率</p>
                    <p className="text-5xl font-black tracking-tight mt-1 text-transparent bg-clip-text bg-gradient-to-br from-cyan-100 to-cyan-500 drop-shadow-sm">
                      {inclusionRate}
                      <span className="text-xl font-normal text-slate-400">%</span>
                    </p>
                  </div>
                  <div className="pb-1.5">
                    <p className="text-[10px] text-blue-600 font-mono tracking-widest uppercase mb-2">综合情感极性</p>
                    <div className={cn("px-3 py-1 rounded border text-xs font-bold tracking-widest", 
                      stats.avg_sentiment_score >= 0 
                        ? "bg-emerald-50 border-emerald-500/50 text-emerald-600 shadow-sm" 
                        : "bg-rose-50 border-rose-500/50 text-rose-600 shadow-sm"
                    )}>
                      {stats.avg_sentiment_score >= 0 ? "POSITIVE" : "NEGATIVE"} ({stats.avg_sentiment_score.toFixed(2)})
                    </div>
                  </div>
                </div>

                {/* Cyber Progress bar */}
                <div className="space-y-2">
                  <div className="flex justify-between text-[10px] text-blue-500 font-mono font-bold tracking-widest uppercase">
                    <span>覆盖进度 (Saturation)</span>
                    <span className="text-slate-600">{inclusionRate}%</span>
                  </div>
                  <div className="w-full bg-white rounded h-2 overflow-hidden border border-blue-100 relative">
                    {/* Grid line background inside track */}
                    <div className="absolute inset-0 bg-[linear-gradient(90deg,transparent_0%,rgba(6,182,212,0.1)_50%,transparent_100%)] bg-[length:20px_100%]"></div>
                    <div
                      className="h-full bg-cyan-500 shadow-sm transition-all duration-1000 relative"
                      style={{ width: `${Math.min(inclusionRate, 100)}%` }}
                    >
                      <div className="absolute right-0 top-0 bottom-0 w-4 bg-white/50 blur-sm"></div>
                    </div>
                  </div>
                </div>

                {/* Engine Distribution */}
                {stats.engine_distribution && stats.engine_distribution.length > 0 && (
                  <div className="space-y-3 pt-2">
                    <p className="text-[10px] text-blue-600 font-mono tracking-widest uppercase">引擎覆盖广度 (Engines)</p>
                    <div className="flex gap-2.5 flex-wrap">
                      {stats.engine_distribution.map((ed) => (
                        <div
                          key={ed.engine}
                          className="flex items-center gap-2 px-3 py-1.5 rounded bg-white/80 border border-blue-100 shadow-inner"
                        >
                          <div
                            className="w-1.5 h-1.5 rounded-full shadow-sm"
                            style={{ backgroundColor: ENGINE_COLORS[ed.engine] || "#06b6d4", color: ENGINE_COLORS[ed.engine] || "#06b6d4" }}
                          />
                          <span className="text-xs font-medium text-slate-800 capitalize">{ed.engine}</span>
                          <span className="text-[10px] font-mono font-bold text-blue-600 bg-blue-50 px-1.5 rounded">{ed.count}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="text-center py-12 relative z-10 bg-white/50 rounded-lg border border-blue-100 border-dashed">
                <Search className="h-10 w-10 text-slate-400 mx-auto animate-pulse" />
                <p className="text-sm font-mono text-blue-500 mt-3 tracking-widest uppercase">SYS.AWAITING_DATA</p>
                <p className="text-xs text-slate-400 mt-1">请运行首次大语言模型监控扫描</p>
              </div>
            )}
          </div>

          {/* Engine Status Grid */}
          <div className="tech-glass rounded-xl p-6">
            <div className="flex items-center gap-2 mb-5">
              <Globe className="h-4 w-4 text-blue-600" />
              <h2 className="text-sm font-bold text-slate-800 uppercase tracking-widest">集群状态</h2>
            </div>
            
            <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
              {engines.map((eng) => (
                <div
                  key={eng.engine_type}
                  className={cn(
                    "flex flex-col p-3 rounded-lg border relative overflow-hidden group transition-all duration-300",
                    eng.available 
                      ? "border-blue-300/50 bg-blue-50 shadow-inner hover:border-cyan-400/60 hover:bg-blue-100" 
                      : "border-slate-800 bg-white opacity-60"
                  )}
                >
                  <div className="flex items-center justify-between mb-2">
                    <span className={cn("text-xs font-bold uppercase tracking-wider", eng.available ? "text-slate-900" : "text-slate-400")}>
                      {eng.display_name}
                    </span>
                    {eng.available ? (
                      <div className="h-2 w-2 rounded-full bg-cyan-400 shadow-sm animate-pulse"></div>
                    ) : (
                      <div className="h-2 w-2 rounded-full bg-slate-700"></div>
                    )}
                  </div>
                  
                  <div className="text-[10px] font-mono tracking-widest">
                    {eng.available ? (
                      <span className="text-blue-500">SYS_READY</span>
                    ) : (
                      <span className="text-slate-600">KEY_MISSING</span>
                    )}
                  </div>

                  {/* Tech decoration line */}
                  {eng.available && (
                    <div className="absolute bottom-0 left-0 h-[2px] bg-cyan-500 shadow-sm transition-all duration-500 w-full group-hover:w-full opacity-50"></div>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Recent Alerts */}
          <div className="tech-glass rounded-xl p-6">
            <div className="flex items-center gap-2 mb-5">
              <AlertTriangle className="h-4 w-4 text-rose-600" />
              <h2 className="text-sm font-bold text-rose-100 uppercase tracking-widest">异常波动与告警</h2>
            </div>
            
            {stats?.recent_alerts && stats.recent_alerts.length > 0 ? (
              <div className="space-y-2">
                {stats.recent_alerts.map((a, i) => (
                  <div key={i} className="flex items-center justify-between py-3 px-4 rounded bg-white/80 border border-rose-900/30 hover:border-rose-500/50 hover:bg-rose-50 transition-colors group">
                    <div className="flex items-center gap-3">
                      <div className={cn("h-1.5 w-1.5 rounded-full shadow-sm", a.brand_mentioned ? "bg-cyan-500 text-blue-500" : "bg-rose-500 text-rose-500")}></div>
                      <span className="text-xs font-mono font-bold tracking-wider" style={{ color: ENGINE_COLORS[a.engine_type || a.engine || ""] || "#94a3b8" }}>
                        {a.engine_type || a.engine}
                      </span>
                      <span className={cn("text-[10px] px-2 py-0.5 rounded border uppercase tracking-widest whitespace-nowrap", 
                        a.brand_mentioned ? "border-blue-300/50 text-blue-600 bg-blue-50" : "border-rose-500/30 text-rose-600 bg-rose-50"
                      )}>
                        {a.brand_mentioned ? "FOUND" : "DROPPED"}
                      </span>
                    </div>
                    <span className="text-[10px] font-mono text-slate-400 group-hover:text-slate-400 transition-colors">
                      {a.created_at ? new Date(a.created_at).toLocaleTimeString() : ""}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-6 border-dashed border border-blue-100 rounded bg-white/40">
                <p className="text-[10px] font-mono text-blue-600/80 tracking-widest">SYSTEM_STABLE // NO_ALERTS</p>
              </div>
            )}
          </div>
        </div>

        {/* Right Sidebar: Quick Actions + Projects */}
        <div className="space-y-6">
          {/* Quick Actions Panel */}
          <div className="tech-glass rounded-xl p-6 border-t border-t-blue-500/40 relative overflow-hidden">
            {/* Soft background gradient */}
            <div className="absolute -top-24 -right-24 w-48 h-48 bg-blue-500/10 blur-3xl rounded-full"></div>
            
            <div className="flex items-center gap-2 mb-5 relative z-10">
              <Zap className="h-4 w-4 text-blue-400" />
              <h2 className="text-sm font-bold text-slate-900 uppercase tracking-widest">终端指令集</h2>
            </div>
            
            <div className="space-y-2 relative z-10">
              {QUICK_ACTIONS.map((action) => (
                <Link
                  key={action.step}
                  href={action.href}
                  className="flex items-center gap-3 p-3 rounded-lg border border-transparent hover:border-blue-300/50 hover:bg-blue-50 hover:shadow-sm transition-all group"
                >
                  <div className="h-8 w-8 rounded text-cyan-950 font-black flex items-center justify-center shrink-0 bg-gradient-to-br from-cyan-400 to-blue-600 shadow-sm group-hover:scale-110 transition-transform">
                    {action.step}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-[11px] font-bold text-slate-900 tracking-wider font-mono">{action.label}</p>
                    <p className="text-[9px] text-blue-600/80 font-mono uppercase truncate">{action.desc}</p>
                  </div>
                  <ChevronRight className="h-4 w-4 text-slate-400 group-hover:text-blue-600 transition-colors shrink-0 group-hover:translate-x-1" />
                </Link>
              ))}
            </div>
          </div>

          {/* Projects */}
          <div className="tech-glass rounded-xl p-6">
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-sm font-bold text-slate-900 uppercase tracking-widest flex items-center gap-2">
                <FolderKanban className="h-4 w-4 text-emerald-600" />
                数据舱 (Projects)
              </h2>
              <Link href="/projects">
                <Button variant="ghost" size="sm" className="h-6 px-2 text-[10px] font-mono tracking-widest text-blue-500 hover:text-slate-600 hover:bg-blue-100 border border-blue-100">
                  VIEW_ALL
                </Button>
              </Link>
            </div>
            
            {projects.length > 0 ? (
              <div className="space-y-3">
                {projects.slice(0, 5).map((p) => (
                  <Link
                    key={p.id}
                    href={`/projects?id=${p.id}`}
                    className="block p-3.5 rounded bg-white/60 border border-blue-100 hover:border-cyan-400/50 hover:shadow-sm transition-all relative overflow-hidden group"
                  >
                    <div className="absolute left-0 top-0 bottom-0 w-1 bg-gradient-to-b from-emerald-400 to-cyan-500 opacity-0 group-hover:opacity-100 transition-opacity"></div>
                    <p className="font-bold text-xs text-slate-800 tracking-wide">{p.name}</p>
                    <div className="flex items-center gap-2 mt-2">
                      {p.industry && (
                        <span className="text-[9px] px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-600 border border-emerald-100 font-mono tracking-widest uppercase">
                          {p.industry}
                        </span>
                      )}
                      <span className="text-[9px] font-mono text-slate-400/60">
                        {new Date(p.created_at).toLocaleDateString()}
                      </span>
                    </div>
                  </Link>
                ))}
              </div>
            ) : (
              <div className="text-center py-8 border-dashed border border-blue-100 rounded bg-white/40">
                <p className="text-[10px] font-mono text-blue-600/80 tracking-widest">DIR_EMPTY</p>
                <Link href="/projects">
                  <Button size="sm" className="mt-4 h-7 text-[10px] bg-blue-50 text-blue-600 border border-blue-300/50 hover:bg-blue-100 shadow-sm">
                    INIT_PROJECT
                  </Button>
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

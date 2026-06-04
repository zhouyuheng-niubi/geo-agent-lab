"use client";

import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  HeartPulse, Loader2, CheckCircle2, XCircle, AlertCircle,
  Search, Sparkles, ArrowRight, BarChart3,
} from "lucide-react";
import { geoHealthApi } from "@/lib/api";
import { cn } from "@/lib/utils";

interface HealthDimension {
  name: string;
  score: number;
  status: "pass" | "warn" | "fail";
  detail: string;
  category: string;
}

const CATEGORY_LABELS: Record<string, string> = {
  technical: "技术基础",
  content: "内容结构",
  authority: "权威信号",
  multimodal: "多模态",
};

const CATEGORY_COLORS: Record<string, string> = {
  technical: "text-blue-500",
  content: "text-purple-500",
  authority: "text-amber-500",
  multimodal: "text-emerald-500",
};

export default function HealthPage() {
  const [url, setUrl] = useState("");
  const [checking, setChecking] = useState(false);
  const [dimensions, setDimensions] = useState<HealthDimension[] | null>(null);
  const [overallScore, setOverallScore] = useState(0);
  const [priorityActions, setPriorityActions] = useState<string[]>([]);

  const handleCheck = async () => {
    if (!url.trim()) return;
    setChecking(true);
    setDimensions(null);

    try {
      const res = await geoHealthApi.check({ url });
      setDimensions(res.data.dimensions as HealthDimension[]);
      setOverallScore(res.data.overall_score);
      setPriorityActions(res.data.priority_actions || []);
    } catch (e) {
      console.error("Health check failed", e);
      // Show fallback results
      setDimensions([
        { name: "robots.txt 配置", score: 50, status: "warn", detail: "无法连接后端，请检查服务状态", category: "technical" },
      ]);
      setOverallScore(50);
    } finally {
      setChecking(false);
    }
  };

  const statusIcon = (status: string) => {
    if (status === "pass") return <CheckCircle2 className="h-4 w-4 text-emerald-500" />;
    if (status === "warn") return <AlertCircle className="h-4 w-4 text-amber-500" />;
    return <XCircle className="h-4 w-4 text-red-500" />;
  };

  const scoreColor = (score: number) => {
    if (score >= 80) return "text-emerald-500";
    if (score >= 50) return "text-amber-500";
    return "text-red-500";
  };

  const scoreBgColor = (score: number) => {
    if (score >= 80) return "bg-emerald-500";
    if (score >= 50) return "bg-amber-500";
    return "bg-red-500";
  };

  // Group dimensions by category
  const grouped = dimensions ? Object.entries(
    dimensions.reduce<Record<string, HealthDimension[]>>((acc, d) => {
      const cat = d.category || "content";
      if (!acc[cat]) acc[cat] = [];
      acc[cat].push(d);
      return acc;
    }, {})
  ) : [];

  return (
    <div className="space-y-6 pb-12">
      <div>
        <h1 className="text-3xl font-black tracking-wider text-transparent bg-clip-text bg-gradient-to-r from-emerald-400 via-teal-400 to-cyan-500 drop-shadow-sm uppercase flex items-center gap-3">
          <HeartPulse className="h-8 w-8 text-emerald-600 drop-shadow-sm" />
          GEO 架构探针
        </h1>
        <p className="text-xs font-mono text-emerald-500/80 mt-1 uppercase tracking-[0.3em] ml-11">SYS.STRUCTURAL_DIAGNOSTICS // AI_ENGINE_COMPATIBILITY</p>
      </div>

      {/* URL Input */}
      <div className="tech-glass rounded-xl p-6 border-emerald-100 relative shadow-sm overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,rgba(16,185,129,0.1)_0%,transparent_50%)] pointer-events-none"></div>
        <div className="relative z-10 flex gap-4">
          <div className="flex-1 space-y-2">
            <label className="text-[10px] font-mono tracking-widest text-emerald-500 uppercase flex items-center gap-2"><div className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-pulse"></div> TARGET_NODE_URL (目标基站 URL)</label>
            <Input
              placeholder="https://example.com"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleCheck()}
              className="h-12 bg-slate-50 border-emerald-100 focus-visible:ring-emerald-500 text-emerald-100 font-mono tracking-wider shadow-inner"
            />
          </div>
          <div className="flex items-end">
            <Button onClick={handleCheck} disabled={checking || !url.trim()} className="gap-2 h-12 bg-emerald-50 border border-emerald-600 text-emerald-600 hover:bg-emerald-100 shadow-sm font-mono tracking-widest uppercase transition-all px-6">
              {checking ? <Loader2 className="h-5 w-5 animate-spin" /> : <Search className="h-5 w-5" />}
              {checking ? "SCANNING..." : "INIT_DIAGNOSTIC"}
            </Button>
          </div>
        </div>
      </div>

      {/* Results */}
      {dimensions && (
        <div className="grid lg:grid-cols-4 gap-6">
          {/* Overall Score + Priority Actions */}
          <div className="space-y-6">
            <div className="tech-glass rounded-xl border-emerald-100 relative bg-emerald-50 overflow-hidden group">
              <div className="absolute left-0 top-0 bottom-0 w-1 bg-emerald-500"></div>
              <div className="p-6 text-center">
                <p className="text-[10px] font-mono text-emerald-600 font-bold tracking-widest uppercase mb-2">INTEGRITY_SCORE</p>
                <div className="relative inline-block">
                  <p className={cn("text-7xl font-black font-mono drop-shadow-sm", scoreColor(overallScore))}>
                    {Math.round(overallScore)}
                  </p>
                  <p className="text-[10px] font-mono text-emerald-700 absolute bottom-2 -right-6">/100</p>
                </div>
                <div className="mt-4">
                  <Badge
                    variant="outline"
                    className={cn("text-[10px] font-mono tracking-widest uppercase px-3 py-1", 
                      overallScore >= 80 ? "bg-emerald-50 text-emerald-600 border-emerald-500" : 
                      overallScore >= 60 ? "bg-blue-50 text-blue-600 border-blue-400" : 
                      overallScore >= 40 ? "bg-amber-50 text-amber-600 border-amber-500" : 
                      "bg-rose-50 text-rose-600 border-rose-500")}
                  >
                    {overallScore >= 80 ? "SYS_OPTIMAL" : overallScore >= 60 ? "SYS_NOMINAL" : overallScore >= 40 ? "SYS_DEGRADED" : "SYS_CRITICAL"}
                  </Badge>
                </div>

                <div className="mt-6 pt-4 border-t border-emerald-100 space-y-3 text-left">
                  <div className="flex justify-between items-center text-[11px] font-mono">
                    <span className="text-emerald-700 uppercase tracking-widest">VALIDATED</span>
                    <span className="font-bold text-emerald-600 flex items-center gap-1"><CheckCircle2 className="h-3 w-3" /> {dimensions.filter(r => r.status === "pass").length}</span>
                  </div>
                  <div className="flex justify-between items-center text-[11px] font-mono">
                    <span className="text-amber-700 uppercase tracking-widest">WARNINGS</span>
                    <span className="font-bold text-amber-600 flex items-center gap-1"><AlertCircle className="h-3 w-3" /> {dimensions.filter(r => r.status === "warn").length}</span>
                  </div>
                  <div className="flex justify-between items-center text-[11px] font-mono">
                    <span className="text-rose-700 uppercase tracking-widest">FAILURES</span>
                    <span className="font-bold text-rose-600 flex items-center gap-1"><XCircle className="h-3 w-3" /> {dimensions.filter(r => r.status === "fail").length}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Priority Actions */}
            {priorityActions.length > 0 && (
              <div className="tech-glass rounded-xl p-5 border-amber-100 relative bg-amber-50">
                <div className="flex items-center gap-2 mb-4 pb-2 border-b border-amber-100">
                  <h2 className="text-sm font-bold text-amber-600 uppercase tracking-widest flex items-center gap-2">
                    <Sparkles className="h-4 w-4" />
                    CRITICAL_OVERWRITES
                  </h2>
                </div>
                <div className="space-y-3">
                  {priorityActions.map((action, i) => (
                    <div key={i} className="flex items-start gap-2 p-2 bg-slate-50/80 rounded border border-amber-950/50 text-[11px] font-mono text-amber-100/70 leading-relaxed group hover:bg-slate-50 hover:border-amber-100 transition-all">
                      <ArrowRight className="h-3.5 w-3.5 text-amber-500 mt-0.5 shrink-0 group-hover:rotate-45 transition-transform" />
                      <span>{action}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Dimension Cards grouped by category */}
          <div className="lg:col-span-3 space-y-6">
            {grouped.map(([category, dims]) => (
              <div key={category} className="tech-glass rounded-xl p-5 border-blue-100">
                <div className="flex items-center gap-3 mb-4 pb-3 border-b border-blue-100">
                  <BarChart3 className={cn("h-5 w-5", CATEGORY_COLORS[category] || "text-blue-500")} />
                  <h3 className={cn("text-base font-bold font-mono uppercase tracking-widest", CATEGORY_COLORS[category] || "text-blue-500")}>{CATEGORY_LABELS[category] || category} _MODULE</h3>
                  <Badge variant="outline" className="text-[9px] font-mono bg-blue-50 text-blue-600 border-slate-200 tracking-widest ml-auto">[{dims.length}] VECTORS</Badge>
                </div>
                <div className="grid sm:grid-cols-2 gap-4 mt-2">
                  {dims.map((dim) => (
                    <div key={dim.name} className="p-4 bg-white/60 rounded-xl border border-blue-100 hover:border-blue-300/50 hover:bg-blue-50 transition-all group relative overflow-hidden">
                      <div className="absolute top-0 right-0 p-2 opacity-10 group-hover:opacity-20 transition-opacity">
                         {statusIcon(dim.status)}
                      </div>
                      <div className="flex items-start justify-between mb-3 relative z-10">
                        <div className="flex items-center gap-2">
                          <span className={cn("text-[10px] px-1.5 py-0.5 rounded border font-mono tracking-widest uppercase", 
                            dim.status === 'pass' ? 'border-emerald-100 text-emerald-500 bg-emerald-50' :
                            dim.status === 'warn' ? 'border-amber-100 text-amber-500 bg-amber-50' :
                            'border-rose-900 text-rose-500 bg-rose-50'
                          )}>{dim.status === 'pass' ? 'SYS_OK' : dim.status === 'warn' ? 'SYS_WARN' : 'SYS_ERR'}</span>
                          <span className="text-sm font-bold text-slate-900 tracking-wider truncate" title={dim.name}>{dim.name}</span>
                        </div>
                        <span className={cn("text-lg font-bold font-mono pl-2", scoreColor(dim.score))}>{Math.round(dim.score)}</span>
                      </div>
                      <p className="text-[11px] font-mono text-blue-600/80 mb-3 line-clamp-2 h-8" title={dim.detail}>{dim.detail}</p>
                      
                      <div className="w-full bg-slate-50 rounded h-1.5 overflow-hidden border border-cyan-950/50">
                        <div
                          className={cn("h-full rounded transition-all duration-1000", scoreBgColor(dim.score))}
                          style={{ width: `${dim.score}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

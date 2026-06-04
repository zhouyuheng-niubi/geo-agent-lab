"use client";

import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Radar, Loader2, TrendingUp, TrendingDown, Minus, ArrowRight,
  Sparkles, BarChart3, Users, Crown,
} from "lucide-react";
import api from "@/lib/api";
import { cn } from "@/lib/utils";

interface CompProfile {
  name: string;
  mention_count: number;
  avg_rank: number;
  avg_sentiment: number;
  recommendation_rate: number;
  top_strengths: string[];
  top_weaknesses: string[];
}

interface RadarResult {
  brand_name: string;
  brand_profile: CompProfile;
  competitors: CompProfile[];
  market_insights: string[];
  strategy_suggestions: string[];
}

export default function CompetitorRadarPage() {
  const [brandName, setBrandName] = useState("");
  const [competitors, setCompetitors] = useState("");
  const [industry, setIndustry] = useState("");
  const [scanning, setScanning] = useState(false);
  const [result, setResult] = useState<RadarResult | null>(null);

  const handleScan = async () => {
    if (!brandName.trim() || !competitors.trim()) return;
    setScanning(true);
    setResult(null);

    try {
      const res = await api.post("/competitor/scan", {
        brand_name: brandName,
        competitors: competitors.split(/[,，、]/).map(s => s.trim()).filter(Boolean),
        industry,
        mode: "quick",
      });
      setResult(res.data);
    } catch (e) {
      console.error("Scan failed", e);
    } finally {
      setScanning(false);
    }
  };

  const sentimentIcon = (val: number) => {
    if (val > 0.2) return <TrendingUp className="h-3.5 w-3.5 text-emerald-500" />;
    if (val < -0.2) return <TrendingDown className="h-3.5 w-3.5 text-red-500" />;
    return <Minus className="h-3.5 w-3.5 text-muted-foreground" />;
  };

  const allProfiles = result ? [result.brand_profile, ...result.competitors] : [];
  const maxMention = Math.max(...allProfiles.map(p => p.recommendation_rate || 0), 1);

  return (
    <div className="space-y-6 pb-12">
      <div>
        <h1 className="text-3xl font-black tracking-wider text-transparent bg-clip-text bg-gradient-to-r from-red-400 via-rose-500 to-purple-600 drop-shadow-sm uppercase flex items-center gap-3">
          <Radar className="h-8 w-8 text-rose-500 drop-shadow-sm" />
          竞品情报雷达
        </h1>
        <p className="text-xs font-mono text-rose-600/80 mt-1 uppercase tracking-[0.3em] ml-11">SYS.COMPETITIVE_INTELLIGENCE_SCAN // THREAT_ASSESSMENT</p>
      </div>

      {/* Input */}
      <div className="tech-glass rounded-xl p-6 border-rose-900/30 relative shadow-sm overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,rgba(225,29,72,0.1)_0%,transparent_50%)] pointer-events-none"></div>
        <div className="relative z-10">
          <div className="grid sm:grid-cols-3 gap-6">
            <div className="space-y-2">
              <label className="text-[10px] font-mono tracking-widest text-rose-500 uppercase flex items-center gap-2"><div className="w-1.5 h-1.5 bg-rose-500 rounded-full animate-pulse"></div> HOST_BRAND_ID (我的品牌) *</label>
              <Input className="bg-slate-50 border-rose-900/50 focus-visible:ring-rose-500 text-rose-100 font-mono tracking-wider h-11 shadow-inner" placeholder="E.g., 飞书" value={brandName} onChange={(e) => setBrandName(e.target.value)} />
            </div>
            <div className="space-y-2">
              <label className="text-[10px] font-mono tracking-widest text-purple-500 uppercase flex items-center gap-2"><div className="w-1.5 h-1.5 bg-purple-500 rounded-full"></div> TARGET_ENTITIES (竞品) *</label>
              <Input className="bg-slate-50 border-purple-900/50 focus-visible:ring-purple-500 text-purple-100 font-mono tracking-wider h-11 shadow-inner" placeholder="钉钉, 企业微信, Slack" value={competitors} onChange={(e) => setCompetitors(e.target.value)} />
            </div>
            <div className="space-y-2">
              <label className="text-[10px] font-mono tracking-widest text-slate-400 uppercase flex items-center gap-2"><div className="w-1.5 h-1.5 bg-slate-500 rounded-full"></div> SECTOR_SCOPE (领域/行业)</label>
              <Input className="bg-slate-50 border-slate-800 focus-visible:ring-slate-500 text-slate-200 font-mono tracking-wider h-11 shadow-inner" placeholder="E.g., 企业协作" value={industry} onChange={(e) => setIndustry(e.target.value)} />
            </div>
          </div>
          <Button className="w-full mt-6 h-12 bg-rose-50 border border-rose-600 text-rose-600 hover:bg-rose-900 shadow-sm font-mono tracking-widest uppercase transition-all hover:scale-[1.01]" onClick={handleScan} disabled={scanning || !brandName.trim() || !competitors.trim()}>
            {scanning ? <Loader2 className="h-5 w-5 animate-spin mr-3" /> : <Radar className="h-5 w-5 mr-3" />}
            {scanning ? "INITIATING_DEEP_SCAN..." : "EXECUTE_RADAR_SWEEP()"}
          </Button>
        </div>
      </div>

      {/* Results */}
      {result && (
        <div className="space-y-6">
          {/* Rankings Comparison */}
          <div className="tech-glass rounded-xl p-5 border-blue-100 relative">
            <div className="flex items-center gap-2 mb-5 pb-3 border-b border-blue-100">
               <h2 className="text-sm font-bold text-blue-600 uppercase tracking-widest flex items-center gap-2"><BarChart3 className="h-4 w-4" /> AI 声量全景拓扑 (TOPOLOGY_MAP)</h2>
            </div>
            <div className="space-y-5">
              {allProfiles
                .sort((a, b) => (b.recommendation_rate || 0) - (a.recommendation_rate || 0))
                .map((p, i) => {
                  const isBrand = p.name.toLowerCase() === result.brand_name.toLowerCase();
                  return (
                    <div key={p.name} className="space-y-2">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          {i === 0 ? <Crown className="h-4 w-4 text-amber-600 drop-shadow-sm" /> : <div className="w-4 text-center text-[10px] text-slate-400 font-mono">{i + 1}</div>}
                          <span className={cn("text-sm font-bold tracking-wider", isBrand ? "text-rose-600" : "text-slate-800")}>
                            {p.name}
                          </span>
                          {isBrand && <Badge className="text-[9px] h-5 bg-rose-50 text-rose-600 border-rose-800 font-mono tracking-widest uppercase px-2">HOST_SYS</Badge>}
                        </div>
                        <div className="flex items-center gap-4 text-xs font-mono">
                          <span className="text-blue-500/80 tracking-widest">REC_RATE: <span className={cn("font-bold text-base", isBrand ? "text-rose-300" : "text-slate-600")}>{p.recommendation_rate || 0}%</span></span>
                          <div className="bg-white p-1 rounded-full border border-blue-100">{sentimentIcon(p.avg_sentiment || 0)}</div>
                        </div>
                      </div>
                      <div className="w-full bg-slate-50 rounded h-2 overflow-hidden border border-cyan-950/50 p-px">
                        <div
                          className={cn("h-full rounded transition-all duration-1000", isBrand ? "bg-rose-500 shadow-sm" : "bg-cyan-500 shadow-sm")}
                          style={{ width: `${Math.max(5, (p.recommendation_rate || 0) / maxMention * 100)}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
            </div>
          </div>

          {/* Profile Cards */}
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {allProfiles.map((p) => {
              const isBrand = p.name.toLowerCase() === result.brand_name.toLowerCase();
              return (
                <div key={p.name} className={cn("tech-glass rounded-xl p-5 relative overflow-hidden group transition-all duration-300", isBrand ? "border-rose-500/50 shadow-sm bg-rose-50" : "border-blue-100 hover:border-blue-300/50 hover:shadow-sm")}>
                  <div className={cn("absolute left-0 top-0 bottom-0 w-1", isBrand ? "bg-rose-500" : "bg-cyan-600/50 group-hover:bg-cyan-400 transition-colors")}></div>
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-2">
                       <Users className={cn("h-4 w-4", isBrand ? "text-rose-600" : "text-blue-600")} />
                       <span className={cn("text-base font-bold", isBrand ? "text-rose-100" : "text-slate-900")}>{p.name}</span>
                    </div>
                    {isBrand && <span className="text-[9px] px-1.5 py-0.5 rounded border border-rose-900 text-rose-600 bg-rose-50 font-mono tracking-widest uppercase">HOST</span>}
                  </div>
                  
                  <div className="grid grid-cols-2 gap-3 text-xs mb-4">
                    <div className="bg-white/60 rounded-lg p-3 text-center border border-blue-100">
                      <p className="text-[9px] font-mono tracking-widest text-blue-600 uppercase mb-1">REC_RATE</p>
                      <p className={cn("text-xl font-bold font-mono", isBrand ? "text-rose-600" : "text-slate-600")}>{p.recommendation_rate || 0}%</p>
                    </div>
                    <div className="bg-white/60 rounded-lg p-3 text-center border border-blue-100">
                      <p className="text-[9px] font-mono tracking-widest text-blue-600 uppercase mb-1">SYS_RANK</p>
                      <p className={cn("text-xl font-bold font-mono", isBrand ? "text-rose-600" : "text-slate-600")}>#{p.avg_rank || "—"}</p>
                    </div>
                  </div>
                  
                  {(p.top_strengths?.length > 0 || p.top_weaknesses?.length > 0) && (
                    <div className="mt-4 pt-4 border-t border-blue-100 space-y-2">
                      {p.top_strengths?.slice(0, 2).map((s, i) => (
                        <p key={i} className="text-[11px] text-emerald-600 leading-tight flex items-start gap-1.5">
                          <span className="text-emerald-500 shrink-0 text-[10px]">{'[+]'}</span> {s}
                        </p>
                      ))}
                      {p.top_weaknesses?.slice(0, 1).map((w, i) => (
                        <p key={i} className="text-[11px] text-rose-600 leading-tight flex items-start gap-1.5">
                          <span className="text-rose-500 shrink-0 text-[10px]">{'[-]'}</span> {w}
                        </p>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Insights & Strategy */}
          <div className="grid lg:grid-cols-2 gap-6">
            <div className="tech-glass rounded-xl p-5 border-amber-100 relative bg-amber-50">
              <div className="flex items-center gap-2 mb-4 pb-2 border-b border-amber-100">
                <h2 className="text-sm font-bold text-amber-600 uppercase tracking-widest flex items-center gap-2"><Sparkles className="h-4 w-4" /> 市场探针数据 (MARKET_PROBE)</h2>
              </div>
              <div className="space-y-3">
                {result.market_insights.map((m, i) => (
                  <p key={i} className="text-[12px] font-mono leading-relaxed text-amber-100/70 flex items-start gap-2 p-2 bg-white/40 rounded border border-amber-950">
                    <span className="text-amber-500 mt-0.5 shrink-0 select-none">{'>'}</span> {m}
                  </p>
                ))}
              </div>
            </div>

            <div className="tech-glass rounded-xl p-5 border-emerald-100 relative bg-gradient-to-br from-emerald-950/10 to-transparent shadow-inner">
              <div className="flex items-center gap-2 mb-4 pb-2 border-b border-emerald-100">
                <h2 className="text-sm font-bold text-emerald-600 uppercase tracking-widest flex items-center gap-2"><ArrowRight className="h-4 w-4" /> 战略超频协议 (STRATEGY_OVERRIDE)</h2>
              </div>
              <div className="space-y-3">
                {result.strategy_suggestions.map((s, i) => (
                  <p key={i} className="text-[12px] font-mono leading-relaxed text-emerald-100/80 flex items-start gap-2 p-2 bg-white/40 rounded border border-emerald-950">
                    <ArrowRight className="h-3 w-3 text-emerald-500 mt-1 shrink-0" /> <span className="flex-1">{s}</span>
                  </p>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

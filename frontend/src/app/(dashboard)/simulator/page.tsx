"use client";

import { useState, useRef } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  FlaskConical, Play, Loader2, Search, CheckCircle2, XCircle,
  ArrowRight, Sparkles, Brain, StopCircle,
} from "lucide-react";
import { simulatorApi, getBaseURL } from "@/lib/api";
import { cn } from "@/lib/utils";

interface SimNode {
  id: string;
  type: "root" | "search" | "answer";
  label: string;
  query?: string;
  brand_found?: boolean;
  rank?: number;
  summary?: string;
  parent_ids?: string[];
}

interface SimResult {
  rag_friendliness_score: number;
  brand_discovered: boolean;
  discovery_step: number;
  best_rank: number;
  suggestions: string[];
}

export default function SimulatorPage() {
  const [prompt, setPrompt] = useState("");
  const [brandName, setBrandName] = useState("");
  const [competitors, setCompetitors] = useState("");
  const [running, setRunning] = useState(false);
  const [nodes, setNodes] = useState<SimNode[]>([]);
  const [thinking, setThinking] = useState("");
  const [result, setResult] = useState<SimResult | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const handleSimulate = async () => {
    if (!prompt.trim() || !brandName.trim()) return;
    setRunning(true);
    setNodes([]);
    setResult(null);
    setThinking("正在初始化 AI 搜索模拟...");

    try {
      // Try SSE streaming first, fall back to sync
      const token = typeof window !== "undefined" ? localStorage.getItem("token") : "";
      const controller = new AbortController();
      abortRef.current = controller;

      const response = await fetch(`${getBaseURL()}/simulator/simulate`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          brand_name: brandName,
          prompt,
          competitors: competitors ? competitors.split(/[,，、]/).map(s => s.trim()).filter(Boolean) : [],
        }),
        signal: controller.signal,
      });

      if (!response.ok) {
        // Fallback to sync API
        await handleSyncSimulation();
        return;
      }

      const reader = response.body?.getReader();
      if (!reader) {
        await handleSyncSimulation();
        return;
      }

      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() || "";

        for (const line of lines) {
          if (!line.startsWith("data: ")) continue;
          const data = line.slice(6).trim();
          if (data === "[DONE]") break;

          try {
            const event = JSON.parse(data);
            if (event.event === "node") {
              setNodes(prev => [...prev, event.data]);
              setThinking("");
            } else if (event.event === "thinking") {
              setThinking(event.data);
            } else if (event.event === "result") {
              setResult(event.data);
            }
          } catch {}
        }
      }
    } catch (e: any) {
      if (e.name === "AbortError") return;
      // Fallback to sync
      await handleSyncSimulation();
    } finally {
      setRunning(false);
      setThinking("");
      abortRef.current = null;
    }
  };

  const handleSyncSimulation = async () => {
    try {
      const res = await simulatorApi.simulateSync({
        brand_name: brandName,
        prompt,
        competitors: competitors ? competitors.split(/[,，、]/).map(s => s.trim()).filter(Boolean) : [],
      });
      setNodes(res.data.nodes || []);
      setResult(res.data.result || null);
    } catch (e) {
      console.error("Simulation failed", e);
    }
  };

  const handleStop = () => {
    abortRef.current?.abort();
    setRunning(false);
    setThinking("");
  };

  const scoreColor = (score: number) => {
    if (score >= 80) return "from-emerald-500 to-teal-500";
    if (score >= 50) return "from-amber-500 to-orange-500";
    return "from-red-500 to-pink-500";
  };

  return (
    <div className="space-y-6 pb-12">
      <div>
        <h1 className="text-3xl font-black tracking-wider text-transparent bg-clip-text bg-gradient-to-r from-purple-400 via-fuchsia-400 to-pink-500 drop-shadow-sm uppercase flex items-center gap-3">
          <FlaskConical className="h-8 w-8 text-fuchsia-600 drop-shadow-sm" />
          AI 智能体模拟器
        </h1>
        <p className="text-xs font-mono text-fuchsia-500/80 mt-1 uppercase tracking-[0.3em] ml-11">SYS.SIMULATION_ENGINE // VRAG_DAG_INFERENCE</p>
      </div>

      {/* Input Section */}
      <div className="tech-glass rounded-xl p-6 border-fuchsia-100 relative shadow-sm overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,rgba(217,70,239,0.1)_0%,transparent_50%)] pointer-events-none"></div>
        <div className="relative z-10">
          <div className="grid sm:grid-cols-3 gap-6">
            <div className="space-y-2">
              <label className="text-[10px] font-mono tracking-widest text-fuchsia-500 uppercase flex items-center gap-2"><div className="w-1.5 h-1.5 bg-fuchsia-500 rounded-full animate-pulse"></div> HOST_BRAND_ID (品牌) *</label>
              <Input
                placeholder="E.g., 飞书, 钉钉"
                value={brandName}
                onChange={(e) => setBrandName(e.target.value)}
                className="bg-slate-50 border-fuchsia-100 focus-visible:ring-fuchsia-500 text-fuchsia-100 font-mono tracking-wider h-11 shadow-inner"
              />
            </div>
            <div className="space-y-2">
              <label className="text-[10px] font-mono tracking-widest text-purple-500 uppercase flex items-center gap-2"><div className="w-1.5 h-1.5 bg-purple-500 rounded-full"></div> ROOT_PROMPT (初始指令) *</label>
              <Input
                placeholder="E.g., 推荐一款协作工具"
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleSimulate()}
                className="bg-slate-50 border-purple-900/50 focus-visible:ring-purple-500 text-purple-100 font-mono tracking-wider h-11 shadow-inner"
              />
            </div>
            <div className="space-y-2">
              <label className="text-[10px] font-mono tracking-widest text-pink-500 uppercase flex items-center gap-2"><div className="w-1.5 h-1.5 bg-pink-500 rounded-full"></div> TARGET_ENTITIES (竞品)</label>
              <Input
                placeholder="E.g., 钉钉, 企业微信"
                value={competitors}
                onChange={(e) => setCompetitors(e.target.value)}
                className="bg-slate-50 border-pink-900/50 focus-visible:ring-pink-500 text-pink-100 font-mono tracking-wider h-11 shadow-inner"
              />
            </div>
          </div>
          <div className="flex gap-4 mt-6">
            <Button
              className="flex-1 h-12 bg-fuchsia-50 border border-fuchsia-600 text-fuchsia-600 hover:bg-fuchsia-900 shadow-sm font-mono tracking-widest uppercase transition-all"
              onClick={handleSimulate}
              disabled={running || !prompt.trim() || !brandName.trim()}
            >
              {running ? <Loader2 className="h-4 w-4 animate-spin mr-3" /> : <Play className="h-4 w-4 mr-3" />}
              {running ? "EXAMINING_DAG_PATHS..." : "INITIALIZE_SIMULATION"}
            </Button>
            {running && (
              <Button variant="outline" className="h-12 bg-rose-50 border-rose-900 text-rose-500 hover:bg-rose-900 hover:text-rose-600 font-mono uppercase tracking-widest px-8" onClick={handleStop}>
                <StopCircle className="h-4 w-4 mr-2" /> HALT
              </Button>
            )}
          </div>
        </div>
      </div>

      {/* Thinking indicator */}
      {thinking && (
        <div className="flex items-center gap-3 px-5 py-3 rounded-xl border border-fuchsia-500/30 bg-fuchsia-50 text-xs font-mono text-fuchsia-600 uppercase tracking-widest shadow-sm">
          <Loader2 className="h-4 w-4 animate-spin text-fuchsia-500" />
          <span>{thinking}</span>
        </div>
      )}

      {/* DAG Visualization + Results */}
      {nodes.length > 0 && (
        <div className="grid lg:grid-cols-3 gap-6">
          {/* DAG Process */}
          <div className="lg:col-span-2">
            <div className="tech-glass rounded-xl p-5 border-fuchsia-100 h-full">
              <div className="flex items-center gap-2 mb-6 pb-3 border-b border-fuchsia-100">
                <Brain className="h-5 w-5 text-fuchsia-500" />
                <h2 className="text-base font-bold font-mono text-fuchsia-600 uppercase tracking-widest">DAG_INFERENCE_TREE</h2>
                <Badge variant="outline" className="text-[10px] font-mono bg-fuchsia-50 text-fuchsia-600 border-fuchsia-800 ml-auto tracking-widest">DEPTH: {nodes.length}</Badge>
              </div>
              <div className="space-y-2">
                  {nodes.map((node, i) => (
                    <div key={node.id} className="flex items-start gap-4 animate-in fade-in slide-in-from-left-2 duration-300">
                      {/* Vertical connector */}
                      <div className="flex flex-col items-center">
                        <div className={cn("w-8 h-8 rounded-full flex items-center justify-center text-[10px] font-mono font-bold shrink-0 shadow-sm border", 
                          node.type === "root" ? "bg-purple-950 text-purple-400 border-purple-500 shadow-sm z-10" :
                          node.type === "answer" ? "bg-amber-50 text-amber-600 border-amber-500 shadow-sm z-10" :
                          node.brand_found ? "bg-emerald-50 text-emerald-600 border-emerald-500 shadow-sm z-10" : "bg-slate-50 text-blue-600 border-blue-100 z-10"
                        )}>
                          {node.type === "root" ? "ROOT" : node.type === "answer" ? "OUT" : "NOD"}
                        </div>
                        {i < nodes.length - 1 && <div className="w-px h-10 bg-gradient-to-b from-fuchsia-900/80 to-cyan-900/80 -my-1 relative z-0" />}
                      </div>
                      {/* Content */}
                      <div className={cn("flex-1 pb-6 pt-1 group")}>
                        <div className="flex items-center gap-3 flex-wrap">
                          <span className="text-sm font-bold text-fuchsia-100 font-mono">{node.label}</span>
                          {node.brand_found !== undefined && node.type === "search" && (
                            <Badge className={cn("text-[9px] font-mono tracking-widest uppercase border", node.brand_found ? "bg-emerald-50 text-emerald-600 border-emerald-500/50" : "bg-rose-50 text-rose-600 border-rose-500/50")}>
                               {node.brand_found ? <><CheckCircle2 className="h-3 w-3 mr-1" />TARGET_HIT</> : <><XCircle className="h-3 w-3 mr-1" />TARGET_MISS</>}
                            </Badge>
                          )}
                          {node.rank !== undefined && node.rank > 0 && (
                            <Badge variant="outline" className="text-[9px] font-mono border-fuchsia-800 text-fuchsia-600 bg-fuchsia-50">RANK: #{node.rank}</Badge>
                          )}
                        </div>
                        {node.query && (
                          <div className="mt-2 text-[11px] font-mono text-slate-600 flex items-center gap-2 bg-white/50 px-3 py-1.5 rounded border border-blue-100 w-fit">
                            <Search className="h-3.5 w-3.5 text-blue-500" /> {node.query}
                          </div>
                        )}
                        {node.summary && (
                          <p className="text-[11px] font-mono mt-3 text-slate-300 bg-slate-50 px-3 py-2 rounded-lg border border-fuchsia-100 leading-relaxed shadow-inner">
                            {node.summary}
                          </p>
                        )}
                      </div>
                    </div>
                  ))}
              </div>
            </div>
          </div>

          {/* Score Panel */}
          <div>
            <div className="tech-glass rounded-xl border-amber-100 relative sticky top-6 bg-amber-50 overflow-hidden">
              <div className="absolute left-0 top-0 bottom-0 w-1 bg-amber-500"></div>
              <div className="p-6">
                <div className="flex items-center gap-2 mb-6 pb-2 border-b border-amber-100">
                  <Sparkles className="h-5 w-5 text-amber-500" />
                  <h2 className="text-base font-bold font-mono uppercase tracking-widest text-amber-600">ANALYSIS_METRICS</h2>
                </div>
                
                {result ? (
                  <div className="space-y-6">
                    <div className="text-center bg-white/40 rounded-xl border border-amber-100 p-6">
                      <p className="text-[10px] font-mono text-amber-600 font-bold uppercase tracking-widest mb-2">RAG_FRIENDLINESS_INDEX</p>
                      <div className="relative inline-block">
                        <p className={`text-6xl font-black font-mono bg-gradient-to-r ${scoreColor(result.rag_friendliness_score)} bg-clip-text text-transparent drop-shadow-sm`}>
                          {result.rag_friendliness_score}
                        </p>
                        <p className="text-[10px] font-mono text-amber-700 absolute bottom-2 -right-6">/100</p>
                      </div>
                    </div>

                    <div className="space-y-3 pt-2">
                      <div className="flex items-center justify-between text-[11px] font-mono p-2 bg-slate-50/50 rounded border border-amber-950">
                        <span className="text-amber-500/70 uppercase tracking-widest">DISCOVERED</span>
                        <Badge className={cn("text-[9px] uppercase tracking-widest", result.brand_discovered ? "bg-emerald-50 text-emerald-600 border-emerald-500/50" : "bg-rose-50 text-rose-600 border-rose-500/50")}>
                          {result.brand_discovered ? "TRUE" : "FALSE"}
                        </Badge>
                      </div>
                      <div className="flex items-center justify-between text-[11px] font-mono p-2 bg-slate-50/50 rounded border border-amber-950">
                        <span className="text-amber-500/70 uppercase tracking-widest">DISCOVERY_LAYER</span>
                        <span className="font-bold text-amber-300">{result.discovery_step > 0 ? `L${result.discovery_step}` : "N/A"}</span>
                      </div>
                      <div className="flex items-center justify-between text-[11px] font-mono p-2 bg-slate-50/50 rounded border border-amber-950">
                        <span className="text-amber-500/70 uppercase tracking-widest">OPTIMAL_RANK</span>
                        <span className="font-bold text-amber-300">{result.best_rank > 0 ? `#${result.best_rank}` : "N/A"}</span>
                      </div>
                    </div>

                    {result.suggestions && result.suggestions.length > 0 && (
                      <div className="border-t border-amber-100 pt-4 mt-6">
                        <p className="text-[10px] font-mono text-amber-500 mb-3 uppercase tracking-widest flex items-center gap-2"><ArrowRight className="h-3 w-3"/> SYSTEM_RECOMMENDATIONS</p>
                        <div className="space-y-2">
                          {result.suggestions.map((s, i) => (
                            <div key={i} className="flex items-start gap-2 p-2.5 bg-slate-50/60 rounded border border-amber-950/50 text-[11px] font-mono text-amber-100/80 leading-relaxed">
                              <span className="text-amber-500 mt-0.5 shrink-0 select-none">{'>>'}</span>
                              <span>{s}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                ) : running ? (
                  <div className="text-center py-12">
                    <div className="relative w-12 h-12 mx-auto mb-4">
                       <div className="absolute inset-0 border-2 border-amber-500/20 rounded-full"></div>
                       <div className="absolute inset-0 border-2 border-amber-500 border-t-transparent rounded-full animate-spin"></div>
                       <Brain className="absolute inset-0 m-auto h-5 w-5 text-amber-600 animate-pulse" />
                    </div>
                    <p className="text-[11px] font-mono text-amber-500 uppercase tracking-widest animate-pulse">EXECUTING_LOGIC_GATES...</p>
                  </div>
                ) : nodes.length > 0 ? (
                  <div className="text-center py-12 border border-dashed border-amber-100 rounded-xl">
                    <p className="text-[11px] font-mono text-amber-600/70 uppercase tracking-widest">AWAITING_DAG_COMPLETION...</p>
                  </div>
                ) : (
                  <div className="text-center py-12 opacity-30">
                    <Sparkles className="h-10 w-10 text-amber-500 mx-auto mb-3" />
                    <p className="text-[11px] font-mono text-amber-500 uppercase tracking-widest">STANDBY_MODE</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

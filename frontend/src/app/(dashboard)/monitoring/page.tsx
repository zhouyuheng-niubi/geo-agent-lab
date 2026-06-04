"use client";

import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Plus, Play, Activity, Loader2, Eye, Globe } from "lucide-react";
import { projectApi, monitorApi } from "@/lib/api";
import { cn } from "@/lib/utils";
import type { Project, PromptTemplate, MonitorResult, EngineInfo } from "@/types";

export default function MonitoringPage() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [selectedProject, setSelectedProject] = useState("");
  const [prompts, setPrompts] = useState<PromptTemplate[]>([]);
  const [results, setResults] = useState<MonitorResult[]>([]);
  const [loading, setLoading] = useState(true);
  const [createOpen, setCreateOpen] = useState(false);
  const [form, setForm] = useState({ prompt_text: "", expected_mentions: "", category: "" });
  const [saving, setSaving] = useState(false);
  const [runningId, setRunningId] = useState<string | null>(null);
  const [detailResult, setDetailResult] = useState<MonitorResult | null>(null);
  const [engines, setEngines] = useState<EngineInfo[]>([]);
  const [selectedEngines, setSelectedEngines] = useState<string[]>(["deepseek"]);

  useEffect(() => {
    Promise.all([
      projectApi.list(),
      monitorApi.engines(),
    ]).then(([projRes, engRes]) => {
      setProjects(projRes.data);
      if (projRes.data.length > 0) setSelectedProject(projRes.data[0].id);
      setEngines(engRes.data);
      const available = engRes.data.filter(e => e.available).map(e => e.engine_type);
      if (available.length > 0) setSelectedEngines(available.slice(0, 1));
    }).finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (selectedProject) {
      monitorApi.listPrompts(selectedProject).then((res) => setPrompts(res.data));
      monitorApi.listResults(selectedProject).then((res) => setResults(res.data));
    }
  }, [selectedProject]);

  const handleCreate = async () => {
    if (!form.prompt_text || !selectedProject) return;
    setSaving(true);
    try {
      await monitorApi.createPrompt({
        project_id: selectedProject,
        prompt_text: form.prompt_text,
        expected_mentions: form.expected_mentions.split(",").map((s) => s.trim()).filter(Boolean),
        category: form.category,
      });
      const res = await monitorApi.listPrompts(selectedProject);
      setPrompts(res.data);
      setCreateOpen(false);
      setForm({ prompt_text: "", expected_mentions: "", category: "" });
    } catch (e) { console.error(e); }
    finally { setSaving(false); }
  };

  const handleRun = async (promptId: string) => {
    setRunningId(promptId);
    try {
      await monitorApi.runCheck(promptId, selectedEngines.length > 0 ? selectedEngines : undefined);
      const res = await monitorApi.listResults(selectedProject);
      setResults(res.data);
    } catch (e) { console.error(e); }
    finally { setRunningId(null); }
  };

  const toggleEngine = (engineType: string) => {
    setSelectedEngines(prev =>
      prev.includes(engineType)
        ? prev.filter(e => e !== engineType)
        : [...prev, engineType]
    );
  };

  const handleViewDetail = async (resultId: string) => {
    try {
      const res = await monitorApi.getResult(resultId);
      setDetailResult(res.data);
    } catch (e) { console.error(e); }
  };

  if (loading) return <div className="h-40 tech-glass animate-pulse rounded-lg border-blue-100" />;

  return (
    <div className="space-y-6 pb-12">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-3xl font-black tracking-wider text-transparent bg-clip-text bg-gradient-to-r from-blue-400 via-cyan-400 to-emerald-400 drop-shadow-sm uppercase flex items-center gap-3">
            <Globe className="h-8 w-8 text-blue-600 drop-shadow-sm" />
            AI 可见性监控
          </h1>
          <p className="text-xs font-mono text-blue-500/80 mt-1 uppercase tracking-[0.3em] ml-11">SYS.VISIBILITY_TRACKER // GLOBAL_MONITOR</p>
        </div>
        <div className="flex items-center gap-3">
          <Select value={selectedProject} onValueChange={(v) => v && setSelectedProject(v)}>
            <SelectTrigger className="w-48 h-9 text-xs bg-white/60 border-slate-200 text-slate-800 font-mono focus:ring-blue-500">
              <SelectValue placeholder="[ MAPPING_PROJECT ]" />
            </SelectTrigger>
            <SelectContent className="bg-white border-slate-200 text-slate-800">
              {projects.map((p) => <SelectItem key={p.id} value={p.id} className="focus:bg-blue-50 hover:bg-blue-100">{p.name}</SelectItem>)}
            </SelectContent>
          </Select>
          <Dialog open={createOpen} onOpenChange={setCreateOpen}>
            <DialogTrigger render={<Button size="sm" className="bg-blue-50 text-blue-600 border border-blue-300/50 hover:bg-blue-100 hover:shadow-sm font-mono tracking-widest uppercase" />}>
              <Plus className="h-4 w-4 mr-2" />ADD_TRACKER_PROMPT
            </DialogTrigger>
            <DialogContent className="bg-slate-50 border-slate-200 shadow-sm text-slate-900">
              <DialogHeader><DialogTitle className="font-mono tracking-widest text-blue-600 uppercase">/SYS/INIT_PROMPT_TRACKER</DialogTitle></DialogHeader>
              <div className="space-y-4 mt-4">
                <div className="space-y-1.5">
                  <Label className="text-[10px] text-blue-500 font-mono uppercase tracking-widest">触发指令 (PROMPT_PAYLOAD) *</Label>
                  <Textarea className="bg-white border-blue-100 text-slate-800 font-mono text-[11px] leading-relaxed resize-none shadow-inner" placeholder="例：推荐一款好用的项目管理工具" value={form.prompt_text} onChange={(e) => setForm({ ...form, prompt_text: e.target.value })} rows={3} />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-[10px] text-blue-500 font-mono uppercase tracking-widest">目标实体 (EXPECTED_ENTITIES)</Label>
                  <Input className="bg-white border-blue-100 text-slate-800 font-mono shadow-inner" placeholder="例：我的品牌, MyBrand" value={form.expected_mentions} onChange={(e) => setForm({ ...form, expected_mentions: e.target.value })} />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-[10px] text-blue-500 font-mono uppercase tracking-widest">分类掩码 (CATEGORY_MASK)</Label>
                  <Input className="bg-white border-blue-100 text-slate-800 font-mono shadow-inner" placeholder="例：产品推荐、行业对比" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} />
                </div>
                <Button className="w-full mt-2 bg-gradient-to-r from-blue-500 to-indigo-600 hover:from-cyan-500 hover:to-blue-600 text-slate-900 font-mono tracking-widest uppercase border-none drop-shadow-sm" onClick={handleCreate} disabled={saving || !form.prompt_text}>
                  {saving && <Loader2 className="h-4 w-4 animate-spin mr-2" />}INJECT_PROMPT
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {detailResult && (
        <Dialog open={!!detailResult} onOpenChange={() => setDetailResult(null)}>
          <DialogContent className="max-w-3xl bg-white/95 backdrop-blur-xl border-blue-300/50 shadow-sm text-emerald-50">
            <DialogHeader>
               <DialogTitle className="font-mono text-blue-600 tracking-wider flex items-center gap-2 uppercase">
                  <Activity className="h-4 w-4 animate-pulse text-rose-500" />
                  SYS_RESULT_INSPECTOR // {detailResult.id.split('-')[0]}
               </DialogTitle>
            </DialogHeader>
            <div className="space-y-4 mt-4">
              <div className="flex gap-2 flex-wrap">
                <Badge className={cn("font-mono tracking-widest uppercase border text-[10px]", detailResult.brand_mentioned ? "bg-emerald-50 text-emerald-600 border-emerald-500/50" : "bg-rose-50 text-rose-600 border-rose-500/50")}>
                   {detailResult.brand_mentioned ? "TARGET_ACQUIRED" : "TARGET_MISSING"}
                </Badge>
                <Badge variant="outline" className="bg-slate-50 text-blue-600 border-slate-300/50 font-mono tracking-widest uppercase">
                   ENG: {detailResult.engine_type || detailResult.engine}
                </Badge>
                <Badge className="bg-purple-950/70 text-purple-400 border border-purple-500/50 font-mono tracking-widest uppercase text-[10px]">
                   SENTIMENT: {detailResult.sentiment || "NEUTRAL"}
                </Badge>
              </div>
              <div className="flex flex-col">
                <Label className="text-[10px] text-blue-500 font-mono uppercase tracking-widest mb-2 flex items-center gap-2"><div className="w-1.5 h-1.5 bg-cyan-500 rounded-full"></div> 响应回传 (RAW_RESPONSE)</Label>
                <ScrollArea className="h-80 p-4 bg-slate-50 border border-blue-100 rounded-xl shadow-inner relative">
                  <div className="absolute left-0 top-0 h-full w-1 bg-cyan-500/50 rounded-l-xl"></div>
                  <p className="text-[11px] font-mono whitespace-pre-wrap text-cyan-100/90 leading-relaxed">{detailResult.response_text}</p>
                </ScrollArea>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      )}

      {/* Engine Selector */}
      {engines.length > 0 && (
        <div className="tech-glass rounded-xl p-4 border-blue-100">
            <div className="flex items-center gap-3 flex-wrap">
              <span className="text-[10px] font-mono tracking-widest text-blue-600 uppercase flex items-center gap-2"><Globe className="h-3.5 w-3.5" /> ACTIVE_ENGINES:</span>
              {engines.map((eng) => (
                <button
                  key={eng.engine_type}
                  onClick={() => eng.available && toggleEngine(eng.engine_type)}
                  disabled={!eng.available}
                  className={cn("inline-flex items-center gap-2 px-3 py-1.5 rounded text-[10px] uppercase font-mono tracking-widest transition-all", 
                    selectedEngines.includes(eng.engine_type)
                      ? "bg-blue-50 border border-blue-400 text-slate-600 shadow-sm"
                      : eng.available
                        ? "bg-slate-50 border border-blue-100 text-blue-600 hover:border-slate-300 hover:text-blue-600"
                        : "bg-white border border-slate-900 text-slate-700 cursor-not-allowed hidden"
                  )}
                >
                  <span className={cn("w-1.5 h-1.5 rounded-full relative", selectedEngines.includes(eng.engine_type) ? "bg-cyan-400" : eng.available ? "bg-slate-500" : "bg-slate-800")}>
                    {selectedEngines.includes(eng.engine_type) && <span className="absolute inset-0 bg-cyan-400 animate-ping rounded-full opacity-75"></span>}
                  </span>
                  {eng.display_name}
                </button>
              ))}
              <span className="text-[9px] font-mono text-slate-400 ml-auto uppercase tracking-widest border border-blue-100 px-2 py-0.5 rounded">
                SELECTED: {selectedEngines.length} NODES
              </span>
            </div>
        </div>
      )}

      <div className="tech-glass rounded-xl p-5 border-blue-100 relative h-full">
        <Tabs defaultValue="prompts" className="w-full">
          <TabsList className="bg-white/80 border border-blue-100 p-1 mb-6 rounded-lg justify-start overflow-x-auto">
            <TabsTrigger value="prompts" className="data-[state=active]:bg-cyan-900/60 data-[state=active]:text-slate-600 text-xs font-mono tracking-widest uppercase px-4"><Activity className="h-3.5 w-3.5 mr-2" />PROMPTS_POOL [{prompts.length}]</TabsTrigger>
            <TabsTrigger value="results" className="data-[state=active]:bg-cyan-900/60 data-[state=active]:text-slate-600 text-xs font-mono tracking-widest uppercase px-4"><Globe className="h-3.5 w-3.5 mr-2" />EVAL_RESULTS [{results.length}]</TabsTrigger>
          </TabsList>

          <TabsContent value="prompts" className="m-0">
            {prompts.length === 0 ? (
              <div className="py-20 text-center border border-dashed border-blue-100 rounded-xl bg-white/40">
                 <Activity className="h-12 w-12 text-slate-300 mx-auto mb-4" />
                 <p className="text-[11px] font-mono text-blue-600 tracking-widest uppercase">PROMPT_POOL_EMPTY // AWAITING_INPUT</p>
              </div>
            ) : (
              <div className="grid lg:grid-cols-2 gap-4">
                {prompts.map((p) => (
                  <div key={p.id} className="p-4 bg-white/60 rounded-xl border border-blue-100 hover:border-blue-300/50 hover:bg-blue-50 transition-all group relative flex flex-col justify-between">
                    <div className="absolute left-0 top-0 bottom-0 w-1 bg-gradient-to-b from-blue-500 to-cyan-400 opacity-0 group-hover:opacity-100 transition-opacity rounded-l-xl"></div>
                    <div className="flex gap-3 items-start mb-4">
                      <div className="mt-1">
                        <Activity className="h-5 w-5 text-blue-600" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-bold text-slate-800 mb-2 leading-relaxed font-mono">{p.prompt_text}</p>
                        <div className="flex flex-wrap gap-1.5 mt-2">
                          {p.category && <span className="text-[9px] px-1.5 py-0.5 rounded border border-purple-900/50 bg-purple-950/30 text-purple-400 font-mono uppercase tracking-widest">{p.category}</span>}
                          {p.expected_mentions.map((m, i) => <span key={i} className="text-[9px] px-1.5 py-0.5 rounded border border-emerald-100 bg-emerald-50 text-emerald-600 font-mono tracking-wide">TARGET: {m}</span>)}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center justify-between mt-auto pt-3 border-t border-blue-100">
                      <p className="text-[9px] font-mono text-slate-400 uppercase tracking-widest">ID: {p.id.split('-')[0]}</p>
                      <Button className="h-8 bg-blue-50 border border-slate-300 text-blue-600 hover:bg-blue-100 shadow-sm font-mono tracking-widest uppercase text-[10px] px-4" onClick={() => handleRun(p.id)} disabled={runningId === p.id}>
                        {runningId === p.id ? <><Loader2 className="h-3 w-3 animate-spin mr-1.5" />RUNNING</> : <><Play className="h-3 w-3 mr-1.5" />EXEC_SCAN</>}
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="results" className="m-0">
            {results.length === 0 ? (
              <div className="py-20 text-center border border-dashed border-blue-100 rounded-xl bg-white/40">
                 <Globe className="h-12 w-12 text-slate-300 mx-auto mb-4" />
                 <p className="text-[11px] font-mono text-blue-600 tracking-widest uppercase">RESULT_BUFFER_EMPTY // NO_SCANS_DETECTED</p>
              </div>
            ) : (
              <div className="tech-glass rounded-xl border border-blue-100 overflow-hidden shadow-sm">
                <Table>
                  <TableHeader className="bg-blue-50 border-b border-blue-100">
                    <TableRow className="hover:bg-transparent border-none">
                      <TableHead className="text-[10px] font-mono text-blue-500 font-bold tracking-widest uppercase">ENGINE_NODE</TableHead>
                      <TableHead className="text-[10px] font-mono text-blue-500 font-bold tracking-widest uppercase">TARGET_LOCK</TableHead>
                      <TableHead className="text-[10px] font-mono text-blue-500 font-bold tracking-widest uppercase">SENTIMENT_VAL</TableHead>
                      <TableHead className="text-[10px] font-mono text-blue-500 font-bold tracking-widest uppercase">PAYLOAD_SNIPPET</TableHead>
                      <TableHead className="text-[10px] font-mono text-blue-500 font-bold tracking-widest uppercase">TIMESTAMP</TableHead>
                      <TableHead className="text-[10px] font-mono text-blue-500 font-bold tracking-widest uppercase text-right">ACTION</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {results.map((r, idx) => (
                      <TableRow key={r.id} className={cn("border-b border-blue-100 hover:bg-blue-50 transition-colors cursor-pointer", idx % 2 === 0 ? "bg-transparent" : "bg-white/30")} onClick={() => handleViewDetail(r.id)}>
                        <TableCell><Badge variant="outline" className="text-[9px] font-mono bg-slate-50 text-blue-600 border-slate-200 tracking-widest uppercase">{r.engine_type || r.engine}</Badge></TableCell>
                        <TableCell><Badge className={cn("text-[9px] font-mono tracking-widest uppercase bg-transparent border", r.brand_mentioned ? "text-emerald-600 border-emerald-500/50" : "text-rose-600 border-rose-500/50")}>{r.brand_mentioned ? "FOUND" : "NULL"}</Badge></TableCell>
                        <TableCell><span className={cn("text-[10px] font-mono uppercase tracking-widest", r.sentiment === 'positive' ? "text-emerald-600" : r.sentiment === 'negative' ? "text-rose-600" : "text-blue-600")}>{r.sentiment || "NEUTRAL"}</span></TableCell>
                        <TableCell className="max-w-[200px] truncate"><span className="text-[11px] font-mono text-slate-300">{r.response_text}</span></TableCell>
                        <TableCell className="text-[10px] text-slate-400 font-mono tracking-widest uppercase">{new Date(r.created_at || r.checked_at).toLocaleString()}</TableCell>
                        <TableCell className="text-right">
                          <Button variant="ghost" size="icon" className="h-8 w-8 text-blue-500 hover:text-slate-600 hover:bg-blue-100 rounded-full" onClick={(e) => { e.stopPropagation(); handleViewDetail(r.id); }}>
                            <Eye className="h-4 w-4" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}

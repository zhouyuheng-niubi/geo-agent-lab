"use client";

import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Progress } from "@/components/ui/progress";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { FileText, Sparkles, HelpCircle, Code, FileCode, Loader2 } from "lucide-react";
import { contentApi } from "@/lib/api";
import { cn } from "@/lib/utils";
import type { ContentScore } from "@/types";

export default function ContentPage() {
  const [content, setContent] = useState("");
  const [url, setUrl] = useState("");
  const [analyzing, setAnalyzing] = useState(false);
  const [score, setScore] = useState<ContentScore | null>(null);
  const [optimizing, setOptimizing] = useState(false);
  const [optimized, setOptimized] = useState("");
  const [changes, setChanges] = useState<string[]>([]);
  const [faqLoading, setFaqLoading] = useState(false);
  const [faqs, setFaqs] = useState<Array<{ question: string; answer: string }>>([]);
  const [faqTopic, setFaqTopic] = useState("");
  const [schemaContent, setSchemaContent] = useState("");
  const [schemaType, setSchemaType] = useState("Article");
  const [schemaLoading, setSchemaLoading] = useState(false);
  const [schemaResult, setSchemaResult] = useState("");
  const [llmsTxtProjectId, setLlmsTxtProjectId] = useState("");
  const [llmsTxtLoading, setLlmsTxtLoading] = useState(false);
  const [llmsTxtResult, setLlmsTxtResult] = useState("");

  const handleAnalyze = async () => {
    if (!content.trim()) return;
    setAnalyzing(true);
    setScore(null);
    try {
      const res = await contentApi.analyze({ content, url: url || undefined });
      setScore(res.data);
    } catch (e) { console.error(e); }
    finally { setAnalyzing(false); }
  };

  const handleOptimize = async () => {
    if (!content.trim()) return;
    setOptimizing(true);
    try {
      const res = await contentApi.optimize({ content });
      setOptimized(res.data.optimized);
      setChanges(res.data.changes);
    } catch (e) { console.error(e); }
    finally { setOptimizing(false); }
  };

  const handleGenerateFaq = async () => {
    if (!faqTopic.trim()) return;
    setFaqLoading(true);
    try {
      const res = await contentApi.generateFaq({ kb_id: faqTopic, count: 5 });
      setFaqs(res.data.faqs);
    } catch (e) { console.error(e); }
    finally { setFaqLoading(false); }
  };

  const handleGenerateSchema = async () => {
    if (!schemaContent.trim()) return;
    setSchemaLoading(true);
    try {
      const res = await contentApi.generateSchema({ content: schemaContent, schema_type: schemaType });
      setSchemaResult(res.data.schema);
    } catch (e) { console.error(e); }
    finally { setSchemaLoading(false); }
  };

  const handleGenerateLlmsTxt = async () => {
    if (!llmsTxtProjectId.trim()) return;
    setLlmsTxtLoading(true);
    try {
      const res = await contentApi.generateLlmsTxt({ project_id: llmsTxtProjectId });
      setLlmsTxtResult(res.data.content);
    } catch (e) { console.error(e); }
    finally { setLlmsTxtLoading(false); }
  };

  const dims = score ? [
    { label: "完整性", value: score.completeness },
    { label: "丰富度", value: score.richness },
    { label: "时效性", value: score.freshness },
    { label: "权威性", value: score.authority },
    { label: "AI 可读性", value: score.ai_readability },
    { label: "兼容性", value: score.compatibility },
  ] : [];

  return (
    <div className="space-y-6 pb-12">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-3xl font-black tracking-wider text-transparent bg-clip-text bg-gradient-to-r from-blue-600 via-indigo-600 to-violet-600 drop-shadow-sm uppercase flex items-center gap-3">
            <Sparkles className="h-8 w-8 text-blue-600 drop-shadow-sm" />
            AI 引擎可见度调优
          </h1>
          <p className="text-xs font-mono text-blue-500/80 mt-1 uppercase tracking-[0.3em] ml-11">SYS.CONTENT_OPTIMIZATION_NEXUS // V.3</p>
        </div>
      </div>

      <div className="tech-glass rounded-xl p-6 border-blue-100 relative h-full">
        <Tabs defaultValue="analyze" className="w-full">
          <TabsList className="bg-white/80 border border-blue-100 p-1 mb-6 rounded-lg w-full justify-start overflow-x-auto">
            <TabsTrigger value="analyze" className="data-[state=active]:bg-white data-[state=active]:shadow-sm data-[state=active]:text-blue-600 text-slate-500 text-xs font-mono tracking-widest uppercase px-4"><FileText className="h-3.5 w-3.5 mr-2" />CONTENT_EVAL</TabsTrigger>
            <TabsTrigger value="optimize" className="data-[state=active]:bg-white data-[state=active]:shadow-sm data-[state=active]:text-blue-600 text-slate-500 text-xs font-mono tracking-widest uppercase px-4"><Sparkles className="h-3.5 w-3.5 mr-2" />LLM_OPTIMIZE</TabsTrigger>
            <TabsTrigger value="faq" className="data-[state=active]:bg-white data-[state=active]:shadow-sm data-[state=active]:text-blue-600 text-slate-500 text-xs font-mono tracking-widest uppercase px-4"><HelpCircle className="h-3.5 w-3.5 mr-2" />GEN_FAQ</TabsTrigger>
            <TabsTrigger value="schema" className="data-[state=active]:bg-white data-[state=active]:shadow-sm data-[state=active]:text-blue-600 text-slate-500 text-xs font-mono tracking-widest uppercase px-4"><Code className="h-3.5 w-3.5 mr-2" />SCHEMA_LD</TabsTrigger>
            <TabsTrigger value="llmstxt" className="data-[state=active]:bg-white data-[state=active]:shadow-sm data-[state=active]:text-blue-600 text-slate-500 text-xs font-mono tracking-widest uppercase px-4"><FileCode className="h-3.5 w-3.5 mr-2" />LLMS.TXT</TabsTrigger>
          </TabsList>

          <TabsContent value="analyze" className="space-y-6 m-0">
            <div className="grid lg:grid-cols-2 gap-6">
              <div className="space-y-4">
                <div className="flex items-center gap-2 mb-2 pb-2 border-b border-blue-100">
                  <h2 className="text-sm font-bold text-blue-600 uppercase tracking-widest">输入源数据</h2>
                </div>
                <div className="space-y-2">
                  <Label className="text-[10px] text-blue-500 font-mono uppercase tracking-widest">文本载荷 (Payload)</Label>
                  <Textarea className="bg-slate-50 border-slate-200 focus-visible:ring-blue-500 text-slate-800 font-mono text-[11px] leading-relaxed resize-none shadow-inner" placeholder="Paste source content here..." value={content} onChange={(e) => setContent(e.target.value)} rows={14} />
                </div>
                <div className="space-y-2">
                  <Label className="text-[10px] text-blue-500 font-mono uppercase tracking-widest">引用标识 (URL_REF)</Label>
                  <div className="flex gap-2">
                    <div className="bg-slate-50 border border-slate-200 text-blue-600 px-3 flex items-center justify-center font-mono text-xs rounded-lg select-none">GET</div>
                    <Input className="flex-1 bg-slate-50 border-slate-200 focus-visible:ring-blue-500 text-slate-800 font-mono text-[11px]" placeholder="https://" value={url} onChange={(e) => setUrl(e.target.value)} />
                  </div>
                </div>
                <Button className="w-full h-11 bg-gradient-to-r from-blue-500 to-indigo-600 hover:from-cyan-500 hover:to-blue-600 text-slate-900 font-mono tracking-widest uppercase border-none drop-shadow-sm" onClick={handleAnalyze} disabled={analyzing || !content.trim()}>
                  {analyzing ? <><Loader2 className="h-4 w-4 animate-spin mr-2" />EXECUTING_ANALYSIS...</> : "START_SCAN()"}
                </Button>
              </div>

              <div className="space-y-4">
                <div className="flex items-center gap-2 mb-2 pb-2 border-b border-blue-100">
                  <h2 className="text-sm font-bold text-blue-600 uppercase tracking-widest">诊断报告</h2>
                </div>
                {score ? (
                  <div className="space-y-6 relative">
                    <div className="absolute inset-0 bg-[linear-gradient(rgba(6,182,212,0.03)_1px,transparent_1px),linear-gradient(90deg,rgba(6,182,212,0.03)_1px,transparent_1px)] bg-[size:40px_40px] pointer-events-none rounded-xl"></div>
                    <div className="flex items-center justify-between p-4 bg-white/60 rounded-xl border border-blue-100 shadow-inner relative z-10">
                       <div>
                         <p className="text-[10px] font-mono tracking-widest text-blue-500 uppercase">SYS_SCORE_TOTAL</p>
                         <p className="text-4xl font-black text-slate-900 drop-shadow-sm mt-1">{score.overall}<span className="text-lg text-slate-400 font-medium">/10</span></p>
                       </div>
                       <Badge variant="outline" className={cn("px-3 py-1 font-mono tracking-widest uppercase border text-[11px]", score.overall >= 7 ? "border-emerald-500 text-emerald-600 bg-emerald-50" : score.overall >= 5 ? "border-amber-500 text-amber-600 bg-amber-50" : "border-rose-500 text-rose-600 bg-rose-50")}>
                         {score.overall >= 7 ? "OPTIMAL" : score.overall >= 5 ? "WARNING" : "CRITICAL"}
                       </Badge>
                    </div>

                    <div className="p-5 bg-white/60 rounded-xl border border-blue-100 relative z-10 space-y-4">
                      {dims.map((d) => (
                        <div key={d.label} className="space-y-1.5">
                          <div className="flex justify-between text-[10px] font-mono tracking-widest text-slate-800 uppercase">
                            <span>{d.label}</span>
                            <span className="text-blue-600">{d.value}/10</span>
                          </div>
                          <div className="w-full bg-slate-50 rounded h-1.5 overflow-hidden border border-cyan-950">
                            <div className={cn("h-full transition-all duration-1000", d.value >= 7 ? "bg-emerald-500 shadow-sm" : d.value >= 5 ? "bg-amber-500 shadow-sm" : "bg-rose-500 shadow-sm")} style={{ width: `${d.value * 10}%` }}></div>
                          </div>
                        </div>
                      ))}
                    </div>

                    {score.suggestions.length > 0 && (
                      <div className="p-4 bg-amber-50 rounded-xl border border-amber-100 relative z-10">
                        <Label className="text-[10px] font-mono tracking-widest text-amber-500 uppercase flex items-center gap-2 mb-3"><Sparkles className="h-3 w-3" /> ACTIONABLE_DIRECTIVES</Label>
                        <ul className="space-y-2">
                          {score.suggestions.map((s, i) => (
                            <li key={i} className="text-[11px] font-mono text-amber-100/80 leading-relaxed flex items-start gap-2 bg-white p-2 rounded border border-amber-950">
                              <span className="text-amber-500 shrink-0 select-none">{'>'}</span>{s}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="flex flex-col items-center justify-center h-[400px] border border-dashed border-blue-100 rounded-xl bg-white/40">
                    <FileText className="h-10 w-10 text-slate-300 mb-4" />
                    <p className="text-[10px] font-mono tracking-widest text-slate-400 uppercase">AWAITING_PAYLOAD...</p>
                  </div>
                )}
              </div>
            </div>
          </TabsContent>

          <TabsContent value="optimize" className="space-y-6 m-0">
             <div className="grid lg:grid-cols-2 gap-6">
               <div className="space-y-4 flex flex-col h-full">
                  <div className="flex items-center gap-2 mb-2 pb-2 border-b border-blue-100">
                    <h2 className="text-sm font-bold text-blue-600 uppercase tracking-widest">原始内容 [RAW_TEXT]</h2>
                  </div>
                  <Textarea className="flex-1 min-h-[400px] bg-slate-50 border-slate-200 focus-visible:ring-blue-500 text-slate-800 font-mono text-[11px] leading-relaxed resize-none shadow-inner" placeholder="Paste source content here..." value={content} onChange={(e) => setContent(e.target.value)} />
                  <Button className="w-full h-11 bg-cyan-600 hover:bg-cyan-500 text-slate-900 font-mono tracking-widest uppercase border border-cyan-400 shadow-sm" onClick={handleOptimize} disabled={optimizing || !content.trim()}>
                    {optimizing ? <><Loader2 className="h-4 w-4 animate-spin mr-2" />RECONSTRUCTING_DATA...</> : <><Sparkles className="h-4 w-4 mr-2" />APPLY_AI_ENHANCEMENT</>}
                  </Button>
               </div>
               
               <div className="space-y-4 flex flex-col h-full">
                  <div className="flex items-center gap-2 mb-2 pb-2 border-b border-emerald-100">
                    <h2 className="text-sm font-bold text-emerald-600 uppercase tracking-widest">重构内容 [OPTIMIZED_TEXT]</h2>
                  </div>
                  {optimized ? (
                    <div className="flex-1 flex flex-col space-y-4">
                      <ScrollArea className="flex-1 bg-white/80 border border-emerald-100 rounded-xl p-4 shadow-inner relative">
                        <div className="absolute left-0 top-0 h-full w-1 bg-emerald-500/50"></div>
                        <p className="text-[12px] font-mono text-emerald-50 whitespace-pre-wrap leading-relaxed">{optimized}</p>
                      </ScrollArea>
                      {changes.length > 0 && (
                        <div className="bg-emerald-50 border border-emerald-100 rounded-xl p-4 shrink-0">
                          <Label className="text-[10px] font-mono tracking-widest text-emerald-500 uppercase mb-3 block">CHANGELOG</Label>
                          <ul className="space-y-1 mt-1 max-h-32 overflow-y-auto pr-2">
                            {changes.map((c, i) => <li key={i} className="text-[10px] font-mono text-emerald-100/70 border-b border-emerald-100 py-1 last:border-0 truncate flex gap-2"><span className="text-emerald-500 shrink-0">+</span>{c}</li>)}
                          </ul>
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="flex-1 flex flex-col items-center justify-center border border-dashed border-emerald-100 rounded-xl bg-white/40">
                      <Sparkles className="h-10 w-10 text-emerald-900 mb-4" />
                      <p className="text-[10px] font-mono tracking-widest text-emerald-700 uppercase">SYS_READY // AWAITING_EXEC</p>
                    </div>
                  )}
               </div>
             </div>
          </TabsContent>

          <TabsContent value="faq" className="max-w-3xl space-y-6 m-0">
            <div className="flex items-end gap-4 p-5 bg-white/60 rounded-xl border border-blue-100 shadow-sm">
              <div className="space-y-2 flex-1">
                <Label className="text-[10px] font-mono tracking-widest text-blue-500 uppercase">知识节点/查询主题 (TOPIC_KEY)</Label>
                <div className="flex gap-2">
                   <div className="bg-blue-50 border border-slate-200 text-blue-600 px-3 flex items-center justify-center font-black animate-pulse rounded select-none">?</div>
                   <Input 
                     className="bg-slate-50 border-slate-200 focus-visible:ring-blue-500 text-slate-800 font-mono shadow-inner h-11" 
                     placeholder="例：智能客服、AI 搜索优化..." 
                     value={faqTopic} 
                     onChange={(e) => setFaqTopic(e.target.value)} 
                     onKeyDown={(e) => e.key === "Enter" && handleGenerateFaq()}
                   />
                </div>
              </div>
              <Button className="h-11 px-8 bg-blue-50 border border-slate-300 text-blue-600 hover:bg-blue-100 shadow-sm font-mono tracking-widest uppercase shrink-0" onClick={handleGenerateFaq} disabled={faqLoading || !faqTopic.trim()}>
                {faqLoading ? <><Loader2 className="h-4 w-4 animate-spin mr-2" />COMPUTING...</> : "EXEC_QUERY()"}
              </Button>
            </div>
            
            {faqs.length > 0 && (
              <div className="space-y-3">
                {faqs.map((f, i) => (
                  <div key={i} className="p-4 bg-white/80 border border-blue-100 rounded-xl hover:border-blue-300/50 hover:bg-blue-50 transition-all group relative overflow-hidden">
                    <div className="absolute left-0 top-0 bottom-0 w-1 bg-cyan-600 shadow-sm opacity-50 group-hover:opacity-100"></div>
                    <div className="flex gap-3 items-start mb-2">
                       <span className="text-[10px] font-black text-blue-500 tracking-widest pt-0.5">Q.</span>
                       <p className="text-[13px] font-bold text-slate-900">{f.question}</p>
                    </div>
                    <div className="flex gap-3 items-start mt-3">
                       <span className="text-[10px] font-black text-blue-500 tracking-widest pt-0.5 mt-0.5">A.</span>
                       <p className="text-[12px] font-mono text-cyan-100/80 leading-relaxed bg-slate-50 p-3 rounded border border-cyan-950 w-full">{f.answer}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="schema" className="grid lg:grid-cols-2 gap-6 m-0">
             <div className="space-y-4">
                <div className="flex items-center gap-2 mb-2 pb-2 border-b border-blue-100">
                  <h2 className="text-sm font-bold text-blue-600 uppercase tracking-widest">配置转换参数</h2>
                </div>
                <div className="space-y-2">
                  <Label className="text-[10px] text-blue-500 font-mono uppercase tracking-widest">实体类型 (SCHEMA_CLASS)</Label>
                  <Select value={schemaType} onValueChange={(v) => v && setSchemaType(v)}>
                    <SelectTrigger className="bg-slate-50 border-slate-200 text-slate-800 font-mono h-11"><SelectValue /></SelectTrigger>
                    <SelectContent className="bg-slate-50 border-slate-200 text-slate-800">
                      <SelectItem value="Article" className="font-mono focus:bg-blue-50">"Article"</SelectItem>
                      <SelectItem value="Product" className="font-mono focus:bg-blue-50">"Product"</SelectItem>
                      <SelectItem value="FAQPage" className="font-mono focus:bg-blue-50">"FAQPage"</SelectItem>
                      <SelectItem value="Organization" className="font-mono focus:bg-blue-50">"Organization"</SelectItem>
                      <SelectItem value="HowTo" className="font-mono focus:bg-blue-50">"HowTo"</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label className="text-[10px] text-blue-500 font-mono uppercase tracking-widest">原生数据 (RAW_BODY)</Label>
                  <Textarea className="bg-slate-50 border-slate-200 focus-visible:ring-blue-500 text-slate-800 font-mono text-[11px] leading-relaxed resize-none" placeholder="Paste structure payload..." value={schemaContent} onChange={(e) => setSchemaContent(e.target.value)} rows={12} />
                </div>
                <Button className="w-full h-11 bg-blue-50 border border-slate-300 text-blue-600 hover:bg-blue-100 shadow-sm font-mono tracking-widest uppercase" onClick={handleGenerateSchema} disabled={schemaLoading || !schemaContent.trim()}>
                  {schemaLoading ? <><Loader2 className="h-4 w-4 animate-spin mr-2" />PARSING...</> : "GEN_JSON_LD()"}
                </Button>
             </div>
             
             <div className="space-y-4 flex flex-col">
                <div className="flex items-center gap-2 mb-2 pb-2 border-b border-purple-200">
                  <h2 className="text-sm font-bold text-purple-600 uppercase tracking-widest">构造型输出 {"<JSON-LD>"}</h2>
                </div>
                {schemaResult ? (
                  <ScrollArea className="flex-1 min-h-[400px] p-4 bg-slate-800 rounded-xl shadow-inner border border-slate-700">
                    <pre className="text-[11px] font-mono text-purple-200 whitespace-pre-wrap">{schemaResult}</pre>
                  </ScrollArea>
                ) : (
                  <div className="flex-1 min-h-[400px] flex flex-col items-center justify-center border border-dashed border-purple-300 rounded-xl bg-purple-50/50">
                    <Code className="h-10 w-10 text-purple-300 mb-4" />
                    <p className="text-[10px] font-mono tracking-widest text-purple-500 uppercase">JSON_LD_BUFFER_EMPTY</p>
                  </div>
                )}
             </div>
          </TabsContent>

          <TabsContent value="llmstxt" className="max-w-3xl space-y-6 m-0">
             <div className="flex items-end gap-4 p-5 bg-white/60 rounded-xl border border-blue-100 shadow-sm">
               <div className="space-y-2 flex-1">
                 <Label className="text-[10px] font-mono tracking-widest text-blue-500 uppercase">实体标识 (TARGET_ID)</Label>
                 <Input 
                   className="bg-slate-50 border-slate-200 focus-visible:ring-blue-500 text-slate-800 font-mono shadow-inner h-11" 
                   placeholder="[ UUID / BRAND_NAME ]" 
                   value={llmsTxtProjectId} 
                   onChange={(e) => setLlmsTxtProjectId(e.target.value)} 
                   onKeyDown={(e) => e.key === "Enter" && handleGenerateLlmsTxt()}
                 />
               </div>
               <Button className="h-11 px-8 bg-blue-50 border border-slate-300 text-blue-600 hover:bg-blue-100 shadow-sm font-mono tracking-widest uppercase shrink-0" onClick={handleGenerateLlmsTxt} disabled={llmsTxtLoading || !llmsTxtProjectId.trim()}>
                 {llmsTxtLoading ? <><Loader2 className="h-4 w-4 animate-spin mr-2" />COMPILING...</> : "EXPORT_LLMS.TXT"}
               </Button>
             </div>

             {llmsTxtResult && (
               <div className="space-y-4">
                 <div className="flex items-center justify-between gap-2 pb-2 border-b border-blue-100">
                   <h2 className="text-sm font-bold text-blue-600 uppercase tracking-widest">/llms.txt [BLOB]</h2>
                   <Badge variant="outline" className="text-[9px] font-mono border-slate-300 text-blue-500 px-1 py-0 uppercase">READY</Badge>
                 </div>
                 <ScrollArea className="h-96 p-4 bg-slate-800 rounded-xl border border-slate-700 shadow-inner">
                   <pre className="text-[11px] font-mono text-slate-200 whitespace-pre-wrap">{llmsTxtResult}</pre>
                 </ScrollArea>
               </div>
             )}
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}

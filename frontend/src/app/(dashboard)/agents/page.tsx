"use client";

import { useEffect, useState, useRef, useCallback } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus, Bot, Send, Loader2, MessageSquare, StopCircle } from "lucide-react";
import { projectApi, agentApi, getBaseURL } from "@/lib/api";
import { cn } from "@/lib/utils";
import type { Project, AgentConfig } from "@/types";

export default function AgentsPage() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [selectedProject, setSelectedProject] = useState("");
  const [agents, setAgents] = useState<AgentConfig[]>([]);
  const [loading, setLoading] = useState(true);
  const [createOpen, setCreateOpen] = useState(false);
  const [form, setForm] = useState({ name: "", persona: "", style: "professional" });
  const [saving, setSaving] = useState(false);

  const [chatAgent, setChatAgent] = useState<AgentConfig | null>(null);
  const [chatMessages, setChatMessages] = useState<Array<{ role: string; content: string; streaming?: boolean }>>([]);
  const [chatInput, setChatInput] = useState("");
  const [chatLoading, setChatLoading] = useState(false);
  const [sessionId, setSessionId] = useState("");
  const chatContainerRef = useRef<HTMLDivElement>(null);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    projectApi.list().then((res) => {
      setProjects(res.data);
      if (res.data.length > 0) setSelectedProject(res.data[0].id);
    }).finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (selectedProject) {
      agentApi.list(selectedProject).then((res) => setAgents(res.data));
    }
  }, [selectedProject]);

  // Auto-scroll to bottom when messages change
  const scrollToBottom = useCallback(() => {
    if (chatContainerRef.current) {
      chatContainerRef.current.scrollTop = chatContainerRef.current.scrollHeight;
    }
  }, []);

  useEffect(() => {
    scrollToBottom();
  }, [chatMessages, scrollToBottom]);

  const handleCreate = async () => {
    if (!form.name || !selectedProject) return;
    setSaving(true);
    try {
      await agentApi.create({ ...form, project_id: selectedProject });
      const res = await agentApi.list(selectedProject);
      setAgents(res.data);
      setCreateOpen(false);
      setForm({ name: "", persona: "", style: "professional" });
    } catch (e) { console.error(e); }
    finally { setSaving(false); }
  };

  const openChat = (agent: AgentConfig) => {
    setChatAgent(agent);
    setChatMessages([]);
    setSessionId("");
    setChatInput("");
  };

  const stopStreaming = () => {
    abortRef.current?.abort();
    abortRef.current = null;
    setChatLoading(false);
    // Mark streaming message as complete
    setChatMessages(prev => prev.map(m => ({ ...m, streaming: false })));
  };

  const sendMessage = async () => {
    if (!chatInput.trim() || !chatAgent || chatLoading) return;
    const msg = chatInput.trim();
    setChatInput("");
    setChatMessages(prev => [...prev, { role: "user", content: msg }]);
    setChatLoading(true);

    // Add empty assistant message for streaming
    setChatMessages(prev => [...prev, { role: "assistant", content: "", streaming: true }]);

    const token = typeof window !== "undefined" ? localStorage.getItem("token") : "";
    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const response = await fetch(`${getBaseURL()}/agents/${chatAgent.id}/chat/stream`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ message: msg, session_id: sessionId || undefined }),
        signal: controller.signal,
      });

      if (!response.ok || !response.body) {
        // Fallback to sync API
        await sendMessageSync(msg);
        return;
      }

      const reader = response.body.getReader();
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
          const dataStr = line.slice(6).trim();
          if (!dataStr) continue;

          try {
            const event = JSON.parse(dataStr);
            if (event.type === "chunk") {
              // Append chunk to the last assistant message
              setChatMessages(prev => {
                const updated = [...prev];
                const lastMsg = updated[updated.length - 1];
                if (lastMsg && lastMsg.role === "assistant") {
                  updated[updated.length - 1] = {
                    ...lastMsg,
                    content: lastMsg.content + event.content,
                  };
                }
                return updated;
              });
            } else if (event.type === "done") {
              if (event.session_id) setSessionId(event.session_id);
              // Mark as not streaming
              setChatMessages(prev => prev.map(m => ({ ...m, streaming: false })));
            } else if (event.type === "error") {
              setChatMessages(prev => {
                const updated = [...prev];
                const lastMsg = updated[updated.length - 1];
                if (lastMsg && lastMsg.role === "assistant") {
                  updated[updated.length - 1] = {
                    ...lastMsg,
                    content: `抱歉，发生错误：${event.content}`,
                    streaming: false,
                  };
                }
                return updated;
              });
            }
          } catch {}
        }
      }
    } catch (e: any) {
      if (e.name === "AbortError") {
        // User stopped — keep partial content
        setChatMessages(prev => prev.map(m => ({ ...m, streaming: false })));
      } else {
        // Fallback to sync
        await sendMessageSync(msg);
      }
    } finally {
      setChatLoading(false);
      abortRef.current = null;
    }
  };

  const sendMessageSync = async (msg: string) => {
    try {
      const res = await agentApi.chat(chatAgent!.id, msg, sessionId || undefined);
      setChatMessages(prev => {
        // Replace the last empty streaming message
        const updated = [...prev];
        const lastMsg = updated[updated.length - 1];
        if (lastMsg && lastMsg.role === "assistant" && lastMsg.streaming) {
          updated[updated.length - 1] = { role: "assistant", content: res.data.reply.content };
        } else {
          updated.push({ role: "assistant", content: res.data.reply.content });
        }
        return updated;
      });
      setSessionId(res.data.session_id);
    } catch {
      setChatMessages(prev => {
        const updated = [...prev];
        const lastMsg = updated[updated.length - 1];
        if (lastMsg && lastMsg.role === "assistant") {
          updated[updated.length - 1] = { role: "assistant", content: "抱歉，发生错误，请重试。" };
        }
        return updated;
      });
    } finally {
      setChatLoading(false);
    }
  };

  if (loading) return <div className="h-40 tech-glass animate-pulse rounded-lg border-blue-100" />;

  return (
    <div className="space-y-6 pb-12">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-3xl font-black tracking-wider text-transparent bg-clip-text bg-gradient-to-r from-blue-600 via-indigo-600 to-violet-600 drop-shadow-sm uppercase flex items-center gap-3">
            <Bot className="h-8 w-8 text-blue-600 drop-shadow-sm" />
            分布式 AI 代理集群
          </h1>
          <p className="text-xs font-mono text-blue-500/80 mt-1 uppercase tracking-[0.3em] ml-11">SYS.PROXY_AGENT_MANAGEMENT // ACTIVE</p>
        </div>
        <div className="flex items-center gap-3">
          <Select value={selectedProject} onValueChange={(v) => v && setSelectedProject(v)}>
            <SelectTrigger className="w-48 h-9 text-xs bg-white/60 border-slate-200 text-slate-800 font-mono focus:ring-blue-500">
              <SelectValue placeholder="[ SELECT_PROJECT_SCOPE ]" />
            </SelectTrigger>
            <SelectContent className="bg-white border-slate-200 text-slate-800">
              {projects.map((p) => <SelectItem key={p.id} value={p.id} className="focus:bg-blue-50">{p.name}</SelectItem>)}
            </SelectContent>
          </Select>
          <Dialog open={createOpen} onOpenChange={setCreateOpen}>
            <DialogTrigger render={<Button size="sm" className="bg-blue-50 text-blue-600 border border-blue-300/50 hover:bg-blue-100 hover:shadow-sm" />}>
              <Plus className="h-4 w-4 mr-1" />INIT_AGENT
            </DialogTrigger>
            <DialogContent className="bg-slate-50 border-slate-200 shadow-sm text-slate-900">
              <DialogHeader><DialogTitle className="font-mono tracking-widest uppercase">/SYS/CREATE_AGENT</DialogTitle></DialogHeader>
              <div className="space-y-4 mt-4">
                <div className="space-y-1.5">
                  <Label className="text-[10px] text-blue-500 font-mono uppercase tracking-widest">Agent 名称 (Identifier) *</Label>
                  <Input className="bg-white border-slate-200 focus-visible:ring-blue-500 text-slate-800" placeholder="例：智能客服 Agent" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-[10px] text-blue-500 font-mono uppercase tracking-widest">系统角色指令 (System Prompt)</Label>
                  <Textarea className="bg-white border-slate-200 focus-visible:ring-blue-500 text-slate-800" placeholder="描述 Agent 的角色、专长、回答风格..." value={form.persona} onChange={(e) => setForm({ ...form, persona: e.target.value })} rows={4} />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-[10px] text-blue-500 font-mono uppercase tracking-widest">输出偏好模式 (Behavior)</Label>
                  <Select value={form.style} onValueChange={(v) => v && setForm({ ...form, style: v })}>
                    <SelectTrigger className="bg-white border-slate-200 text-slate-800"><SelectValue /></SelectTrigger>
                    <SelectContent className="bg-white border-slate-200 text-slate-800">
                      <SelectItem value="professional">专业严谨 [Strict]</SelectItem>
                      <SelectItem value="friendly">亲切友好 [Empathetic]</SelectItem>
                      <SelectItem value="authoritative">权威可信 [Authoritative]</SelectItem>
                      <SelectItem value="neutral">客观中立 [Neutral]</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <Button className="w-full mt-2 bg-gradient-to-r from-blue-500 to-indigo-600 hover:from-cyan-500 hover:to-blue-600 text-slate-900 font-mono tracking-widest border-none drop-shadow-sm" onClick={handleCreate} disabled={saving || !form.name}>
                  {saving && <Loader2 className="h-4 w-4 animate-spin mr-2" />}EXECUTE_FORK()
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {chatAgent ? (
        <div className="tech-glass rounded-xl flex flex-col border border-blue-300/50 shadow-sm relative overflow-hidden" style={{ height: "calc(100vh - 220px)" }}>
          <div className="absolute top-0 left-0 w-full h-[2px] bg-gradient-to-r from-transparent via-cyan-400 to-transparent opacity-50 z-20"></div>
          
          <div className="p-4 border-b border-blue-100 bg-white/80 flex items-center justify-between shrink-0 relative z-10">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded bg-blue-50 flex items-center justify-center border border-slate-200 shadow-inner">
                <Bot className="h-5 w-5 text-blue-600 drop-shadow-sm" />
              </div>
              <div>
                <h3 className="font-bold text-slate-900 tracking-wider text-sm">{chatAgent.name}</h3>
                <div className="flex gap-2 items-center mt-1">
                  <span className="text-[9px] font-mono tracking-widest uppercase text-blue-500">BEHAVIOR:</span>
                  <Badge variant="outline" className="text-[9px] border-slate-300 text-slate-600 font-mono px-1 py-0">{chatAgent.style || "professional"}</Badge>
                  <span className="relative flex h-1.5 w-1.5 ml-2">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-emerald-500"></span>
                  </span>
                </div>
              </div>
            </div>
            <Button variant="ghost" size="sm" className="text-blue-600 hover:text-slate-600 hover:bg-blue-100 font-mono text-[10px] tracking-widest uppercase" onClick={() => setChatAgent(null)}>
              [ CLOSE_TERMINAL ]
            </Button>
          </div>

          {/* Chat messages area — native scroll */}
          <div
            ref={chatContainerRef}
            className="flex-1 overflow-y-auto p-6 bg-white/95 relative z-10"
            style={{ minHeight: 0 }}
          >
            {/* Background grid for terminal */}
            <div className="absolute inset-0 bg-[linear-gradient(rgba(6,182,212,0.03)_1px,transparent_1px),linear-gradient(90deg,rgba(6,182,212,0.03)_1px,transparent_1px)] bg-[size:40px_40px] pointer-events-none"></div>

            <div className="space-y-6 max-w-4xl mx-auto relative z-10">
              {chatMessages.length === 0 && (
                <div className="text-center py-20">
                  <div className="inline-block p-4 rounded-full border border-dashed border-slate-200 mb-4 bg-blue-50">
                    <MessageSquare className="h-8 w-8 text-slate-400" />
                  </div>
                  <p className="text-[11px] font-mono text-blue-500 tracking-widest uppercase">Connection Established. Awaiting Input...</p>
                </div>
              )}
              {chatMessages.map((m, i) => (
                <div key={i} className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}>
                  <div className={cn(
                    "max-w-[85%] rounded-lg px-4 py-3 text-sm whitespace-pre-wrap leading-relaxed",
                    m.role === "user"
                      ? "bg-gradient-to-br from-blue-50 to-indigo-50 border border-slate-300/50 text-slate-900 shadow-md rounded-tr-none"
                      : "bg-slate-50 border border-blue-100 text-slate-800 shadow-inner rounded-tl-none font-mono text-[13px]"
                  )}>
                    {m.role === "assistant" && (
                       <div className="flex items-center gap-1.5 mb-2 -mt-1 opacity-70">
                         <div className="w-1.5 h-1.5 bg-cyan-500"></div>
                         <span className="text-[9px] uppercase tracking-widest text-blue-500">AGENT_OUTPUT</span>
                       </div>
                    )}
                    {m.role === "user" && (
                       <div className="flex items-center gap-1.5 mb-2 -mt-1 opacity-70 justify-end">
                         <span className="text-[9px] uppercase tracking-widest text-slate-600">USER_COMMAND</span>
                         <div className="w-1.5 h-1.5 bg-cyan-300"></div>
                       </div>
                    )}
                    
                    {m.content}
                    {m.streaming && (
                      <span className="inline-block w-2 h-4 bg-cyan-400 ml-1 animate-pulse align-text-bottom shadow-sm" />
                    )}
                  </div>
                </div>
              ))}
              {chatLoading && chatMessages[chatMessages.length - 1]?.content === "" && (
                <div className="flex justify-start">
                  <div className="bg-slate-50 border border-blue-100 rounded-lg px-4 py-3 flex items-center gap-3">
                    <Loader2 className="h-4 w-4 animate-spin text-blue-500" />
                    <span className="text-xs font-mono text-blue-600 tracking-widest uppercase">PROCESSING_REQUEST...</span>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Input area */}
          <div className="px-4 py-4 border-t border-blue-100 bg-white shrink-0 relative z-10">
            <div className="flex gap-3 max-w-4xl mx-auto relative">
              <div className="absolute left-3 top-2.5 text-blue-600 font-bold select-none">{'>'}</div>
              <Input
                placeholder="[ ENTER COMMAND ]"
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && !e.shiftKey && (e.preventDefault(), sendMessage())}
                disabled={chatLoading}
                className="flex-1 pl-8 bg-slate-50 border-slate-200 text-slate-800 focus-visible:ring-blue-500 focus-visible:border-cyan-400 font-mono shadow-inner placeholder:text-slate-300 h-11"
              />
              {chatLoading ? (
                <Button onClick={stopStreaming} variant="outline" className="h-11 px-4 border-rose-800 bg-rose-50 text-rose-600 hover:bg-rose-900 hover:text-rose-100" title="ABORT">
                  <StopCircle className="h-4 w-4 mr-2" /> ABORT
                </Button>
              ) : (
                <Button onClick={sendMessage} disabled={!chatInput.trim()} className="h-11 px-6 bg-blue-50 border border-slate-300 text-blue-600 hover:bg-blue-100 hover:text-slate-900 shadow-sm font-mono tracking-widest uppercase disabled:opacity-50" title="TRANSMIT">
                  <Send className="h-4 w-4 mr-2" /> EXEC
                </Button>
              )}
            </div>
          </div>
        </div>
      ) : (
        <>
          {agents.length === 0 ? (
            <div className="py-20 text-center border border-dashed border-blue-100 rounded-xl bg-white/40">
               <Bot className="h-12 w-12 text-slate-300 mx-auto mb-4" />
               <p className="text-[11px] font-mono text-blue-600 tracking-widest uppercase">CLUSTER_EMPTY // NO_AGENTS_FOUND</p>
            </div>
          ) : (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {agents.map((a) => (
                <div key={a.id} className="tech-glass rounded-xl p-5 border border-blue-100 hover:border-blue-300/50 hover:bg-blue-50 hover:shadow-sm transition-all group flex flex-col">
                  <div className="flex items-center gap-3 mb-4">
                    <div className="h-10 w-10 rounded bg-white flex items-center justify-center border border-slate-200 shrink-0 shadow-inner group-hover:border-blue-300/50 transition-colors">
                      <Bot className="h-5 w-5 text-blue-500 drop-shadow-sm" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <h4 className="font-bold text-slate-900 text-sm truncate">{a.name}</h4>
                      <p className="text-[9px] font-mono text-blue-600 lowercase tracking-widest mt-0.5 truncate bg-white inline-block px-1 rounded border border-cyan-950">{a.id.split('-')[0]}</p>
                    </div>
                  </div>
                  
                  <div className="flex-1">
                    {a.persona ? (
                       <p className="text-xs text-slate-400 line-clamp-2 leading-relaxed mb-4 font-mono">{a.persona}</p>
                    ) : (
                       <p className="text-[10px] text-slate-400 font-mono uppercase mb-4 italic">No directive provided.</p>
                    )}
                  </div>

                  <div className="flex items-center justify-between mt-auto pt-4 border-t border-blue-100">
                    <div className="flex gap-2">
                       <span className="text-[9px] px-1.5 py-0.5 rounded border border-blue-100 text-blue-500 font-mono uppercase tracking-widest">{a.style || "strict"}</span>
                       <span className={cn("text-[9px] px-1.5 py-0.5 rounded border font-mono uppercase tracking-widest", a.status === "active" ? "border-emerald-100 text-emerald-600" : "border-slate-800 text-slate-400")}>
                         {a.status}
                       </span>
                    </div>
                    <Button variant="ghost" size="sm" className="h-7 text-[10px] font-mono tracking-widest uppercase text-blue-600 hover:text-slate-800 hover:bg-blue-100 border border-transparent hover:border-blue-300/50" onClick={() => openChat(a)}>
                      <MessageSquare className="h-3 w-3 mr-1.5" /> HOOK_IN
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}

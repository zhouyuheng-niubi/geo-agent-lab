"use client";

import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Plus, FileBarChart, Eye, Download, Loader2 } from "lucide-react";
import { projectApi, reportApi } from "@/lib/api";
import { cn } from "@/lib/utils";
import type { Project, Report } from "@/types";

export default function ReportsPage() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [selectedProject, setSelectedProject] = useState("");
  const [reports, setReports] = useState<Report[]>([]);
  const [loading, setLoading] = useState(true);
  const [generateOpen, setGenerateOpen] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [reportType, setReportType] = useState("weekly");
  const [dateStart, setDateStart] = useState("");
  const [dateEnd, setDateEnd] = useState("");
  const [viewReport, setViewReport] = useState<Report | null>(null);

  useEffect(() => {
    projectApi.list().then((res) => {
      setProjects(res.data);
      if (res.data.length > 0) setSelectedProject(res.data[0].id);
    }).finally(() => setLoading(false));

    const now = new Date();
    const week = new Date(now.getTime() - 7 * 24 * 3600000);
    setDateEnd(now.toISOString().split("T")[0]);
    setDateStart(week.toISOString().split("T")[0]);
  }, []);

  useEffect(() => {
    if (selectedProject) {
      reportApi.list(selectedProject).then((res) => setReports(res.data));
    }
  }, [selectedProject]);

  const handleGenerate = async () => {
    if (!selectedProject) return;
    setGenerating(true);
    try {
      await reportApi.generate({
        project_id: selectedProject,
        report_type: reportType,
        date_range: { start: dateStart, end: dateEnd },
      });
      const res = await reportApi.list(selectedProject);
      setReports(res.data);
      setGenerateOpen(false);
    } catch (e) { console.error(e); }
    finally { setGenerating(false); }
  };

  const handleView = async (id: string) => {
    try {
      const res = await reportApi.get(id);
      setViewReport(res.data);
    } catch (e) { console.error(e); }
  };

  if (loading) return <div className="h-40 tech-glass animate-pulse rounded-lg border-emerald-100" />;

  return (
    <div className="space-y-6 pb-12">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-3xl font-black tracking-wider text-transparent bg-clip-text bg-gradient-to-r from-emerald-300 via-emerald-400 to-cyan-500 drop-shadow-sm uppercase flex items-center gap-3">
            <FileBarChart className="h-8 w-8 text-emerald-600 drop-shadow-sm" />
            数据分析舱
          </h1>
          <p className="text-xs font-mono text-emerald-500/80 mt-1 uppercase tracking-[0.3em] ml-11">SYS.INTELLIGENCE_REPORTS // EXPORT_INTERFACE</p>
        </div>
        <div className="flex items-center gap-3">
          <Select value={selectedProject} onValueChange={(v) => v && setSelectedProject(v)}>
            <SelectTrigger className="w-48 h-9 text-xs bg-white/60 border-emerald-800 text-emerald-100 font-mono focus:ring-emerald-500">
              <SelectValue placeholder="[ MAPPING_PROJECT ]" />
            </SelectTrigger>
            <SelectContent className="bg-white border-emerald-800 text-emerald-100">
              {projects.map((p) => <SelectItem key={p.id} value={p.id} className="focus:bg-emerald-900/50 hover:bg-emerald-100">{p.name}</SelectItem>)}
            </SelectContent>
          </Select>
          <Dialog open={generateOpen} onOpenChange={setGenerateOpen}>
            <DialogTrigger render={<Button size="sm" className="bg-emerald-50 text-emerald-600 border border-emerald-500/50 hover:bg-emerald-100 hover:shadow-sm font-mono tracking-widest uppercase" />}>
              <Plus className="h-4 w-4 mr-2" />SYS_GENERATE_REPORT
            </DialogTrigger>
            <DialogContent className="bg-slate-50 border-emerald-800 shadow-sm text-emerald-50">
              <DialogHeader><DialogTitle className="font-mono tracking-widest text-emerald-600 uppercase">/SYS/COMPILE_REPORT_DATA</DialogTitle></DialogHeader>
              <div className="space-y-4 mt-4">
                <div className="space-y-1.5">
                  <Label className="text-[10px] text-emerald-500 font-mono uppercase tracking-widest">报告类型 (REPORT_FORMAT)</Label>
                  <Select value={reportType} onValueChange={(v) => v && setReportType(v)}>
                    <SelectTrigger className="bg-white border-emerald-100 text-emerald-100 font-mono"><SelectValue /></SelectTrigger>
                    <SelectContent className="bg-white border-emerald-100 text-emerald-100">
                      <SelectItem value="weekly" className="focus:bg-emerald-900/50">WEEKLY_DIGEST</SelectItem>
                      <SelectItem value="monthly" className="focus:bg-emerald-900/50">MONTHLY_ANALYSIS</SelectItem>
                      <SelectItem value="comprehensive" className="focus:bg-emerald-900/50">COMPREHENSIVE_AUDIT</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label className="text-[10px] text-emerald-500 font-mono uppercase tracking-widest">开始序列 (START_DATE)</Label>
                    <Input type="date" className="bg-white border-emerald-100 text-emerald-100 font-mono [color-scheme:dark]" value={dateStart} onChange={(e) => setDateStart(e.target.value)} />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-[10px] text-emerald-500 font-mono uppercase tracking-widest">结束序列 (END_DATE)</Label>
                    <Input type="date" className="bg-white border-emerald-100 text-emerald-100 font-mono [color-scheme:dark]" value={dateEnd} onChange={(e) => setDateEnd(e.target.value)} />
                  </div>
                </div>
                <Button className="w-full mt-2 bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-500 hover:to-cyan-600 text-emerald-50 font-mono tracking-widest uppercase border-none drop-shadow-sm" onClick={handleGenerate} disabled={generating}>
                  {generating ? <><Loader2 className="h-4 w-4 animate-spin mr-2" />PROCESSING_DATASTREAM...</> : "EXECUTE_COMPILATION"}
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {viewReport && (
        <Dialog open={!!viewReport} onOpenChange={() => setViewReport(null)}>
          <DialogContent className="max-w-3xl bg-white/95 backdrop-blur-xl border-emerald-500/50 shadow-sm text-emerald-50">
            <DialogHeader>
               <DialogTitle className="font-mono text-emerald-600 tracking-wider flex items-center gap-2">
                  <div className="w-2 h-2 bg-emerald-500 animate-pulse rounded-full"></div>
                  {viewReport.title}
               </DialogTitle>
            </DialogHeader>
            <div className="space-y-4 mt-4">
              <div className="flex gap-2">
                <Badge className="bg-emerald-50 text-emerald-600 border border-emerald-700/50 font-mono tracking-widest uppercase rounded">
                   FORMAT: {viewReport.report_type}
                </Badge>
                <Badge className="bg-blue-50 text-blue-600 border border-slate-300/50 font-mono tracking-widest uppercase rounded">
                   SYS_ID: {viewReport.id.split('-')[0]}
                </Badge>
              </div>
              <ScrollArea className="h-96 p-4 bg-slate-50 border border-emerald-100 rounded-xl shadow-inner relative">
                <div className="absolute left-0 top-0 h-full w-1 bg-emerald-500/50"></div>
                <pre className="text-[11px] font-mono text-emerald-100/90 whitespace-pre-wrap leading-relaxed">{JSON.stringify(viewReport.data_json || viewReport.data, null, 2)}</pre>
              </ScrollArea>
              <div className="flex justify-end gap-2 border-t border-emerald-100 pt-4">
                 <Button variant="outline" className="bg-transparent border-emerald-800 text-emerald-500 hover:bg-emerald-50 hover:text-emerald-600 font-mono uppercase tracking-widest" onClick={() => setViewReport(null)}>CLOSE_VIEWER</Button>
                 <Button className="bg-emerald-900 border border-emerald-500 text-emerald-100 hover:bg-emerald-800 shadow-sm font-mono uppercase tracking-widest"><Download className="h-4 w-4 mr-2" /> DUMP_DATA</Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      )}

      {reports.length === 0 ? (
        <div className="py-20 text-center border border-dashed border-emerald-100 rounded-xl bg-white/40">
           <FileBarChart className="h-12 w-12 text-emerald-900 mx-auto mb-4" />
           <p className="text-[11px] font-mono text-emerald-700 tracking-widest uppercase">DATABANK_EMPTY // NO_REPORTS_COMPILED</p>
           <Button size="sm" className="mt-6 bg-emerald-50 text-emerald-600 border border-emerald-500/50 hover:bg-emerald-100 shadow-sm font-mono tracking-widest uppercase" onClick={() => setGenerateOpen(true)}>
             <Plus className="h-4 w-4 mr-2" />INITIATE_FIRST_COMPILATION
           </Button>
        </div>
      ) : (
        <div className="tech-glass rounded-xl border border-emerald-100 overflow-hidden shadow-sm">
          <Table>
            <TableHeader className="bg-emerald-50 border-b border-emerald-100">
              <TableRow className="hover:bg-transparent border-none">
                <TableHead className="text-[10px] font-mono text-emerald-500 font-bold tracking-widest uppercase">报告标识 (REPORT_TITLE)</TableHead>
                <TableHead className="text-[10px] font-mono text-emerald-500 font-bold tracking-widest uppercase">格式 (FORMAT)</TableHead>
                <TableHead className="text-[10px] font-mono text-emerald-500 font-bold tracking-widest uppercase">状态 (STATUS)</TableHead>
                <TableHead className="text-[10px] font-mono text-emerald-500 font-bold tracking-widest uppercase">生成时间 (TIMESTAMP)</TableHead>
                <TableHead className="text-[10px] font-mono text-emerald-500 font-bold tracking-widest uppercase text-right">指令 (ACTIONS)</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {reports.map((r, idx) => (
                <TableRow key={r.id} className={cn("border-b border-emerald-100 hover:bg-emerald-50 transition-colors cursor-pointer", idx % 2 === 0 ? "bg-transparent" : "bg-emerald-50")} onClick={() => handleView(r.id)}>
                  <TableCell className="font-bold text-sm text-emerald-50 font-mono tracking-wide">{r.title}</TableCell>
                  <TableCell><Badge variant="outline" className="text-[9px] font-mono bg-blue-50 text-blue-600 border-slate-200 tracking-widest uppercase">{r.report_type}</Badge></TableCell>
                  <TableCell>
                    <Badge variant="default" className="text-[9px] font-mono bg-emerald-900/40 text-emerald-600 border border-emerald-500/50 hover:bg-emerald-800/50 tracking-widest uppercase flex items-center gap-1.5 w-fit">
                       <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 block relative"><span className="absolute inset-0 rounded-full bg-emerald-400 animate-ping opacity-75"></span></span>
                       COMPILED
                    </Badge>
                  </TableCell>
                  <TableCell className="text-xs text-emerald-600/80 font-mono tracking-widest uppercase">{new Date(r.created_at).toLocaleString()}</TableCell>
                  <TableCell className="text-right">
                    <Button variant="ghost" size="icon" className="h-8 w-8 text-emerald-600 hover:text-emerald-100 hover:bg-emerald-100 rounded-full" onClick={(e) => { e.stopPropagation(); handleView(r.id); }}>
                      <Eye className="h-4 w-4" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  );
}

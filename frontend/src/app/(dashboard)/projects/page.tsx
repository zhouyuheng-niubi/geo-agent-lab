"use client";

import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Plus, Pencil, Trash2, Loader2, FolderKanban } from "lucide-react";
import { projectApi } from "@/lib/api";
import type { Project } from "@/types";

export default function ProjectsPage() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState({ name: "", description: "", industry: "", brand_name: "", domain: "" });

  useEffect(() => {
    loadProjects();
  }, []);

  const loadProjects = async () => {
    try {
      const res = await projectApi.list();
      setProjects(res.data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      if (editingId) {
        await projectApi.update(editingId, form);
      } else {
        await projectApi.create(form);
      }
      setDialogOpen(false);
      setEditingId(null);
      setForm({ name: "", description: "", industry: "", brand_name: "", domain: "" });
      await loadProjects();
    } catch (e) {
      console.error(e);
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = (p: Project) => {
    setEditingId(p.id);
    setForm({ name: p.name, description: p.description || "", industry: p.industry || "", brand_name: p.brand_name || "", domain: p.domain || "" });
    setDialogOpen(true);
  };

  const handleDelete = async (id: string) => {
    if (!confirm("确定删除该项目？")) return;
    try {
      await projectApi.delete(id);
      await loadProjects();
    } catch (e) {
      console.error(e);
    }
  };

  const openCreate = () => {
    setEditingId(null);
    setForm({ name: "", description: "", industry: "", brand_name: "", domain: "" });
    setDialogOpen(true);
  };

  if (loading) return <div className="space-y-3">{[...Array(3)].map((_, i) => <div key={i} className="h-20 tech-glass animate-pulse rounded-lg border-blue-100" />)}</div>;

  return (
    <div className="space-y-6 pb-12">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-black tracking-wider text-transparent bg-clip-text bg-gradient-to-r from-emerald-600 via-teal-600 to-blue-600 drop-shadow-sm uppercase flex items-center gap-3">
            数据舱目录
          </h1>
          <p className="text-xs font-mono text-blue-500/80 mt-1 uppercase tracking-[0.3em] ml-1">SYS.PROJECT_DIRECTORY_MAPPING // ROOT</p>
        </div>
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger render={
            <Button size="sm" className="bg-emerald-50 text-emerald-600 border border-emerald-500/50 hover:bg-emerald-100 hover:shadow-sm transition-all font-mono tracking-widest uppercase" onClick={openCreate}>
              <Plus className="h-4 w-4 mr-1" />MAKE_DIR
            </Button>
          } />
          <DialogContent className="bg-slate-50 border-emerald-800 shadow-sm text-slate-900">
            <DialogHeader>
              <DialogTitle className="font-mono tracking-widest uppercase text-emerald-600">{editingId ? "/SYS/MODIFY_DIRECTORY" : "/SYS/CREATE_DIRECTORY"}</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 mt-4">
              <div className="space-y-1.5">
                <Label className="text-[10px] text-emerald-500/80 font-mono uppercase tracking-widest">项目名称 (DIR_NAME) *</Label>
                <Input className="bg-white border-emerald-100 focus-visible:ring-emerald-500 text-emerald-50" placeholder="例：我的品牌 GEO 优化" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
              </div>
              <div className="space-y-1.5">
                <Label className="text-[10px] text-blue-500/80 font-mono uppercase tracking-widest">行业领域 (SECTOR)</Label>
                <Input className="bg-white border-blue-100 focus-visible:ring-blue-500 text-slate-900" placeholder="例：电商、教育、医疗" value={form.industry} onChange={(e) => setForm({ ...form, industry: e.target.value })} />
              </div>
              <div className="grid grid-cols-2 gap-4">
                 <div className="space-y-1.5">
                   <Label className="text-[10px] text-blue-500/80 font-mono uppercase tracking-widest">品牌名称 (BRAND_ID)</Label>
                   <Input className="bg-white border-blue-100 focus-visible:ring-blue-500 text-slate-900" placeholder="您的品牌名" value={form.brand_name} onChange={(e) => setForm({ ...form, brand_name: e.target.value })} />
                 </div>
                 <div className="space-y-1.5">
                   <Label className="text-[10px] text-blue-500/80 font-mono uppercase tracking-widest">官网域名 (ROOT_DOMAIN)</Label>
                   <Input className="bg-white border-blue-100 focus-visible:ring-blue-500 text-slate-900" placeholder="https://example.com" value={form.domain} onChange={(e) => setForm({ ...form, domain: e.target.value })} />
                 </div>
              </div>
              <div className="space-y-1.5">
                <Label className="text-[10px] text-blue-500/80 font-mono uppercase tracking-widest">项目描述 (META_DESC)</Label>
                <Textarea className="bg-white border-blue-100 focus-visible:ring-blue-500 text-slate-900" placeholder="项目的目标和说明" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} rows={3} />
              </div>
              <Button className="w-full mt-2 bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-500 hover:to-cyan-600 text-emerald-50 font-mono tracking-widest border-none drop-shadow-sm uppercase" onClick={handleSave} disabled={saving || !form.name}>
                {saving ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
                {editingId ? "COMMIT_CHANGES" : "INITIALIZE_PROJECT"}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {projects.length === 0 ? (
        <div className="py-20 text-center border border-dashed border-blue-100 rounded-xl bg-white/40">
           <FolderKanban className="h-12 w-12 text-slate-300 mx-auto mb-4" />
           <p className="text-[11px] font-mono text-blue-600 tracking-widest uppercase">WORKSPACE_EMPTY // NO_DIRS_FOUND</p>
           <Button size="sm" className="mt-6 bg-blue-50 text-blue-600 border border-blue-300/50 hover:bg-blue-100 shadow-sm font-mono tracking-widest uppercase" onClick={openCreate}><Plus className="h-4 w-4 mr-2" />MAKE_FIRST_DIR</Button>
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {projects.map((p) => (
            <div key={p.id} className="tech-glass rounded-xl p-5 relative overflow-hidden group border border-blue-100 hover:border-emerald-400 hover:bg-emerald-50 hover:shadow-sm transition-all">
              <div className="absolute left-0 top-0 bottom-0 w-1 bg-gradient-to-b from-emerald-400 to-cyan-500 opacity-0 group-hover:opacity-100 transition-opacity"></div>
              
              <div className="flex items-start justify-between mb-3 relative z-10">
                <h3 className="font-bold text-slate-900 text-base">{p.name}</h3>
                <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity bg-white/80 backdrop-blur rounded p-0.5 border border-blue-100">
                  <Button variant="ghost" size="icon" className="h-6 w-6 text-blue-600 hover:text-slate-800 hover:bg-blue-200" onClick={() => handleEdit(p)}><Pencil className="h-3 w-3" /></Button>
                  <Button variant="ghost" size="icon" className="h-6 w-6 text-rose-500 hover:text-rose-100 hover:bg-rose-900" onClick={() => handleDelete(p.id)}><Trash2 className="h-3 w-3" /></Button>
                </div>
              </div>
              
              <div className="relative z-10">
                {p.description ? (
                  <p className="text-xs text-slate-400 line-clamp-2 mb-4 font-mono leading-relaxed h-8">{p.description}</p>
                ) : (
                  <p className="text-[10px] text-slate-400 font-mono uppercase mb-4 italic h-8 flex items-center">No metadata attached.</p>
                )}
                
                <div className="flex items-center gap-2 flex-wrap mb-4">
                  {p.industry && <span className="text-[9px] px-1.5 py-0.5 rounded border border-emerald-100 text-emerald-600 bg-emerald-50 font-mono uppercase tracking-widest">{p.industry}</span>}
                  {p.brand_name && <span className="text-[9px] px-1.5 py-0.5 rounded border border-blue-100 text-blue-600 bg-blue-50 font-mono tracking-wider">{p.brand_name}</span>}
                </div>
                
                <div className="pt-3 border-t border-blue-100 flex items-center justify-between">
                   <p className="text-[9px] font-mono text-slate-400/60 uppercase">Created: {new Date(p.created_at).toLocaleDateString()}</p>
                   <p className="text-[9px] font-mono text-blue-500 lowercase tracking-widest">{p.id.split('-')[0]}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

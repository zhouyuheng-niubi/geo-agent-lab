"use client";

import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  CreditCard, Coins, TrendingUp, Zap, Clock, Star,
  CheckCircle2, ArrowUpRight, Loader2,
} from "lucide-react";
import api from "@/lib/api";
import { cn } from "@/lib/utils";

interface Plan {
  name: string;
  display_name: string;
  price_monthly: number;
  max_projects: number;
  max_daily_checks: number;
  max_engines: number;
  features: string[];
}

interface Transaction {
  id: string;
  action: string;
  engine_type?: string;
  amount: number;
  balance_after: number;
  description?: string;
  created_at: string;
}

export default function BillingPage() {
  const [balance, setBalance] = useState<{ balance: number; total_recharged: number; total_consumed: number } | null>(null);
  const [plans, setPlans] = useState<Plan[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [usage, setUsage] = useState<{ monthly_consumed: number; monthly_calls: number } | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const user = JSON.parse(localStorage.getItem("user") || "{}");
      const userId = user.id || "demo";

      const [balRes, planRes, txRes, usageRes] = await Promise.allSettled([
        api.get("/billing/balance", { params: { user_id: userId } }),
        api.get("/billing/plans"),
        api.get("/billing/transactions", { params: { user_id: userId, limit: 10 } }),
        api.get("/billing/usage", { params: { user_id: userId } }),
      ]);

      if (balRes.status === "fulfilled") setBalance(balRes.value.data);
      if (planRes.status === "fulfilled") setPlans(planRes.value.data);
      if (txRes.status === "fulfilled") setTransactions(txRes.value.data);
      if (usageRes.status === "fulfilled") setUsage(usageRes.value.data);
    } catch (e) {
      console.error("Failed to load billing data", e);
      // Fallback plans
      setPlans([
        { name: "free", display_name: "免费版", price_monthly: 0, max_projects: 1, max_daily_checks: 5, max_engines: 1, features: ["1 个项目", "每日 5 次监控", "单引擎", "基础内容分析"] },
        { name: "pro", display_name: "专业版", price_monthly: 299, max_projects: 5, max_daily_checks: 100, max_engines: 3, features: ["5 个项目", "每日 100 次", "3 引擎", "AI 模拟器", "GEO 体检"] },
        { name: "enterprise", display_name: "企业版", price_monthly: 999, max_projects: -1, max_daily_checks: -1, max_engines: 6, features: ["无限项目", "无限监控", "全部引擎", "竞品雷达", "API 访问"] },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const formatTime = (dateStr: string) => {
    try {
      const d = new Date(dateStr);
      const now = new Date();
      const diffMs = now.getTime() - d.getTime();
      const diffDays = Math.floor(diffMs / 86400000);
      if (diffDays === 0) return `今天 ${d.getHours().toString().padStart(2, "0")}:${d.getMinutes().toString().padStart(2, "0")}`;
      if (diffDays === 1) return "昨天";
      if (diffDays < 7) return `${diffDays} 天前`;
      return d.toLocaleDateString();
    } catch { return dateStr; }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-40">
        <Loader2 className="h-6 w-6 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-12">
      <div>
        <h1 className="text-3xl font-black tracking-wider text-transparent bg-clip-text bg-gradient-to-r from-blue-600 via-indigo-600 to-violet-600 drop-shadow-sm uppercase flex items-center gap-3">
          <CreditCard className="h-8 w-8 text-blue-600 drop-shadow-sm" />
          控制台资源分配体系
        </h1>
        <p className="text-xs font-mono text-blue-500/80 mt-1 uppercase tracking-[0.3em] ml-11">SYS.BILLING_AND_USAGE_MONITOR // V.2</p>
      </div>

      {/* Balance Overview */}
      <div className="grid sm:grid-cols-3 gap-6">
        <div className="tech-glass rounded-xl p-6 relative overflow-hidden group border-t-2 border-t-blue-400 shadow-md">
          <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity">
            <Coins className="h-24 w-24 -mt-8 -mr-8 text-blue-600" />
          </div>
          <div className="relative z-10 flex flex-col h-full justify-between">
            <div className="flex items-center justify-between mb-4">
              <p className="text-[10px] text-blue-500 font-mono font-bold tracking-widest uppercase">核心算网余额 (Credits)</p>
              <div className="h-8 w-8 rounded bg-blue-50 flex items-center justify-center border border-slate-200 shadow-inner">
                <Coins className="h-4 w-4 text-blue-600 drop-shadow-sm" />
              </div>
            </div>
            <div>
              <p className="text-4xl font-black tracking-tight text-slate-900 drop-shadow-sm">
                <span className="text-xl text-blue-600 mr-1">¥</span>
                {(balance?.balance ?? 0).toFixed(2)}
              </p>
            </div>
            <Button size="sm" className="w-full mt-5 h-9 text-xs gap-1.5 bg-gradient-to-r from-blue-500 to-indigo-600 hover:from-cyan-500 hover:to-blue-600 text-slate-900 shadow-sm border-none">
              <Zap className="h-3.5 w-3.5 fill-current" /> 注入能量
            </Button>
          </div>
        </div>

        <div className="tech-glass rounded-xl p-6 relative overflow-hidden group">
          <div className="relative z-10 flex flex-col h-full justify-between">
            <div className="flex items-center justify-between mb-4">
              <p className="text-[10px] text-rose-600/80 font-mono font-bold tracking-widest uppercase">本Maintainer期消耗流失</p>
              <div className="h-8 w-8 rounded bg-rose-50 flex items-center justify-center border border-rose-900/50">
                <TrendingUp className="h-4 w-4 text-rose-500 drop-shadow-sm" />
              </div>
            </div>
            <div>
              <p className="text-3xl font-black tracking-tight text-slate-900 drop-shadow-sm">
                <span className="text-lg text-rose-600 mr-1">¥</span>
                {(usage?.monthly_consumed ?? 0).toFixed(2)}
              </p>
              <div className="mt-4 pt-4 border-t border-blue-100 flex items-center justify-between">
                <span className="text-[9px] font-mono text-slate-400 uppercase tracking-widest">历史总计注资</span>
                <span className="text-[10px] font-mono font-bold text-blue-600">¥{(balance?.total_recharged ?? 0).toFixed(2)}</span>
              </div>
            </div>
          </div>
        </div>

        <div className="tech-glass rounded-xl p-6 relative overflow-hidden group">
          <div className="relative z-10 flex flex-col h-full justify-between">
            <div className="flex items-center justify-between mb-4">
              <p className="text-[10px] text-amber-500/80 font-mono font-bold tracking-widest uppercase">计算资源调度频次</p>
              <div className="h-8 w-8 rounded bg-amber-50 flex items-center justify-center border border-amber-100">
                <Clock className="h-4 w-4 text-amber-500 drop-shadow-sm" />
              </div>
            </div>
            <div>
              <p className="text-3xl font-black tracking-tight text-slate-900 drop-shadow-sm">
                {usage?.monthly_calls ?? 0}
                <span className="text-sm font-normal text-amber-600/60 ml-1 uppercase tracking-widest font-mono">Calls</span>
              </p>
              <div className="mt-4 pt-4 border-t border-blue-100 flex items-center justify-between">
                <span className="text-[9px] font-mono text-slate-400 uppercase tracking-widest">历史累积算力消耗</span>
                <span className="text-[10px] font-mono font-bold text-blue-600">¥{(balance?.total_consumed ?? 0).toFixed(2)}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Plans + Transactions */}
      <div className="grid lg:grid-cols-3 gap-6">
        {/* Plans */}
        <div className="lg:col-span-2 tech-glass rounded-xl p-6 lg:p-8">
          <div className="flex items-center gap-2 mb-6">
            <Star className="h-4 w-4 text-amber-600" />
            <h2 className="text-sm font-bold text-slate-800 uppercase tracking-widest">算网访问授权等级</h2>
          </div>
          
          <div className="grid sm:grid-cols-3 gap-4 lg:gap-6">
            {plans.map((plan, i) => (
              <div
                key={plan.name}
                className={cn(
                  "relative rounded-xl p-5 transition-all duration-300 border flex flex-col",
                  i === 0 
                    ? "bg-blue-50 border-blue-300/50 shadow-sm" 
                    : "bg-white/50 border-blue-100 hover:border-slate-300/60 hover:bg-blue-50"
                )}
              >
                {i === 1 && (
                  <div className="absolute -top-3 right-4 px-2 py-0.5 rounded bg-gradient-to-r from-amber-500 to-orange-600 text-[10px] font-black text-slate-900 shadow-sm uppercase tracking-widest">
                    RECOMMENDED
                  </div>
                )}
                
                <p className="font-bold text-sm tracking-wide text-slate-900">{plan.display_name}</p>
                <div className="mt-3 mb-5 border-b border-blue-100 pb-4">
                  <p className="text-3xl font-black text-slate-900 drop-shadow-sm">
                    ¥{plan.price_monthly}<span className="text-xs font-mono font-normal text-blue-600 ml-1">/月</span>
                  </p>
                </div>
                
                <div className="space-y-3 flex-1">
                  {plan.features.map((f) => (
                    <div key={f} className="flex items-start gap-2 text-[11px] text-cyan-100/70 font-medium">
                      <CheckCircle2 className="h-3.5 w-3.5 text-blue-600 shrink-0 mt-0.5 drop-shadow-sm" />
                      <span>{f}</span>
                    </div>
                  ))}
                </div>
                
                <Button
                  variant="outline"
                  size="sm"
                  className={cn(
                    "w-full mt-6 h-9 text-[11px] font-bold tracking-widest uppercase border",
                    i === 0 
                      ? "bg-cyan-900/30 text-blue-600 border-blue-300/50 cursor-default hover:bg-blue-100 hover:text-blue-600" 
                      : "bg-white text-slate-600 border-slate-300/50 hover:bg-blue-50 hover:border-cyan-400 hover:text-slate-900 hover:shadow-sm transition-all duration-300"
                  )}
                  disabled={i === 0}
                >
                  {i === 0 ? "CURRENT_LEVEL" : "AUTHORIZE_UPGRADE"}
                </Button>
              </div>
            ))}
          </div>
        </div>

        {/* Transaction History */}
        <div className="tech-glass rounded-xl p-6">
          <div className="flex items-center gap-2 mb-6">
            <h2 className="text-sm font-bold text-slate-800 uppercase tracking-widest">操作日志与消耗审计</h2>
          </div>
          
          {transactions.length > 0 ? (
            <div className="space-y-2">
              {transactions.map((tx) => (
                <div key={tx.id} className="flex flex-col py-2.5 px-3 rounded-lg bg-white/60 border border-blue-100 hover:border-slate-300/50 hover:bg-blue-50 transition-all">
                  <div className="flex items-center justify-between mb-1">
                    <p className="text-[11px] font-bold text-slate-900">{tx.action}</p>
                    <span className={cn("text-xs font-mono font-bold tracking-wider", tx.amount > 0 ? "text-emerald-600 drop-shadow-sm" : "text-slate-400")}>
                      {tx.amount > 0 ? "+" : ""}{tx.amount.toFixed(1)}
                    </span>
                  </div>
                  <div className="flex justify-between items-center">
                    <p className="text-[9px] font-mono text-blue-600/80 uppercase">
                      {tx.engine_type ? `[${tx.engine_type}] ` : "SYS "} 
                    </p>
                    <p className="text-[9px] font-mono text-slate-400 select-none">{formatTime(tx.created_at)}</p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-10 border-dashed border border-blue-100 rounded bg-white/40">
               <p className="text-[10px] font-mono text-blue-600/80 tracking-widest">AUDIT_LOG_EMPTY</p>
            </div>
          )}
          <Button variant="ghost" size="sm" className="w-full mt-4 h-8 text-[10px] tracking-widest uppercase font-mono text-blue-600 hover:text-blue-600 hover:bg-blue-100">
            FETCH_ALL_RECORDS <ArrowUpRight className="h-3 w-3 ml-1" />
          </Button>
        </div>
      </div>
    </div>
  );
}

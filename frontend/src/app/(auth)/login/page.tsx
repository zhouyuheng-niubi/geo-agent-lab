"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Eye, EyeOff, Loader2 } from "lucide-react";
import Link from "next/link";
import { authApi } from "@/lib/api";

export default function LoginPage() {
  const router = useRouter();
  const [account, setAccount] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    const email = account.includes("@") ? account : `${account}@geoagent.local`;

    try {
      const res = await authApi.login(email, password);
      localStorage.setItem("token", res.data.token);
      localStorage.setItem("user", JSON.stringify(res.data.user));
      router.push("/dashboard");
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { detail?: string } } })?.response?.data?.detail;
      setError(msg || "登录失败，请检查账号和密码");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-background via-background to-primary/5 p-4">
      <div className="w-full max-w-sm">
        <div className="text-center mb-6">
          <div className="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-primary text-primary-foreground font-bold text-xl mb-3">G</div>
          <h1 className="text-xl font-bold">GEO Agent</h1>
          <p className="text-sm text-muted-foreground mt-1">AI 搜索可见性优化平台</p>
        </div>
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base">登录</CardTitle>
            <CardDescription className="text-xs">输入您的账号信息以访问系统</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleLogin} className="space-y-3">
              <div className="space-y-1.5">
                <Label className="text-xs">账号</Label>
                <Input type="text" placeholder="admin" value={account} onChange={(e) => setAccount(e.target.value)} required />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">密码</Label>
                <div className="relative">
                  <Input type={showPassword ? "text" : "password"} placeholder="输入密码" value={password} onChange={(e) => setPassword(e.target.value)} required />
                  <button type="button" className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground" onClick={() => setShowPassword(!showPassword)}>
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>
              {error && <p className="text-xs text-destructive">{error}</p>}
              <Button type="submit" className="w-full" disabled={loading}>
                {loading ? <><Loader2 className="h-4 w-4 mr-1 animate-spin" />登录中...</> : "登录"}
              </Button>
            </form>
            <Separator className="my-4" />
            <div className="text-center text-xs text-muted-foreground">
              还没有账号？<Link href="/register" className="text-primary hover:underline ml-1">立即注册</Link>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

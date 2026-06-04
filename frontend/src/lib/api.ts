import axios from "axios";
import type {
  User,
  Project,
  KnowledgeBase,
  KnowledgeItem,
  AgentConfig,
  PromptTemplate,
  MonitorResult,
  ContentScore,
  Report,
  DashboardStats,
  ChatMessage,
  CrawlTask,
  EngineInfo,
  CompetitorAnalysis,
} from "@/types";

function getBaseURL() {
  if (process.env.NEXT_PUBLIC_API_URL) return process.env.NEXT_PUBLIC_API_URL;
  if (typeof window !== "undefined") {
    return `http://${window.location.hostname}:42580/api/v1`;
  }
  return "http://localhost:42580/api/v1";
}

const api = axios.create({
  baseURL: getBaseURL(),
  headers: { "Content-Type": "application/json" },
});

api.interceptors.request.use((config) => {
  if (typeof window !== "undefined") {
    const token = localStorage.getItem("token");
    if (token) config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401 && typeof window !== "undefined") {
      localStorage.removeItem("token");
      window.location.href = "/login";
    }
    return Promise.reject(err);
  }
);

export const authApi = {
  login: (email: string, password: string) =>
    api.post<{ token: string; user: User }>("/auth/login", { email, password }),
  register: (data: { name: string; email: string; password: string; org_name: string }) =>
    api.post<{ token: string; user: User }>("/auth/register", data),
  me: () => api.get<User>("/auth/me"),
};

export const projectApi = {
  list: () => api.get<Project[]>("/projects"),
  get: (id: string) => api.get<Project>(`/projects/${id}`),
  create: (data: Partial<Project>) => api.post<Project>("/projects", data),
  update: (id: string, data: Partial<Project>) => api.put<Project>(`/projects/${id}`, data),
  delete: (id: string) => api.delete(`/projects/${id}`),
};

export const knowledgeApi = {
  listBases: (projectId: string) =>
    api.get<KnowledgeBase[]>("/knowledge/bases", { params: { project_id: projectId } }),
  createBase: (data: Partial<KnowledgeBase>) =>
    api.post<KnowledgeBase>("/knowledge/bases", data),
  upload: (kbId: string, file: File) => {
    const form = new FormData();
    form.append("file", file);
    return api.post<KnowledgeItem>(`/knowledge/bases/${kbId}/upload`, form, {
      headers: { "Content-Type": "multipart/form-data" },
    });
  },
  listItems: (kbId: string) =>
    api.get<KnowledgeItem[]>(`/knowledge/bases/${kbId}/items`),
  search: (kbId: string, query: string) =>
    api.get<KnowledgeItem[]>(`/knowledge/bases/${kbId}/search`, { params: { q: query } }),
  startCrawl: (kbId: string, data: { url: string; crawl_type: string }) =>
    api.post<CrawlTask>(`/knowledge/bases/${kbId}/crawl`, data),
};

export const agentApi = {
  list: (projectId?: string) =>
    api.get<AgentConfig[]>("/agents", { params: { project_id: projectId } }),
  get: (id: string) => api.get<AgentConfig>(`/agents/${id}`),
  create: (data: Partial<AgentConfig>) => api.post<AgentConfig>("/agents", data),
  update: (id: string, data: Partial<AgentConfig>) =>
    api.put<AgentConfig>(`/agents/${id}`, data),
  chat: (id: string, message: string, sessionId?: string) =>
    api.post<{ reply: ChatMessage; session_id: string }>(`/agents/${id}/chat`, {
      message,
      session_id: sessionId,
    }),
  batchTest: (id: string, prompts: string[]) =>
    api.post<{ results: { prompt: string; response: string; score: number }[] }>(
      `/agents/${id}/batch-test`,
      { prompts }
    ),
};

export const monitorApi = {
  overview: (projectId: string) =>
    api.get<DashboardStats>("/monitoring/overview", { params: { project_id: projectId } }),
  engines: () =>
    api.get<EngineInfo[]>("/monitoring/engines"),
  listPrompts: (projectId: string) =>
    api.get<PromptTemplate[]>("/monitoring/prompts", { params: { project_id: projectId } }),
  createPrompt: (data: Partial<PromptTemplate>) =>
    api.post<PromptTemplate>("/monitoring/prompts", data),
  runCheck: (promptId: string, engines?: string[]) =>
    api.post<MonitorResult[]>(`/monitoring/prompts/${promptId}/run`, { engines }),
  listResults: (projectId: string, params?: Record<string, string>) =>
    api.get<MonitorResult[]>("/monitoring/results", {
      params: { project_id: projectId, ...params },
    }),
  getResult: (id: string) => api.get<MonitorResult>(`/monitoring/results/${id}`),
  competitorAnalysis: (projectId: string) =>
    api.get<CompetitorAnalysis>("/monitoring/competitors", { params: { project_id: projectId } }),
};

export const contentApi = {
  analyze: (data: { content: string; url?: string }) =>
    api.post<ContentScore>("/content/analyze", data),
  optimize: (data: { content: string; strategies?: string[] }) =>
    api.post<{ optimized: string; changes: string[] }>("/content/optimize", data),
  generateFaq: (data: { kb_id: string; count?: number }) =>
    api.post<{ faqs: { question: string; answer: string }[] }>("/content/generate/faq", data),
  generateSchema: (data: { content: string; schema_type: string }) =>
    api.post<{ schema: string }>("/content/generate/schema", data),
  generateLlmsTxt: (data: { project_id: string }) =>
    api.post<{ content: string }>("/content/generate/llms-txt", data),
};

export const reportApi = {
  list: (projectId: string) =>
    api.get<Report[]>("/reports", { params: { project_id: projectId } }),
  generate: (data: { project_id: string; report_type: string; date_range: { start: string; end: string } }) =>
    api.post<Report>("/reports/generate", data),
  get: (id: string) => api.get<Report>(`/reports/${id}`),
  download: (id: string) => api.get(`/reports/${id}/download`, { responseType: "blob" }),
};

export const simulatorApi = {
  /** SSE streaming simulation — use EventSource or fetch() directly */
  getSimulateUrl: () => `${getBaseURL()}/simulator/simulate`,
  /** Synchronous simulation */
  simulateSync: (data: { brand_name: string; prompt: string; competitors?: string[]; knowledge_context?: string }) =>
    api.post<{ nodes: any[]; result: any }>("/simulator/simulate/sync", data),
};

export const geoHealthApi = {
  check: (data: { url: string; page_content?: string }) =>
    api.post<{
      url: string;
      overall_score: number;
      dimensions: Array<{ name: string; score: number; status: string; detail: string; category: string }>;
      priority_actions: string[];
    }>("/geo-health/check", data),
};

export { getBaseURL };
export default api;


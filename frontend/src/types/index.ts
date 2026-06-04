export interface User {
  id: string;
  name: string;
  email: string;
  role: string;
  org_id: string;
  created_at: string;
}

export interface Project {
  id: string;
  name: string;
  description?: string;
  industry?: string;
  brand_name?: string;
  domain?: string;
  org_id?: string;
  created_at: string;
  updated_at?: string;
}

export interface KnowledgeBase {
  id: string;
  name: string;
  description?: string;
  project_id: string;
  industry_category?: string;
  status?: string;
  doc_count?: number;
  created_at: string;
}

export interface KnowledgeItem {
  id: string;
  kb_id: string;
  title: string;
  content: string;
  source_type: string;
  source_url?: string;
  chunk_count?: number;
  quality_score?: number;
  file_type?: string;
  status?: string;
  relevance_score?: number;
  created_at: string;
}

export interface AgentConfig {
  id: string;
  name: string;
  project_id: string;
  persona?: string;
  style?: string;
  knowledge_base_ids?: string[];
  prompt_template?: string;
  response_strategy?: Record<string, unknown>;
  safety_rules?: Record<string, unknown>;
  geo_strategies?: Record<string, unknown>;
  status?: string;
  created_at: string;
  updated_at?: string;
}

export interface PromptTemplate {
  id: string;
  project_id: string;
  prompt_text: string;
  category?: string;
  industry?: string;
  expected_mentions: string[];
  tags?: string[];
  schedule?: string;
  is_active?: boolean;
  created_at: string;
}

export interface MonitorResult {
  id: string;
  project_id?: string;
  prompt_id: string;
  engine_type?: string;
  engine?: string;
  brand_mentioned: boolean;
  mention_position?: string;
  mention_context?: string;
  sentiment?: string;
  sentiment_score?: number;
  competitors_mentioned?: string[];
  analysis_json?: Record<string, unknown>;
  response_text?: string;
  checked_at: string;
  created_at?: string;
}

export interface ContentScore {
  completeness: number;
  richness: number;
  freshness: number;
  authority: number;
  ai_readability: number;
  compatibility: number;
  overall: number;
  suggestions: string[];
}

export interface Report {
  id: string;
  project_id: string;
  report_type: string;
  title: string;
  data?: Record<string, unknown>;
  data_json?: Record<string, unknown>;
  status?: string;
  date_range_start?: string;
  date_range_end?: string;
  created_at: string;
}

export interface DashboardStats {
  total_projects: number;
  total_knowledge_items: number;
  total_agents: number;
  total_prompts_monitored: number;
  avg_inclusion_rate: number;
  avg_sentiment_score: number;
  recent_alerts: MonitorResult[];
  inclusion_trend: Array<{ date: string; brand_mentioned?: boolean; sentiment_score?: number; rate?: number }>;
  engine_distribution?: Array<{ engine: string; count: number }>;
}

export interface EngineInfo {
  engine_type: string;
  display_name: string;
  available: boolean;
}

export interface CompetitorAnalysis {
  total_checks: number;
  competitor_mentions: Record<string, number>;
  engine_mention_rates: Record<string, number>;
}

export interface ChatMessage {
  id?: string;
  role: "user" | "assistant";
  content: string;
  timestamp?: string;
  sources?: Array<Record<string, unknown>>;
}

export interface CrawlTask {
  task_id: string;
  status: string;
  url: string;
}

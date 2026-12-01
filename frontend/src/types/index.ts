export interface User {
  id: string;
  email: string;
  full_name?: string;
  is_admin: boolean;
}

export interface Message {
  id: string;
  role: 'user' | 'assistant' | 'system' | 'tool';
  content: string;
  thoughts?: string;
  model?: string;
  created_at: string;
  attachments_json?: any[];
}

export interface Conversation {
  id: string;
  title: string;
  provider: string;
  model: string;
  created_at: string;
  updated_at: string;
  messages?: Message[];
}

export interface ModelCapability {
  text_generation: boolean;
  streaming: boolean;
  vision: boolean;
  image_generation: boolean;
  tool_calling: boolean;
  local: boolean;
}

export interface ModelInfo {
  id: string;
  name: string;
  provider: string;
  capabilities: ModelCapability;
  is_available: boolean;
  context_window?: number;
}

export interface ProviderStatus {
  id: string;
  name: string;
  is_configured: boolean;
  is_available: boolean;
  error_message?: string;
  models: ModelInfo[];
}

export interface GeneratedImage {
  id: string;
  prompt: string;
  negative_prompt?: string;
  provider: string;
  model: string;
  style_preset?: string;
  aspect_ratio: string;
  image_url: string;
  source_image_url?: string;
  created_at: string;
}

export interface BugItem {
  type: 'Confirmed' | 'Likely' | 'Potential' | 'Verification Needed';
  file_path?: string;
  line_number?: number;
  message: string;
  suggested_fix?: string;
}

export interface RepoAnalysis {
  root_path: string;
  total_files: number;
  total_size_bytes: number;
  languages: Record<string, number>;
  manifests: string[];
  entry_points: string[];
  frameworks: string[];
  architecture_summary: string;
  files: Array<{
    path: string;
    name: string;
    language: string;
    size_bytes: number;
  }>;
}

export interface CommandResult {
  command: string;
  status: 'Completed' | 'Awaiting Confirmation' | 'Denied' | 'Failed';
  exit_code?: number;
  stdout: string;
  stderr: string;
  execution_time_ms: number;
  requires_confirmation: boolean;
  warning?: string;
}

export interface ResearchSource {
  id: string;
  title: string;
  url: string;
  authors: string;
  publication_year: number;
  venue?: string;
  snippet?: string;
  citation: string;
  is_verified: boolean;
}

export interface ResearchReport {
  id: string;
  topic: string;
  title: string;
  outline_json: string[];
  content_markdown: string;
  references_json: ResearchSource[];
  status: string;
  created_at: string;
}

export interface UploadedDocument {
  id: string;
  file_name: string;
  file_type: string;
  file_size: number;
  summary?: string;
  chunk_count: number;
  created_at: string;
}

export interface AutomationAction {
  action_name: string;
  description: string;
  parameters: Record<string, string>;
  risk_level: 'Safe' | 'Consequential';
  requires_approval: boolean;
}

export interface Task {
  id: string;
  task_type: string;
  title: string;
  description?: string;
  status: string;
  progress: number;
  plan_json: Array<{ step: string; status: string }>;
  result_json: Record<string, any>;
  created_at: string;
}

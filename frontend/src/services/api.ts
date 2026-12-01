/**
 * NOVA AI - Unified API Client Service
 * Handles backend REST calls, JWT authentication,
 * and safe API response/error handling.
 */

import {
  User,
  Conversation,
  Message,
  ModelInfo,
  ProviderStatus,
  GeneratedImage,
  RepoAnalysis,
  BugItem,
  CommandResult,
  ResearchReport,
  UploadedDocument,
  AutomationAction,
  Task
} from '../types';

const API_BASE = '/api/v1';

class ApiService {
  private token: string | null = null;

  constructor() {
    this.token = localStorage.getItem('nova_token');
  }

  setToken(token: string | null) {
    this.token = token;

    if (token) {
      localStorage.setItem('nova_token', token);
    } else {
      localStorage.removeItem('nova_token');
    }
  }

  /**
   * Safely extracts an error message from an HTTP response.
   * Response body is read only ONCE.
   */
  private async getErrorMessage(response: Response): Promise<string> {
    const defaultMessage = `Request failed (${response.status})`;

    try {
      const responseText = await response.text();

      if (!responseText) {
        return defaultMessage;
      }

      try {
        const errorData = JSON.parse(responseText);

        if (typeof errorData.detail === 'string') {
          return errorData.detail;
        }

        if (typeof errorData.message === 'string') {
          return errorData.message;
        }

        if (errorData.detail) {
          return JSON.stringify(errorData.detail);
        }

        return defaultMessage;

      } catch {
        return responseText;
      }

    } catch {
      return defaultMessage;
    }
  }

  /**
   * Handles all standard JSON API requests.
   */
  private async request<T>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<T> {

    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      ...(options.headers as Record<string, string>),
    };

    if (this.token) {
      headers['Authorization'] = `Bearer ${this.token}`;
    }

    let response: Response;

    try {
      response = await fetch(`${API_BASE}${endpoint}`, {
        ...options,
        headers,
      });
    } catch (error) {
      console.error('NOVA AI Network Error:', error);

      throw new Error(
        'Unable to connect to NOVA AI backend. Please check whether the server is running.'
      );
    }

    if (!response.ok) {
      const errorMessage = await this.getErrorMessage(response);

      console.error('NOVA AI API Error:', {
        endpoint,
        status: response.status,
        message: errorMessage,
      });

      throw new Error(errorMessage);
    }

    // Handle responses without a body, such as HTTP 204.
    if (response.status === 204) {
      return undefined as T;
    }

    try {
      return await response.json() as T;
    } catch (error) {
      console.error('NOVA AI Response Parsing Error:', error);

      throw new Error(
        'Invalid response received from NOVA AI backend.'
      );
    }
  }

  // ==========================================
  // Auth
  // ==========================================

  async getMe(): Promise<User> {
    return this.request<User>('/auth/me');
  }

  async getPreferences(): Promise<any> {
    return this.request<any>('/auth/preferences');
  }

  async updatePreferences(pref: any): Promise<any> {
    return this.request<any>('/auth/preferences', {
      method: 'PUT',
      body: JSON.stringify(pref),
    });
  }

  // ==========================================
  // Models & Providers
  // ==========================================

  async getModels(): Promise<ModelInfo[]> {
    return this.request<ModelInfo[]>('/models');
  }

  async getProviders(): Promise<ProviderStatus[]> {
    return this.request<ProviderStatus[]>('/providers');
  }

  async checkHealth(): Promise<any> {
    return this.request<any>('/providers/health');
  }

  // ==========================================
  // Chat & Conversations
  // ==========================================

  async listConversations(): Promise<Conversation[]> {
    return this.request<Conversation[]>('/conversations');
  }

  async createConversation(
    title?: string,
    provider?: string,
    model?: string
  ): Promise<Conversation> {
    return this.request<Conversation>('/conversations', {
      method: 'POST',
      body: JSON.stringify({ title, provider, model }),
    });
  }

  async getConversation(id: string): Promise<Conversation> {
    return this.request<Conversation>(`/conversations/${id}`);
  }

  async deleteConversation(id: string): Promise<void> {
    await this.request<void>(`/conversations/${id}`, {
      method: 'DELETE',
    });
  }

  async renameConversation(
    id: string,
    title: string
  ): Promise<Conversation> {
    return this.request<Conversation>(
      `/conversations/${id}/rename?title=${encodeURIComponent(title)}`,
      { method: 'PATCH' }
    );
  }

  async sendChat(payload: {
    message: string;
    conversation_id?: string;
    provider?: string;
    model?: string;
    system_prompt?: string;
  }): Promise<{ conversation_id: string; message: Message }> {
    return this.request<{
      conversation_id: string;
      message: Message;
    }>('/chat', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  // ==========================================
  // Image Studio
  // ==========================================

  async generateImage(payload: {
    prompt: string;
    negative_prompt?: string;
    provider?: string;
    model?: string;
    style_preset?: string;
    aspect_ratio?: string;
    seed?: number;
  }): Promise<GeneratedImage> {
    return this.request<GeneratedImage>('/images/generate', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  async transformImage(payload: {
    source_image_base64: string;
    style_preset: string;
    prompt?: string;
    strength?: number;
  }): Promise<GeneratedImage> {
    return this.request<GeneratedImage>('/images/transform', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  async getImageHistory(): Promise<GeneratedImage[]> {
    return this.request<GeneratedImage[]>('/images/history');
  }

  async deleteImage(id: string): Promise<void> {
    await this.request<void>(`/images/${id}`, {
      method: 'DELETE',
    });
  }

  // ==========================================
  // Coding Agent
  // ==========================================

  async explainCode(
    code: string,
    language: string,
    query?: string
  ): Promise<any> {
    return this.request<any>('/coding/explain', {
      method: 'POST',
      body: JSON.stringify({ code, language, query }),
    });
  }

  async analyzeRepo(directory_path: string): Promise<RepoAnalysis> {
    return this.request<RepoAnalysis>('/coding/analyze-repo', {
      method: 'POST',
      body: JSON.stringify({ directory_path }),
    });
  }

  async detectBugs(
    code: string,
    language: string
  ): Promise<{ issues: BugItem[]; summary: string }> {
    return this.request<{
      issues: BugItem[];
      summary: string;
    }>('/coding/detect-bugs', {
      method: 'POST',
      body: JSON.stringify({ code, language }),
    });
  }

  async generateDiff(
    original_code: string,
    modified_code: string,
    file_path: string
  ): Promise<any> {
    return this.request<any>('/coding/diff', {
      method: 'POST',
      body: JSON.stringify({
        original_code,
        modified_code,
        file_path,
      }),
    });
  }

  async executeCommand(
    command: string,
    cwd?: string,
    confirmed: boolean = false
  ): Promise<CommandResult> {
    return this.request<CommandResult>('/coding/execute', {
      method: 'POST',
      body: JSON.stringify({ command, cwd, confirmed }),
    });
  }

  // ==========================================
  // Research Assistant
  // ==========================================

  async createResearch(
    topic: string,
    academic_style: string
  ): Promise<ResearchReport> {
    return this.request<ResearchReport>('/research/create', {
      method: 'POST',
      body: JSON.stringify({ topic, academic_style }),
    });
  }

  async getResearchReport(id: string): Promise<ResearchReport> {
    return this.request<ResearchReport>(`/research/${id}`);
  }

  async exportResearch(id: string, format: string): Promise<any> {
    return this.request<any>(
      `/research/${id}/export?format=${encodeURIComponent(format)}`
    );
  }

  // ==========================================
  // Document Assistant
  // ==========================================

  async uploadDocument(file: File): Promise<UploadedDocument> {
    const formData = new FormData();
    formData.append('file', file);

    const headers: Record<string, string> = {};

    if (this.token) {
      headers['Authorization'] = `Bearer ${this.token}`;
    }

    let response: Response;

    try {
      response = await fetch(`${API_BASE}/documents/upload`, {
        method: 'POST',
        headers,
        body: formData,
      });
    } catch (error) {
      console.error('Document Upload Network Error:', error);
      throw new Error('Unable to connect to NOVA AI backend.');
    }

    if (!response.ok) {
      const errorMessage = await this.getErrorMessage(response);
      throw new Error(errorMessage || 'Upload failed');
    }

    try {
      return await response.json() as UploadedDocument;
    } catch {
      throw new Error('Invalid document upload response.');
    }
  }

  async listDocuments(): Promise<UploadedDocument[]> {
    return this.request<UploadedDocument[]>('/documents/list');
  }

  async askDocument(
    document_ids: string[],
    question: string
  ): Promise<{ answer: string; sources: any[] }> {
    return this.request<{
      answer: string;
      sources: any[];
    }>('/documents/ask', {
      method: 'POST',
      body: JSON.stringify({ document_ids, question }),
    });
  }

  async deleteDocument(id: string): Promise<void> {
    await this.request<void>(`/documents/${id}`, {
      method: 'DELETE',
    });
  }

  // ==========================================
  // Voice Assistant
  // ==========================================

  async getVoiceStatus(): Promise<any> {
    return this.request<any>('/voice/status');
  }

  async synthesizeSpeech(
    text: string,
    voice?: string
  ): Promise<any> {
    return this.request<any>('/voice/synthesize', {
      method: 'POST',
      body: JSON.stringify({ text, voice }),
    });
  }

  // ==========================================
  // Automation Registry
  // ==========================================

  async listAutomationActions(): Promise<AutomationAction[]> {
    return this.request<AutomationAction[]>('/automation/actions');
  }

  async executeAutomation(
    action_name: string,
    parameters: Record<string, any>,
    confirmed: boolean = false
  ): Promise<any> {
    return this.request<any>('/automation/execute', {
      method: 'POST',
      body: JSON.stringify({
        action_name,
        parameters,
        confirmed,
      }),
    });
  }

  async confirmAutomation(
    action_id: string,
    approve: boolean
  ): Promise<any> {
    return this.request<any>(
      `/automation/confirm/${action_id}?approve=${approve}`,
      { method: 'POST' }
    );
  }

  async getAutomationAudit(): Promise<any[]> {
    return this.request<any[]>('/automation/audit');
  }

  // ==========================================
  // Tasks
  // ==========================================

  async createTask(
    task_type: string,
    title: string,
    description?: string
  ): Promise<Task> {
    return this.request<Task>('/tasks', {
      method: 'POST',
      body: JSON.stringify({
        task_type,
        title,
        description,
      }),
    });
  }

  async listTasks(): Promise<Task[]> {
    return this.request<Task[]>('/tasks');
  }

  async getTask(id: string): Promise<Task> {
    return this.request<Task>(`/tasks/${id}`);
  }

  async planTask(id: string): Promise<any> {
    return this.request<any>(`/tasks/${id}/plan`, {
      method: 'POST',
    });
  }

  async cancelTask(id: string): Promise<any> {
    return this.request<any>(`/tasks/${id}/cancel`, {
      method: 'POST',
    });
  }
}

export const api = new ApiService();
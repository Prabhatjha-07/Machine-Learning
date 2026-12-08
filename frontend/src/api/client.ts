import type { RoadmapHierarchy, SubtopicSummary } from '../types/roadmap';

export type { RoadmapHierarchy, SubtopicSummary };
export type RoadmapResponse = RoadmapHierarchy;

const API_BASE =
  (import.meta as any).env?.VITE_API_BASE_URL?.trim() || 'http://127.0.0.1:8000';

const TOKEN_STORAGE_KEY = 'ml_journey_auth_token';

export interface AuthUser {
  id: number;
  email: string;
  display_name: string;
}

export function getAuthToken(): string | null {
  return window.localStorage.getItem(TOKEN_STORAGE_KEY);
}

export function setAuthToken(token: string | null) {
  if (token) {
    window.localStorage.setItem(TOKEN_STORAGE_KEY, token);
  } else {
    window.localStorage.removeItem(TOKEN_STORAGE_KEY);
  }
}

async function fetchWithTimeout(url: string, init: RequestInit, timeoutMs: number): Promise<Response> {
  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } finally {
    window.clearTimeout(timeoutId);
  }
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token = getAuthToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((init.headers as Record<string, string>) || {}),
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  let res: Response | null = null;
  let lastErr: any = null;

  // Retry once on network/cold-start timeout (Render free tier takes ~50s to wake up)
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      res = await fetchWithTimeout(`${API_BASE}${path}`, { ...init, headers }, 75000);
      break;
    } catch (err: any) {
      lastErr = err;
      if (attempt === 0) {
        await new Promise((r) => window.setTimeout(r, 2500));
      }
    }
  }

  if (!res) {
    if (lastErr?.name === 'AbortError') {
      throw new Error(`Server at ${API_BASE} took too long to wake up. Please try again.`);
    }
    throw new Error(`Backend is waking up at ${API_BASE}. Wait 10 seconds and try again.`);
  }

  if (res.status === 401 && !path.startsWith('/api/auth/')) {
    setAuthToken(null);
    throw new Error('Session expired. Please sign in again.');
  }

  if (!res.ok) {
    let detail = `Request failed (${res.status})`;
    try {
      const errBody = await res.json();
      if (errBody?.detail) detail = String(errBody.detail);
    } catch {
      // ignore non-JSON error body
    }
    throw new Error(detail);
  }

  return res.json() as Promise<T>;
}

export const api = {
  async register(email: string, password: string, displayName?: string) {
    const data = await request<{ access_token: string; user: AuthUser }>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({ email, password, display_name: displayName }),
    });
    setAuthToken(data.access_token);
    return data.user;
  },

  async login(email: string, password: string) {
    const data = await request<{ access_token: string; user: AuthUser }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    setAuthToken(data.access_token);
    return data.user;
  },

  async me() {
    return request<AuthUser>('/api/auth/me');
  },

  logout() {
    setAuthToken(null);
  },

  getRoadmap(track: 'ml' | 'react' | 'reactjs' = 'ml') {
    const normalized = track === 'reactjs' ? 'react' : track;
    return request<any>(`/api/roadmap?track=${encodeURIComponent(normalized)}`);
  },

  getSubtopicDetail(subtopicId: string) {
    return request<any>(`/api/subtopics/${encodeURIComponent(subtopicId)}`);
  },

  getSubtopic(subtopicId: string) {
    return this.getSubtopicDetail(subtopicId);
  },

  updateSubtopicProgress(
    subtopicId: string,
    payload: {
      status?: string;
      bookmarked?: boolean;
      notes?: string;
      saved_code?: string;
      add_seconds?: number;
      mark_revised?: boolean;
    }
  ) {
    return request<any>(`/api/subtopics/${encodeURIComponent(subtopicId)}/progress`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },

  getDashboard() {
    return request<any>('/api/dashboard');
  },

  getProjects() {
    return request<any[]>('/api/projects');
  },

  updateProject(projectId: string, payload: Record<string, any>) {
    return request<any>(`/api/projects/${encodeURIComponent(projectId)}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },

  getCodingPractice() {
    return request<any[]>('/api/coding-practice');
  },

  updateCodingPractice(challengeId: string, payload: { completed?: boolean; user_code?: string }) {
    return request<any>(`/api/coding-practice/${encodeURIComponent(challengeId)}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },

  getRevisionItems() {
    return request<any[]>('/api/revision');
  },

  getRevision() {
    return this.getRevisionItems();
  },

  logStudySession(payload: {
    subtopic_id?: string | null;
    subtopic_title?: string;
    duration_seconds: number;
    study_date?: string;
    notes?: string;
  }) {
    return request<any>('/api/study-sessions', {
      method: 'POST',
      body: JSON.stringify({
        ...payload,
        subtopic_id: payload.subtopic_id ?? undefined,
      }),
    });
  },

  getStudyAnalytics() {
    return request<any>('/api/study-analytics');
  },

  getSettings() {
    return request<any>('/api/settings');
  },

  updateSettings(payload: Record<string, any>) {
    return request<any>('/api/settings', {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },

  exportAll() {
    return request<any>('/api/export');
  },

  exportData() {
    return this.exportAll();
  },

  restoreAll(data: any) {
    return request<any>('/api/restore', {
      method: 'POST',
      body: JSON.stringify({ data }),
    });
  },

  restoreData(data: any) {
    return this.restoreAll(data);
  },

  triggerBackup() {
    return request<any>('/api/backup/now', {
      method: 'POST',
    });
  },

  executePython(code: string, stdinInput = '') {
    return request<any>('/api/execute-python', {
      method: 'POST',
      body: JSON.stringify({ code, stdin_input: stdinInput }),
    });
  },
};

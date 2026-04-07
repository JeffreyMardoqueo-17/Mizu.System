import type { ApiError, ApiRequestOptions } from '../types/api';

export class ApiClientError extends Error {
  code: string;
  statusCode: number;
  details?: Record<string, unknown>;

  constructor(error: ApiError) {
    super(error.message);
    this.name = 'ApiClientError';
    this.code = error.code;
    this.statusCode = error.statusCode;
    this.details = error.details;
  }
}

class ApiClient {
  private baseURL: string;
  private token: string | null = null;

  constructor(baseURL?: string) {
    const configuredBaseUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';
    const shouldUseLocalProxy = typeof window !== 'undefined' && window.location.hostname === 'localhost';

    this.baseURL = baseURL ?? (shouldUseLocalProxy ? '/api-proxy' : configuredBaseUrl);
  }

  setToken(token: string | null) {
    this.token = token;
  }

  getToken(): string | null {
    return this.token;
  }

  private getHeaders(): HeadersInit {
    const headers: HeadersInit = {
      'Content-Type': 'application/json',
    };

    return headers;
  }

  private buildURL(endpoint: string, options?: ApiRequestOptions): string {
    // Handle both relative paths (/api-proxy) and absolute URLs
    let fullUrl: string;
    
    if (this.baseURL.startsWith('/')) {
      // Relative path - build URL string directly
      fullUrl = `${this.baseURL}${endpoint}`;
    } else {
      // Absolute URL - use URL constructor
      const url = new URL(`${this.baseURL}${endpoint}`);
      
      if (options) {
        if (options.page) url.searchParams.set('page', String(options.page));
        if (options.limit) url.searchParams.set('limit', String(options.limit));
        if (options.sortBy) url.searchParams.set('sortBy', options.sortBy);
        if (options.sortOrder) url.searchParams.set('sortOrder', options.sortOrder);
      }
      
      return url.toString();
    }
    
    // For relative paths, handle query params manually
    if (options) {
      const params = new URLSearchParams();
      if (options.page) params.set('page', String(options.page));
      if (options.limit) params.set('limit', String(options.limit));
      if (options.sortBy) params.set('sortBy', options.sortBy);
      if (options.sortOrder) params.set('sortOrder', options.sortOrder);
      
      const query = params.toString();
      return query ? `${fullUrl}?${query}` : fullUrl;
    }
    
    return fullUrl;
  }

  private handleResponse<T>(response: Response): Promise<T> {
    if (!response.ok) {
      return response.text().then((text) => {
        let errorData;
        try {
          errorData = JSON.parse(text);
        } catch {
          errorData = { code: 'UNKNOWN_ERROR', message: text };
        }

        const problemTitle = typeof errorData?.title === 'string' ? errorData.title : undefined;
        const problemDetail = typeof errorData?.detail === 'string' ? errorData.detail : undefined;
        const errorCode = errorData.code || 'UNKNOWN_ERROR';

        if (typeof window !== 'undefined' && (response.status === 401 || errorCode === 'DIRECTIVA_NOT_ACTIVE')) {
          localStorage.removeItem('mizu_user_info');
          window.dispatchEvent(new Event('mizu-auth-storage-change'));
        }

        throw new ApiClientError({
          code: errorCode,
          message: errorData.message || problemDetail || problemTitle || 'An error occurred',
          details: errorData.details,
          statusCode: response.status,
        });
      });
    }

    if (response.status === 204) {
      return Promise.resolve(undefined as T);
    }

    return response.json();
  }

  async get<T>(endpoint: string, options?: ApiRequestOptions): Promise<T> {
    const response = await fetch(this.buildURL(endpoint, options), {
      method: 'GET',
      headers: this.getHeaders(),
      credentials: 'include',
      signal: options?.signal,
    });

    return this.handleResponse<T>(response);
  }

  async post<T>(endpoint: string, data?: unknown, options?: ApiRequestOptions): Promise<T> {
    const response = await fetch(this.buildURL(endpoint, options), {
      method: 'POST',
      headers: this.getHeaders(),
      credentials: 'include',
      body: data ? JSON.stringify(data) : undefined,
      signal: options?.signal,
    });

    return this.handleResponse<T>(response);
  }

  async put<T>(endpoint: string, data?: unknown, options?: ApiRequestOptions): Promise<T> {
    const response = await fetch(this.buildURL(endpoint, options), {
      method: 'PUT',
      headers: this.getHeaders(),
      credentials: 'include',
      body: data ? JSON.stringify(data) : undefined,
      signal: options?.signal,
    });

    return this.handleResponse<T>(response);
  }

  async patch<T>(endpoint: string, data?: unknown, options?: ApiRequestOptions): Promise<T> {
    const response = await fetch(this.buildURL(endpoint, options), {
      method: 'PATCH',
      headers: this.getHeaders(),
      credentials: 'include',
      body: data ? JSON.stringify(data) : undefined,
      signal: options?.signal,
    });

    return this.handleResponse<T>(response);
  }

  async delete<T>(endpoint: string, options?: ApiRequestOptions): Promise<T> {
    const response = await fetch(this.buildURL(endpoint, options), {
      method: 'DELETE',
      headers: this.getHeaders(),
      credentials: 'include',
      signal: options?.signal,
    });

    return this.handleResponse<T>(response);
  }
}

export const apiClient = new ApiClient();

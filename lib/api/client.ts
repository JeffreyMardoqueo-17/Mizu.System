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

  constructor(baseURL: string = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api/v1') {
    this.baseURL = baseURL;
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
    const url = new URL(`${this.baseURL}${endpoint}`);
    
    if (options) {
      if (options.page) url.searchParams.set('page', String(options.page));
      if (options.limit) url.searchParams.set('limit', String(options.limit));
      if (options.sortBy) url.searchParams.set('sortBy', options.sortBy);
      if (options.sortOrder) url.searchParams.set('sortOrder', options.sortOrder);
    }

    return url.toString();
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
        throw new ApiClientError({
          code: errorData.code || 'UNKNOWN_ERROR',
          message: errorData.message || 'An error occurred',
          details: errorData.details,
          statusCode: response.status,
        });
      });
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

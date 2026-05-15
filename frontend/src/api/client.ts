export class ApiError extends Error {
  constructor(
    public readonly status: number,
    message: string
  ) {
    super(message)
    this.name = 'ApiError'
  }
}

export const tokenStorage = {
  get(): string | null {
    return localStorage.getItem('meridian_token')
  },
  set(token: string): void {
    localStorage.setItem('meridian_token', token)
  },
  clear(): void {
    localStorage.removeItem('meridian_token')
  },
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = tokenStorage.get()
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string> | undefined ?? {}),
  }
  if (token) headers['Authorization'] = `Bearer ${token}`

  const res = await fetch(path, { ...options, headers })
  if (!res.ok) {
    const body = await res.json().catch(() => ({ error: res.statusText })) as { error?: string }
    throw new ApiError(res.status, body.error ?? res.statusText)
  }
  return res.json() as Promise<T>
}

export const api = {
  health(): Promise<{ status: string; version: string }> {
    return request('/api/health')
  },

  auth: {
    async setup(passphrase: string): Promise<{ token: string; setup: boolean }> {
      const result = await request<{ token: string; setup: boolean }>('/api/auth/setup', {
        method: 'POST',
        body: JSON.stringify({ passphrase }),
      })
      tokenStorage.set(result.token)
      return result
    },

    async login(passphrase: string): Promise<{ token: string }> {
      const result = await request<{ token: string }>('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ passphrase }),
      })
      tokenStorage.set(result.token)
      return result
    },

    me(): Promise<{ id: number; setup_complete: boolean }> {
      return request('/api/auth/me')
    },

    async logout(): Promise<{ ok: boolean }> {
      const result = await request<{ ok: boolean }>('/api/auth/logout', { method: 'POST' })
      tokenStorage.clear()
      return result
    },
  },

  profile: {
    update(data: {
      display_name?: string
      title?: string
      organization?: string
      role_summary?: string
    }): Promise<unknown> {
      return request('/api/profile', {
        method: 'PUT',
        body: JSON.stringify(data),
      })
    },
  },
}

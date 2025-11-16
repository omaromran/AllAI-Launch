import { QueryClient, QueryFunction } from "@tanstack/react-query";

// JWT token storage key
const JWT_TOKEN_KEY = "admin_jwt_token";

/**
 * Get JWT token from localStorage
 */
export function getJwtToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem(JWT_TOKEN_KEY);
}

/**
 * Store JWT token in localStorage
 */
export function setJwtToken(token: string): void {
  if (typeof window === "undefined") return;
  localStorage.setItem(JWT_TOKEN_KEY, token);
}

/**
 * Remove JWT token from localStorage
 */
export function removeJwtToken(): void {
  if (typeof window === "undefined") return;
  localStorage.removeItem(JWT_TOKEN_KEY);
}

async function throwIfResNotOk(res: Response) {
  if (!res.ok) {
    const text = (await res.text()) || res.statusText;
    throw new Error(`${res.status}: ${text}`);
  }
}

export async function apiRequest(
  method: string,
  url: string,
  data?: unknown | undefined,
): Promise<Response> {
  // Get JWT token if available
  const token = getJwtToken();
  const headers: Record<string, string> = {};
  
  if (data) {
    headers["Content-Type"] = "application/json";
  }
  
  // Add JWT token to Authorization header if available
  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }

  const res = await fetch(url, {
    method,
    headers,
    body: data ? JSON.stringify(data) : undefined,
    credentials: "include", // Still include for session-based auth (non-admin users)
  });

  await throwIfResNotOk(res);
  return res;
}

type UnauthorizedBehavior = "returnNull" | "throw";
export const getQueryFn: <T>(options: {
  on401: UnauthorizedBehavior;
}) => QueryFunction<T> =
  ({ on401: unauthorizedBehavior }) =>
  async ({ queryKey }) => {
    // Get JWT token if available
    const token = getJwtToken();
    const headers: Record<string, string> = {};
    
    // Add JWT token to Authorization header if available
    if (token) {
      headers["Authorization"] = `Bearer ${token}`;
    }

    const res = await fetch(queryKey.join("/") as string, {
      headers,
      credentials: "include", // Still include for session-based auth (non-admin users)
    });

    if (unauthorizedBehavior === "returnNull" && res.status === 401) {
      // Clear token if unauthorized
      if (token) {
        removeJwtToken();
      }
      return null;
    }

    await throwIfResNotOk(res);
    return await res.json();
  };

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      queryFn: getQueryFn({ on401: "throw" }),
      refetchInterval: false,
      refetchOnWindowFocus: false,
      staleTime: 0, // No caching - always fetch fresh data
      gcTime: 0, // No garbage collection - don't keep stale data
      retry: false,
    },
    mutations: {
      retry: false,
    },
  },
});

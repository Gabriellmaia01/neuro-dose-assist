type TokenResolver = () => Promise<string | null>;

let customTokenResolver: TokenResolver | null = null;

export function setSpringTokenResolver(resolver: TokenResolver | null): void {
  customTokenResolver = resolver;
}

export class SpringApiError extends Error {
  status: number;
  code: string;

  constructor(message: string, status: number, code = "api/error") {
    super(message);
    this.name = "SpringApiError";
    this.status = status;
    this.code = code;
  }
}

function resolveApiBaseUrl(): string {
  const configured = import.meta.env.VITE_API_BASE_URL;
  if (typeof configured === "string" && configured.trim().length > 0) {
    return configured.trim().replace(/\/+$/, "");
  }
  return "/api/v1";
}

async function resolveBearerToken(): Promise<string | null> {
  if (customTokenResolver) {
    return customTokenResolver();
  }
  const { auth } = await import("@/lib/firebase");
  const currentUser = auth?.currentUser;
  if (!currentUser || typeof currentUser.getIdToken !== "function") {
    return null;
  }
  return currentUser.getIdToken();
}

export async function springRequest<T>(
  path: string,
  options: {
    method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
    body?: unknown;
    query?: Record<string, string | number | boolean | undefined>;
    skipAuth?: boolean;
    timeoutMs?: number;
  } = {}
): Promise<T> {
  const baseUrl = resolveApiBaseUrl();
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  const searchParams = new URLSearchParams();

  if (options.query) {
    for (const [key, value] of Object.entries(options.query)) {
      if (value !== undefined && value !== null && String(value) !== "") {
        searchParams.set(key, String(value));
      }
    }
  }

  const queryString = searchParams.toString();
  const url = `${baseUrl}${normalizedPath}${queryString ? `?${queryString}` : ""}`;

  const headers: Record<string, string> = {
    Accept: "application/json",
  };

  if (options.body !== undefined) {
    headers["Content-Type"] = "application/json";
  }

  if (!options.skipAuth) {
    const token = await resolveBearerToken();
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }
  }

  const timeoutMs = options.timeoutMs ?? 15_000;
  const controller = new AbortController();
  const timerId = setTimeout(() => controller.abort(), timeoutMs);

  let response: Response;
  try {
    response = await fetch(url, {
      method: options.method ?? "GET",
      headers,
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
      signal: controller.signal,
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") {
      throw new SpringApiError(
        "Tempo limite excedido ao comunicar com o servidor. Tente novamente.",
        504,
        "api/timeout"
      );
    }
    throw error;
  } finally {
    clearTimeout(timerId);
  }

  if (response.status === 204) {
    return null as T;
  }

  const text = await response.text();
  let parsed: Record<string, unknown> | null = null;
  if (text) {
    try {
      parsed = JSON.parse(text) as Record<string, unknown>;
    } catch {
      if (!response.ok) {
        throw new SpringApiError(
          `Erro na comunicação com o servidor (${response.status})`,
          response.status,
          "api/invalid-response"
        );
      }
      throw new SpringApiError(
        "Resposta inesperada do servidor (JSON inválido).",
        response.status,
        "api/invalid-json"
      );
    }
  }

  if (!response.ok) {
    const message =
      (parsed && typeof parsed.message === "string" && parsed.message) ||
      `Erro na comunicação com o servidor (${response.status})`;
    const code =
      (parsed && typeof parsed.code === "string" && parsed.code) || "api/error";
    throw new SpringApiError(message, response.status, code);
  }

  return parsed as T;
}

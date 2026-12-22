type ApiErrorKind = 'configuration' | 'network' | 'http' | 'invalid-response';

const messages: Record<ApiErrorKind, string> = {
  configuration: 'Адрес API ещё не настроен.',
  network: 'Не удалось соединиться с сервером.',
  http: 'Сервер не смог обработать запрос.',
  'invalid-response': 'Сервер вернул ответ в неподдерживаемом формате.',
};

export class ApiError extends Error {
  constructor(
    public readonly kind: ApiErrorKind,
    public readonly status?: number,
    public readonly detail?: string,
  ) {
    super(messages[kind]);
    this.name = 'ApiError';
  }
}

type ApiPath = `/${string}`;
type ApiMethod = 'GET' | 'POST' | 'PATCH' | 'DELETE';

type RequestOptions = {
  method?: ApiMethod;
  body?: unknown;
  signal?: AbortSignal;
  onHeaders?: (headers: Headers) => void;
};

export function createHttpClient(
  baseUrl?: string,
  credentials?: RequestCredentials,
) {
  const base = baseUrl?.trim().replace(/\/+$/, '');

  async function request(
    path: ApiPath,
    { method = 'GET', body, signal }: RequestOptions = {},
  ) {
    if (!base) throw new ApiError('configuration');

    const headers = new Headers({ Accept: 'application/json' });
    if (method !== 'GET') headers.set('X-Flowers-Request', '1');
    const multipart = body instanceof FormData;
    if (body !== undefined && !multipart)
      headers.set('Content-Type', 'application/json');

    let response: Response;
    try {
      response = await fetch(`${base}${path}`, {
        method,
        signal,
        headers,
        credentials,
        body: multipart
          ? body
          : body === undefined
            ? undefined
            : JSON.stringify(body),
        ...(credentials === 'include' ? { cache: 'no-store' as const } : {}),
      });
    } catch {
      signal?.throwIfAborted();
      throw new ApiError('network');
    }

    if (!response.ok) {
      let detail: string | undefined;
      try {
        const payload: unknown = await response.json();
        if (
          typeof payload === 'object' &&
          payload !== null &&
          'message' in payload &&
          typeof payload.message === 'string' &&
          payload.message.length <= 500
        ) {
          detail = payload.message;
        }
      } catch {
        signal?.throwIfAborted();
      }
      throw new ApiError('http', response.status, detail);
    }
    return response;
  }

  async function read<T>(
    path: ApiPath,
    isValid: (body: unknown) => body is T,
    options: RequestOptions,
  ): Promise<T> {
    const response = await request(path, options);
    let body: unknown;
    try {
      body = await response.json();
    } catch {
      options.signal?.throwIfAborted();
      throw new ApiError('invalid-response');
    }

    if (!isValid(body)) throw new ApiError('invalid-response');
    options.onHeaders?.(response.headers);
    return body;
  }

  return {
    get: <T>(
      path: ApiPath,
      isValid: (body: unknown) => body is T,
      signal?: AbortSignal,
      onHeaders?: (headers: Headers) => void,
    ) => read(path, isValid, { signal, onHeaders }),
    post: <T>(
      path: ApiPath,
      body: unknown,
      isValid: (body: unknown) => body is T,
      signal?: AbortSignal,
    ) => read(path, isValid, { method: 'POST', body, signal }),
    patch: <T>(
      path: ApiPath,
      body: unknown,
      isValid: (body: unknown) => body is T,
      signal?: AbortSignal,
    ) => read(path, isValid, { method: 'PATCH', body, signal }),
    async complete(
      method: 'POST' | 'DELETE',
      path: ApiPath,
      signal?: AbortSignal,
    ) {
      const response = await request(path, { method, signal });
      if (response.status !== 204) throw new ApiError('invalid-response');
    },
  };
}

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
  ) {
    super(messages[kind]);
    this.name = 'ApiError';
  }
}

export function createHttpClient(baseUrl?: string) {
  const base = baseUrl?.trim().replace(/\/+$/, '');

  return {
    async get<T>(
      path: `/${string}`,
      isValid: (body: unknown) => body is T,
      signal?: AbortSignal,
    ): Promise<T> {
      if (!base) {
        throw new ApiError('configuration');
      }

      let response: Response;
      try {
        response = await fetch(`${base}${path}`, {
          signal,
          headers: { Accept: 'application/json' },
        });
      } catch {
        signal?.throwIfAborted();
        throw new ApiError('network');
      }

      if (!response.ok) {
        throw new ApiError('http', response.status);
      }

      let body: unknown;
      try {
        body = await response.json();
      } catch {
        signal?.throwIfAborted();
        throw new ApiError('invalid-response');
      }

      if (!isValid(body)) {
        throw new ApiError('invalid-response');
      }

      return body;
    },
  };
}

import { adminApiUrl, isLocalMode } from '../../shared/config/dataMode';
import { ApiError, createHttpClient } from '../../shared/api/http';

export interface AdminAccount {
  id: string;
  login: string;
  role: 'ADMIN';
}

function isAdminAccount(value: unknown): value is AdminAccount {
  return (
    typeof value === 'object' &&
    value !== null &&
    'id' in value &&
    typeof value.id === 'string' &&
    'login' in value &&
    typeof value.login === 'string' &&
    'role' in value &&
    value.role === 'ADMIN'
  );
}

const http = createHttpClient(adminApiUrl, 'include');
const localSessionKey = 'bogorodskie-flowers:development-session';
const localAccount: AdminAccount = {
  id: 'local-development',
  login: 'Локальный сеанс',
  role: 'ADMIN',
};

export const authApi = {
  configured: isLocalMode || Boolean(adminApiUrl),
  async me(signal?: AbortSignal) {
    if (!isLocalMode) return http.get('/auth/me', isAdminAccount, signal);
    signal?.throwIfAborted();
    if (sessionStorage.getItem(localSessionKey) !== 'active')
      throw new ApiError('http', 401);
    return localAccount;
  },
  login: (login: string, password: string) =>
    http.post('/auth/login', { login, password }, isAdminAccount),
  loginLocal: isLocalMode
    ? async () => {
        sessionStorage.setItem(localSessionKey, 'active');
        return localAccount;
      }
    : undefined,
  async logout() {
    if (isLocalMode) sessionStorage.removeItem(localSessionKey);
    else await http.complete('POST', '/auth/logout');
  },
};

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type FormEvent,
} from 'react';
import { Link, Navigate, NavLink, useLocation } from 'react-router';
import { authApi, type AdminAccount } from '../../entities/auth/api';
import { ApiError } from '../../shared/api/http';
import { routes } from '../../shared/config/routes';
import styles from './AdminPage.module.css';
import { AdminCategories } from './AdminCategories';
import { AdminProducts } from './AdminProducts';
import { AdminPromotions } from './AdminPromotions';
import { AdminPets } from './AdminPets';
import { AdminOverview } from './AdminOverview';

type Session =
  | { status: 'loading' | 'anonymous' | 'forbidden' | 'error' }
  | { status: 'ready'; account: AdminAccount };

const loginPath = '/admin/login';
const sections = new Map([
  ['/admin/products', 'Товары'],
  ['/admin/categories', 'Категории'],
  ['/admin/promotions', 'Акции'],
  ['/admin/pets', 'Котики'],
]);

function returnPath(state: unknown) {
  if (
    typeof state === 'object' &&
    state !== null &&
    'returnTo' in state &&
    typeof state.returnTo === 'string'
  ) {
    const pathname = state.returnTo.split(/[?#]/, 1)[0];
    if (pathname && sections.has(pathname)) return state.returnTo;
  }
  return routes.admin;
}

function loginError(error: unknown) {
  if (error instanceof ApiError) {
    if (error.status === 401) return 'Неверный логин или пароль.';
    if (error.status === 403)
      return 'Доступ к панели ограничен для этой учётной записи.';
    if (error.status === 429)
      return 'Слишком много попыток. Повторите через минуту.';
    if (error.status === 400) return 'Проверьте формат логина и пароля.';
  }
  return 'Не удалось войти. Повторите попытку.';
}

export function AdminPage() {
  const location = useLocation();
  const onLoginPage = location.pathname === loginPath;
  const [session, setSession] = useState<Session>({ status: 'loading' });
  const [attempt, setAttempt] = useState(0);
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState('');
  const pendingRef = useRef(false);
  const endSession = useCallback(() => setSession({ status: 'anonymous' }), []);

  useEffect(() => {
    if (!authApi.configured) return;
    const controller = new AbortController();
    authApi.me(controller.signal).then(
      (account) => {
        if (!controller.signal.aborted)
          setSession({ status: 'ready', account });
      },
      (error: unknown) => {
        if (controller.signal.aborted) return;
        const status = error instanceof ApiError ? error.status : undefined;
        setSession({
          status:
            status === 401
              ? 'anonymous'
              : status === 403
                ? 'forbidden'
                : 'error',
        });
      },
    );
    return () => controller.abort();
  }, [attempt]);

  async function signIn(login: () => Promise<AdminAccount>) {
    if (pendingRef.current) return;
    pendingRef.current = true;
    setPending(true);
    setMessage('');
    try {
      setSession({ status: 'ready', account: await login() });
    } catch (error) {
      setMessage(loginError(error));
    } finally {
      pendingRef.current = false;
      setPending(false);
    }
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const login = data.get('login');
    const password = data.get('password');
    if (typeof login === 'string' && typeof password === 'string') {
      void signIn(() => authApi.login(login, password));
    }
  }

  async function logout() {
    if (pendingRef.current) return;
    if (
      document.querySelector('[data-admin-dirty]') &&
      !window.confirm('Выйти без сохранения изменений?')
    )
      return;
    pendingRef.current = true;
    setPending(true);
    setMessage('');
    try {
      await authApi.logout();
      setSession({ status: 'anonymous' });
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        setSession({ status: 'anonymous' });
      } else {
        setMessage('Не удалось завершить сеанс. Повторите попытку.');
      }
    } finally {
      pendingRef.current = false;
      setPending(false);
    }
  }

  if (
    authApi.configured &&
    !onLoginPage &&
    (session.status === 'anonymous' || session.status === 'forbidden')
  ) {
    return (
      <Navigate
        to={loginPath}
        replace
        state={{
          returnTo: location.pathname + location.search + location.hash,
        }}
      />
    );
  }

  if (session.status === 'ready' && onLoginPage) {
    return <Navigate to={returnPath(location.state)} replace />;
  }

  const section = sections.get(location.pathname);
  const loginLocal = authApi.loginLocal;
  return (
    <main className={`container ${styles.page}`}>
      <header className={styles.header}>
        <Link to={routes.admin} className={styles.brand}>
          Богородские цветы
        </Link>
        <div className={styles.actions}>
          {loginLocal && (
            <span className={styles.localBadge}>Локальный режим</span>
          )}
          <Link className="button button--outline" to={routes.catalog}>
            Перейти на сайт
          </Link>
          {session.status === 'ready' && (
            <button
              type="button"
              className="button button--outline"
              disabled={pending}
              onClick={() => void logout()}
            >
              {pending ? 'Выходим…' : 'Выйти'}
            </button>
          )}
        </div>
      </header>
      {session.status === 'ready' && (
        <nav className={styles.actions} aria-label="Разделы управления">
          <NavLink to={routes.admin} end className="button button--outline">
            Обзор
          </NavLink>
          {[...sections].map(([path, label]) => (
            <NavLink to={path} className="button button--outline" key={path}>
              {label}
            </NavLink>
          ))}
        </nav>
      )}
      <section
        className={
          location.pathname === '/admin/categories' ||
          location.pathname === '/admin/products' ||
          location.pathname === '/admin/promotions' ||
          location.pathname === '/admin/pets'
            ? `${styles.panel} ${styles.fullPanel}`
            : styles.panel
        }
      >
        <h1>
          {onLoginPage
            ? 'Вход для сотрудников'
            : (section ?? 'Административная панель')}
        </h1>
        {!authApi.configured ? (
          <p>Панель доступна после настройки подключения к серверу.</p>
        ) : session.status === 'loading' ? (
          <p role="status">Проверяем сеанс…</p>
        ) : session.status === 'error' ? (
          <>
            <p role="alert">Не удалось подключиться к панели.</p>
            <button
              type="button"
              className="button"
              onClick={() => {
                setSession({ status: 'loading' });
                setAttempt((value) => value + 1);
              }}
            >
              Повторить
            </button>
          </>
        ) : session.status === 'ready' ? (
          <>
            <p>
              Вы вошли как <strong>{session.account.login}</strong>.
            </p>
            {location.pathname === '/admin/categories' ? (
              <AdminCategories onSessionEnd={endSession} />
            ) : location.pathname === '/admin/products' ? (
              <AdminProducts onSessionEnd={endSession} />
            ) : location.pathname === '/admin/promotions' ? (
              <AdminPromotions onSessionEnd={endSession} />
            ) : location.pathname === '/admin/pets' ? (
              <AdminPets onSessionEnd={endSession} />
            ) : section ? (
              <p>Управление этим разделом подключается на следующем этапе.</p>
            ) : (
              <AdminOverview onSessionEnd={endSession} />
            )}
            {message && (
              <p role="alert" className={styles.error}>
                {message}
              </p>
            )}
          </>
        ) : loginLocal ? (
          <>
            {message && (
              <p role="alert" className={styles.error}>
                {message}
              </p>
            )}
            <button
              type="button"
              className="button"
              disabled={pending}
              onClick={() => void signIn(loginLocal)}
            >
              Войти в режиме разработки
            </button>
          </>
        ) : (
          <form className={styles.form} onSubmit={submit}>
            <label>
              Логин
              <input
                name="login"
                autoComplete="username"
                required
                maxLength={80}
              />
            </label>
            <label>
              Пароль
              <input
                name="password"
                type="password"
                autoComplete="current-password"
                required
                maxLength={1024}
              />
            </label>
            {(message || session.status === 'forbidden') && (
              <p role="alert" className={styles.error}>
                {message || 'Войдите под учётной записью администратора.'}
              </p>
            )}
            <button type="submit" className="button" disabled={pending}>
              {pending ? 'Входим…' : 'Войти'}
            </button>
          </form>
        )}
      </section>
    </main>
  );
}

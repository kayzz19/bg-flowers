import { Link } from 'react-router';
import { routes } from '../../shared/config/routes';

export function AdminPage() {
  return (
    <main className="container" style={{ paddingBlock: 'var(--space-7)' }}>
      <h1>Административная панель</h1>
      <p>Раздел откроется после подключения сервера и входа для сотрудников.</p>
      <Link to={routes.catalog}>На сайт</Link>
    </main>
  );
}

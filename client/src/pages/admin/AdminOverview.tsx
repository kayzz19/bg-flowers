import { localOverview } from '../../data/localCatalog';
import { adminApiUrl, isLocalMode } from '../../shared/config/dataMode';
import { useLocalDataRevision } from '../../shared/local/changes';
import { usePromotions } from '../../entities/catalog/usePromotions';
import { useEffect, useState } from 'react';
import { ApiError, createHttpClient } from '../../shared/api/http';
import styles from './AdminPage.module.css';

const stats = {
  visibleFlowers: 'Цветы в витрине',
  hiddenFlowers: 'Скрытые цветы',
  visibleBouquets: 'Букеты в витрине',
  hiddenBouquets: 'Скрытые букеты',
  activePromotions: 'Активные акции',
  visiblePets: 'Опубликованные котики',
  hiddenPets: 'Скрытые котики',
};

type Snapshot = Record<keyof typeof stats, number>;

function isSnapshot(value: unknown): value is Snapshot {
  if (typeof value !== 'object' || value === null) return false;
  const data: Record<string, unknown> = { ...value };
  return Object.keys(stats).every(
    (key) => Number.isSafeInteger(data[key]) && Number(data[key]) >= 0,
  );
}

const http = createHttpClient(adminApiUrl, 'include');

export function AdminOverview({ onSessionEnd }: { onSessionEnd: () => void }) {
  const revision = useLocalDataRevision();
  const activePromotions = usePromotions(isLocalMode);
  const [values, setValues] = useState<Snapshot>();
  const [error, setError] = useState(false);
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    const request = isLocalMode
      ? localOverview(controller.signal)
      : http.get('/admin/overview', isSnapshot, controller.signal);
    void request
      .then((snapshot) => {
        if (!controller.signal.aborted) setValues(snapshot);
      })
      .catch((failure: unknown) => {
        if (controller.signal.aborted) return;
        if (failure instanceof ApiError && failure.status === 401)
          onSessionEnd();
        else setError(true);
      });
    return () => controller.abort();
  }, [retry, onSessionEnd, revision]);

  if (error)
    return (
      <>
        <p role="alert">Не удалось загрузить обзор.</p>
        <button
          className="button"
          type="button"
          onClick={() => {
            setError(false);
            setRetry((value) => value + 1);
          }}
        >
          Повторить
        </button>
      </>
    );
  if (!values) return <p role="status">Загружаем обзор…</p>;

  return (
    <dl className={styles.overview}>
      {Object.entries(values).map(
        ([key, count]) =>
          Object.hasOwn(stats, key) && (
            <div key={key}>
              <dt>{stats[key as keyof Snapshot]}</dt>
              <dd>
                {isLocalMode && key === 'activePromotions'
                  ? activePromotions.length
                  : count}
              </dd>
            </div>
          ),
      )}
    </dl>
  );
}

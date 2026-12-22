import { useLocalDataRevision } from '../../shared/local/changes';
import {
  useEffect,
  useRef,
  useState,
  type ComponentType,
  type ReactNode,
} from 'react';
import { ApiError } from '../../shared/api/http';
import { Modal } from '../../shared/ui/Modal';
import { useDraftWarning } from './useDraftWarning';
import styles from './AdminPage.module.css';

interface RecordsApi<T extends { id: string }> {
  list(signal?: AbortSignal): Promise<T[]>;
  create(input: Omit<T, 'id'>): Promise<T>;
  update(id: string, input: Omit<T, 'id'>): Promise<T>;
  remove(id: string): Promise<void>;
}

export interface RecordEditorProps<T extends { id: string }> {
  record?: T;
  busy: boolean;
  onSave: (value: Omit<T, 'id'>) => void;
  onCancel: () => void;
  onDirty: () => void;
}

export function AdminRecords<T extends { id: string }>({
  api,
  onSessionEnd,
  title,
  statusOf,
  statuses,
  addLabel,
  editor: Editor,
  preview,
}: {
  api: RecordsApi<T>;
  onSessionEnd: () => void;
  title: (value: T) => string;
  statusOf: (value: T) => string;
  statuses: Record<string, string>;
  addLabel: string;
  editor: ComponentType<RecordEditorProps<T>>;
  preview: (value: T) => ReactNode;
}) {
  const [items, setItems] = useState<T[]>();
  const [loadError, setLoadError] = useState(false);
  const [revision, setRevision] = useState(0);
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState('');
  const [editing, setEditing] = useState<T | 'new'>();
  const [removing, setRemoving] = useState<T>();
  const [viewing, setViewing] = useState<T>();
  const [busy, setBusy] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [info, setInfo] = useState('');
  const [error, setError] = useState('');
  const pending = useRef(false);

  const dataRevision = useLocalDataRevision();

  useEffect(() => {
    const controller = new AbortController();
    void api
      .list(controller.signal)
      .then((values) => {
        if (!controller.signal.aborted) setItems(values);
      })
      .catch((failure: unknown) => {
        if (controller.signal.aborted) return;
        if (failure instanceof ApiError && failure.status === 401)
          onSessionEnd();
        else setLoadError(true);
      });
    return () => controller.abort();
  }, [api, onSessionEnd, revision, dataRevision]);

  useDraftWarning(dirty);

  function open(next?: T | 'new') {
    if (
      busy ||
      (dirty && !window.confirm('Закрыть редактор без сохранения изменений?'))
    )
      return;
    setEditing(next);
    setDirty(false);
    setError('');
    setInfo('');
  }

  async function mutate(action: () => Promise<void>) {
    if (pending.current) return;
    pending.current = true;
    setBusy(true);
    setError('');
    setInfo('');
    try {
      await action();
    } catch (failure) {
      if (failure instanceof ApiError && failure.status === 401) onSessionEnd();
      else
        setError(
          failure instanceof ApiError &&
            (failure.status === 400 || failure.status === 409) &&
            failure.detail
            ? failure.detail
            : 'Не удалось выполнить операцию. Проверьте поля и повторите попытку.',
        );
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }

  if (loadError)
    return (
      <>
        <p role="alert">Не удалось загрузить список.</p>
        <button
          className="button"
          type="button"
          onClick={() => {
            setLoadError(false);
            setRevision((value) => value + 1);
          }}
        >
          Повторить
        </button>
      </>
    );
  if (!items) return <p role="status">Загружаем список…</p>;

  const filtered = items.filter(
    (item) =>
      (!status || status === statusOf(item)) &&
      title(item)
        .toLocaleLowerCase('ru')
        .includes(query.trim().toLocaleLowerCase('ru')),
  );

  return (
    <div
      className={styles.categorySection}
      data-admin-dirty={dirty || undefined}
    >
      <div className={styles.categoryFilters}>
        <label>
          Поиск по названию
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </label>
        <label>
          Статус
          <select
            value={status}
            onChange={(event) => setStatus(event.target.value)}
          >
            <option value="">Все записи</option>
            {Object.entries(statuses).map(([key, label]) => (
              <option value={key} key={key}>
                {label}
              </option>
            ))}
          </select>
        </label>
        <button
          type="button"
          className="button"
          disabled={busy}
          onClick={() => open('new')}
        >
          {addLabel}
        </button>
      </div>
      {info && <p role="status">{info}</p>}
      {error && !removing && (
        <p role="alert" className={styles.error}>
          {error}
        </p>
      )}
      {editing && (
        <Editor
          key={editing === 'new' ? 'new' : editing.id}
          record={editing === 'new' ? undefined : editing}
          busy={busy}
          onDirty={() => setDirty(true)}
          onCancel={() => open()}
          onSave={(value) =>
            void mutate(async () => {
              const saved = await (editing === 'new'
                ? api.create(value)
                : api.update(editing.id, value));
              setItems([...items.filter(({ id }) => id !== saved.id), saved]);
              setDirty(false);
              setEditing(undefined);
              setInfo('Запись сохранена.');
            })
          }
        />
      )}
      {filtered.length ? (
        <ul className={styles.categoryList}>
          {filtered.map((item) => (
            <li key={item.id}>
              <div>
                <strong>{title(item)}</strong>
                <p>{statuses[statusOf(item)]}</p>
              </div>
              <div className={styles.actions}>
                <button
                  type="button"
                  className="button button--outline"
                  onClick={() => setViewing(item)}
                >
                  Предпросмотр
                </button>
                <button
                  type="button"
                  className="button button--outline"
                  disabled={busy}
                  onClick={() => open(item)}
                >
                  Редактировать
                </button>
                <button
                  type="button"
                  className="button button--outline"
                  disabled={busy || Boolean(editing)}
                  onClick={() => {
                    setError('');
                    setRemoving(item);
                  }}
                >
                  Удалить
                </button>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <p>{items.length ? 'Совпадений нет.' : 'Записей пока нет.'}</p>
      )}
      {viewing && (
        <Modal
          className={styles.confirmDialog}
          aria-label="Предпросмотр"
          onClose={() => setViewing(undefined)}
        >
          {preview(viewing)}
          <form method="dialog">
            <button className="button button--outline" autoFocus>
              Закрыть
            </button>
          </form>
        </Modal>
      )}
      {removing && (
        <Modal
          className={styles.confirmDialog}
          aria-labelledby="delete-record-title"
          onCancel={(event) => {
            if (busy) event.preventDefault();
          }}
          onClose={() => {
            setRemoving(undefined);
            setError('');
          }}
        >
          <h2 id="delete-record-title">Удалить «{title(removing)}»?</h2>
          {error && (
            <p role="alert" className={styles.error}>
              {error}
            </p>
          )}
          <div className={styles.actions}>
            <form method="dialog">
              <button
                className="button button--outline"
                autoFocus
                disabled={busy}
              >
                Отмена
              </button>
            </form>
            <button
              type="button"
              className="button button--accent"
              disabled={busy}
              onClick={() =>
                void mutate(async () => {
                  await api.remove(removing.id);
                  setItems(items.filter(({ id }) => id !== removing.id));
                  setRemoving(undefined);
                  setInfo('Запись удалена.');
                })
              }
            >
              {busy ? 'Удаляем…' : 'Удалить'}
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}

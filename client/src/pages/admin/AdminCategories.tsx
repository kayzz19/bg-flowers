import { useLocalDataRevision } from '../../shared/local/changes';
import { useId, useEffect, useRef, useState } from 'react';
import { adminCategoriesApi } from '../../entities/catalog/adminCategoriesApi';
import type { Category, ProductKind } from '../../entities/catalog/model';
import { starterCategories } from '../../entities/catalog/options';
import { ApiError } from '../../shared/api/http';
import { Modal } from '../../shared/ui/Modal';
import { EditorWizard } from './EditorWizard';
import { useDraftWarning } from './useDraftWarning';
import styles from './AdminPage.module.css';

const kinds = { flower: 'Цветы поштучно', bouquet: 'Букеты и композиции' };
type Editor = Omit<Category, 'id'> & { id?: string };
type ListState =
  { status: 'loading' | 'error' } | { status: 'ready'; items: Category[] };

export function AdminCategories({
  onSessionEnd,
}: {
  onSessionEnd: () => void;
}) {
  const categorySuggestionsId = useId();
  const [state, setState] = useState<ListState>({ status: 'loading' });
  const [retry, setRetry] = useState(0);
  const [query, setQuery] = useState('');
  const [kind, setKind] = useState<ProductKind | ''>('');
  const [editor, setEditor] = useState<Editor>();
  const [pendingDelete, setPendingDelete] = useState<Category>();
  const [busy, setBusy] = useState(false);
  const saving = useRef(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const items = state.status === 'ready' ? state.items : [];
  const existing = items.find(({ id }) => id === editor?.id);
  const dirty = Boolean(
    editor &&
    (editor.name !== (existing?.name ?? '') ||
      editor.kind !== (existing?.kind ?? 'flower')),
  );
  const filtered = items.filter(
    (item) =>
      (!kind || item.kind === kind) &&
      item.name
        .toLocaleLowerCase('ru')
        .includes(query.trim().toLocaleLowerCase('ru')),
  );

  const dataRevision = useLocalDataRevision();

  useEffect(() => {
    const controller = new AbortController();
    adminCategoriesApi.list(controller.signal).then(
      (loaded) => {
        if (!controller.signal.aborted)
          setState({ status: 'ready', items: loaded });
      },
      (failure: unknown) => {
        if (controller.signal.aborted) return;
        if (failure instanceof ApiError && failure.status === 401)
          onSessionEnd();
        else setState({ status: 'error' });
      },
    );
    return () => controller.abort();
  }, [retry, onSessionEnd, dataRevision]);

  useDraftWarning(dirty);

  function openEditor(next?: Editor) {
    if (
      busy ||
      (dirty && !window.confirm('Закрыть редактор без сохранения изменений?'))
    )
      return;
    setError('');
    setMessage('');
    setEditor(next);
  }

  function reportFailure(failure: unknown) {
    if (failure instanceof ApiError && failure.status === 401) {
      onSessionEnd();
      return;
    }
    const status = failure instanceof ApiError ? failure.status : undefined;
    setError(
      failure instanceof ApiError &&
        (status === 400 || status === 409) &&
        failure.detail
        ? failure.detail
        : status === 409
          ? 'Операция конфликтует с существующей категорией или её товарами.'
          : 'Не удалось сохранить изменение. Попробуйте ещё раз.',
    );
  }

  async function save(input: Omit<Category, 'id'>) {
    if (!editor || saving.current) return;

    saving.current = true;
    setBusy(true);
    setError('');
    setMessage('');
    try {
      const saved = await (editor.id
        ? adminCategoriesApi.update(editor.id, input)
        : adminCategoriesApi.create(input));
      setState((previous) => ({
        status: 'ready',
        items: ('items' in previous
          ? previous.items.filter(({ id }) => id !== saved.id)
          : []
        )
          .concat(saved)
          .sort((a, b) => a.name.localeCompare(b.name, 'ru')),
      }));
      setEditor(undefined);
      setMessage('Категория сохранена.');
    } catch (failure) {
      reportFailure(failure);
    } finally {
      saving.current = false;
      setBusy(false);
    }
  }

  async function remove() {
    if (!pendingDelete || saving.current) return;
    saving.current = true;
    setBusy(true);
    setError('');
    setMessage('');
    try {
      await adminCategoriesApi.remove(pendingDelete.id);
      setState({
        status: 'ready',
        items: items.filter(({ id }) => id !== pendingDelete.id),
      });
      setPendingDelete(undefined);
      setMessage('Категория удалена.');
    } catch (failure) {
      reportFailure(failure);
    } finally {
      saving.current = false;
      setBusy(false);
    }
  }

  if (state.status === 'loading')
    return <p role="status">Загружаем категории…</p>;
  if (state.status === 'error') {
    return (
      <>
        <p role="alert">Не удалось загрузить категории.</p>
        <button
          className="button"
          type="button"
          onClick={() => {
            setState({ status: 'loading' });
            setRetry((value) => value + 1);
          }}
        >
          Повторить
        </button>
      </>
    );
  }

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
          Раздел
          <select
            value={kind}
            onChange={(event) => {
              const value = event.target.value;
              setKind(value === 'flower' || value === 'bouquet' ? value : '');
            }}
          >
            <option value="">Все категории</option>
            <option value="flower">{kinds.flower}</option>
            <option value="bouquet">{kinds.bouquet}</option>
          </select>
        </label>
        <button
          type="button"
          className="button"
          disabled={busy}
          onClick={() => openEditor({ name: '', kind: 'flower' })}
        >
          Добавить категорию
        </button>
      </div>
      {message && <p role="status">{message}</p>}
      {error && !pendingDelete && (
        <p role="alert" className={styles.error}>
          {error}
        </p>
      )}
      {editor && (
        <EditorWizard
          key={editor.id ?? 'new'}
          title={editor.id ? 'Редактировать категорию' : 'Новая категория'}
          busy={busy}
          saveLabel="Сохранить категорию"
          onCancel={() => openEditor()}
          onSave={(input) => void save(input)}
          createDraft={() => ({
            value: { name: editor.name.trim(), kind: editor.kind },
          })}
          preview={(category) => (
            <div>
              <strong>{category.name}</strong>
              <p>{kinds[category.kind]}</p>
            </div>
          )}
          steps={[
            {
              title: 'Основное',
              content: (
                <fieldset className={styles.fields} aria-label="Основное">
                  <label>
                    Название
                    <input
                      name="name"
                      list={categorySuggestionsId}
                      maxLength={100}
                      required
                      value={editor.name}
                      disabled={busy}
                      onChange={(event) =>
                        setEditor({ ...editor, name: event.target.value })
                      }
                    />
                  </label>
                  <datalist id={categorySuggestionsId}>
                    {starterCategories
                      .filter(
                        (option) =>
                          option.kind === editor.kind &&
                          !items.some(
                            (item) =>
                              item.kind === option.kind &&
                              item.name.toLocaleLowerCase('ru') ===
                                option.name.toLocaleLowerCase('ru'),
                          ),
                      )
                      .map(({ id, name }) => (
                        <option key={id} value={name} />
                      ))}
                  </datalist>
                  <label>
                    Раздел
                    <select
                      value={editor.kind}
                      disabled={busy}
                      onChange={(event) =>
                        setEditor({
                          ...editor,
                          kind:
                            event.target.value === 'bouquet'
                              ? 'bouquet'
                              : 'flower',
                        })
                      }
                    >
                      <option value="flower">{kinds.flower}</option>
                      <option value="bouquet">{kinds.bouquet}</option>
                    </select>
                  </label>
                </fieldset>
              ),
            },
          ]}
        />
      )}
      {filtered.length ? (
        <ul className={styles.categoryList}>
          {filtered.map((category) => (
            <li key={category.id}>
              <div>
                <strong>{category.name}</strong>
                <p>{kinds[category.kind]}</p>
              </div>
              <div className={styles.actions}>
                <button
                  className="button button--outline"
                  type="button"
                  disabled={busy}
                  onClick={() => openEditor(category)}
                >
                  Редактировать
                </button>
                <button
                  className="button button--outline"
                  type="button"
                  disabled={busy || Boolean(editor)}
                  onClick={() => {
                    setError('');
                    setPendingDelete(category);
                  }}
                >
                  Удалить
                </button>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <p>{items.length ? 'Совпадений нет.' : 'Категорий пока нет.'}</p>
      )}
      {pendingDelete && (
        <Modal
          className={styles.confirmDialog}
          aria-labelledby="delete-category-title"
          onCancel={(event) => {
            if (busy) event.preventDefault();
          }}
          onClose={() => {
            setPendingDelete(undefined);
            setError('');
          }}
        >
          <h2 id="delete-category-title">
            Удалить категорию «{pendingDelete.name}»?
          </h2>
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
              className="button button--accent"
              type="button"
              disabled={busy}
              onClick={() => void remove()}
            >
              {busy ? 'Удаляем…' : 'Удалить'}
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}

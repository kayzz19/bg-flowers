import { useId, useRef, useState, type KeyboardEvent } from 'react';
import { useNavigate } from 'react-router';
import closeIcon from '../../assets/figma/close.svg';
import {
  normalizeQuery,
  priceFormat,
} from '../../entities/catalog/filterProducts';
import type { Category, Product } from '../../entities/catalog/model';
import {
  cleanSearchQuery,
  searchProducts,
} from '../../entities/catalog/searchProducts';
import { routes } from '../../shared/config/routes';
import { useCatalog } from '../catalog/catalogContext';
import styles from './SearchBox.module.css';

const historyKey = 'bogorodskie-flowers:search-history';
const historyLimit = 5;
const examples = ['Роза', 'Весна', 'Авторский букет', 'До 5 000 ₽'];

type Suggestion = { category: Category } | { product: Product };

function readHistory(): string[] {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(historyKey) ?? '[]');
    return Array.isArray(saved)
      ? saved
          .filter(
            (value): value is string =>
              typeof value === 'string' && Boolean(value.trim()),
          )
          .slice(0, historyLimit)
      : [];
  } catch {
    return [];
  }
}

export function SearchBox({
  initialQuery = '',
  inline = false,
}: {
  initialQuery?: string;
  inline?: boolean;
}) {
  const navigate = useNavigate();
  const { state, openProduct, isDemo } = useCatalog();
  const listId = useId();
  const hintId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState(initialQuery);
  const [history, setHistory] = useState(readHistory);
  const [engaged, setEngaged] = useState(false);
  const [active, setActive] = useState(-1);
  const cleaned = cleanSearchQuery(query);

  const candidates: Suggestion[] = [];
  if (cleaned && state.status === 'ready') {
    const category = state.categories.find(({ name }) =>
      normalizeQuery(name).startsWith(normalizeQuery(cleaned)),
    );
    if (
      category &&
      state.products.some((product) => product.categoryId === category.id)
    ) {
      candidates.push({ category });
    }
    const products = searchProducts(state.products, state.categories, cleaned);
    const first = products[0];
    const otherKind = products.find((product) => product.kind !== first?.kind);
    const ranked = [
      ...new Set(
        [first, otherKind, ...products].filter(
          (product) => product !== undefined,
        ),
      ),
    ];
    candidates.push(
      ...ranked.slice(0, 3 - candidates.length).map((product) => ({ product })),
    );
  }

  const suggestions = engaged ? candidates : [];

  function saveHistory(next: string[]) {
    setHistory(next);
    try {
      localStorage.setItem(historyKey, JSON.stringify(next));
    } catch {
      // The current search is still usable when storage is disabled.
    }
  }

  function remember(value: string) {
    const normalized = normalizeQuery(value);
    saveHistory(
      [
        value,
        ...history.filter((entry) => normalizeQuery(entry) !== normalized),
      ].slice(0, historyLimit),
    );
  }

  function dismiss() {
    setEngaged(false);
    setActive(-1);
  }

  function search(value: string, category?: string) {
    const phrase = cleanSearchQuery(value);
    dismiss();
    setQuery(phrase);
    if (!phrase && inline && !initialQuery) {
      inputRef.current?.focus();
      return;
    }
    const params = new URLSearchParams();
    if (phrase) {
      params.set('q', phrase);
      remember(phrase);
    }
    if (category) params.set('category', category);
    navigate({ pathname: routes.search, search: params.toString() });
  }

  function choose(suggestion: Suggestion) {
    if ('category' in suggestion) {
      search(suggestion.category.name, suggestion.category.id);
    } else {
      remember(suggestion.product.name);
      inputRef.current?.focus();
      dismiss();
      openProduct(suggestion.product);
    }
  }

  function handleKeys(event: KeyboardEvent<HTMLInputElement>) {
    if (event.nativeEvent.isComposing) return;
    if (event.key === 'Escape' && engaged) {
      event.preventDefault();
      dismiss();
    } else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      if (!engaged) {
        setEngaged(true);
        setActive(
          candidates.length
            ? event.key === 'ArrowDown'
              ? 0
              : candidates.length - 1
            : -1,
        );
        event.preventDefault();
      } else if (suggestions.length) {
        event.preventDefault();
        setActive((index) => {
          if (event.key === 'ArrowDown')
            return (index + 1) % suggestions.length;
          return index <= 0 ? suggestions.length - 1 : index - 1;
        });
      }
    } else if (event.key === 'Enter' && suggestions[active]) {
      event.preventDefault();
      choose(suggestions[active]);
    }
  }

  const showPanels = !inline || engaged;

  return (
    <div
      className={styles.searchBox}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) dismiss();
      }}
    >
      <form
        className={styles.form}
        role="search"
        aria-label="Поиск по всему ассортименту"
        onSubmit={(event) => {
          event.preventDefault();
          search(query);
        }}
      >
        <div className={styles.field}>
          <input
            ref={inputRef}
            type="text"
            name="query"
            inputMode="search"
            autoComplete="off"
            role="combobox"
            aria-label="Цветок, букет или настроение"
            aria-autocomplete="list"
            aria-expanded={suggestions.length > 0}
            aria-controls={suggestions.length ? listId : undefined}
            aria-activedescendant={
              suggestions[active] ? `${listId}-${active}` : undefined
            }
            aria-describedby={hintId}
            value={query}
            placeholder="Название, состав или настроение"
            onFocus={() => setEngaged(true)}
            onClick={() => setEngaged(true)}
            onChange={(event) => {
              setQuery(event.target.value);
              setEngaged(true);
              setActive(-1);
            }}
            onKeyDown={handleKeys}
          />
          {query && (
            <button
              type="button"
              className={styles.clearInput}
              aria-label="Очистить поле поиска"
              onClick={() => {
                setQuery('');
                setActive(-1);
                setEngaged(true);
                inputRef.current?.focus();
              }}
            >
              <img src={closeIcon} alt="" />
            </button>
          )}
        </div>
        <button className="button button--accent" type="submit">
          Найти <span aria-hidden="true">↗</span>
        </button>
      </form>
      <p className={styles.hint} id={hintId}>
        Например, роза, весна или авторский букет. Esc закрывает подсказки.
      </p>
      <div className={styles.announcement} role="status">
        {engaged &&
          cleaned &&
          (state.status === 'loading'
            ? 'Загружаем ассортимент'
            : state.status === 'ready' && suggestions.length
              ? `Подсказки: ${suggestions.length}`
              : '')}
      </div>
      {showPanels && (
        <div
          className={styles.panels}
          onMouseDown={(event) => {
            if (event.target instanceof HTMLButtonElement)
              event.preventDefault();
          }}
        >
          <div className={styles.panel}>
            <p className={styles.label} id={`${listId}-label`}>
              {suggestions.length ? 'Возможно, вы ищете' : 'Примеры запросов'}
            </p>
            {suggestions.length > 0 ? (
              <div
                id={listId}
                role="listbox"
                aria-labelledby={`${listId}-label`}
                className={styles.rows}
              >
                {suggestions.map((suggestion, index) => {
                  const value =
                    'category' in suggestion
                      ? suggestion.category
                      : suggestion.product;
                  return (
                    <div
                      key={`${'category' in suggestion ? 'category' : 'product'}-${value.id}`}
                      id={`${listId}-${index}`}
                      role="option"
                      aria-selected={active === index}
                      className={styles.row}
                      onMouseDown={(event) => event.preventDefault()}
                      onClick={() => choose(suggestion)}
                    >
                      {value.name}
                      {'category' in suggestion
                        ? ' · категория'
                        : ` · ${priceFormat.format(suggestion.product.price)}${suggestion.product.kind === 'flower' ? ' / стебель' : ''}${isDemo ? ' (пример)' : ''}`}
                      <span aria-hidden="true"> →</span>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className={styles.rows}>
                {examples.map((example) => (
                  <button
                    type="button"
                    className={styles.row}
                    key={example}
                    onClick={() => search(example)}
                  >
                    {example} →
                  </button>
                ))}
              </div>
            )}
            {cleaned && (
              <button
                type="button"
                className={styles.textButton}
                onClick={() => search(query)}
              >
                Смотреть все совпадения ↗
              </button>
            )}
          </div>
          {history.length > 0 && (
            <div className={styles.panel}>
              <p className={styles.label}>Недавно искали</p>
              <div className={styles.rows}>
                {history.map((entry) => (
                  <div className={styles.historyRow} key={entry}>
                    <button
                      className={styles.recentQuery}
                      type="button"
                      onClick={() => search(entry)}
                    >
                      {entry}
                    </button>
                    <button
                      className={styles.remove}
                      type="button"
                      aria-label={`Удалить запрос «${entry}»`}
                      onClick={(event) => {
                        if (history.length === 1) inputRef.current?.focus();
                        else {
                          const row = event.currentTarget.parentElement;
                          const neighbor =
                            row?.nextElementSibling ??
                            row?.previousElementSibling;
                          neighbor?.querySelector('button')?.focus();
                        }
                        saveHistory(history.filter((value) => value !== entry));
                      }}
                    >
                      ×
                    </button>
                  </div>
                ))}
              </div>
              <button
                type="button"
                className={`${styles.textButton} ${styles.clear}`}
                onClick={() => {
                  inputRef.current?.focus();
                  saveHistory([]);
                }}
              >
                Очистить историю
              </button>
              <p className={styles.hint}>
                История хранится на этом устройстве.
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

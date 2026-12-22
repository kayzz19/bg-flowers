import { CatalogImage } from '../../shared/ui/CatalogImage';
import {
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent,
} from 'react';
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

function productPrice(product: Product, isDemo: boolean) {
  return `${priceFormat.format(product.price)}${product.kind === 'flower' ? ' / стебель' : ''}${isDemo || product.isIllustrative ? ' (пример)' : ''}`;
}

function ProductPreview({
  product,
  isDemo,
}: {
  product: Product;
  isDemo: boolean;
}) {
  const image = product.images[0];
  return (
    <span className={styles.productPreview}>
      {image && <CatalogImage src={image.url} alt="" loading="lazy" />}
      <span>
        <span className={styles.previewName}>{product.name}</span>
        <span className={styles.previewPrice}>
          {productPrice(product, isDemo)}
        </span>
      </span>
    </span>
  );
}

export function SearchBox({
  initialQuery = '',
  inline = false,
  compact = false,
  focusOnOpen = false,
  onAction,
}: {
  initialQuery?: string;
  inline?: boolean;
  compact?: boolean;
  focusOnOpen?: boolean;
  onAction?: () => void;
}) {
  const navigate = useNavigate();
  const { state, openProduct, isDemo, retry, recentBouquetIds } = useCatalog();
  const listId = useId();
  const hintId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState(initialQuery);
  const [selection, setSelection] = useState<{ category?: string }>();
  const [history, setHistory] = useState(readHistory);
  const [engaged, setEngaged] = useState(false);
  const [active, setActive] = useState(-1);
  const cleaned = cleanSearchQuery(query);

  const candidates: Suggestion[] = [];
  if (cleaned && state.status === 'ready') {
    const category =
      !selection &&
      state.categories.find(({ name }) =>
        normalizeQuery(name).startsWith(normalizeQuery(cleaned)),
      );
    if (
      category &&
      state.products.some((product) => product.categoryId === category.id)
    ) {
      candidates.push({ category });
    }
    const products = searchProducts(
      state.products,
      state.categories,
      cleaned,
      selection?.category,
    );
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
      ...(selection ? products : ranked.slice(0, 3 - candidates.length)).map(
        (product) => ({ product }),
      ),
    );
  }

  const suggestions = compact || engaged ? candidates : [];
  const visibleProducts =
    compact && !cleaned && state.status === 'ready'
      ? state.products.filter(({ status }) => status !== 'hidden')
      : [];
  const recent = recentBouquetIds.flatMap((id) => {
    const product = visibleProducts.find(
      (item) => item.id === id && item.kind === 'bouquet',
    );
    return product ? [product] : [];
  });
  const featured = recent.length
    ? recent.slice(0, 3)
    : [
        ...visibleProducts.filter(({ kind }) => kind === 'flower').slice(0, 1),
        ...visibleProducts.filter(({ kind }) => kind === 'bouquet').slice(0, 2),
      ];

  useLayoutEffect(() => {
    if (focusOnOpen) inputRef.current?.focus({ preventScroll: true });
  }, [focusOnOpen]);

  useEffect(() => {
    if (compact && active >= 0) {
      document
        .getElementById(`${listId}-${active}`)
        ?.scrollIntoView({ block: 'nearest' });
    }
  }, [active, compact, listId]);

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

  function search(value: string, category?: string, fullPage = !compact) {
    const phrase = cleanSearchQuery(value);
    dismiss();
    setQuery(phrase);
    if (!phrase && (compact || (inline && !initialQuery))) {
      inputRef.current?.focus();
      return;
    }
    const params = new URLSearchParams();
    if (phrase) {
      params.set('q', phrase);
      remember(phrase);
    }
    if (category) params.set('category', category);
    if (!fullPage) {
      setSelection({ category });
      return;
    }
    onAction?.();
    navigate({ pathname: routes.search, search: params.toString() });
  }

  function choose(suggestion: Suggestion) {
    if ('category' in suggestion) {
      search(suggestion.category.name, suggestion.category.id);
    } else {
      remember(suggestion.product.name);
      if (onAction) onAction();
      else inputRef.current?.focus();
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

  const showPanels = compact || !inline || engaged;
  const showHistory = !compact && history.length > 0;
  const showExamples = !compact || !cleaned;
  const panelLabel =
    selection && cleaned
      ? 'Результаты поиска'
      : suggestions.length
        ? 'Возможно, вы ищете'
        : showExamples
          ? 'Примеры запросов'
          : 'Подсказки';

  return (
    <div
      className={`${styles.searchBox} ${compact ? styles.compact : ''}`}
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
            aria-describedby={!compact ? hintId : undefined}
            value={query}
            placeholder={
              compact ? 'Цветок или букет' : 'Название, состав или настроение'
            }
            onFocus={() => setEngaged(true)}
            onClick={() => setEngaged(true)}
            onChange={(event) => {
              setSelection(undefined);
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
                setSelection(undefined);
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
      {!compact && (
        <p className={styles.hint} id={hintId}>
          Например, роза, весна или авторский букет. Esc закрывает подсказки.
        </p>
      )}
      <div className={styles.announcement} role="status">
        {engaged &&
          cleaned &&
          (!compact || suggestions.length > 0) &&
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
          {featured.length > 0 ? (
            <div className={styles.panel}>
              <p className={styles.label}>
                {recent.length
                  ? 'Недавно просмотренные букеты'
                  : 'Подборка для вдохновения'}
              </p>
              <div className={styles.featuredGrid}>
                {featured.map((product) => (
                  <button
                    className={styles.featuredCard}
                    key={product.id}
                    type="button"
                    onClick={() => choose({ product })}
                  >
                    <ProductPreview product={product} isDemo={isDemo} />
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className={styles.panel}>
              <p className={styles.label} id={`${listId}-label`}>
                {panelLabel}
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
                        data-motion-state
                        onMouseDown={(event) => event.preventDefault()}
                        onClick={() => choose(suggestion)}
                      >
                        {compact && 'product' in suggestion ? (
                          <ProductPreview
                            product={suggestion.product}
                            isDemo={isDemo}
                          />
                        ) : (
                          <>
                            {value.name}
                            {'category' in suggestion
                              ? ' · категория'
                              : ` · ${productPrice(suggestion.product, isDemo)}`}
                            <span aria-hidden="true"> →</span>
                          </>
                        )}
                      </div>
                    );
                  })}
                </div>
              ) : showExamples ? (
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
              ) : state.status === 'error' ? (
                <div className={styles.rows}>
                  <p
                    className={styles.feedback}
                    role="status"
                    data-motion-state
                  >
                    Не удалось загрузить подсказки.
                  </p>
                  <button
                    type="button"
                    className={styles.textButton}
                    onClick={retry}
                  >
                    Повторить
                  </button>
                </div>
              ) : (
                <p className={styles.feedback} role="status" data-motion-state>
                  {state.status === 'loading'
                    ? 'Загружаем ассортимент…'
                    : selection
                      ? 'Ничего не найдено. Попробуйте другое слово.'
                      : 'Подсказок пока нет. Попробуйте другое слово.'}
                </p>
              )}
              {cleaned && (!compact || suggestions.length > 0) && (
                <button
                  type="button"
                  className={styles.textButton}
                  onClick={() => search(query, selection?.category, true)}
                >
                  Открыть страницу поиска ↗
                </button>
              )}
            </div>
          )}
          {showHistory && (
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

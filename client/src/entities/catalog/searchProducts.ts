import { filterProducts, normalizeQuery } from './filterProducts';
import type { Category, Product, ProductKind } from './model';

export function cleanSearchQuery(value: string) {
  return value.trim().replace(/\s+/g, ' ');
}

export function searchProducts(
  products: Product[],
  categories: Category[],
  query: string,
  category?: string,
  kind?: ProductKind,
) {
  const cleaned = normalizeQuery(cleanSearchQuery(query));
  const price = cleaned.match(
    /(?:^|\s)до\s+(\d{1,3}(?: \d{3})+|\d+)(?:\s*₽|\s+руб(?:лей|ля|\.)?)?(?=\s|$)/u,
  );
  const priceMax = price?.[1]
    ? Number(price[1].replaceAll(' ', ''))
    : undefined;
  const text = price
    ? cleanSearchQuery(cleaned.replace(price[0], ' '))
    : cleaned;

  const matches = filterProducts(products, categories, {
    query: text,
    category,
    kind,
    priceMax,
  });

  if (!text) return matches;

  function relevance(product: Product) {
    const name = normalizeQuery(product.name);
    if (name === text) return 2;
    if (name.startsWith(text)) return 1;
    return 0;
  }

  return matches.sort((a, b) => relevance(b) - relevance(a));
}

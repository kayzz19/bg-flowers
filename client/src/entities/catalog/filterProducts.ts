import type { Category, Product, ProductQuery } from './model';

export function normalizeQuery(value: string) {
  return value.trim().toLocaleLowerCase('ru-RU').replaceAll('ё', 'е');
}

export function filterProducts(
  products: Product[],
  categories: Category[],
  filters: ProductQuery,
) {
  const words = normalizeQuery(filters.query ?? '')
    .split(/\s+/)
    .filter(Boolean);
  const matches = products.filter((product) => {
    if (product.status === 'hidden') return false;
    if (filters.kind && product.kind !== filters.kind) return false;
    if (filters.category && product.categoryId !== filters.category)
      return false;
    if (filters.color && !product.colors.includes(filters.color)) return false;
    if (filters.priceMin !== undefined && product.price < filters.priceMin)
      return false;
    if (filters.priceMax !== undefined && product.price > filters.priceMax)
      return false;
    if (
      filters.season &&
      product.kind === 'bouquet' &&
      !product.tags.includes(filters.season)
    )
      return false;
    if (filters.season && product.kind === 'flower') {
      const inSeason =
        product.seasons.includes(filters.season) ||
        (filters.season !== 'Круглый год' &&
          product.seasons.includes('Круглый год'));
      if (!inSeason) return false;
    }

    const category = categories.find(({ id }) => id === product.categoryId);
    const details =
      product.kind === 'flower'
        ? product.seasons
        : [...product.composition, ...(product.occasions ?? [])];
    const text = normalizeQuery(
      [
        product.name,
        product.description,
        category?.name,
        product.kind === 'bouquet' ? 'букет' : 'цветок',
        ...product.colors,
        ...product.tags,
        ...details,
      ].join(' '),
    );
    return words.every((word) => text.includes(word));
  });

  if (filters.sort === 'name')
    return matches.sort((a, b) => a.name.localeCompare(b.name, 'ru'));
  if (filters.sort === 'price-asc')
    return matches.sort((a, b) => a.price - b.price);
  if (filters.sort === 'price-desc')
    return matches.sort((a, b) => b.price - a.price);
  return matches;
}

export const priceFormat = new Intl.NumberFormat('ru-RU', {
  style: 'currency',
  currency: 'RUB',
  maximumFractionDigits: 2,
  minimumFractionDigits: 0,
});

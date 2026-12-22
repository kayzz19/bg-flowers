import type { Product } from '../../entities/catalog/model';
import { routes } from '../../shared/config/routes';

export const productLinkParam = 'product';

export function productLink(product: Product) {
  const search = new URLSearchParams({ [productLinkParam]: product.id });

  return {
    pathname: product.kind === 'flower' ? routes.catalog : routes.bouquets,
    search: `?${search}`,
  };
}

import { localCatalogApi } from '../../data/localCatalog';
import { isLocalMode, publicApiUrl } from '../../shared/config/dataMode';
import { createHttpClient } from '../../shared/api/http';
import type { Category, Product, ProductQuery, Promotion } from './model';
import { isCategory, isProduct, isPromotion, listOf } from './validation';

export interface CatalogApi {
  listProducts(query?: ProductQuery, signal?: AbortSignal): Promise<Product[]>;
  getProduct(id: string, signal?: AbortSignal): Promise<Product>;
  listCategories(signal?: AbortSignal): Promise<Category[]>;
  listPromotions(
    signal?: AbortSignal,
    onServerTime?: (serverTime: number) => void,
  ): Promise<Promotion[]>;
}

function encodeQuery(query: ProductQuery) {
  const params = new URLSearchParams();

  for (const [key, value] of Object.entries(query)) {
    if (value !== undefined) {
      params.set(key, String(value));
    }
  }

  return params.size > 0 ? `?${params}` : '';
}

export function createCatalogApi(baseUrl?: string): CatalogApi {
  const http = createHttpClient(baseUrl);

  return {
    listProducts: (query = {}, signal) =>
      http.get(`/products${encodeQuery(query)}`, listOf(isProduct), signal),
    getProduct: (id, signal) =>
      http.get(`/products/${encodeURIComponent(id)}`, isProduct, signal),
    listCategories: (signal) =>
      http.get('/categories', listOf(isCategory), signal),
    listPromotions: (signal, onServerTime) =>
      http.get('/promotions', listOf(isPromotion), signal, (headers) => {
        const time = headers.get('X-Flowers-Server-Time');
        if (time && Number.isSafeInteger(Number(time)))
          onServerTime?.(Number(time));
      }),
  };
}

export const catalogApi = isLocalMode
  ? localCatalogApi
  : createCatalogApi(publicApiUrl);

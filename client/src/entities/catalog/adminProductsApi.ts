import { localProductsApi } from '../../data/localCatalog';
import { adminApiUrl, isLocalMode } from '../../shared/config/dataMode';
import { createHttpClient } from '../../shared/api/http';
import type { Bouquet, Flower } from './model';
import { isProduct, listOf } from './validation';

const http = createHttpClient(adminApiUrl, 'include');
const path = '/admin/products';
const itemPath = (id: string) => `${path}/${encodeURIComponent(id)}` as const;
export type ProductInput =
  Omit<Flower, 'id' | 'unit'> | Omit<Bouquet, 'id' | 'unit'>;

function mediaResponse(value: unknown): value is { url: string } {
  return (
    typeof value === 'object' &&
    value !== null &&
    'url' in value &&
    typeof value.url === 'string'
  );
}

export const adminProductsApi = isLocalMode
  ? localProductsApi
  : {
      list: (signal?: AbortSignal) => http.get(path, listOf(isProduct), signal),
      create: (product: ProductInput) => http.post(path, product, isProduct),
      update: (id: string, product: ProductInput) =>
        http.patch(itemPath(id), product, isProduct),
      remove: (id: string) => http.complete('DELETE', itemPath(id)),
      upload: (file: File) => {
        const data = new FormData();
        data.append('file', file);
        return http.post('/admin/media', data, mediaResponse);
      },
    };

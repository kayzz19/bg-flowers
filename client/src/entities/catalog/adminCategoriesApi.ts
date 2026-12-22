import { localCategoriesApi } from '../../data/localCatalog';
import { adminApiUrl, isLocalMode } from '../../shared/config/dataMode';
import { createHttpClient } from '../../shared/api/http';
import type { Category } from './model';
import { isCategory, listOf } from './validation';

const http = createHttpClient(adminApiUrl, 'include');
const path = '/admin/categories';
const categoryPath = (id: string) =>
  `${path}/${encodeURIComponent(id)}` as const;
type CategoryInput = Omit<Category, 'id'>;

export const adminCategoriesApi = isLocalMode
  ? localCategoriesApi
  : {
      list: (signal?: AbortSignal) =>
        http.get(path, listOf(isCategory), signal),
      create: (input: CategoryInput) => http.post(path, input, isCategory),
      update: (id: string, input: CategoryInput) =>
        http.patch(categoryPath(id), input, isCategory),
      remove: (id: string) => http.complete('DELETE', categoryPath(id)),
    };

import { localAdminPetsApi, localPromotionsApi } from '../../data/localCatalog';
import { isPet } from '../pets/model';
import { adminApiUrl, isLocalMode } from '../../shared/config/dataMode';
import { createHttpClient } from '../../shared/api/http';
import { isPromotion, listOf } from './validation';

const http = createHttpClient(adminApiUrl, 'include');

export function createAdminRecordsApi<RecordType extends { id: string }>(
  path: `/admin/${string}`,
  valid: (value: unknown) => value is RecordType,
) {
  const itemPath = (id: string) => `${path}/${encodeURIComponent(id)}` as const;
  return {
    list: (signal?: AbortSignal) => http.get(path, listOf(valid), signal),
    create: (input: Omit<RecordType, 'id'>) => http.post(path, input, valid),
    update: (id: string, input: Omit<RecordType, 'id'>) =>
      http.patch(itemPath(id), input, valid),
    remove: (id: string) => http.complete('DELETE', itemPath(id)),
  };
}

export const adminPromotionsApi = isLocalMode
  ? localPromotionsApi
  : createAdminRecordsApi('/admin/promotions', isPromotion);

export const adminPetsApi = isLocalMode
  ? localAdminPetsApi
  : createAdminRecordsApi('/admin/pets', isPet);

import { localPetApi } from '../../data/localCatalog';
import { isLocalMode, publicApiUrl } from '../../shared/config/dataMode';
import { createHttpClient } from '../../shared/api/http';
import { listOf } from '../catalog/validation';
import { isPet, type Pet } from './model';

export interface PetApi {
  list(signal?: AbortSignal): Promise<Pet[]>;
}

const http = createHttpClient(publicApiUrl);

export const petApi: PetApi = isLocalMode
  ? localPetApi
  : {
      list: (signal) => http.get('/pets', listOf(isPet), signal),
    };

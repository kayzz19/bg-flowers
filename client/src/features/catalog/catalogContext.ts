import { createContext, useContext } from 'react';
import type { Category, Product } from '../../entities/catalog/model';

export type CatalogState =
  | { status: 'loading' | 'error' }
  | { status: 'ready'; products: Product[]; categories: Category[] };

interface CatalogContextValue {
  state: CatalogState;
  isDemo: boolean;
  retry: () => void;
  favoriteIds: string[];
  recentBouquetIds: string[];
  toggleFavorite: (product: Product) => void;
  clearFavorites: () => void;
  openProduct: (product: Product) => void;
  openContact: () => void;
}

export const CatalogContext = createContext<CatalogContextValue | null>(null);

export function useCatalog() {
  const value = useContext(CatalogContext);
  if (!value) throw new Error('CatalogProvider is required');
  return value;
}

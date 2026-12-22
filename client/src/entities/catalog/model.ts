export type ProductKind = 'flower' | 'bouquet';
export type ProductStatus = 'available' | 'unavailable' | 'hidden';

export interface ProductImage {
  url: string;
  alt: string;
}

interface ProductBase {
  isIllustrative?: boolean;
  id: string;
  name: string;
  description: string;
  categoryId: string;
  price: number;
  images: ProductImage[];
  status: ProductStatus;
  tags: string[];
  colors: string[];
}

export interface Flower extends ProductBase {
  kind: 'flower';
  unit: 'stem';
  seasons: string[];
  vaseLifeDays?: number;
  careRecommendations?: string[];
}

export interface Bouquet extends ProductBase {
  kind: 'bouquet';
  unit: 'bouquet';
  composition: string[];
  occasions?: string[];
}

export type Product = Flower | Bouquet;

export interface Category {
  id: string;
  name: string;
  kind: ProductKind;
}

export interface Promotion {
  id: string;
  title: string;
  description: string;
  image?: ProductImage;
  productIds: string[];
  startsAt?: string;
  endsAt?: string;
  isPublished: boolean;
}

export interface ProductQuery {
  query?: string;
  kind?: ProductKind;
  category?: string;
  color?: string;
  season?: string;
  priceMin?: number;
  priceMax?: number;
  sort?: 'name' | 'price-asc' | 'price-desc';
  page?: number;
  limit?: number;
}

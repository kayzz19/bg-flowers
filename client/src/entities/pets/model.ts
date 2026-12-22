import type { ProductImage } from '../catalog/model';

export const adoptionLabels = {
  resident: 'Живёт при магазине',
  'looking-for-home': 'Ищет дом',
  adopted: 'Нашёл дом',
  unknown: 'Статус уточняется',
};

export const sexLabels = {
  male: 'Кот',
  female: 'Кошка',
  unknown: 'Уточняется',
};

export interface Pet {
  isIllustrative?: boolean;
  id: string;
  name: string;
  description: string;
  images: ProductImage[];
  story?: string;
  sex?: keyof typeof sexLabels;
  ageDescription?: string;
  breed?: string;
  healthNotes?: string;
  adoptionStatus: keyof typeof adoptionLabels;
  isPublished: boolean;
  sortOrder?: number;
  storeId?: string;
}

export function isPet(value: unknown): value is Pet {
  if (typeof value !== 'object' || value === null || Array.isArray(value))
    return false;
  const item: Record<string, unknown> = { ...value };
  return (
    ['id', 'name', 'description'].every(
      (key) => typeof item[key] === 'string',
    ) &&
    ['story', 'ageDescription', 'breed', 'healthNotes', 'storeId'].every(
      (key) => item[key] === undefined || typeof item[key] === 'string',
    ) &&
    Array.isArray(item.images) &&
    item.images.every(
      (image: unknown) =>
        typeof image === 'object' &&
        image !== null &&
        'url' in image &&
        typeof image.url === 'string' &&
        'alt' in image &&
        typeof image.alt === 'string',
    ) &&
    (item.sex === undefined ||
      (typeof item.sex === 'string' && Object.hasOwn(sexLabels, item.sex))) &&
    typeof item.adoptionStatus === 'string' &&
    Object.hasOwn(adoptionLabels, item.adoptionStatus) &&
    typeof item.isPublished === 'boolean' &&
    (item.sortOrder === undefined ||
      (typeof item.sortOrder === 'number' &&
        Number.isSafeInteger(item.sortOrder) &&
        item.sortOrder >= 0))
  );
}

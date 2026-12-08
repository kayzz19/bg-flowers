import type { Category, Product, ProductImage, Promotion } from './model';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function isString(value: unknown): value is string {
  return typeof value === 'string';
}

function isNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0;
}

export function listOf<T>(isItem: (value: unknown) => value is T) {
  return (value: unknown): value is T[] =>
    Array.isArray(value) && value.every(isItem);
}

const isStringList = listOf(isString);

function isImage(value: unknown): value is ProductImage {
  return isRecord(value) && isString(value.url) && isString(value.alt);
}

const isImageList = listOf(isImage);

export function isProduct(value: unknown): value is Product {
  if (
    !isRecord(value) ||
    !isString(value.id) ||
    !isString(value.name) ||
    !isString(value.description) ||
    !isString(value.categoryId) ||
    !isNumber(value.price) ||
    !isImageList(value.images) ||
    (value.status !== 'available' &&
      value.status !== 'unavailable' &&
      value.status !== 'hidden') ||
    !isStringList(value.tags) ||
    !isStringList(value.colors)
  ) {
    return false;
  }

  if (value.kind === 'flower') {
    return (
      value.unit === 'stem' &&
      isStringList(value.seasons) &&
      (value.vaseLifeDays === undefined || isNumber(value.vaseLifeDays)) &&
      (value.careRecommendations === undefined ||
        isStringList(value.careRecommendations))
    );
  }

  return (
    value.kind === 'bouquet' &&
    value.unit === 'bouquet' &&
    isStringList(value.composition) &&
    (value.occasions === undefined || isStringList(value.occasions))
  );
}

export function isCategory(value: unknown): value is Category {
  return (
    isRecord(value) &&
    isString(value.id) &&
    isString(value.name) &&
    (value.kind === 'flower' || value.kind === 'bouquet')
  );
}

export function isPromotion(value: unknown): value is Promotion {
  return (
    isRecord(value) &&
    isString(value.id) &&
    isString(value.title) &&
    isString(value.description) &&
    (value.image === undefined || isImage(value.image)) &&
    isStringList(value.productIds) &&
    (value.startsAt === undefined || isString(value.startsAt)) &&
    (value.endsAt === undefined || isString(value.endsAt)) &&
    typeof value.isPublished === 'boolean'
  );
}

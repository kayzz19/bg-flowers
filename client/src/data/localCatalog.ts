import type { ProductInput } from '../entities/catalog/adminProductsApi';
import type { CatalogApi } from '../entities/catalog/api';
import { filterProducts } from '../entities/catalog/filterProducts';
import type {
  Category,
  Product,
  ProductImage,
  Promotion,
} from '../entities/catalog/model';
import { starterCategories } from '../entities/catalog/options';
import { promotionStatus } from '../entities/catalog/promotionStatus';
import type { Pet } from '../entities/pets/model';
import { demoCatalogApi } from '../mocks/catalog';
import { demoPetApi } from '../mocks/pets';
import { ApiError } from '../shared/api/http';
import { publishLocalChange } from '../shared/local/changes';
import {
  catalogStore,
  openLocalDatabase,
  readRequest,
  saveLocalPhoto,
  transactionComplete,
} from '../shared/local/database';

interface Catalog {
  starterCategoriesAdded?: true;
  products: Product[];
  categories: Category[];
  promotions: Promotion[];
  pets: Pet[];
}

type RecordKey = 'promotions' | 'pets';
type RecordFor<K extends RecordKey> = Catalog[K][number];
const catalogKey = 'data';
let initialized: Promise<void> | undefined;

async function seedCatalog() {
  const [products, categories, pets] = await Promise.all([
    demoCatalogApi.listProducts(),
    demoCatalogApi.listCategories(),
    demoPetApi.list(),
  ]);
  const database = await openLocalDatabase();
  const transaction = database.transaction(catalogStore, 'readwrite');
  const store = transaction.objectStore(catalogStore);
  const done = transactionComplete(transaction);
  const request = store.get(catalogKey);
  request.onsuccess = () => {
    const catalog: Catalog = request.result ?? {
      products: products.map((product) => ({
        ...product,
        isIllustrative: true,
      })),
      categories,
      promotions: [],
      pets: pets.map((pet) => ({ ...pet, isIllustrative: true })),
    };
    if (catalog.starterCategoriesAdded) return;

    const existing = new Set(
      catalog.categories.map(
        ({ kind, name }) => `${kind}:${name.trim().toLocaleLowerCase('ru')}`,
      ),
    );
    const ids = new Set(catalog.categories.map(({ id }) => id));
    const additions = starterCategories.filter(
      ({ id, kind, name }) =>
        !ids.has(id) &&
        !existing.has(`${kind}:${name.toLocaleLowerCase('ru')}`),
    );
    store.put(
      {
        ...catalog,
        categories: [...catalog.categories, ...additions],
        starterCategoriesAdded: true,
      },
      catalogKey,
    );
  };
  await done;
}

async function databaseForCatalog() {
  initialized ??= seedCatalog().catch((error: unknown) => {
    initialized = undefined;
    throw error;
  });
  await initialized;
  return openLocalDatabase();
}

async function readCatalog(signal?: AbortSignal): Promise<Catalog> {
  signal?.throwIfAborted();
  const database = await databaseForCatalog();
  const catalog = await readRequest<Catalog>(
    database
      .transaction(catalogStore)
      .objectStore(catalogStore)
      .get(catalogKey),
  );
  signal?.throwIfAborted();
  return catalog;
}

async function changeCatalog<T>(change: (catalog: Catalog) => T): Promise<T> {
  const database = await databaseForCatalog();
  const transaction = database.transaction(catalogStore, 'readwrite');
  const store = transaction.objectStore(catalogStore);
  const committed = transactionComplete(transaction);
  const changed = new Promise<T>((resolve, reject) => {
    const read = store.get(catalogKey);
    read.onerror = () => reject(read.error);
    read.onsuccess = () => {
      try {
        const catalog: Catalog = read.result;
        const result = change(catalog);
        store.put(catalog, catalogKey);
        resolve(result);
      } catch (error) {
        transaction.abort();
        reject(error);
      }
    };
  });
  const [result] = await Promise.all([changed, committed]);
  publishLocalChange();
  return result;
}

function invalid(detail: string): never {
  throw new ApiError('http', 400, detail);
}

function conflict(detail: string): never {
  throw new ApiError('http', 409, detail);
}

function requireRecord<T extends { id: string }>(entries: T[], id: string) {
  const record = entries.find((entry) => entry.id === id);
  if (!record) throw new ApiError('http', 404, 'Запись уже удалена.');
  return record;
}

function replace<T extends { id: string }>(entries: T[], entry: T) {
  return entries.some(({ id }) => id === entry.id)
    ? entries.map((item) => (item.id === entry.id ? entry : item))
    : [...entries, entry];
}

function sortedCategories(categories: Category[]) {
  return categories.sort((a, b) => a.name.localeCompare(b.name, 'ru'));
}

function setCategory(
  catalog: Catalog,
  input: Omit<Category, 'id'>,
  id?: string,
) {
  const name = input.name.trim();
  if (!name || name.length > 100) invalid('Проверьте название категории.');
  if (
    catalog.categories.some(
      (item) =>
        item.id !== id &&
        item.kind === input.kind &&
        item.name.toLowerCase() === name.toLowerCase(),
    )
  )
    conflict('Категория с таким названием уже есть.');
  if (id) {
    const previous = requireRecord(catalog.categories, id);
    if (
      previous.kind !== input.kind &&
      catalog.products.some((item) => item.categoryId === id)
    )
      conflict('Сначала перенесите товары в другую категорию.');
  }
  const category = { ...input, name, id: id ?? crypto.randomUUID() };
  catalog.categories = replace(catalog.categories, category);
  return category;
}

export const localCategoriesApi = {
  list: async (signal?: AbortSignal) =>
    sortedCategories((await readCatalog(signal)).categories),
  create: (input: Omit<Category, 'id'>) =>
    changeCatalog((catalog) => setCategory(catalog, input)),
  update: (id: string, input: Omit<Category, 'id'>) =>
    changeCatalog((catalog) => setCategory(catalog, input, id)),
  remove: (id: string) =>
    changeCatalog((catalog) => {
      requireRecord(catalog.categories, id);
      if (catalog.products.some((item) => item.categoryId === id))
        conflict('Сначала перенесите товары в другую категорию.');
      catalog.categories = catalog.categories.filter((item) => item.id !== id);
    }),
};

function validatePhotos(
  images: ProductImage[],
  minimum: number,
  maximum: number,
) {
  if (
    images.length < minimum ||
    images.length > maximum ||
    images.some((photo) => !photo.alt.trim())
  ) {
    invalid('Проверьте количество фотографий и их описания.');
  }
}

function setProduct(catalog: Catalog, input: ProductInput, id?: string) {
  if (id && requireRecord(catalog.products, id).kind !== input.kind)
    conflict('Тип товара нельзя изменить.');
  if (
    !catalog.categories.some(
      (item) => item.id === input.categoryId && item.kind === input.kind,
    )
  )
    conflict('Выберите категорию нужного раздела.');
  if (
    !input.name.trim() ||
    !input.description.trim() ||
    !Number.isFinite(input.price) ||
    input.price < 0
  )
    invalid('Проверьте название, описание и цену.');
  validatePhotos(input.images, input.status === 'hidden' ? 0 : 1, 6);
  const product: Product =
    input.kind === 'flower'
      ? { ...input, id: id ?? crypto.randomUUID(), unit: 'stem' }
      : { ...input, id: id ?? crypto.randomUUID(), unit: 'bouquet' };
  catalog.products = replace(catalog.products, product);
  return product;
}

export const localProductsApi = {
  list: async (signal?: AbortSignal) => (await readCatalog(signal)).products,
  create: (input: ProductInput) =>
    changeCatalog((catalog) => setProduct(catalog, input)),
  update: (id: string, input: ProductInput) =>
    changeCatalog((catalog) => setProduct(catalog, input, id)),
  remove: (id: string) =>
    changeCatalog((catalog) => {
      requireRecord(catalog.products, id);
      catalog.products = catalog.products.filter((item) => item.id !== id);
      catalog.promotions = catalog.promotions.map((item) => ({
        ...item,
        productIds: item.productIds.filter((productId) => productId !== id),
      }));
    }),
  async upload(file: File) {
    if (
      !['image/jpeg', 'image/png', 'image/webp'].includes(file.type) ||
      !file.size ||
      file.size > 10 * 1024 * 1024
    )
      invalid('Выберите JPEG, PNG или WebP до 10 МБ.');
    try {
      const image = await createImageBitmap(file);
      image.close();
    } catch {
      invalid('Не удалось прочитать изображение.');
    }
    return saveLocalPhoto(file);
  },
};

function setPromotion(
  catalog: Catalog,
  input: Omit<Promotion, 'id'>,
  id?: string,
) {
  const previous = id ? requireRecord(catalog.promotions, id) : undefined;
  const { startsAt, endsAt } = input;
  if (
    !input.title.trim() ||
    !input.description.trim() ||
    (startsAt && !Number.isFinite(Date.parse(startsAt))) ||
    (endsAt && !Number.isFinite(Date.parse(endsAt))) ||
    (startsAt && endsAt && Date.parse(startsAt) >= Date.parse(endsAt))
  )
    invalid('Проверьте название, условия и сроки акции.');
  if (
    input.isPublished &&
    endsAt &&
    Date.parse(endsAt) <= Date.now() &&
    (!previous?.isPublished || previous.endsAt !== endsAt)
  )
    invalid('Срок окончания публикуемой акции должен быть в будущем.');
  if (
    input.productIds.some(
      (id) => !catalog.products.some((item) => item.id === id),
    )
  )
    conflict('Один из связанных товаров уже удалён.');
  validatePhotos(input.image ? [input.image] : [], 0, 1);
  const promotion = { ...input, id: id ?? crypto.randomUUID() };
  catalog.promotions = replace(catalog.promotions, promotion);
  return promotion;
}

function setPet(catalog: Catalog, input: Omit<Pet, 'id'>, id?: string) {
  if (id) requireRecord(catalog.pets, id);
  if (!input.name.trim() || !input.description.trim())
    invalid('Заполните имя и описание.');
  validatePhotos(input.images, input.isPublished ? 1 : 0, 6);
  const pet = {
    ...input,
    id: id ?? crypto.randomUUID(),
    isIllustrative: false,
  };
  catalog.pets = replace(catalog.pets, pet);
  return pet;
}

function localRecords<K extends RecordKey>(
  key: K,
  save: (
    catalog: Catalog,
    input: Omit<RecordFor<K>, 'id'>,
    id?: string,
  ) => RecordFor<K>,
) {
  return {
    list: async (signal?: AbortSignal) => (await readCatalog(signal))[key],
    create: (input: Omit<RecordFor<K>, 'id'>) =>
      changeCatalog((catalog) => save(catalog, input)),
    update: (id: string, input: Omit<RecordFor<K>, 'id'>) =>
      changeCatalog((catalog) => save(catalog, input, id)),
    remove: (id: string) =>
      changeCatalog((catalog) => {
        const entries: RecordFor<K>[] = catalog[key];
        requireRecord(entries, id);
        // The collection is selected by its generic key.
        Object.assign(catalog, {
          [key]: entries.filter((item) => item.id !== id),
        });
      }),
  };
}

export const localPromotionsApi = localRecords('promotions', setPromotion);
export const localAdminPetsApi = localRecords('pets', setPet);

export async function listLocalPromotionSchedule(signal?: AbortSignal) {
  const { promotions, products } = await readCatalog(signal);
  const publicIds = new Set(
    products.filter(({ status }) => status !== 'hidden').map(({ id }) => id),
  );
  return promotions
    .filter(({ isPublished }) => isPublished)
    .map((promotion) => ({
      ...promotion,
      productIds: promotion.productIds.filter((id) => publicIds.has(id)),
    }));
}

export const localCatalogApi: CatalogApi = {
  async listProducts(query = {}, signal) {
    const { products, categories } = await readCatalog(signal);
    const matches = filterProducts(products, categories, query);
    const limit = query.limit ?? matches.length;
    const start = ((query.page ?? 1) - 1) * limit;
    return matches.slice(start, start + limit);
  },
  async getProduct(id, signal) {
    const { products } = await readCatalog(signal);
    return requireRecord(
      products.filter(({ status }) => status !== 'hidden'),
      id,
    );
  },
  listCategories: localCategoriesApi.list,
  async listPromotions(signal) {
    const promotions = await listLocalPromotionSchedule(signal);
    const now = Date.now();
    return promotions.filter((item) => promotionStatus(item, now) === 'active');
  },
};

export const localPetApi = {
  async list(signal?: AbortSignal) {
    return (await readCatalog(signal)).pets
      .filter(({ isPublished }) => isPublished)
      .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));
  },
};

export async function localOverview(signal?: AbortSignal) {
  const { products, promotions, pets } = await readCatalog(signal);
  const count = (kind: Product['kind'], hidden: boolean) =>
    products.filter(
      (item) => item.kind === kind && (item.status === 'hidden') === hidden,
    ).length;
  const visiblePets = pets.filter(({ isPublished }) => isPublished).length;
  const now = Date.now();
  return {
    visibleFlowers: count('flower', false),
    hiddenFlowers: count('flower', true),
    visibleBouquets: count('bouquet', false),
    hiddenBouquets: count('bouquet', true),
    activePromotions: promotions.filter(
      (item) => promotionStatus(item, now) === 'active',
    ).length,
    visiblePets,
    hiddenPets: pets.length - visiblePets,
  };
}

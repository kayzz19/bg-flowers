import { randomUUID } from "node:crypto";
import {
  BadRequestException,
  Body,
  ConflictException,
  Controller,
  Delete,
  Get,
  Header,
  HttpCode,
  Injectable,
  NotFoundException,
  Param,
  Patch,
  Post,
  Query,
} from "@nestjs/common";
import { DataSource, QueryFailedError } from "typeorm";
import { filterProducts } from "../../client/src/entities/catalog/filterProducts";
import type {
  Product,
  ProductQuery,
} from "../../client/src/entities/catalog/model";
import { isProduct } from "../../client/src/entities/catalog/validation";
import { PublicRoute } from "./auth";
import { CategoryService } from "./categories";
import { MediaService } from "./media";

function productInput(input: unknown, id: string): Product {
  if (
    typeof input !== "object" ||
    input === null ||
    Array.isArray(input) ||
    !("kind" in input)
  )
    throw new BadRequestException("Укажите тип товара.");

  const common = [
    "name",
    "description",
    "categoryId",
    "price",
    "images",
    "status",
    "tags",
    "colors",
    "kind",
  ];
  const fields =
    input.kind === "flower"
      ? [...common, "seasons", "vaseLifeDays", "careRecommendations"]
      : [...common, "composition", "occasions"];
  if (Object.keys(input).some((key) => !fields.includes(key))) {
    throw new BadRequestException("В записи есть неподдерживаемые поля.");
  }

  const product = {
    ...input,
    id,
    unit: input.kind === "flower" ? "stem" : "bouquet",
  };
  if (!isProduct(product))
    throw new BadRequestException("Проверьте поля товара.");

  const requiredText = (value: string, maximum: number) =>
    value.trim().length > 0 && value.trim().length <= maximum;
  const cents = product.price * 100;
  const validPrice =
    product.price <= 100_000_000 &&
    Math.abs(cents - Math.round(cents)) < 0.00001;
  if (
    !requiredText(product.name, 150) ||
    !requiredText(product.description, 4000) ||
    !validPrice
  ) {
    throw new BadRequestException(
      "Проверьте название, описание и цену с точностью до копеек.",
    );
  }

  if (
    product.images.length > 6 ||
    (product.status !== "hidden" && product.images.length === 0) ||
    product.images.some(
      ({ url, alt }) =>
        !/^\/api\/media\/[a-f0-9-]{36}\.webp$/.test(url) ||
        !requiredText(alt, 250),
    )
  )
    throw new BadRequestException(
      "Для публикации требуется фотография с описанием.",
    );

  const lists = [product.tags, product.colors];
  if (product.kind === "flower") {
    lists.push(product.seasons, product.careRecommendations ?? []);
    if (
      product.vaseLifeDays !== undefined &&
      (!Number.isInteger(product.vaseLifeDays) || product.vaseLifeDays < 1)
    ) {
      throw new BadRequestException(
        "Стойкость указывается целым положительным числом.",
      );
    }
  } else {
    lists.push(product.composition, product.occasions ?? []);
  }
  if (
    lists.some(
      (list) =>
        list.length > 50 || list.some((item) => !requiredText(item, 500)),
    )
  ) {
    throw new BadRequestException("Проверьте списки характеристик товара.");
  }

  const normalized = {
    ...product,
    name: product.name.trim(),
    description: product.description.trim(),
    tags: product.tags.map((item) => item.trim()),
    colors: product.colors.map((item) => item.trim()),
  };
  return normalized;
}

function readFilters(query: Record<string, unknown>): ProductQuery {
  const values: ProductQuery = {};
  for (const key of ["query", "category", "color", "season"] as const) {
    const value = query[key];
    if (typeof value === "string" && value.length <= 250) values[key] = value;
  }
  if (query.kind === "flower" || query.kind === "bouquet")
    values.kind = query.kind;
  if (
    query.sort === "name" ||
    query.sort === "price-asc" ||
    query.sort === "price-desc"
  )
    values.sort = query.sort;
  for (const key of ["priceMin", "priceMax", "page", "limit"] as const) {
    const input = query[key];
    if (typeof input !== "string" || !input.trim()) continue;
    const value = Number(input);
    if (!Number.isFinite(value) || value < 0)
      throw new BadRequestException("Проверьте фильтры каталога.");
    if (
      (key === "page" || key === "limit") &&
      (!Number.isSafeInteger(value) || value < 1)
    ) {
      throw new BadRequestException("Проверьте параметры страницы.");
    }
    values[key] = value;
  }
  return values;
}

@Injectable()
export class ProductService {
  constructor(
    private readonly database: DataSource,
    private readonly categories: CategoryService,
    private readonly media: MediaService,
  ) {}

  async list(publicOnly = false) {
    const rows = await this.database.query<{ body: Product }[]>(
      publicOnly
        ? "SELECT body FROM catalog_products WHERE status <> 'hidden' ORDER BY id"
        : "SELECT body FROM catalog_products ORDER BY id",
    );
    return rows.map(({ body }) => body);
  }

  async published(query: Record<string, unknown>) {
    const filters = readFilters(query);
    const matches = filterProducts(
      await this.list(true),
      await this.categories.list(),
      filters,
    );
    const limit = filters.limit ?? matches.length;
    const start = ((filters.page ?? 1) - 1) * limit;
    return matches.slice(start, start + limit);
  }

  async get(id: string, publicOnly = false) {
    const [row] = await this.database.query<{ body: Product }[]>(
      "SELECT body FROM catalog_products WHERE id = $1 AND ($2 = false OR status <> 'hidden')",
      [id, publicOnly],
    );
    if (!row) throw new NotFoundException("Товар не найден.");
    return row.body;
  }

  async save(body: unknown, id?: string) {
    const entry = productInput(body, id ?? randomUUID());
    try {
      return await this.media.withImages(entry.images, async (manager) => {
        const [saved] = await manager.query<{ body: Product }[]>(
          id
            ? "WITH changed AS (UPDATE catalog_products SET category_id = $1, status = $3, body = $4 WHERE id = $5 AND kind = $2 RETURNING body) SELECT body FROM changed"
            : "INSERT INTO catalog_products (category_id, kind, status, body, id) VALUES ($1, $2, $3, $4, $5) RETURNING body",
          [entry.categoryId, entry.kind, entry.status, entry, entry.id],
        );
        if (!saved) {
          const original = await this.get(entry.id);
          if (original.kind !== entry.kind)
            throw new ConflictException("Тип товара нельзя изменить.");
          throw new NotFoundException("Товар не найден.");
        }
        return saved.body;
      });
    } catch (error) {
      if (
        error instanceof QueryFailedError &&
        "code" in error.driverError &&
        error.driverError.code === "23503"
      ) {
        throw new ConflictException(
          "Выберите существующую категорию нужного раздела.",
        );
      }
      throw error;
    }
  }

  async remove(id: string) {
    await this.database.transaction(async (manager) => {
      const [deleted] = await manager.query(
        "WITH removed AS (DELETE FROM catalog_products WHERE id = $1 RETURNING id) SELECT id FROM removed",
        [id],
      );
      if (!deleted) throw new NotFoundException("Товар не найден.");
      await manager.query(
        "UPDATE catalog_promotions SET body = jsonb_set(body, '{productIds}', (body->'productIds') - $1::text) WHERE body->'productIds' ? $1",
        [id],
      );
    });
  }
}

@Controller("products")
export class PublicProductsController {
  constructor(private readonly products: ProductService) {}

  @Get()
  @PublicRoute()
  @Header("Cache-Control", "no-store")
  list(@Query() query: Record<string, unknown>) {
    return this.products.published(query);
  }

  @Get(":id")
  @PublicRoute()
  @Header("Cache-Control", "no-store")
  get(@Param("id") id: string) {
    return this.products.get(id, true);
  }
}

@Controller("admin/products")
export class AdminProductsController {
  constructor(private readonly products: ProductService) {}

  @Get()
  list() {
    return this.products.list();
  }

  @Get(":id")
  get(@Param("id") id: string) {
    return this.products.get(id);
  }

  @Post()
  create(@Body() body: unknown) {
    return this.products.save(body);
  }

  @Patch(":id")
  update(@Param("id") id: string, @Body() body: unknown) {
    return this.products.save(body, id);
  }

  @Delete(":id")
  @HttpCode(204)
  async remove(@Param("id") id: string) {
    await this.products.remove(id);
  }
}

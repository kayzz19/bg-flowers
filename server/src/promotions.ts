import { randomUUID } from "node:crypto";
import {
  BadRequestException,
  Body,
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
  Res,
} from "@nestjs/common";
import { DataSource } from "typeorm";
import type { Response } from "express";
import type { Promotion } from "../../client/src/entities/catalog/model";
import { isPromotion } from "../../client/src/entities/catalog/validation";
import { PublicRoute } from "./auth";
import { MediaService } from "./media";

const fields = new Set([
  "title",
  "description",
  "image",
  "productIds",
  "startsAt",
  "endsAt",
  "isPublished",
]);

function normalizedDate(date?: string) {
  if (date === undefined) return undefined;
  const time = Date.parse(date);
  if (!Number.isFinite(time) || new Date(time).toISOString() !== date) {
    throw new BadRequestException("Передайте дату в UTC.");
  }
  return date;
}

function readPromotion(body: unknown, id: string): Promotion {
  if (
    typeof body !== "object" ||
    body === null ||
    Array.isArray(body) ||
    Object.keys(body).some((key) => !fields.has(key))
  ) {
    throw new BadRequestException("Проверьте поля акции.");
  }
  const promotion = { ...body, id };
  if (!isPromotion(promotion))
    throw new BadRequestException("Проверьте поля акции.");
  const title = promotion.title.trim();
  const description = promotion.description.trim();
  const startsAt = normalizedDate(promotion.startsAt);
  const endsAt = normalizedDate(promotion.endsAt);
  if (
    !title ||
    title.length > 150 ||
    !description ||
    description.length > 4000 ||
    promotion.productIds.length > 50 ||
    (startsAt && endsAt && startsAt >= endsAt) ||
    (promotion.image &&
      (!/^\/api\/media\/[a-f0-9-]{36}\.webp$/.test(promotion.image.url) ||
        !promotion.image.alt.trim() ||
        promotion.image.alt.length > 250))
  ) {
    throw new BadRequestException(
      "Проверьте название, условия, фотографию и сроки акции.",
    );
  }
  return {
    ...promotion,
    title,
    description,
    startsAt,
    endsAt,
    productIds: [...new Set(promotion.productIds)],
  };
}

@Injectable()
export class PromotionService {
  constructor(
    private readonly database: DataSource,
    private readonly media: MediaService,
  ) {}

  async list(publicOnly = false) {
    const rows = await this.database.query<{ body: Promotion }[]>(
      publicOnly
        ? `SELECT p.body || jsonb_build_object('productIds', COALESCE((
            SELECT jsonb_agg(product.id ORDER BY entry.ordinality)
            FROM jsonb_array_elements_text(p.body->'productIds') WITH ORDINALITY AS entry(id, ordinality)
            JOIN catalog_products product ON product.id = entry.id AND product.status <> 'hidden'
          ), '[]'::jsonb)) AS body
          FROM catalog_promotions p
          WHERE is_published AND (starts_at IS NULL OR starts_at <= now()) AND (ends_at IS NULL OR now() < ends_at)
          ORDER BY starts_at DESC NULLS LAST, id`
        : "SELECT body FROM catalog_promotions ORDER BY starts_at DESC NULLS LAST, id",
    );
    return rows.map(({ body }) => body);
  }

  async get(id: string) {
    const [row] = await this.database.query<{ body: Promotion }[]>(
      "SELECT body FROM catalog_promotions WHERE id = $1",
      [id],
    );
    if (!row) throw new NotFoundException("Акция не найдена.");
    return row.body;
  }

  async save(body: unknown, id?: string) {
    const promotion = readPromotion(body, id ?? randomUUID());
    const previous = id ? await this.get(id) : undefined;
    if (
      promotion.isPublished &&
      promotion.endsAt &&
      Date.parse(promotion.endsAt) <= Date.now() &&
      (!previous?.isPublished || previous.endsAt !== promotion.endsAt)
    ) {
      throw new BadRequestException(
        "Срок окончания публикуемой акции должен быть в будущем.",
      );
    }
    return this.media.withImages(
      promotion.image ? [promotion.image] : [],
      async (manager) => {
        if (promotion.productIds.length) {
          const products = await manager.query<{ id: string }[]>(
            "SELECT id FROM catalog_products WHERE id = ANY($1::text[]) FOR KEY SHARE",
            [promotion.productIds],
          );
          if (products.length !== promotion.productIds.length) {
            throw new BadRequestException(
              "Один из связанных товаров больше не существует.",
            );
          }
        }

        const [saved] = await manager.query<{ body: Promotion }[]>(
          id
            ? "WITH changed AS (UPDATE catalog_promotions SET body = $1, is_published = $2, starts_at = $3, ends_at = $4 WHERE id = $5 RETURNING body) SELECT body FROM changed"
            : "INSERT INTO catalog_promotions (body, is_published, starts_at, ends_at, id) VALUES ($1, $2, $3, $4, $5) RETURNING body",
          [
            promotion,
            promotion.isPublished,
            promotion.startsAt ?? null,
            promotion.endsAt ?? null,
            promotion.id,
          ],
        );
        if (!saved) throw new NotFoundException("Акция не найдена.");
        return saved.body;
      },
    );
  }

  async remove(id: string) {
    const [deleted] = await this.database.query<{ id: string }[]>(
      "WITH removed AS (DELETE FROM catalog_promotions WHERE id = $1 RETURNING id) SELECT id FROM removed",
      [id],
    );
    if (!deleted) throw new NotFoundException("Акция не найдена.");
  }
}

@Controller("promotions")
export class PublicPromotionsController {
  constructor(private readonly promotions: PromotionService) {}
  @Get()
  @PublicRoute()
  @Header("Cache-Control", "no-store")
  async list(@Res({ passthrough: true }) response: Response) {
    const active = await this.promotions.list(true);
    response.setHeader("X-Flowers-Server-Time", String(Date.now()));
    return active;
  }
}

@Controller("admin/promotions")
export class AdminPromotionsController {
  constructor(private readonly promotions: PromotionService) {}
  @Get()
  list() {
    return this.promotions.list();
  }
  @Get(":id")
  get(@Param("id") id: string) {
    return this.promotions.get(id);
  }
  @Post()
  create(@Body() body: unknown) {
    return this.promotions.save(body);
  }
  @Patch(":id")
  update(@Param("id") id: string, @Body() body: unknown) {
    return this.promotions.save(body, id);
  }
  @Delete(":id")
  @HttpCode(204)
  async remove(@Param("id") id: string) {
    await this.promotions.remove(id);
  }
}

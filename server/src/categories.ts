import { randomUUID } from "node:crypto";
import {
  BadRequestException,
  Body,
  ConflictException,
  Controller,
  Delete,
  Get,
  HttpCode,
  Injectable,
  NotFoundException,
  Param,
  Patch,
  Post,
} from "@nestjs/common";
import { DataSource, QueryFailedError } from "typeorm";
import { PublicRoute } from "./auth";

type Kind = "flower" | "bouquet";
interface Category {
  id: string;
  kind: Kind;
  name: string;
}

function categoryInput(body: unknown): Omit<Category, "id"> {
  if (
    typeof body !== "object" ||
    body === null ||
    Array.isArray(body) ||
    !("name" in body) ||
    !("kind" in body) ||
    Object.keys(body).length !== 2 ||
    typeof body.name !== "string" ||
    (body.kind !== "flower" && body.kind !== "bouquet")
  )
    throw new BadRequestException("Укажите название и раздел категории.");

  const name = body.name.trim();
  if (!name || name.length > 100)
    throw new BadRequestException(
      "Название должно содержать от 1 до 100 символов.",
    );
  return { name, kind: body.kind };
}

function checkWriteError(error: unknown): never {
  if (error instanceof QueryFailedError && "code" in error.driverError) {
    if (error.driverError.code === "23505") {
      throw new ConflictException(
        "В этом разделе уже есть категория с таким названием.",
      );
    }
    if (error.driverError.code === "23503") {
      throw new ConflictException(
        "Сначала перенесите товары в другую категорию.",
      );
    }
  }
  throw error;
}

@Injectable()
export class CategoryService {
  constructor(private readonly database: DataSource) {}

  list() {
    return this.database.query<Category[]>(
      "SELECT id, name, kind FROM catalog_categories ORDER BY name, id",
    );
  }

  async get(id: string) {
    const [category] = await this.database.query<Category[]>(
      "SELECT id, name, kind FROM catalog_categories WHERE id = $1",
      [id],
    );
    if (!category) throw new NotFoundException("Категория не найдена.");
    return category;
  }

  async save(body: unknown, id?: string) {
    const { name, kind } = categoryInput(body);
    try {
      const [saved] = await this.database.query<Category[]>(
        id
          ? "WITH saved AS (UPDATE catalog_categories SET name = $1, kind = $2 WHERE id = $3 RETURNING id, name, kind) SELECT * FROM saved"
          : "INSERT INTO catalog_categories (name, kind, id) VALUES ($1, $2, $3) RETURNING id, name, kind",
        [name, kind, id ?? randomUUID()],
      );
      if (!saved) throw new NotFoundException("Категория не найдена.");
      return saved;
    } catch (error) {
      checkWriteError(error);
    }
  }

  async remove(id: string) {
    try {
      const [removed] = await this.database.query<Category[]>(
        "WITH removed AS (DELETE FROM catalog_categories WHERE id = $1 RETURNING id) SELECT id FROM removed",
        [id],
      );
      if (!removed) throw new NotFoundException("Категория не найдена.");
    } catch (error) {
      checkWriteError(error);
    }
  }
}

@Controller("categories")
export class PublicCategoriesController {
  constructor(private readonly categories: CategoryService) {}

  @Get()
  @PublicRoute()
  list() {
    return this.categories.list();
  }
}

@Controller("admin/categories")
export class AdminCategoriesController {
  constructor(private readonly categories: CategoryService) {}

  @Get()
  list() {
    return this.categories.list();
  }

  @Get(":id")
  get(@Param("id") id: string) {
    return this.categories.get(id);
  }

  @Post()
  create(@Body() body: unknown) {
    return this.categories.save(body);
  }

  @Patch(":id")
  update(@Param("id") id: string, @Body() body: unknown) {
    return this.categories.save(body, id);
  }

  @Delete(":id")
  @HttpCode(204)
  async remove(@Param("id") id: string) {
    await this.categories.remove(id);
  }
}

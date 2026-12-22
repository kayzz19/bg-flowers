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
} from "@nestjs/common";
import { DataSource } from "typeorm";
import { isPet, type Pet } from "../../client/src/entities/pets/model";
import { stores } from "../../client/src/shared/config/stores";
import { PublicRoute } from "./auth";
import { MediaService } from "./media";

const fields = new Set([
  "name",
  "description",
  "images",
  "story",
  "sex",
  "ageDescription",
  "breed",
  "healthNotes",
  "adoptionStatus",
  "isPublished",
  "sortOrder",
  "storeId",
]);

function petInput(body: unknown, id: string): Pet {
  if (
    typeof body !== "object" ||
    body === null ||
    Array.isArray(body) ||
    Object.keys(body).some((key) => !fields.has(key))
  ) {
    throw new BadRequestException("Проверьте поля карточки котика.");
  }
  const pet = { ...body, id };
  if (!isPet(pet))
    throw new BadRequestException("Проверьте поля карточки котика.");
  const name = pet.name.trim();
  const description = pet.description.trim();
  if (
    !name ||
    name.length > 150 ||
    !description ||
    description.length > 2000 ||
    (pet.story?.length ?? 0) > 4000 ||
    (pet.healthNotes?.length ?? 0) > 2000 ||
    (pet.ageDescription?.length ?? 0) > 150 ||
    (pet.breed?.length ?? 0) > 150 ||
    (pet.sortOrder ?? 0) > 10000 ||
    (pet.storeId && !stores.some((store) => store.id === pet.storeId)) ||
    pet.images.length > 6 ||
    (pet.isPublished && !pet.images.length) ||
    pet.images.some(
      ({ url, alt }) =>
        !/^\/api\/media\/[a-f0-9-]{36}\.webp$/.test(url) ||
        !alt.trim() ||
        alt.length > 250,
    )
  )
    throw new BadRequestException("Проверьте описание, магазин и фотографии.");
  return { ...pet, name, description };
}

@Injectable()
export class PetService {
  constructor(
    private readonly database: DataSource,
    private readonly media: MediaService,
  ) {}

  async list(publicOnly = false) {
    const rows = await this.database.query<{ body: Pet }[]>(
      "SELECT body FROM catalog_pets WHERE ($1 = false OR is_published) ORDER BY sort_order, id",
      [publicOnly],
    );
    return rows.map(({ body }) => body);
  }

  async get(id: string, publicOnly = false) {
    const [row] = await this.database.query<{ body: Pet }[]>(
      "SELECT body FROM catalog_pets WHERE id = $1 AND ($2 = false OR is_published)",
      [id, publicOnly],
    );
    if (!row) throw new NotFoundException("Карточка котика не найдена.");
    return row.body;
  }

  async save(body: unknown, id?: string) {
    const record = petInput(body, id ?? randomUUID());
    return this.media.withImages(record.images, async (manager) => {
      const [saved] = await manager.query<{ body: Pet }[]>(
        id
          ? "WITH changed AS (UPDATE catalog_pets SET body = $1, is_published = $2, sort_order = $3 WHERE id = $4 RETURNING body) SELECT body FROM changed"
          : "INSERT INTO catalog_pets (body, is_published, sort_order, id) VALUES ($1, $2, $3, $4) RETURNING body",
        [record, record.isPublished, record.sortOrder ?? 0, record.id],
      );
      if (!saved) throw new NotFoundException("Карточка котика не найдена.");
      return saved.body;
    });
  }

  async remove(id: string) {
    const [deleted] = await this.database.query<{ id: string }[]>(
      "WITH removed AS (DELETE FROM catalog_pets WHERE id = $1 RETURNING id) SELECT id FROM removed",
      [id],
    );
    if (!deleted) throw new NotFoundException("Карточка котика не найдена.");
  }
}

@Controller("pets")
export class PublicPetsController {
  constructor(private readonly pets: PetService) {}
  @Get()
  @PublicRoute()
  @Header("Cache-Control", "no-store")
  list() {
    return this.pets.list(true);
  }
  @Get(":id")
  @PublicRoute()
  @Header("Cache-Control", "no-store")
  get(@Param("id") id: string) {
    return this.pets.get(id, true);
  }
}

@Controller("admin/pets")
export class AdminPetsController {
  constructor(private readonly pets: PetService) {}
  @Get()
  list() {
    return this.pets.list();
  }
  @Get(":id")
  get(@Param("id") id: string) {
    return this.pets.get(id);
  }
  @Post()
  create(@Body() body: unknown) {
    return this.pets.save(body);
  }
  @Patch(":id")
  update(@Param("id") id: string, @Body() body: unknown) {
    return this.pets.save(body, id);
  }
  @Delete(":id")
  @HttpCode(204)
  async remove(@Param("id") id: string) {
    await this.pets.remove(id);
  }
}

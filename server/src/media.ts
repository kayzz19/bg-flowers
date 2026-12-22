import { randomUUID } from "node:crypto";
import { createReadStream } from "node:fs";
import { access, mkdir, writeFile } from "node:fs/promises";
import { basename, join } from "node:path";
import {
  BadRequestException,
  Controller,
  Get,
  Header,
  Injectable,
  NotFoundException,
  Param,
  Post,
  Req,
  StreamableFile,
  UploadedFile,
  UseInterceptors,
} from "@nestjs/common";
import { FileInterceptor } from "@nestjs/platform-express";
import type { Request } from "express";
import sharp from "sharp";
import { DataSource, type EntityManager } from "typeorm";
import {
  mediaDirectory,
  mediaFilenamePattern,
  mediaLock,
} from "./mediaStorage";
import { AuthService, PublicRoute, sessionToken } from "./auth";
import type { ProductImage } from "../../client/src/entities/catalog/model";

const maxFileSize = 10 * 1024 * 1024;
const formatError = "Загрузите фотографию JPEG, PNG или WebP до 10 МБ.";

function recognized(data: Buffer) {
  return (
    data.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff])) ||
    data
      .subarray(0, 8)
      .equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) ||
    (data.toString("ascii", 0, 4) === "RIFF" &&
      data.toString("ascii", 8, 12) === "WEBP")
  );
}

@Injectable()
export class MediaService {
  private readonly directory = mediaDirectory();

  constructor(private readonly database: DataSource) {}

  async upload(file?: Express.Multer.File) {
    if (
      !file ||
      !file.size ||
      file.size > maxFileSize ||
      !recognized(file.buffer)
    ) {
      throw new BadRequestException(formatError);
    }
    let contents: Buffer;
    try {
      const image = sharp(file.buffer, {
        limitInputPixels: 24_000_000,
        failOn: "warning",
      });
      const metadata = await image.metadata();
      if (
        !["jpeg", "png", "webp"].includes(metadata.format ?? "") ||
        (metadata.pages ?? 1) > 1
      ) {
        throw new Error("Unsupported format");
      }
      contents = await image
        .rotate()
        .resize(1600, 1600, { fit: "inside", withoutEnlargement: true })
        .webp({ quality: 84 })
        .toBuffer();
    } catch {
      throw new BadRequestException(formatError);
    }

    const filename = `${randomUUID()}.webp`;
    await mkdir(this.directory, { recursive: true, mode: 0o750 });
    await writeFile(this.path(filename), contents, { flag: "wx", mode: 0o640 });
    return { url: `/api/media/${filename}` };
  }

  private path(filename: string) {
    if (!mediaFilenamePattern.test(filename))
      throw new NotFoundException("Фото не найдено.");
    return join(this.directory, filename);
  }

  async withImages<T>(
    images: ProductImage[],
    store: (manager: EntityManager) => Promise<T>,
  ) {
    return this.database.transaction(async (manager) => {
      if (images.length) {
        await manager.query("SELECT pg_advisory_xact_lock_shared($1)", [
          mediaLock,
        ]);
        for (const { url } of images) {
          try {
            await access(this.path(basename(url)));
          } catch {
            throw new BadRequestException(
              "Загрузите фотографии заново: файл не найден.",
            );
          }
        }
      }
      return store(manager);
    });
  }

  async stream(filename: string, isAdmin: boolean) {
    const path = this.path(filename);
    if (!isAdmin) {
      const [visible] = await this.database.query<{ id: string }[]>(
        `SELECT id FROM catalog_products WHERE status <> 'hidden' AND body->'images' @> $1::jsonb
         UNION ALL SELECT id FROM catalog_promotions
         WHERE is_published AND (starts_at IS NULL OR starts_at <= now()) AND (ends_at IS NULL OR now() < ends_at)
           AND body->'image'->>'url' = $2
         UNION ALL SELECT id FROM catalog_pets WHERE is_published AND body->'images' @> $1::jsonb LIMIT 1`,
        [
          JSON.stringify([{ url: `/api/media/${filename}` }]),
          `/api/media/${filename}`,
        ],
      );
      if (!visible) throw new NotFoundException("Фото не найдено.");
    }
    try {
      await access(path);
    } catch {
      throw new NotFoundException("Фото не найдено.");
    }
    return new StreamableFile(createReadStream(path), { type: "image/webp" });
  }
}

@Controller("admin/media")
export class AdminMediaController {
  constructor(private readonly media: MediaService) {}

  @Post()
  @UseInterceptors(
    FileInterceptor("file", {
      limits: { fileSize: maxFileSize + 1, files: 1, parts: 1 },
    }),
  )
  upload(@UploadedFile() file?: Express.Multer.File) {
    return this.media.upload(file);
  }
}

@Controller("media")
export class PublicMediaController {
  constructor(
    private readonly media: MediaService,
    private readonly auth: AuthService,
  ) {}

  @Get(":filename")
  @PublicRoute()
  @Header("Cache-Control", "private, no-store")
  async get(@Param("filename") filename: string, @Req() request: Request) {
    const account = await this.auth.lookup(sessionToken(request));
    return this.media.stream(filename, account?.role === "ADMIN");
  }
}

import "reflect-metadata";
import "dotenv/config";
import { Module } from "@nestjs/common";
import { APP_GUARD, NestFactory } from "@nestjs/core";
import { DataSource } from "typeorm";
import {
  AdminGuard,
  AuthController,
  AuthService,
  siteOriginToken,
} from "./auth";
import { createDataSource } from "./database";
import {
  AdminCategoriesController,
  CategoryService,
  PublicCategoriesController,
} from "./categories";

import {
  AdminProductsController,
  ProductService,
  PublicProductsController,
} from "./products";

import {
  AdminMediaController,
  MediaService,
  PublicMediaController,
} from "./media";

import {
  AdminPromotionsController,
  PromotionService,
  PublicPromotionsController,
} from "./promotions";

import { AdminPetsController, PetService, PublicPetsController } from "./pets";

import { AdminOverviewController } from "./overview";

import { ApiErrors } from "./apiErrors";
import type { Request, Response, NextFunction } from "express";

function getSiteOrigin() {
  const value = process.env.SITE_ORIGIN ?? "http://localhost:5173";
  const url = new URL(value);
  if (url.origin !== value || !["https:", "http:"].includes(url.protocol)) {
    throw new Error(
      "Set SITE_ORIGIN to an HTTP origin without a trailing slash.",
    );
  }
  if (process.env.NODE_ENV === "production" && url.protocol !== "https:") {
    throw new Error("Production requires an HTTPS SITE_ORIGIN.");
  }
  return value;
}

@Module({
  controllers: [
    AuthController,
    AdminCategoriesController,
    PublicCategoriesController,
    AdminProductsController,
    PublicProductsController,
    PublicMediaController,
    AdminMediaController,
    AdminPromotionsController,
    PublicPromotionsController,
    PublicPetsController,
    AdminPetsController,
    AdminOverviewController,
  ],
  providers: [
    { provide: DataSource, useFactory: () => createDataSource().initialize() },
    { provide: siteOriginToken, useFactory: getSiteOrigin },
    { provide: APP_GUARD, useClass: AdminGuard },
    AuthService,
    CategoryService,
    ProductService,
    MediaService,
    PromotionService,
    PetService,
  ],
})
class AppModule {}

async function main() {
  const app = await NestFactory.create(AppModule);
  app.setGlobalPrefix("api");
  app.useGlobalFilters(new ApiErrors());
  app.use((request: Request, response: Response, next: NextFunction) => {
    if (/^\/api\/(admin|auth)(\/|$)/.test(request.path)) {
      response.setHeader("Cache-Control", "no-store");
    }
    next();
  });
  const database = app.get(DataSource);
  const instance = app.getHttpAdapter().getInstance();
  instance.disable("x-powered-by");
  const proxyHops = Number(process.env.TRUST_PROXY_HOPS ?? 0);
  if (!Number.isSafeInteger(proxyHops) || proxyHops < 0)
    throw new Error("Invalid TRUST_PROXY_HOPS.");
  if (proxyHops) instance.set("trust proxy", proxyHops);

  await app.listen(
    Number(process.env.PORT ?? 3000),
    process.env.HOST ?? "127.0.0.1",
  );
  for (const signal of ["SIGINT", "SIGTERM"] as const) {
    process.once(signal, () => {
      void app.close().then(() => database.destroy());
    });
  }
}

void main().catch(() => {
  console.error(
    "Не удалось запустить API. Проверьте конфигурацию и доступность PostgreSQL.",
  );
  process.exitCode = 1;
});

import { Controller, Get, Header } from "@nestjs/common";
import { DataSource } from "typeorm";

@Controller("admin/overview")
export class AdminOverviewController {
  constructor(private readonly database: DataSource) {}

  @Get()
  @Header("Cache-Control", "no-store")
  async get() {
    const [overview] = await this.database.query<
      {
        visibleFlowers: number;
        hiddenFlowers: number;
        visibleBouquets: number;
        hiddenBouquets: number;
        activePromotions: number;
        visiblePets: number;
        hiddenPets: number;
      }[]
    >(`
      SELECT
        count(*) FILTER (WHERE kind = 'flower' AND status <> 'hidden')::int AS "visibleFlowers",
        count(*) FILTER (WHERE kind = 'flower' AND status = 'hidden')::int AS "hiddenFlowers",
        count(*) FILTER (WHERE kind = 'bouquet' AND status <> 'hidden')::int AS "visibleBouquets",
        count(*) FILTER (WHERE kind = 'bouquet' AND status = 'hidden')::int AS "hiddenBouquets",
        (SELECT count(*)::int FROM catalog_promotions WHERE is_published
          AND (starts_at IS NULL OR starts_at <= now()) AND (ends_at IS NULL OR now() < ends_at)) AS "activePromotions",
        (SELECT count(*)::int FROM catalog_pets WHERE is_published) AS "visiblePets",
        (SELECT count(*)::int FROM catalog_pets WHERE NOT is_published) AS "hiddenPets"
      FROM catalog_products
    `);
    return overview;
  }
}

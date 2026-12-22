import "reflect-metadata";
import "dotenv/config";
import { DataSource, type MigrationInterface, type QueryRunner } from "typeorm";

class CreateAdminAuth1780000000000 implements MigrationInterface {
  async up(query: QueryRunner) {
    await query.query(`
      CREATE TABLE staff_accounts (
        id uuid PRIMARY KEY,
        login varchar(80) NOT NULL UNIQUE,
        password_hash text NOT NULL,
        role varchar(12) NOT NULL CHECK (role IN ('ADMIN', 'USER'))
      );
      CREATE TABLE staff_sessions (
        token_hash char(64) PRIMARY KEY,
        account_id uuid NOT NULL REFERENCES staff_accounts(id) ON DELETE CASCADE,
        expires_at timestamptz NOT NULL
      );
      CREATE INDEX staff_sessions_expiration ON staff_sessions (expires_at);
      CREATE TABLE staff_login_attempts (
        source inet PRIMARY KEY,
        attempts integer NOT NULL,
        expires_at timestamptz NOT NULL
      );
      CREATE INDEX staff_login_attempts_expiration ON staff_login_attempts (expires_at);
    `);
  }

  async down(query: QueryRunner) {
    await query.query(
      "DROP TABLE staff_login_attempts; DROP TABLE staff_sessions; DROP TABLE staff_accounts;",
    );
  }
}

class CreateCatalogCategories1780000000001 implements MigrationInterface {
  async up(query: QueryRunner) {
    await query.query(`
      CREATE TABLE catalog_categories (
        id text PRIMARY KEY,
        name varchar(100) NOT NULL,
        kind varchar(10) NOT NULL CHECK (kind IN ('flower', 'bouquet')),
        UNIQUE (id, kind)
      );
      CREATE UNIQUE INDEX catalog_categories_kind_name
        ON catalog_categories (kind, lower(name));
    `);
  }

  async down(query: QueryRunner) {
    await query.query("DROP TABLE catalog_categories");
  }
}

class CreateCatalogProducts1780000000002 implements MigrationInterface {
  async up(query: QueryRunner) {
    await query.query(`
      CREATE TABLE catalog_products (
        id text PRIMARY KEY,
        category_id text NOT NULL,
        kind varchar(10) NOT NULL,
        status varchar(12) NOT NULL CHECK (status IN ('available', 'unavailable', 'hidden')),
        body jsonb NOT NULL,
        FOREIGN KEY (category_id, kind) REFERENCES catalog_categories(id, kind) ON DELETE RESTRICT
      );
      CREATE INDEX catalog_products_category ON catalog_products (category_id, kind);
    `);
  }

  async down(query: QueryRunner) {
    await query.query("DROP TABLE catalog_products");
  }
}

class CreatePromotions1780000000003 implements MigrationInterface {
  async up(query: QueryRunner) {
    await query.query(`
      CREATE TABLE catalog_promotions (
        id text PRIMARY KEY,
        is_published boolean NOT NULL,
        starts_at timestamptz,
        ends_at timestamptz,
        body jsonb NOT NULL,
        CHECK (starts_at IS NULL OR ends_at IS NULL OR starts_at < ends_at)
      );
    `);
  }

  async down(query: QueryRunner) {
    await query.query("DROP TABLE catalog_promotions");
  }
}

class CreatePets1780000000004 implements MigrationInterface {
  async up(query: QueryRunner) {
    await query.query(`
      CREATE TABLE catalog_pets (
        id text PRIMARY KEY,
        is_published boolean NOT NULL,
        sort_order integer NOT NULL,
        body jsonb NOT NULL
      );
    `);
  }
  async down(query: QueryRunner) {
    await query.query("DROP TABLE catalog_pets");
  }
}

export function createDataSource() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is required.");

  return new DataSource({
    type: "postgres",
    url,
    migrations: [
      CreateAdminAuth1780000000000,
      CreateCatalogCategories1780000000001,
      CreateCatalogProducts1780000000002,
      CreatePromotions1780000000003,
      CreatePets1780000000004,
    ],
    synchronize: false,
  });
}

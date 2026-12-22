const { randomBytes } = require("node:crypto");
const { access, mkdtemp, rm, utimes } = require("node:fs/promises");
const { tmpdir } = require("node:os");
const { join } = require("node:path");
const sharp = require("sharp");
const assert = require("node:assert/strict");
const { spawn, spawnSync, execFileSync } = require("node:child_process");
const { once } = require("node:events");
const { createServer } = require("node:net");
const { setTimeout: delay } = require("node:timers/promises");
const { test } = require("node:test");
const { Client } = require("pg");

const databaseUrl = process.env.TEST_DATABASE_URL;
const origin = "http://localhost:5173";
const trusted = { Origin: origin, "X-Flowers-Request": "1" };

test(
  "PostgreSQL sessions, categories, media and product publication",
  { skip: !databaseUrl },
  async () => {
    assert.match(
      new URL(databaseUrl).pathname,
      /_test$/,
      "Use a dedicated database ending in _test",
    );
    const db = new Client({ connectionString: databaseUrl });
    await db.connect();
    let server;
    const mediaDir = await mkdtemp(join(tmpdir(), "flowers-test-media-"));
    try {
      const listener = createServer().listen(0, "127.0.0.1");
      await once(listener, "listening");
      const address = listener.address();
      assert.ok(address && typeof address === "object");
      const { port } = address;
      await new Promise((resolve) => listener.close(resolve));

      const env = {
        ...process.env,
        DATABASE_URL: databaseUrl,
        MEDIA_DIR: mediaDir,
        PORT: String(port),
        SITE_ORIGIN: origin,
        HOST: "127.0.0.1",
        NODE_ENV: "test",
        TRUST_PROXY_HOPS: "0",
      };
      const cli = (args, input) =>
        execFileSync(process.execPath, ["dist/server/src/cli.js", ...args], {
          env,
          input,
        });
      cli(["migrate"]);
      await db.query(
        "TRUNCATE staff_sessions, staff_accounts, staff_login_attempts, catalog_products, catalog_categories, catalog_promotions, catalog_pets",
      );
      const firstPassword = randomBytes(24).toString("base64url");
      const secondPassword = randomBytes(24).toString("base64url");
      const wrongPassword = randomBytes(24).toString("base64url");
      cli(["create-admin", "test-admin"], firstPassword + "\n");
      cli(["create-admin", "second-admin"], secondPassword + "\n");
      const duplicate = spawnSync(
        process.execPath,
        ["dist/server/src/cli.js", "create-admin", "TEST-ADMIN"],
        {
          env,
          input: secondPassword + "\n",
          encoding: "utf8",
        },
      );
      assert.equal(duplicate.status, 1);
      assert.match(duplicate.stderr, /логин уже занят/);
      const accounts = await db.query(
        "SELECT role, password_hash FROM staff_accounts ORDER BY login",
      );
      assert.equal(accounts.rows.length, 2);
      for (const account of accounts.rows) {
        assert.equal(account.role, "ADMIN");
        assert.match(account.password_hash, /^[a-f0-9]{32}:[a-f0-9]{128}$/);
        assert.ok(!account.password_hash.includes(firstPassword));
        assert.ok(!account.password_hash.includes(secondPassword));
      }
      await db.query(
        "UPDATE staff_accounts SET role = 'USER' WHERE login = 'second-admin'",
      );

      const request = (path, options) =>
        fetch(`http://127.0.0.1:${port}/api/auth/${path}`, options);
      const launch = async () => {
        server = spawn(process.execPath, ["dist/server/src/main.js"], {
          env,
          stdio: "ignore",
        });
        for (let index = 0; index < 60; index += 1) {
          try {
            await request("me");
            return;
          } catch {
            await delay(50);
          }
        }
        assert.fail("API did not start");
      };
      const stop = async () => {
        const current = server;
        server = undefined;
        if (current && current.exitCode === null) {
          const exit = once(current, "exit");
          current.kill();
          await exit;
        }
      };
      const login = (name, password, headers = trusted) =>
        request("login", {
          method: "POST",
          headers: { ...headers, "Content-Type": "application/json" },
          body: JSON.stringify({ login: name, password }),
        });

      await launch();
      assert.equal(
        (await request("register", { method: "POST", headers: trusted }))
          .status,
        404,
      );
      assert.equal((await request("me")).status, 401);
      assert.equal((await login("test-admin", firstPassword, {})).status, 403);
      assert.equal(
        (
          await login("test-admin", firstPassword, {
            ...trusted,
            Origin: "https://other.invalid",
          })
        ).status,
        403,
      );
      assert.equal((await login("test-admin", wrongPassword)).status, 401);
      assert.equal((await login("second-admin", secondPassword)).status, 403);

      const loggedIn = await login("test-admin", firstPassword);
      assert.equal(loggedIn.status, 200);
      assert.deepEqual(Object.keys(await loggedIn.json()).sort(), [
        "id",
        "login",
        "role",
      ]);
      const setCookie = loggedIn.headers.get("set-cookie");
      assert.match(setCookie, /HttpOnly/i);
      assert.match(setCookie, /SameSite=Lax/i);
      const Cookie = setCookie.split(";", 1)[0];
      const headers = { ...trusted, Cookie };
      assert.equal((await request("me", { headers })).status, 200);

      const categoryRequest = (
        path,
        method = "GET",
        body,
        authorization = headers,
      ) =>
        fetch(`http://127.0.0.1:${port}/api/${path}`, {
          method,
          headers: body
            ? { ...authorization, "Content-Type": "application/json" }
            : authorization,
          body: body && JSON.stringify(body),
        });
      assert.equal(
        (await categoryRequest("admin/categories", "GET", undefined, trusted))
          .status,
        401,
      );
      assert.equal(
        (
          await categoryRequest("admin/categories", "POST", {
            name: " ",
            kind: "flower",
          })
        ).status,
        400,
      );
      const categoryResponse = await categoryRequest(
        "admin/categories",
        "POST",
        { name: "Тестовая категория", kind: "flower" },
      );
      assert.equal(categoryResponse.status, 201);
      const category = await categoryResponse.json();
      assert.equal(
        (
          await categoryRequest("admin/categories", "POST", {
            name: category.name,
            kind: "flower",
          })
        ).status,
        409,
      );
      const categoryPath = `admin/categories/${category.id}`;
      const updated = await categoryRequest(categoryPath, "PATCH", {
        name: "Новое название",
        kind: "bouquet",
      });
      assert.equal(updated.status, 200);
      assert.deepEqual(await updated.json(), {
        id: category.id,
        name: "Новое название",
        kind: "bouquet",
      });
      const publiclyVisible = await categoryRequest(
        "categories",
        "GET",
        undefined,
        {},
      );
      assert.equal(publiclyVisible.status, 200);
      assert.ok(
        (await publiclyVisible.json()).some((item) => item.id === category.id),
      );
      const upload = (bytes) => {
        const form = new FormData();
        form.append(
          "file",
          new Blob([bytes], { type: "image/png" }),
          "sample.png",
        );
        return fetch(`http://127.0.0.1:${port}/api/admin/media`, {
          method: "POST",
          headers,
          body: form,
        });
      };
      assert.equal((await upload("wrong format")).status, 400);
      const jpeg = await sharp({
        create: { width: 10, height: 10, channels: 3, background: "#ff00aa" },
      })
        .png()
        .toBuffer();
      const uploaded = await upload(jpeg);
      assert.equal(uploaded.status, 201);
      const { url } = await uploaded.json();
      const mediaPath = url.slice("/api/".length);
      assert.equal(
        (await categoryRequest(mediaPath, "GET", undefined, {})).status,
        404,
      );
      assert.equal((await categoryRequest(mediaPath)).status, 200);
      const input = {
        kind: "bouquet",
        name: "Тестовый букет",
        description: "Проверка публикации.",
        categoryId: category.id,
        price: 2500.25,
        status: "available",
        tags: ["Весна"],
        colors: ["Розовый"],
        composition: ["Роза · 5 шт."],
        images: [{ url, alt: "Цветы" }],
      };
      assert.equal(
        (
          await categoryRequest("admin/products", "POST", {
            ...input,
            price: -1,
          })
        ).status,
        400,
      );
      assert.equal(
        (
          await categoryRequest("admin/products", "POST", {
            ...input,
            categoryId: "missing",
          })
        ).status,
        409,
      );
      const created = await categoryRequest("admin/products", "POST", input);
      assert.equal(created.status, 201);
      const product = await created.json();
      assert.equal(product.price, 2500.25);
      assert.equal(product.unit, "bouquet");
      assert.equal((await categoryRequest(categoryPath, "DELETE")).status, 409);
      assert.equal(
        (await categoryRequest(mediaPath, "GET", undefined, {})).status,
        200,
      );
      const matches = await categoryRequest(
        "products?kind=bouquet&season=Весна&priceMax=2600",
        "GET",
        undefined,
        {},
      );
      assert.ok((await matches.json()).some((item) => item.id === product.id));
      const productPath = `admin/products/${product.id}`;
      const hidden = await categoryRequest(productPath, "PATCH", {
        ...input,
        status: "hidden",
      });
      assert.equal(hidden.status, 200);
      assert.equal((await hidden.json()).id, product.id);
      assert.equal(
        (await categoryRequest(`products/${product.id}`, "GET", undefined, {}))
          .status,
        404,
      );
      assert.equal(
        (await categoryRequest(mediaPath, "GET", undefined, {})).status,
        404,
      );
      assert.equal((await categoryRequest(productPath, "DELETE")).status, 204);
      assert.equal((await categoryRequest(categoryPath, "DELETE")).status, 204);
      assert.equal((await categoryRequest(categoryPath)).status, 404);

      const promoInput = {
        title: "Тестовая акция",
        description: "Условия",
        productIds: [],
        image: { url, alt: "Цветы" },
        isPublished: true,
      };
      const promotionResponse = await categoryRequest(
        "admin/promotions",
        "POST",
        promoInput,
      );
      assert.equal(promotionResponse.status, 201);
      const promotion = await promotionResponse.json();
      const mediaFile = join(mediaDir, url.split("/").at(-1));
      const aged = new Date(Date.now() - 8 * 86400_000);
      await utimes(mediaFile, aged, aged);
      cli(["media-gc", "--apply"]);
      await access(mediaFile);
      const scheduledResponse = await categoryRequest(
        "admin/promotions",
        "POST",
        {
          ...promoInput,
          title: "Запланированная",
          startsAt: new Date(Date.now() + 60_000).toISOString(),
        },
      );
      assert.equal(scheduledResponse.status, 201);
      const listPromotions = async () =>
        (await categoryRequest("promotions", "GET", undefined, {})).json();
      assert.deepEqual(
        (await listPromotions()).map((row) => row.title),
        ["Тестовая акция"],
      );
      assert.equal(
        (
          await categoryRequest("admin/promotions", "POST", {
            ...promoInput,
            endsAt: new Date(Date.now() - 60_000).toISOString(),
          })
        ).status,
        400,
      );
      await db.query(
        "UPDATE catalog_promotions SET ends_at = now() WHERE id = $1",
        [promotion.id],
      );
      assert.deepEqual(await listPromotions(), []);
      assert.equal(
        (await categoryRequest(`admin/promotions/${promotion.id}`)).status,
        200,
      );
      assert.equal(
        (await categoryRequest(`admin/promotions/${promotion.id}`, "DELETE"))
          .status,
        204,
      );

      const petInput = {
        name: "Тестовый котик",
        description: "Описание",
        ageDescription: "около 2 лет",
        adoptionStatus: "resident",
        isPublished: true,
        images: [{ url, alt: "Фото для проверки" }],
      };
      assert.equal(
        (
          await categoryRequest("admin/pets", "POST", {
            ...petInput,
            images: [],
          })
        ).status,
        400,
      );
      const petResponse = await categoryRequest("admin/pets", "POST", petInput);
      assert.equal(petResponse.status, 201);
      const pet = await petResponse.json();
      assert.equal(
        (await categoryRequest(`pets/${pet.id}`, "GET", undefined, {})).status,
        200,
      );
      assert.equal(
        (await categoryRequest(mediaPath, "GET", undefined, {})).status,
        200,
      );
      assert.equal((await categoryRequest("admin/overview")).status, 200);
      const updatePet = await categoryRequest(`admin/pets/${pet.id}`, "PATCH", {
        ...petInput,
        isPublished: false,
        adoptionStatus: "adopted",
      });
      assert.equal((await updatePet.json()).adoptionStatus, "adopted");
      assert.equal(
        (await categoryRequest(`pets/${pet.id}`, "GET", undefined, {})).status,
        404,
      );
      assert.equal(
        (await categoryRequest(mediaPath, "GET", undefined, {})).status,
        404,
      );
      assert.equal(
        (await categoryRequest(`admin/pets/${pet.id}`, "DELETE")).status,
        204,
      );
      const scheduled = await scheduledResponse.json();
      await categoryRequest(`admin/promotions/${scheduled.id}`, "DELETE");
      cli(["media-gc"]);
      await access(mediaFile);
      cli(["media-gc", "--apply"]);
      await assert.rejects(access(mediaFile), { code: "ENOENT" });
      await stop();
      await launch();
      assert.equal(
        (await request("me", { headers })).status,
        200,
        "Session survives a restart",
      );
      assert.equal(
        (await request("logout", { method: "POST", headers: { Cookie } }))
          .status,
        403,
      );
      assert.equal(
        (await request("logout", { method: "POST", headers })).status,
        204,
      );
      assert.equal((await request("me", { headers })).status, 401);

      const secondSession = await login("test-admin", firstPassword);
      assert.equal(secondSession.status, 200);
      const secondCookie = secondSession.headers
        .get("set-cookie")
        .split(";", 1)[0];
      await db.query(
        "UPDATE staff_sessions SET expires_at = now() - interval '1 minute'",
      );
      assert.equal(
        (await request("me", { headers: { Cookie: secondCookie } })).status,
        401,
      );
      await db.query(
        "UPDATE staff_accounts SET role = 'ADMIN' WHERE login = 'second-admin'",
      );
      assert.equal((await login("second-admin", secondPassword)).status, 200);

      for (let index = 0; index < 3; index += 1) {
        assert.equal((await login("test-admin", wrongPassword)).status, 401);
      }
      assert.equal((await login("test-admin", firstPassword)).status, 429);
      await stop();
    } finally {
      if (server?.exitCode === null) {
        const exit = once(server, "exit");
        server.kill();
        await exit;
      }
      await db.end();
      await rm(mediaDir, { recursive: true, force: true });
    }
  },
);

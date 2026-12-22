import { randomUUID } from "node:crypto";
import { readAdminCredentials } from "./adminCredentials";
import { createDataSource } from "./database";
import { collectUnusedMedia } from "./mediaStorage";
import { hashPassword } from "./password";

async function main() {
  const [command, option, ...extra] = process.argv.slice(2);
  if (
    command !== "migrate" &&
    command !== "create-admin" &&
    command !== "media-gc"
  ) {
    throw new Error("Unknown command.");
  }
  if (extra.length || (command === "migrate" && option !== undefined)) {
    throw new Error("Команда получила лишние аргументы.");
  }

  const database = await createDataSource().initialize();
  try {
    if (command === "migrate") {
      await database.runMigrations();
      console.log("Миграции выполнены.");
      return;
    }

    if (command === "media-gc") {
      const apply = option === "--apply";
      if (option !== undefined && !apply)
        throw new Error("Допустимый параметр: --apply.");
      const files = await collectUnusedMedia(database, apply);
      console.log(
        apply ? "Удалено файлов:" : "Файлов без ссылок старше семи дней:",
        files.length,
      );
      return;
    }

    const { login, password } = await readAdminCredentials(option);
    const created = await database.query<{ id: string }[]>(
      "INSERT INTO staff_accounts (id, login, password_hash, role) VALUES ($1, $2, $3, 'ADMIN') ON CONFLICT (login) DO NOTHING RETURNING id",
      [randomUUID(), login, await hashPassword(password)],
    );
    if (!created.length) throw new Error("Этот логин уже занят.");
    console.log("Учётная запись администратора создана.");
  } finally {
    await database.destroy();
  }
}

void main().catch((error: unknown) => {
  // Driver messages may include deployment details. Only display authored CLI errors.
  console.error(
    error instanceof Error && error.constructor === Error
      ? error.message
      : "Операция завершилась ошибкой.",
  );
  process.exitCode = 1;
});

import { readdir, stat, unlink } from "node:fs/promises";
import { join, resolve } from "node:path";
import type { DataSource } from "typeorm";

export const mediaLock = 7634195;
export const mediaFilenamePattern =
  /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}\.webp$/;
const retention = 7 * 24 * 60 * 60 * 1000;

export function mediaDirectory() {
  return resolve(process.env.MEDIA_DIR ?? "media");
}

export async function collectUnusedMedia(database: DataSource, apply: boolean) {
  const directory = mediaDirectory();
  const candidates = await readdir(directory, { withFileTypes: true }).catch(
    (failure: unknown) => {
      if (
        failure instanceof Error &&
        "code" in failure &&
        failure.code === "ENOENT"
      )
        return [];
      throw failure;
    },
  );

  return database.transaction(async (manager) => {
    await manager.query("SELECT pg_advisory_xact_lock($1)", [mediaLock]);
    const links = await manager.query<{ url: string }[]>(`
      SELECT image->>'url' AS url FROM catalog_products, jsonb_array_elements(body->'images') AS image
      UNION SELECT body->'image'->>'url' FROM catalog_promotions WHERE body ? 'image'
      UNION SELECT image->>'url' FROM catalog_pets, jsonb_array_elements(body->'images') AS image
    `);
    const used = new Set(links.map(({ url }) => url));
    const deadline = Date.now() - retention;
    const unused: string[] = [];
    for (const candidate of candidates) {
      if (
        !candidate.isFile() ||
        !mediaFilenamePattern.test(candidate.name) ||
        used.has(`/api/media/${candidate.name}`)
      )
        continue;
      const path = join(directory, candidate.name);
      const info = await stat(path).catch((failure: unknown) => {
        if (
          failure instanceof Error &&
          "code" in failure &&
          failure.code === "ENOENT"
        )
          return undefined;
        throw failure;
      });
      if (!info || info.mtimeMs > deadline) continue;
      if (apply) await unlink(path);
      unused.push(candidate.name);
    }
    return unused;
  });
}

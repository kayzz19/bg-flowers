import { randomBytes, scrypt, timingSafeEqual } from "node:crypto";

const loginPattern = /^[a-z0-9][a-z0-9._-]{2,79}$/;

export function normalizeLogin(login: string) {
  return login.trim().toLowerCase();
}

export function validLogin(login: string) {
  return loginPattern.test(login);
}

function derive(password: string, salt: Buffer) {
  return new Promise<Buffer>((resolve, reject) => {
    scrypt(
      password,
      salt,
      64,
      { N: 32768, r: 8, p: 3, maxmem: 64 * 1024 * 1024 },
      (error, key) => (error ? reject(error) : resolve(key)),
    );
  });
}

export async function hashPassword(password: string) {
  const salt = randomBytes(16);
  const key = await derive(password, salt);
  return `${salt.toString("hex")}:${key.toString("hex")}`;
}

export async function verifyPassword(password: string, hash?: string) {
  const [salt = "", digest = ""] = hash?.split(":") ?? [];
  const expected = Buffer.from(digest, "hex");
  const actual = await derive(
    password,
    salt ? Buffer.from(salt, "hex") : Buffer.alloc(16),
  );
  return expected.length === actual.length && timingSafeEqual(expected, actual);
}

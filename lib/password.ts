import { randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";

const scryptAsync = promisify(scrypt);
const KEY_LENGTH = 64;

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16).toString("hex");
  const derived = (await scryptAsync(password, salt, KEY_LENGTH)) as Buffer;
  return `${salt}:${derived.toString("hex")}`;
}

export async function verificarPassword(
  password: string,
  hash: string,
): Promise<boolean> {
  const partes = hash.split(":");
  if (partes.length !== 2) return false;
  const [salt, keyHex] = partes;
  if (!salt || !keyHex) return false;
  if (keyHex.length !== KEY_LENGTH * 2 || !/^[0-9a-f]+$/i.test(keyHex)) {
    return false;
  }

  const keyBuf = Buffer.from(keyHex, "hex");
  const derived = (await scryptAsync(password, salt, KEY_LENGTH)) as Buffer;
  if (derived.length !== keyBuf.length) return false;

  return timingSafeEqual(derived, keyBuf);
}

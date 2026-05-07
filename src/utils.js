import crypto from "crypto";

export function sha256(value) {
  return crypto.createHash("sha256").update(String(value)).digest("hex");
}

export function normalizeText(value) {
  return String(value || "")
    .trim()
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, "");
}

export function maskedUsername(username) {
  const value = String(username || "");
  if (value.length <= 2) return "*".repeat(value.length);
  return `${value.slice(0, 1)}***${value.slice(-1)}`;
}

export function nowIso() {
  return new Date().toISOString();
}

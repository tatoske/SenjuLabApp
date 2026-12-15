import fs from "node:fs/promises";
import path from "node:path";
import { pipeline } from "node:stream/promises";
import { createWriteStream } from "node:fs";
import type { MultipartFile } from "@fastify/multipart";

export function getUploadRoot(): string {
  return process.env.UPLOAD_DIR || path.resolve(process.cwd(), "uploads");
}

export async function ensureUploadDirs() {
  const root = getUploadRoot();
  await fs.mkdir(path.join(root, "products"), { recursive: true });
  await fs.mkdir(path.join(root, "models"), { recursive: true });
}

export async function saveUploadedFile(
  file: MultipartFile,
  folder: "products" | "models",
  allowedExts: string[],
): Promise<{ url: string; originalName: string }> {
  await ensureUploadDirs();
  const ext = path.extname(file.filename || "").toLowerCase();
  if (!allowedExts.includes(ext)) {
    throw new Error(
      `Extensión no permitida (${ext || "desconocida"}). Permitidas: ${allowedExts.join(", ")}`,
    );
  }
  const safeBase = path
    .basename(file.filename || "archivo", ext)
    .replace(/[^a-zA-Z0-9_-]/g, "_")
    .slice(0, 40);
  const finalName = `${Date.now()}-${safeBase || "file"}${ext}`;
  const targetPath = path.join(getUploadRoot(), folder, finalName);

  await pipeline(file.file, createWriteStream(targetPath));

  return {
    url: `/uploads/${folder}/${finalName}`,
    originalName: file.filename || finalName,
  };
}

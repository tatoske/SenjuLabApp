import { createWriteStream } from "node:fs";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { pipeline } from "node:stream/promises";
import type { MultipartFile } from "@fastify/multipart";
import { put } from "@vercel/blob";

export function getUploadRoot(): string {
  if (process.env.UPLOAD_DIR) return process.env.UPLOAD_DIR;
  if (process.env.VERCEL) return path.join(os.tmpdir(), "senjulab-uploads");
  return path.resolve(process.cwd(), "uploads");
}

export async function ensureUploadDirs() {
  if (process.env.VERCEL || process.env.BLOB_READ_WRITE_TOKEN) return;
  const root = getUploadRoot();
  await fs.mkdir(path.join(root, "products"), { recursive: true });
  await fs.mkdir(path.join(root, "models"), { recursive: true });
}

export async function saveUploadedFile(
  file: MultipartFile,
  folder: "products" | "models",
  allowedExts: string[],
): Promise<{ url: string; originalName: string }> {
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

  // En Vercel usa Vercel Blob (BLOB_READ_WRITE_TOKEN) para persistencia en nube
  if (process.env.BLOB_READ_WRITE_TOKEN) {
    const buffer = await file.toBuffer();
    const blob = await put(`${folder}/${finalName}`, buffer, {
      access: "public",
      contentType: file.mimetype || undefined,
    });
    return {
      url: blob.url,
      originalName: file.filename || finalName,
    };
  }

  if (process.env.VERCEL) {
    throw new Error(
      "Falta configurar BLOB_READ_WRITE_TOKEN (Vercel Blob) en las variables de entorno de Vercel para subir archivos.",
    );
  }

  await ensureUploadDirs();
  const targetPath = path.join(getUploadRoot(), folder, finalName);
  await pipeline(file.file, createWriteStream(targetPath));

  return {
    url: `/uploads/${folder}/${finalName}`,
    originalName: file.filename || finalName,
  };
}

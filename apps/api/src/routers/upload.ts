import { Hono } from "hono";
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";

const UPLOAD_DIR = path.resolve("data/uploads");

const MIME_PERMITIDOS = new Set([
  "application/pdf",
  "image/jpeg",
  "image/png",
]);

const EXT_POR_MIME: Record<string, string> = {
  "application/pdf": ".pdf",
  "image/jpeg": ".jpg",
  "image/png": ".png",
};

const TAMANHO_MAX = 5 * 1024 * 1024; // 5 MB

export function criarRotasUpload() {
  const app = new Hono();

  fs.mkdirSync(UPLOAD_DIR, { recursive: true });

  // POST /upload/aso — recebe multipart/form-data com campo "file"
  app.post("/upload/aso", async (c) => {
    try {
      const form = await c.req.formData();
      const file = form.get("file");
      if (!(file instanceof File)) {
        return c.json({ error: "Arquivo não enviado (campo 'file')." }, 400);
      }
      if (!MIME_PERMITIDOS.has(file.type)) {
        return c.json(
          { error: "Tipo de arquivo não permitido. Use PDF, JPEG ou PNG." },
          400
        );
      }
      if (file.size > TAMANHO_MAX) {
        return c.json({ error: "Arquivo maior que 5 MB." }, 400);
      }

      const ext = EXT_POR_MIME[file.type] ?? "";
      const nome = crypto.randomUUID() + ext;
      const destino = path.join(UPLOAD_DIR, nome);

      const buf = Buffer.from(await file.arrayBuffer());
      fs.writeFileSync(destino, buf);

      return c.json({ url: `/uploads/${nome}` });
    } catch (err) {
      console.error("Erro no upload:", err);
      return c.json({ error: "Falha ao processar o upload." }, 500);
    }
  });

  // GET /uploads/:filename — serve o arquivo (protege contra path traversal)
  app.get("/uploads/:filename", (c) => {
    const filename = c.req.param("filename");
    // impede traversal (ex.: ../)
    if (filename.includes("/") || filename.includes("\\") || filename.includes("..")) {
      return c.text("Not found", 404);
    }
    const caminho = path.join(UPLOAD_DIR, filename);
    if (!fs.existsSync(caminho)) {
      return c.text("Not found", 404);
    }
    const ext = path.extname(filename).toLowerCase();
    const mime =
      ext === ".pdf"
        ? "application/pdf"
        : ext === ".jpg" || ext === ".jpeg"
        ? "image/jpeg"
        : ext === ".png"
        ? "image/png"
        : "application/octet-stream";

    const data = fs.readFileSync(caminho);
    return c.body(data, 200, {
      "Content-Type": mime,
      "Cache-Control": "private, max-age=3600",
    });
  });

  return app;
}
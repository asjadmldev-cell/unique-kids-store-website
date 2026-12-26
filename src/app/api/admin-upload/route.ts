import { getAdmin } from "@/server/auth";
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { randomUUID } from "node:crypto";
import sharp from "sharp";
export async function POST(request: Request) {
  if (
    request.headers.get("origin") !==
    new URL(process.env.APP_URL ?? request.url).origin
  )
    return Response.json({ error: "Invalid request origin." }, { status: 403 });
  const user = await getAdmin(request.headers);
  if (!user)
    return Response.json({ error: "Sign in to upload." }, { status: 401 });
  if (
    !user.permissions.some((p) =>
      ["products.write", "content.write"].includes(p),
    )
  )
    return Response.json(
      { error: "Upload permission required." },
      { status: 403 },
    );
  if (Number(request.headers.get("content-length") ?? 0) > 5500000)
    return Response.json(
      { error: "Choose an image under 5 MB." },
      { status: 413 },
    );
  try {
    const data = await request.formData();
    const file = data.get("file");
    if (
      !(file instanceof File) ||
      file.size > 5 * 1024 * 1024 ||
      file.size === 0
    )
      return Response.json(
        { error: "Choose an image under 5 MB." },
        { status: 400 },
      );
    const bytes = Buffer.from(await file.arrayBuffer());
    const metadata = await sharp(bytes, {
      limitInputPixels: 25000000,
    }).metadata();
    const formats: Record<string, string> = {
      jpeg: "jpg",
      png: "png",
      webp: "webp",
    };
    const ext = formats[metadata.format ?? ""];
    if (!ext || !metadata.width || !metadata.height)
      return Response.json(
        { error: "Use a valid JPEG, PNG or WebP image." },
        { status: 400 },
      );
    const directory = join(process.cwd(), ".local", "uploads");
    await mkdir(directory, { recursive: true });
    const name = `${randomUUID()}.${ext}`;
    await writeFile(join(directory, name), bytes, { flag: "wx" });
    return Response.json({ url: `/uploads/${name}` });
  } catch {
    return Response.json(
      { error: "Image could not be uploaded. Check the file and try again." },
      { status: 400 },
    );
  }
}

import { createHash } from "node:crypto";
import sharp from "sharp";

export async function prepareAvatar(file: File) {
  if (file.size > 5 * 1024 * 1024) return null;

  try {
    const image = sharp(await file.arrayBuffer(), { limitInputPixels: 40_000_000 });
    const { format } = await image.metadata();
    if (format !== "jpeg" && format !== "png" && format !== "webp") return null;
    const avatar = await image.autoOrient().resize(384, 384).webp({ quality: 82 }).toBuffer();
    const avatarVersion = createHash("sha256").update(avatar).digest("hex");
    return { avatar, avatarVersion };
  } catch {
    return null;
  }
}

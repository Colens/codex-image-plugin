import { readFileSync } from "node:fs";

export const galleryUri = "ui://cobabaai/gallery-v1.html";

export function registerGallery(server) {
  const mimeType = "text/html;profile=mcp-app";
  const text = readFileSync(new URL("./gallery.html", import.meta.url), "utf8");
  server.registerResource("gallery", galleryUri, { mimeType }, async () => ({
    contents: [{ uri: galleryUri, mimeType, text }],
  }));
}

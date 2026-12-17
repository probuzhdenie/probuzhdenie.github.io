import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

const galleryDir = path.resolve("public/gallery");

function galleryManifest() {
  const virtualId = "\0virtual:gallery";
  const read = () => {
    if (!fs.existsSync(galleryDir)) return [];
    const thumbsDir = path.join(galleryDir, "thumbs");
    const thumbNames = fs.existsSync(thumbsDir) ? fs.readdirSync(thumbsDir) : [];
    return fs
      .readdirSync(galleryDir, { withFileTypes: true })
      .filter((entry) => entry.isFile() && /\.(avif|jpe?g|png|webp)$/i.test(entry.name))
      .map((entry) => {
        const stem = entry.name.replace(/\.[^.]+$/, "");
        const thumb = thumbNames.find((name) => name.replace(/\.[^.]+$/, "") === stem);
        return {
          full: `gallery/${entry.name}`,
          thumb: thumb ? `gallery/thumbs/${thumb}` : `gallery/${entry.name}`,
        };
      })
      .sort((a, b) => a.full.localeCompare(b.full, "en", { numeric: true }));
  };

  return {
    name: "gallery-manifest",
    resolveId(source) {
      if (source === "virtual:gallery") return virtualId;
    },
    load(id) {
      if (id !== virtualId) return null;
      return `export default ${JSON.stringify(read())}`;
    },
  };
}

function escapeHtml(text) {
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function copyPage() {
  let server;
  return {
    name: "copy-page",
    configureServer(devServer) {
      server = devServer;
    },
    async transformIndexHtml(html) {
      const file = path.resolve("src/copy.js");
      const copy = server
        ? await server.ssrLoadModule("/src/copy.js")
        : await import(pathToFileURL(file).href);
      return html
        .replaceAll("__COPY_TITLE__", escapeHtml(copy.title))
        .replaceAll("__COPY_DESCRIPTION__", escapeHtml(copy.description))
        .replaceAll("__COPY_DESCRIPTION_JSON__", JSON.stringify(copy.description))
        .replaceAll("__COPY_LEGAL_JSON__", JSON.stringify(copy.about[0]))
        .replaceAll("__COPY_PASTOR_JSON__", JSON.stringify(copy.pastorName))
        .replaceAll("__COPY_EMAIL_JSON__", JSON.stringify(copy.email))
        .replace(
          '<main class="static-page"></main>',
          `<main class="static-page">\n${copy.staticPageBody()}\n    </main>`,
        );
    },
  };
}

export default defineConfig({
  plugins: [react(), galleryManifest(), copyPage()],
  base: "./",
  optimizeDeps: {
    include: ["pdfjs-dist/legacy/build/pdf.mjs"],
  },
  server: {
    watch: {
      ignored: ["**/public/data/**"],
    },
  },
});

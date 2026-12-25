import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { StaticRouter } from "react-router-dom";
import { LegalPage } from "../src/legal";
import { demoSalons } from "../src/catalog";
import { publicPages, type PageInfo } from "../src/seo";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import type { Plugin } from "vite";

const escape = (value: string) =>
  value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
const link = (path: string, text: string) =>
  `<a href="${escape(path)}">${escape(text)}</a>`;
function content(page: PageInfo, origin: string): string {
  const salon = demoSalons.find((s) => page.path === "/salon/" + s.id);
  if (salon)
    return `<main><h1>${escape(salon.name)}</h1><p>${escape(salon.area + ", " + salon.city)}</p><p>${escape(salon.description)}</p><p>${escape(salon.hours)}</p>
    <h2>Услуги и примерни цени</h2><ul>${salon.services.map((s) => `<li>${escape(s.name)} · ${s.duration} мин. · ${s.price} € — ${link("/book/" + salon.id + "?service=" + encodeURIComponent(s.name), "Избери")}</li>`).join("")}</ul></main>`;
  if (page.path.startsWith("/legal/")) {
    const kind = page.path.split("/")[2] as
      "privacy" | "terms" | "cookies" | "refunds";
    return renderToStaticMarkup(
      createElement(
        StaticRouter,
        { location: page.path },
        createElement(LegalPage, { kind }),
      ),
    );
  }
  return `<main${origin ? ' itemscope itemtype="https://schema.org/WebSite"' : ""}>${origin ? `<meta itemprop="name" content="BeautySpot"/><meta itemprop="url" content="${escape(origin + "/")}"/>` : ""}<h1>Открий салона, който е за теб.</h1><p>Разгледай салони, услуги и примерни цени в Пловдив и София.</p>
    <h2>Салони за твоя момент</h2><ul>${demoSalons.map((s) => `<li>${link("/salon/" + s.id, s.name)} · ${escape(s.city)} · ${escape(s.category)}</li>`).join("")}</ul></main>`;
}
export function prerender(
  origin: string,
  backend: { supabaseUrl: string; captcha: boolean },
): Plugin {
  return {
    name: "beautyspot-public-pages",
    apply: "build",
    async closeBundle() {
      const base = await readFile("dist/index.html", "utf8");
      await writeFile(
        "dist/.build-config.json",
        JSON.stringify({
          origin,
          ...backend,
          publicPaths: publicPages.map((p) => p.path),
        }),
      );
      // Private routes use a neutral application shell on static hosts.
      await writeFile(
        "dist/__app.html",
        base.replace(
          "</head>",
          '<meta name="robots" content="noindex,nofollow"/></head>',
        ),
      );
      for (const page of publicPages) {
        const canonical = origin
          ? `<link rel="canonical" href="${escape(origin + page.path)}"/>`
          : '<meta name="robots" content="noindex"/>';
        const social =
          `<meta property="og:title" content="${escape(page.title)}"/><meta property="og:description" content="${escape(page.description)}"/><meta property="og:type" content="website"/>
          <meta name="twitter:card" content="summary_large_image"/>` +
          (origin
            ? `<meta property="og:url" content="${escape(origin + page.path)}"/>` +
              (page.image
                ? `<meta property="og:image" content="${escape(origin + page.image)}"/>`
                : "")
            : "");
        const html = base
          .replace(
            /<title>.*?<\/title>/,
            `<title>${escape(page.title)}</title>`,
          )
          .replace(
            "</head>",
            `<meta name="description" content="${escape(page.description)}"/>${canonical}${social}</head>`,
          )
          .replace(
            '<div id="root"></div>',
            `<div id="root"><header>${link("/", "BeautySpot")}</header>${content(page, origin)}<footer>${link("/legal/privacy", "Поверителност")}</footer></div>`,
          );
        const file =
          page.path === "/"
            ? "dist/index.html"
            : join("dist", page.path, "index.html");
        await mkdir(dirname(file), { recursive: true });
        await writeFile(file, html);
      }
      await writeFile(
        "dist/robots.txt",
        origin
          ? `User-agent: *\nDisallow: /account\nDisallow: /reset-password\nDisallow: /profile\nDisallow: /my-bookings\nDisallow: /favorites\nDisallow: /owner/\nDisallow: /book/\nDisallow: /for-salons\nSitemap: ${origin}/sitemap.xml\n`
          : "User-agent: *\nDisallow: /\n",
      );
      if (origin)
        await writeFile(
          "dist/sitemap.xml",
          `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${publicPages.map((p) => `<url><loc>${escape(origin + p.path)}</loc></url>`).join("")}</urlset>`,
        );
    },
  };
}

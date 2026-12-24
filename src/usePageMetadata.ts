import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import { pageInfo } from "./seo";

export function usePageMetadata() {
  const { pathname } = useLocation();
  useEffect(() => {
    const page = pageInfo(pathname);
    const origin = import.meta.env.VITE_SITE_URL as string;
    document.title = page.title;
    function meta(name: string, value: string, property = false) {
      const attr = property ? "property" : "name";
      let tag = document.head.querySelector<HTMLMetaElement>(
        `meta[${attr}="${name}"]`,
      );
      if (!tag) {
        tag = document.createElement("meta");
        tag.setAttribute(attr, name);
        document.head.append(tag);
      }
      tag.content = value;
    }
    meta("description", page.description);
    meta("robots", page.public && origin ? "index,follow" : "noindex,nofollow");
    meta("og:title", page.title, true);
    meta("og:description", page.description, true);
    meta("twitter:card", "summary_large_image");
    meta("twitter:title", page.title);
    meta("twitter:description", page.description);
    const old = document.head.querySelector<HTMLLinkElement>(
      'link[rel="canonical"]',
    );
    if (origin && page.public) {
      const canonical = old || document.createElement("link");
      canonical.rel = "canonical";
      canonical.href = origin + page.path;
      if (!old) document.head.append(canonical);
      meta("og:url", origin + page.path, true);
    } else old?.remove();
    const image = document.head.querySelector<HTMLMetaElement>(
      'meta[property="og:image"]',
    );
    if (origin && page.public && page.image)
      meta("og:image", origin + page.image, true);
    else image?.remove();
  }, [pathname]);
}

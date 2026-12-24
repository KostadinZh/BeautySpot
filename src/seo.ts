import { demoSalons } from "./catalog";

export type PageInfo = {
  path: string;
  title: string;
  description: string;
  image?: string;
  public: boolean;
};
export const publicPages: PageInfo[] = [
  {
    path: "/",
    title: "BeautySpot — Красотата започва с час",
    description: "Разгледай примерни салони, услуги и цени в Пловдив и София.",
    public: true,
    image: "/images/photo-1522337360788-8b13dee7a37e.jpg",
  },
  ...demoSalons.map((s) => ({
    path: "/salon/" + s.id,
    title: s.name + " — BeautySpot",
    description: s.description,
    image: s.image,
    public: true,
  })),
  {
    path: "/legal/privacy",
    title: "Поверителност — BeautySpot",
    description: "Как се използват данните в демонстрационния сайт.",
    public: true,
  },
  {
    path: "/legal/terms",
    title: "Общи условия — BeautySpot",
    description: "Условия за използване на демонстрационния каталог.",
    public: true,
  },
  {
    path: "/legal/cookies",
    title: "Локално съхранение — BeautySpot",
    description: "Информация за съхранението в браузъра.",
    public: true,
  },
  {
    path: "/legal/refunds",
    title: "Отказ и възстановяване — BeautySpot",
    description: "Информация за отказ от демонстрационни записи.",
    public: true,
  },
];
export function pageInfo(path: string): PageInfo {
  const clean = path.replace(/\/+$/, "") || "/";
  const privateTitles: Record<string, string> = {
    "/account": "Вход и регистрация",
    "/reset-password": "Възстановяване на парола",
    "/profile": "Моят профил",
    "/my-bookings": "Моите часове",
    "/favorites": "Любими салони",
    "/for-salons": "За салони",
    "/owner/dashboard": "Демо управление на салон",
  };
  const bookingSalon = clean.startsWith("/book/")
    ? demoSalons.find((s) => s.id === clean.slice(6))
    : undefined;
  const privateTitle =
    privateTitles[clean] ||
    (bookingSalon && "Демо запис · " + bookingSalon.name);
  return (
    publicPages.find((p) => p.path === clean) || {
      path: clean,
      title: privateTitle
        ? privateTitle + " — BeautySpot"
        : "Страницата не е намерена — BeautySpot",
      description: privateTitle
        ? privateTitle + " в BeautySpot."
        : "Страницата не е намерена.",
      public: false,
    }
  );
}
export function siteOrigin(value: string | undefined): string {
  if (!value) return "";
  const url = new URL(value);
  if (
    url.protocol !== "https:" ||
    url.username ||
    url.password ||
    url.pathname !== "/" ||
    url.search ||
    url.hash
  )
    throw new Error("SITE_URL must be an HTTPS origin without a path.");
  return url.origin;
}

import React, { useEffect, useMemo, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  BrowserRouter,
  Link,
  NavLink,
  Route,
  Routes,
  useLocation,
  useNavigate,
  useParams,
  useSearchParams,
} from "react-router-dom";
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  Bell,
  CalendarDays,
  CalendarPlus,
  Check,
  ChevronDown,
  Clock3,
  Cookie,
  Heart,
  LogIn,
  MapPin,
  Menu,
  Moon,
  Search,
  Scissors,
  Sparkles,
  Flower2,
  Image as ImageIcon,
  Star,
  Sun,
  Trash2,
  UserRound,
  X,
} from "lucide-react";
import { storage, supabase } from "./data";
import {
  asDate,
  availableSlots,
  calendarDays,
  sofiaInstant,
  type Booking,
} from "./booking";
import { useCustomerData } from "./useCustomerData";
import { validPassword, isAgeEligible } from "./security";
import { LegalPage, TERMS_VERSION, PRIVACY_VERSION } from "./legal";
import { usePageMetadata } from "./usePageMetadata";
import { useRemoteNavigation } from "./useRemoteNavigation";
import {
  analyticsAllowed,
  setAnalyticsConsent,
  recordEvent,
  finishPendingSignup,
} from "./analytics";
import { Turnstile } from "@marsidev/react-turnstile";
import "@fontsource/manrope/latin-400.css";
import "@fontsource/manrope/cyrillic-400.css";
import "@fontsource/manrope/latin-500.css";
import "@fontsource/manrope/cyrillic-500.css";
import "@fontsource/manrope/latin-600.css";
import "@fontsource/manrope/cyrillic-600.css";
import "@fontsource/manrope/latin-700.css";
import "@fontsource/manrope/cyrillic-700.css";
import "@fontsource/playfair-display/400.css";
import "@fontsource/playfair-display/500.css";
import "@fontsource/playfair-display/500-italic.css";
import "@fontsource/playfair-display/600.css";
import "@fontsource/playfair-display/700.css";
import type { User } from "@supabase/supabase-js";
import "./style.css";
import "./design-system.css";

import { demoSalons, type Salon } from "./catalog";

const categories = [
  "Всички услуги",
  "Коса",
  "Маникюр",
  "Грижа за лице",
  "Вежди и мигли",
];
function useSalons() {
  const [salons, setSalons] = useState<Salon[]>(() => {
    const localImages = new Set(
      demoSalons.flatMap((salon) => [salon.image, ...salon.gallery]),
    );
    const localize = (image: string) => {
      const match =
        /^https:\/\/images\.unsplash\.com\/(photo-[a-zA-Z0-9-]+)\?/.exec(image);
      const path = match ? `/images/${match[1]}.jpg` : image;
      return localImages.has(path) ? path : image;
    };
    return storage.get("salons_v2", demoSalons).map((salon) => ({
      ...salon,
      image: localize(salon.image),
      gallery: salon.gallery.map(localize),
    }));
  });
  useEffect(() => storage.set("salons_v2", salons), [salons]);
  return [salons, setSalons] as const;
}
export function App() {
  usePageMetadata();
  useRemoteNavigation();
  const [salons, setSalons] = useSalons();
  const [menuOpen, setMenuOpen] = useState(false);
  const [reminders, setReminders] = useState<boolean>(() =>
    storage.get("reminders_v2", false),
  );
  const [theme, setTheme] = useState<"light" | "dark">(() =>
    storage.get("theme_v2", "light"),
  );
  const [user, setUser] = useState<User | null>(null);
  const {
    bookings,
    setBookings,
    favorites,
    setFavorites,
    syncStatus,
    retrySync,
    resolveConflict,
    conflictData,
  } = useCustomerData(user);
  const location = useLocation();
  useEffect(() => {
    storage.set("reminders_v2", reminders);
  }, [reminders]);
  useEffect(() => {
    if (
      !reminders ||
      !("Notification" in window) ||
      Notification.permission !== "granted"
    )
      return;
    const check = () => {
      const seen = storage.get<string[]>("reminder_seen_v2", []);
      const now = Date.now();
      for (const booking of bookings) {
        const at = sofiaInstant(booking.date, booking.time).getTime();
        if (
          at > now &&
          at - now <= 15 * 60 * 1000 &&
          !seen.includes(booking.id)
        ) {
          new Notification("BeautySpot · напомняне", {
            body:
              booking.salon + " · " + booking.service + " в " + booking.time,
          });
          seen.push(booking.id);
          storage.set("reminder_seen_v2", seen);
        }
      }
    };
    check();
    const timer = window.setInterval(check, 60000);
    return () => window.clearInterval(timer);
  }, [reminders, bookings]);
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    storage.set("theme_v2", theme);
  }, [theme]);
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
    document.getElementById("root")?.scrollTo?.({ top: 0, behavior: "instant" });
    setMenuOpen(false);
  }, [location.pathname, location.search]);
  useEffect(() => {
    if (!supabase) return;
    let alive = true;
    supabase.auth
      .getSession()
      .then(({ data }) => {
        if (alive) setUser(data.session?.user ?? null);
      })
      .catch(() => {
        if (alive) setUser(null);
      });
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      setUser(session?.user ?? null);
      if (session?.user)
        window.setTimeout(() => finishPendingSignup(session.user.id), 0);
      if (event === "PASSWORD_RECOVERY") {
        try {
          sessionStorage.setItem("beautyspot:recovery", "1");
        } catch {
          /* Optional marker. */
        }
        window.location.replace("/reset-password");
      }
    });
    return () => {
      alive = false;
      subscription.unsubscribe();
    };
  }, []);
  if (user && syncStatus === "loading") {
    return (
      <main id="main-content" tabIndex={-1} className="not-found" role="status">
        <p>Зареждам данните на профила…</p>
      </main>
    );
  }
  return (
    <>
      <a className="skip-link" href="#main-content">
        Към основното съдържание
      </a>
      <Header
        count={bookings.length}
        menuOpen={menuOpen}
        setMenuOpen={setMenuOpen}
        theme={theme}
        toggleTheme={() => setTheme(theme === "light" ? "dark" : "light")}
        user={user}
      />
      {location.pathname !== "/" && (
        <aside className="demo-note" aria-label="Информация за демо режима">
          <Sparkles size={14} /> Каталогът и цените са примерни · записите без
          акаунт се пазят в този браузър
        </aside>
      )}
      {syncStatus === "conflict" && (
        <div className="demo-note" role="alert">
          Данните са променени на друго устройство.{" "}
          <Link to="/profile">Прегледай синхронизацията</Link>
        </div>
      )}
      <Routes>
        <Route
          path="/"
          element={
            <Discover
              salons={salons}
              favorites={favorites}
              setFavorites={setFavorites}
            />
          }
        />
        <Route path="/salon/:id" element={<SalonPage salons={salons} />} />
        <Route
          path="/book/:id"
          element={
            <BookingPage
              salons={salons}
              bookings={bookings}
              setBookings={setBookings}
              user={user}
            />
          }
        />
        <Route
          path="/my-bookings"
          element={
            <BookingsPage
              key={user?.id || "guest"}
              userId={user?.id}
              bookings={bookings}
              setBookings={setBookings}
            />
          }
        />
        <Route
          path="/favorites"
          element={
            <FavoritesPage
              salons={salons}
              favorites={favorites}
              setFavorites={setFavorites}
            />
          }
        />
        <Route path="/legal/privacy" element={<LegalPage kind="privacy" />} />
        <Route path="/legal/terms" element={<LegalPage kind="terms" />} />
        <Route path="/legal/cookies" element={<LegalPage kind="cookies" />} />
        <Route path="/legal/refunds" element={<LegalPage kind="refunds" />} />
        <Route
          path="/for-salons"
          element={<OwnerPage salons={salons} setSalons={setSalons} />}
        />
        <Route
          path="/owner/dashboard"
          element={
            <OwnerDashboard
              salons={salons}
              setSalons={setSalons}
              bookings={bookings}
              setBookings={setBookings}
              user={user}
            />
          }
        />
        <Route path="/account" element={<AccountPage user={user} />} />
        <Route path="/reset-password" element={<ResetPasswordPage />} />
        <Route
          path="/profile"
          element={
            <ProfilePage
              user={user}
              bookings={bookings}
              reminders={reminders}
              setReminders={setReminders}
              syncStatus={syncStatus}
              retrySync={retrySync}
              resolveConflict={resolveConflict}
              conflictData={conflictData}
            />
          }
        />
        <Route path="*" element={<NotFound />} />
      </Routes>
      <Footer />
      <CookieConsent />
    </>
  );
}
function BrandMark() {
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true" fill="none">
      <path d="M16 15C9 12 9 5 16 3c7 2 7 9 0 12Z" />
      <path d="M17 16c3-7 10-7 12 0-2 7-9 7-12 0Z" />
      <path d="M16 17c7 3 7 10 0 12-7-2-7-9 0-12Z" />
      <path d="M15 16c-3 7-10 7-12 0 2-7 9-7 12 0Z" />
    </svg>
  );
}
function Header({
  count,
  menuOpen,
  setMenuOpen,
  theme,
  toggleTheme,
  user,
}: {
  count: number;
  menuOpen: boolean;
  setMenuOpen: (x: boolean) => void;
  theme: "light" | "dark";
  toggleTheme: () => void;
  user: User | null;
}) {
  const menuButton = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!menuOpen) return;
    const compact = window.matchMedia(
      "(max-width: 900px), (horizontal-viewport-segments: 2)",
    );
    const closeOnDesktop = () => {
      if (!compact.matches) setMenuOpen(false);
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMenuOpen(false);
        menuButton.current?.focus();
      }
    };
    compact.addEventListener("change", closeOnDesktop);
    window.addEventListener("keydown", closeOnEscape);
    closeOnDesktop();
    return () => {
      compact.removeEventListener("change", closeOnDesktop);
      window.removeEventListener("keydown", closeOnEscape);
    };
  }, [menuOpen, setMenuOpen]);
  return (
    <header className="site-header">
      <div className="header-inner">
        <Link to="/" className="brand">
          <span className="brand-icon">
            <BrandMark />
          </span>
          <span>
            Beauty<span className="brand-rose">Spot</span>
          </span>
        </Link>
        <nav
          id="main-navigation"
          aria-label="Основна навигация"
          className={"main-nav " + (menuOpen ? "is-open" : "")}
        >
          <NavLink to="/" end>
            Открий салон
          </NavLink>
          <NavLink to="/my-bookings">
            Моите часове{" "}
            {count > 0 && <span className="nav-count">{count}</span>}
          </NavLink>
          <NavLink to="/favorites">Любими</NavLink>
          <NavLink to="/for-salons">За салони</NavLink>
        </nav>
        <div className="header-actions">
          <NavLink
            to={user ? "/profile" : "/account"}
            className={user ? "header-account" : "header-account is-guest"}
            aria-label={user ? "Профил" : "Вход в профила"}
          >
            {user ? (
              <span className="user-pill">
                <UserRound size={15} />
                {user.email?.split("@")[0]}
              </span>
            ) : (
              <>
                <UserRound size={16} />{" "}
                <span className="profile-label">Вход</span>
              </>
            )}
          </NavLink>
          <button
            className="theme-toggle"
            aria-label={
              theme === "light" ? "Включи тъмен режим" : "Включи светъл режим"
            }
            title={theme === "light" ? "Тъмен режим" : "Светъл режим"}
            onClick={toggleTheme}
          >
            {theme === "light" ? <Moon size={18} /> : <Sun size={18} />}
          </button>
          <button
            ref={menuButton}
            className="menu-toggle"
            aria-expanded={menuOpen}
            aria-controls="main-navigation"
            aria-label={menuOpen ? "Затвори меню" : "Отвори меню"}
            onClick={() => setMenuOpen(!menuOpen)}
          >
            {menuOpen ? <X /> : <Menu />}
          </button>
        </div>
      </div>
    </header>
  );
}
function Discover({
  salons,
  favorites,
  setFavorites,
}: {
  salons: Salon[];
  favorites: string[];
  setFavorites: (x: string[]) => void;
}) {
  const [query, setQuery] = useState("");
  const [city, setCity] = useState("Всички градове");
  const [category, setCategory] = useState(categories[0]);
  const [sort, setSort] = useState<"name" | "price">("name");
  const [searchParams] = useSearchParams();
  useEffect(() => {
    const q = searchParams.get("q");
    if (q) setQuery(q);
  }, [searchParams]);
  const filtered = useMemo(
    () =>
      salons
        .filter(
          (s) =>
            (category === categories[0] || s.category === category) &&
            (city === "Всички градове" || s.city === city) &&
            `${s.name} ${s.area} ${s.city} ${s.category} ${s.services.map((v) => v.name).join(" ")}`
              .toLocaleLowerCase("bg")
              .includes(query.toLocaleLowerCase("bg")),
        )
        .sort((a, b) =>
          sort === "name"
            ? a.name.localeCompare(b.name, "bg")
            : Math.min(...a.services.map((v) => v.price)) -
              Math.min(...b.services.map((v) => v.price)),
        ),
    [salons, category, city, query, sort],
  );
  return (
    <main id="main-content" tabIndex={-1} className="discover-page">
      <section className="hero-shell">
        <div className="hero-copy">
          <span className="eyebrow hero-eyebrow">
            <span /> КАТАЛОГ ЗА КРАСОТА
          </span>
          <h1>
            Открий салона,
            <br />
            <em>който е за теб.</em>
          </h1>
          <p>
            Разгледай салони, сравни услуги и избери примерен час в Пловдив или
            София.
          </p>
          <a className="text-link" href="#directory">
            Виж каталога <ArrowDown size={16} />
          </a>
        </div>
        <div className="hero-visual">
          <img
            src="/images/photo-1516975080664-ed2fc6a32937.jpg"
            alt="Примерна снимка на грим четки"
          />
          <span className="hero-image-caption">
            <ImageIcon size={14} /> Примерна снимка
          </span>
        </div>
      </section>
      <form
        className="search-panel"
        role="search"
        aria-label="Търсене на салони"
        onSubmit={(event) => {
          event.preventDefault();
          document
            .getElementById("directory")
            ?.scrollIntoView({ behavior: "smooth" });
        }}
      >
        <div className="search-input">
          <Search size={20} />
          <div className="search-field-copy">
            <span>Салон или услуга</span>
            <input
              aria-label="Търси салон или услуга"
              placeholder="Търси салон, услуга или квартал"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
          {query && (
            <button
              type="button"
              aria-label="Изчисти търсенето"
              onClick={() => setQuery("")}
            >
              <X size={15} />
            </button>
          )}
        </div>
        <div className="field-divider" />
        <div className="city-select">
          <MapPin size={18} />
          <div className="search-field-copy">
            <span>Град</span>
            <select
              aria-label="Избери град"
              value={city}
              onChange={(e) => setCity(e.target.value)}
            >
              <option>Всички градове</option>
              <option>Пловдив</option>
              <option>София</option>
            </select>
          </div>
          <ChevronDown size={15} />
        </div>
        <button className="button button-primary search-submit" type="submit">
          Покажи резултати <ArrowRight size={16} />
        </button>
      </form>
      <section id="directory" className="directory section-wrap">
        <div className="section-head">
          <div>
            <span className="eyebrow">КАТАЛОГ</span>
            <h2>Разгледай салоните</h2>
            <p>
              Сравни услуги и примерни цени, после отвори профила на салона.
            </p>
          </div>
          <div className="result-count">
            {filtered.length} {filtered.length === 1 ? "салон" : "салона"}
          </div>
        </div>
        <div className="filter-row">
          <div className="category-list">
            {categories.map((c, i) => (
              <button
                key={c}
                aria-pressed={category === c}
                className={`filter-chip ${category === c ? "selected" : ""}`}
                onClick={() => setCategory(c)}
              >
                {i === 0 ? (
                  <Sparkles size={15} />
                ) : i === 1 ? (
                  <Scissors size={15} />
                ) : i === 2 ? (
                  <Flower2 size={15} />
                ) : (
                  <Sparkles size={15} />
                )}
                {c}
              </button>
            ))}
          </div>
          <label className="sort-select">
            <span>Подреди</span>
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value as "name" | "price")}
            >
              <option value="name">По име</option>
              <option value="price">Първо по-ниска цена</option>
            </select>
            <ChevronDown size={14} />
          </label>
        </div>
        <div className="salon-grid">
          {filtered.map((salon, i) => (
            <SalonCard
              key={salon.id}
              salon={salon}
              favorite={favorites.includes(salon.id)}
              onFavorite={() =>
                setFavorites(
                  favorites.includes(salon.id)
                    ? favorites.filter((id) => id !== salon.id)
                    : [...favorites, salon.id],
                )
              }
              index={i}
            />
          ))}
        </div>
        {!filtered.length && (
          <div className="empty-state">
            <Search size={24} />
            <h3>Няма съвпадения</h3>
            <p>Опитай с друга услуга, квартал или град.</p>
            <button
              className="button button-secondary"
              onClick={() => {
                setQuery("");
                setCity("Всички градове");
                setCategory(categories[0]);
              }}
            >
              Изчисти филтрите
            </button>
          </div>
        )}
      </section>
      <section className="steps-band">
        <div>
          <span className="eyebrow">ЛЕСНО Е</span>
          <h2>От идея до запазен час.</h2>
        </div>
        <div className="steps-grid">
          <Step number="01" title="Намери" text="Филтрирай по услуга и град." />
          <Step
            number="02"
            title="Разгледай"
            text="Виж услугите и примерните цени."
          />
          <Step
            number="03"
            title="Избери час"
            text="Изпрати демо резервация."
          />
        </div>
      </section>
    </main>
  );
}
function SalonCard({
  salon,
  favorite,
  onFavorite,
  index,
}: {
  salon: Salon;
  favorite: boolean;
  onFavorite: () => void;
  index: number;
}) {
  const from = Math.min(...salon.services.map((s) => s.price));
  return (
    <article className="salon-card">
      <Link to={`/salon/${salon.id}`} className="salon-photo">
        <img
          src={salon.image}
          alt={`${salon.name} — примерна снимка`}
          loading={index > 2 ? "lazy" : "eager"}
        />
        <span className="photo-type">{salon.category}</span>
      </Link>
      <button
        className={`favorite-button ${favorite ? "active" : ""}`}
        aria-label={favorite ? "Премахни от любими" : "Добави в любими"}
        onClick={onFavorite}
      >
        <Heart size={18} fill={favorite ? "currentColor" : "none"} />
      </button>
      <div className="salon-card-body">
        <Link className="salon-name" to={`/salon/${salon.id}`}>
          {salon.name}
        </Link>
        <div className="salon-place">
          <MapPin size={14} />
          {salon.area}, {salon.city}
        </div>
        <p className="service-peek">
          {salon.services
            .slice(0, 2)
            .map((s) => s.name)
            .join(" · ")}
        </p>
        <div className="salon-card-foot">
          <div>
            <small>ПРИМЕРНИ ЦЕНИ ОТ</small>
            <strong>{from} €</strong>
          </div>
          <Link className="card-link" to={`/salon/${salon.id}`}>
            Виж профила <ArrowRight size={15} />
          </Link>
        </div>
      </div>
    </article>
  );
}
function FavoritesPage({
  salons,
  favorites,
  setFavorites,
}: {
  salons: Salon[];
  favorites: string[];
  setFavorites: React.Dispatch<React.SetStateAction<string[]>>;
}) {
  const saved = salons.filter((salon) => favorites.includes(salon.id));
  return (
    <main id="main-content" tabIndex={-1} className="bookings-page">
      <div className="section-wrap">
        <div className="section-head">
          <div>
            <span className="eyebrow">ЛИЧНО ПРОСТРАНСТВО</span>
            <h1>Любими салони.</h1>
          </div>
          <Link to="/" className="button button-secondary">
            Разгледай салоните <ArrowRight size={16} />
          </Link>
        </div>
        {saved.length ? (
          <div className="salon-grid">
            {saved.map((salon, index) => (
              <SalonCard
                key={salon.id}
                salon={salon}
                index={index}
                favorite
                onFavorite={() =>
                  setFavorites((current) =>
                    current.filter((id) => id !== salon.id),
                  )
                }
              />
            ))}
          </div>
        ) : (
          <section className="empty-bookings">
            <div className="empty-icon">
              <Heart />
            </div>
            <h2>Още нямаш любими салони.</h2>
            <p>Запази салон с бутона със сърце в каталога.</p>
          </section>
        )}
      </div>
    </main>
  );
}
function SalonPage({ salons }: { salons: Salon[] }) {
  const { id = "" } = useParams();
  const salon = salons.find((s) => s.id === id);
  if (!salon) return <NotFound />;
  const from = Math.min(...salon.services.map((s) => s.price));
  return (
    <main id="main-content" tabIndex={-1} className="detail-page">
      <div className="detail-container">
        <Link to="/" className="back-link">
          <ArrowLeft size={16} />
          Към салоните
        </Link>
        <section className="detail-hero">
          <img src={salon.image} alt={`${salon.name}, примерна снимка`} />
          <div className="detail-title-card">
            <span className="eyebrow">{salon.category} · ДЕМО ПРОФИЛ</span>
            <h1>{salon.name}</h1>
            <p className="salon-place">
              <MapPin size={16} />
              {salon.area}, {salon.city}
            </p>
            <p className="detail-description">{salon.description}</p>
            <div className="detail-facts">
              <span>
                <Clock3 size={16} />
                {salon.hours}
              </span>
              <span>
                <span className="fact-price">€</span>Примерни цени от {from} €
              </span>
            </div>
          </div>
        </section>
        <div className="detail-columns">
          <section className="service-section">
            <div className="section-head compact">
              <div>
                <span className="eyebrow">МЕНЮ</span>
                <h2>Услуги и цени.</h2>
                <p>Цените и продължителността са примерни.</p>
              </div>
            </div>
            <div className="service-list">
              {salon.services.map((service) => (
                <article className="service-row" key={service.name}>
                  <div>
                    <h3>{service.name}</h3>
                    <span>
                      <Clock3 size={14} />
                      {service.duration} мин.
                    </span>
                  </div>
                  <div className="service-action">
                    <strong>{service.price} €</strong>
                    <Link
                      to={`/book/${salon.id}?service=${encodeURIComponent(service.name)}`}
                      className="button button-secondary small"
                    >
                      Избери
                    </Link>
                  </div>
                </article>
              ))}
            </div>
            <div className="detail-gallery">
              <h2>Пространството</h2>
              <p>Примерни изображения за оформлението на галерията.</p>
              <div>
                {salon.gallery.map((image, i) => (
                  <img
                    key={image}
                    src={image}
                    alt={`Примерна снимка ${i + 1} на интериор`}
                    loading="lazy"
                  />
                ))}
              </div>
            </div>
          </section>
          <aside className="booking-aside">
            <span className="eyebrow">ЗАПАЗВАНЕ</span>
            <h2>Избери услуга и час.</h2>
            <p>
              Това е демонстрационна резервация и ще се запази само в този
              браузър.
            </p>
            <Link
              className="button button-primary full"
              to={`/book/${salon.id}`}
            >
              Продължи към часове <ArrowRight size={16} />
            </Link>
            <div className="aside-line">
              <Clock3 size={16} />
              <span>
                Работно време<strong>{salon.hours}</strong>
              </span>
            </div>
            <div className="aside-line">
              <MapPin size={16} />
              <span>
                Адрес
                <strong>
                  {salon.area}, {salon.city}
                </strong>
              </span>
            </div>
          </aside>
        </div>
      </div>
    </main>
  );
}
function BookingPage(props: {
  salons: Salon[];
  bookings: Booking[];
  setBookings: React.Dispatch<React.SetStateAction<Booking[]>>;
  user: User | null;
}) {
  const { id } = useParams();
  return (
    <BookingPageInner key={`${id}:${props.user?.id || "guest"}`} {...props} />
  );
}
function BookingPageInner({
  salons,
  bookings,
  setBookings,
  user,
}: {
  salons: Salon[];
  bookings: Booking[];
  setBookings: React.Dispatch<React.SetStateAction<Booking[]>>;
  user: User | null;
}) {
  const { id = "" } = useParams();
  const salon = salons.find((s) => s.id === id);
  const [params] = useSearchParams();
  const today = new Date();
  const days = calendarDays(today, 7);
  const draftKey = `booking_draft_v1:${user?.id || "guest"}:${id}`;
  const [draft] = useState(() => {
    const saved = storage.get<{
      date: string;
      service: string;
      time: string;
      savedAt: number;
    } | null>(draftKey, null);
    return saved &&
      Date.now() - saved.savedAt < 7 * 86400000 &&
      days.includes(saved.date) &&
      salon?.services.some((s) => s.name === saved.service)
      ? saved
      : null;
  });
  const [date, setDate] = useState(draft?.date || asDate(today));
  const [serviceName, setServiceName] = useState(
    draft?.service ||
      salon?.services.find((service) => service.name === params.get("service"))
        ?.name ||
      salon?.services[0]?.name ||
      "",
  );
  const [time, setTime] = useState(draft?.time || "");
  const [done, setDone] = useState(false);
  const [slotError, setSlotError] = useState("");
  const submitted = useRef(false);
  useEffect(() => {
    if (!done)
      storage.set(draftKey, {
        date,
        service: serviceName,
        time,
        savedAt: Date.now(),
      });
  }, [date, serviceName, time, done, draftKey]);
  if (!salon) return <NotFound />;
  const salonData = salon;
  const service =
    salonData.services.find((s) => s.name === serviceName) ||
    salonData.services[0];
  if (!service) return <NotFound />;
  const slots = availableSlots({
    salonId: salon.id,
    hours: salon.hours,
    date,
    duration: service.duration,
    bookings,
    now: today,
  });
  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (submitted.current) return;
    if (
      !time ||
      !availableSlots({
        salonId: salonData.id,
        hours: salonData.hours,
        date,
        duration: service.duration,
        bookings,
        now: new Date(),
      }).includes(time)
    ) {
      setTime("");
      setSlotError("Часът вече не е наличен. Избери друг примерен час.");
      return;
    }
    const booking: Booking = {
      id: crypto.randomUUID(),
      salonId: salonData.id,
      salon: salonData.name,
      service: service.name,
      date,
      time,
      price: service.price,
      duration: service.duration,
      createdAt: new Date().toISOString(),
    };
    submitted.current = true;
    setBookings((old) => [booking, ...old]);
    if (user) void recordEvent(user.id, "demo_booking");
    setDone(true);
    storage.remove(draftKey);
  }
  return (
    <main id="main-content" tabIndex={-1} className="booking-page">
      <div className="booking-container">
        <Link to={`/salon/${salon.id}`} className="back-link">
          <ArrowLeft size={16} />
          Назад към профила
        </Link>
        {done ? (
          <section className="booking-success">
            <div className="success-icon">
              <Check />
            </div>
            <span className="eyebrow">ДЕМО ЗАПИСЪТ Е ГОТОВ</span>
            <h1>Изборът ти е запазен.</h1>
            <p>
              Демо резервацията се съхранява само в този браузър. Не е изпратена
              към салона.
            </p>
            <div className="success-card">
              <b>{salon.name}</b>
              <span>{service.name}</span>
              <span>
                {new Date(`${date}T12:00:00`).toLocaleDateString("bg-BG", {
                  weekday: "long",
                  day: "numeric",
                  month: "long",
                })}{" "}
                · {time} ч.
              </span>
              <strong>
                {service.price} € · {service.duration} мин.
              </strong>
            </div>
            <div className="success-actions">
              <Link className="button button-primary" to="/my-bookings">
                Виж моите демо записи
              </Link>
              <Link className="button button-secondary" to="/">
                Обратно към салоните
              </Link>
            </div>
          </section>
        ) : (
          <>
            <div className="booking-intro">
              <span className="eyebrow">СТЪПКА 1 ОТ 1 · ДЕМО РЕЗЕРВАЦИЯ</span>
              <h1>Избери своя час.</h1>
              <p>Избери услуга, дата и удобен примерен час.</p>
            </div>
            <form className="booking-layout" onSubmit={submit}>
              <section className="booking-form">
                <div className="booking-step">
                  <span className="step-bubble">1</span>
                  <div>
                    <h2>Услуга</h2>
                    <p>Избери какво искаш да запазиш.</p>
                  </div>
                </div>
                <div className="booking-services">
                  {salon.services.map((s) => (
                    <label
                      key={s.name}
                      className={`booking-service ${serviceName === s.name ? "chosen" : ""}`}
                    >
                      <input
                        type="radio"
                        name="service"
                        value={s.name}
                        checked={serviceName === s.name}
                        onChange={() => {
                          setServiceName(s.name);
                          setTime("");
                        }}
                      />
                      <span className="radio-dot" />
                      <span className="booking-service-main">
                        <b>{s.name}</b>
                        <small>{s.duration} мин. · примерна цена</small>
                      </span>
                      <strong>{s.price} €</strong>
                    </label>
                  ))}
                </div>
                <div className="booking-step date-step">
                  <span className="step-bubble">2</span>
                  <div>
                    <h2>Дата и час</h2>
                    <p>
                      Часовете по-долу са примерни, не са проверени в реален
                      календар.
                    </p>
                  </div>
                </div>
                <div className="date-strip">
                  {days.map((day) => (
                    <button
                      type="button"
                      className={`date-choice ${date === day ? "selected" : ""}`}
                      key={day}
                      aria-pressed={date === day}
                      onClick={() => {
                        setDate(day);
                        setTime("");
                        setSlotError("");
                      }}
                    >
                      <small>
                        {new Date(day + "T12:00:00Z").toLocaleDateString(
                          "bg-BG",
                          { weekday: "short", timeZone: "Europe/Sofia" },
                        )}
                      </small>
                      <b>{Number(day.slice(-2))}</b>
                      <small>
                        {new Date(day + "T12:00:00Z").toLocaleDateString(
                          "bg-BG",
                          { month: "short", timeZone: "Europe/Sofia" },
                        )}
                      </small>
                    </button>
                  ))}
                </div>
                <div className="time-grid">
                  {slots.map((slot) => (
                    <button
                      type="button"
                      key={slot}
                      aria-pressed={time === slot}
                      className={`time-choice ${time === slot ? "selected" : ""}`}
                      onClick={() => {
                        setTime(slot);
                        setSlotError("");
                      }}
                    >
                      {slot}
                    </button>
                  ))}
                  {!slots.length && (
                    <p>
                      Няма подходящи примерни часове за тази дата. Избери друга
                      дата.
                    </p>
                  )}
                </div>
                {slotError && (
                  <p className="form-message" role="alert">
                    {slotError}
                  </p>
                )}
                <button
                  disabled={!time}
                  className="button button-primary booking-submit"
                >
                  {time ? "Запази демо час" : "Избери примерен час"}{" "}
                  <ArrowRight size={16} />
                </button>
                <p className="form-disclaimer">
                  {user
                    ? "Записът е локален, дори когато си в профила."
                    : "Демо режим: записът остава на това устройство и не изпраща заявка до салона."}
                </p>
              </section>
              <aside className="booking-summary">
                <span className="eyebrow">ТВОЯТ ИЗБОР</span>
                <div className="summary-salon">
                  <img src={salon.image} alt="" />
                  <div>
                    <b>{salon.name}</b>
                    <span>
                      <MapPin size={13} />
                      {salon.area}, {salon.city}
                    </span>
                  </div>
                </div>
                <div className="summary-line">
                  <span>Услуга</span>
                  <b>{service.name}</b>
                </div>
                <div className="summary-line">
                  <span>Дата</span>
                  <b>
                    {new Date(`${date}T12:00:00`).toLocaleDateString("bg-BG", {
                      day: "numeric",
                      month: "long",
                    })}
                  </b>
                </div>
                <div className="summary-line">
                  <span>Час</span>
                  <b>{time || "Не е избран"}</b>
                </div>
                <div className="summary-total">
                  <span>Примерна цена</span>
                  <b>{service.price} €</b>
                </div>
                <div className="summary-note">
                  <Sparkles size={15} /> Демо запис, който се съхранява локално.
                </div>
              </aside>
            </form>
          </>
        )}
      </div>
    </main>
  );
}
function toIcsDate(value: Date) {
  return value
    .toISOString()
    .replace(/[-:]/g, "")
    .replace(/\.\d{3}Z$/, "Z");
}
function addCalendarEvent(booking: Booking) {
  const start = sofiaInstant(booking.date, booking.time);
  if (!Number.isFinite(start.getTime())) return;
  const end = new Date(start.getTime() + booking.duration * 60000);
  const escape = (value: string) =>
    value
      .replace(/\\/g, "\\\\")
      .replace(/,/g, "\\,")
      .replace(/;/g, "\\;")
      .replace(/\n/g, "\\n");
  const content = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//BeautySpot//Appointment//BG",
    "BEGIN:VEVENT",
    "UID:" + booking.id + "@beautyspot",
    "DTSTAMP:" + toIcsDate(new Date()),
    "DTSTART:" + toIcsDate(start),
    "DTEND:" + toIcsDate(end),
    "SUMMARY:" + escape(booking.service + " — " + booking.salon),
    "DESCRIPTION:" +
      escape("Демо запис от BeautySpot. Проверете часа със салона."),
    "END:VEVENT",
    "END:VCALENDAR",
  ].join("\r\n");
  const url = URL.createObjectURL(
    new Blob([content], { type: "text/calendar;charset=utf-8" }),
  );
  const link = document.createElement("a");
  link.href = url;
  link.download = "beautyspot-" + booking.id + ".ics";
  link.click();
  URL.revokeObjectURL(url);
}
function BookingsPage({
  bookings,
  setBookings,
  userId,
}: {
  bookings: Booking[];
  setBookings: React.Dispatch<React.SetStateAction<Booking[]>>;
  userId?: string;
}) {
  const sorted = [...bookings].sort(
    (a, b) => a.date.localeCompare(b.date) || a.time.localeCompare(b.time),
  );
  const reviewKey = "reviews_v2:" + (userId || "guest");
  const [reviews, setReviews] = useState<Record<string, number>>(() =>
    storage.get(reviewKey, userId ? {} : storage.get("reviews_v2", {})),
  );
  const [ratingFor, setRatingFor] = useState<string | null>(null);
  function rate(id: string, value: number) {
    const next = { ...reviews, [id]: value };
    setReviews(next);
    storage.set(reviewKey, next);
    setRatingFor(null);
  }
  function ended(b: Booking) {
    return sofiaInstant(b.date, b.time).getTime() < Date.now();
  }
  return (
    <main id="main-content" tabIndex={-1} className="bookings-page">
      <div className="bookings-container">
        <span className="eyebrow">ЛИЧНО ПРОСТРАНСТВО</span>
        <div className="section-head">
          <div>
            <h1>Моите часове.</h1>
            <p>Демо записите без акаунт се пазят само в този браузър.</p>
          </div>
          <Link to="/" className="button button-primary">
            Открий салон <ArrowRight size={16} />
          </Link>
        </div>
        {sorted.length ? (
          <div className="bookings-list">
            {sorted.map((b) => (
              <article className="booking-item" key={b.id}>
                <div className="booking-date">
                  <CalendarDays size={18} />
                  <b>
                    {new Date(b.date + "T12:00:00").toLocaleDateString(
                      "bg-BG",
                      { day: "2-digit", month: "short" },
                    )}
                  </b>
                </div>
                <div className="booking-info">
                  <h2>{b.salon}</h2>
                  <p>
                    {b.service} · {b.duration} мин.
                  </p>
                  <span>
                    {new Date(b.date + "T12:00:00").toLocaleDateString(
                      "bg-BG",
                      { weekday: "long", day: "numeric", month: "long" },
                    )}{" "}
                    · {b.time} ч.
                  </span>
                </div>
                <div className="booking-item-end">
                  <b>{b.price} €</b>
                  {ended(b) ? (
                    <>
                      {reviews[b.id] ? (
                        <span className="saved-rating">
                          <Star size={14} fill="currentColor" /> Оценка:{" "}
                          {reviews[b.id]}/5
                        </span>
                      ) : (
                        <button
                          className="cancel-link"
                          onClick={() =>
                            setRatingFor(ratingFor === b.id ? null : b.id)
                          }
                        >
                          Оцени посещението
                        </button>
                      )}
                    </>
                  ) : (
                    <button
                      className="cancel-link"
                      onClick={() =>
                        setBookings(bookings.filter((item) => item.id !== b.id))
                      }
                    >
                      Изтрий демо записа
                    </button>
                  )}
                  <button
                    className="calendar-link"
                    onClick={() => addCalendarEvent(b)}
                  >
                    <CalendarPlus size={14} /> Изтегли за Google Calendar (.ics)
                  </button>
                </div>
                {ratingFor === b.id && (
                  <div className="rating-picker" aria-label="Оцени посещението">
                    {[1, 2, 3, 4, 5].map((n) => (
                      <button
                        key={n}
                        aria-label={n + " от 5"}
                        onClick={() => rate(b.id, n)}
                      >
                        <Star
                          size={20}
                          fill={
                            n <= (reviews[b.id] || 0) ? "currentColor" : "none"
                          }
                        />
                      </button>
                    ))}
                  </div>
                )}
              </article>
            ))}
          </div>
        ) : (
          <section className="empty-bookings">
            <div className="empty-icon">
              <CalendarDays />
            </div>
            <h2>Още нямаш записи.</h2>
            <p>
              Разгледай салоните и избери примерен час, за да видиш как се
              показва резервация.
            </p>
            <Link className="button button-primary" to="/">
              Разгледай салоните <ArrowRight size={16} />
            </Link>
          </section>
        )}
      </div>
    </main>
  );
}
function OwnerPage({
  salons,
  setSalons,
}: {
  salons: Salon[];
  setSalons: React.Dispatch<React.SetStateAction<Salon[]>>;
}) {
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [city, setCity] = useState("Пловдив");
  const [area, setArea] = useState("");
  const [category, setCategory] = useState("Коса");
  const [service, setService] = useState("");
  const [price, setPrice] = useState("");
  const [submitted, setSubmitted] = useState(false);
  function submit(e: React.FormEvent) {
    e.preventDefault();
    const title = name.trim();
    if (!title) return;
    const slug = `demo-${Date.now()}`;
    const created: Salon = {
      id: slug,
      name: title,
      area: area.trim() || "Център",
      city,
      category,
      description:
        "Профил, създаден в демо режима на BeautySpot. Данните се пазят само в този браузър.",
      image: demoSalons[0].image,
      gallery: demoSalons[0].gallery,
      services: [
        {
          name: service.trim() || "Консултация",
          duration: 45,
          price: Number(price) || 0,
        },
      ],
      hours: "09:00 – 18:00",
      phone: "",
    };
    setSalons([created, ...salons]);
    setSubmitted(true);
    setTimeout(() => navigate(`/salon/${slug}`), 900);
  }
  return (
    <main id="main-content" tabIndex={-1} className="owner-page">
      <div className="owner-container">
        <div className="owner-copy">
          <span className="eyebrow">BEAUTYSPOT ЗА САЛОНИ</span>
          <h1>
            Покажи какво
            <br />
            <em>можеш да създадеш.</em>
          </h1>
          <p>
            Създай примерен профил на салон и разгледай как ще изглежда в
            каталога.
          </p>
          <div className="owner-list">
            <span>
              <Check size={16} />
              Добави услуги и примерни цени
            </span>
            <span>
              <Check size={16} />
              Покажи местоположение и категория
            </span>
            <span>
              <Check size={16} />
              Отвори публична демо страница
            </span>
          </div>
          <p className="owner-disclaimer">
            Тази форма не създава акаунт и не публикува информация онлайн.
          </p>
          <Link to="/owner/dashboard" className="button button-secondary">
            Демо управление <ArrowRight size={16} />
          </Link>
        </div>
        <form className="owner-form" onSubmit={submit}>
          <h2>Демо профил</h2>
          <p>Полетата са примерни и се пазят само в браузъра.</p>
          <label>
            Име на салона
            <input
              required
              maxLength={70}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Например: Studio Belle"
            />
          </label>
          <div className="form-two">
            <label>
              Град
              <select value={city} onChange={(e) => setCity(e.target.value)}>
                <option>Пловдив</option>
                <option>София</option>
              </select>
            </label>
            <label>
              Квартал
              <input
                maxLength={50}
                value={area}
                onChange={(e) => setArea(e.target.value)}
                placeholder="Например: Център"
              />
            </label>
          </div>
          <label>
            Основна категория
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
            >
              {categories.slice(1).map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </label>
          <label>
            Услуга
            <input
              maxLength={70}
              value={service}
              onChange={(e) => setService(e.target.value)}
              placeholder="Например: Маникюр"
            />
          </label>
          <label>
            Примерна цена (€)
            <input
              type="number"
              min="0"
              max="10000"
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              placeholder="35"
            />
          </label>
          <button className="button button-primary full" disabled={submitted}>
            {submitted ? "Създава се профил…" : "Създай демо профил"}{" "}
            <ArrowRight size={16} />
          </button>
        </form>
      </div>
    </main>
  );
}
function accountError(error: unknown): string {
  const message = error instanceof Error ? error.message.toLowerCase() : "";
  if (message.includes("invalid login")) return "Невалиден имейл или парола.";
  if (message.includes("email not confirmed"))
    return "Потвърди имейла си, преди да влезеш.";
  if (message.includes("already registered"))
    return "Този имейл вече е регистриран.";
  if (message.includes("rate limit") || message.includes("too many"))
    return "Твърде много опити. Опитай отново по-късно.";
  if (message.includes("fetch") || message.includes("network"))
    return "Няма връзка с услугата. Провери интернет връзката.";
  return "Заявката не успя. Провери данните и опитай отново.";
}
function AccountPage({ user }: { user: User | null }) {
  const [mode, setMode] = useState<"login" | "register" | "reset">("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const submitting = useRef(false);
  const [captcha, setCaptcha] = useState("");
  const [captchaVersion, setCaptchaVersion] = useState(0);
  const [accepted, setAccepted] = useState(false);
  const [analyticsOptIn, setAnalyticsOptIn] = useState(false);
  const [birthMonth, setBirthMonth] = useState("");
  const siteKey = import.meta.env.VITE_TURNSTILE_SITE_KEY as string | undefined;
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (submitting.current) return;
    setMessage("");
    if (
      !email.trim() ||
      (mode !== "reset" && !validPassword(password)) ||
      (mode === "register" && !name.trim())
    ) {
      setMessage(
        "Въведи валиден имейл, име при регистрация и парола от 8 до 128 знака, която не съдържа само интервали.",
      );
      return;
    }
    if (mode === "register" && (!accepted || !isAgeEligible(birthMonth))) {
      setMessage(
        "За регистрация са нужни приемане на условията и навършени 14 години. За по-малки лица е необходима отделна процедура с родител.",
      );
      return;
    }
    if (!supabase) {
      setMessage(
        "Входът изисква конфигуриран Supabase проект. Демо резервациите могат да се ползват без акаунт.",
      );
      return;
    }
    if (siteKey && !captcha) {
      setMessage("Завърши проверката за сигурност и опитай отново.");
      return;
    }
    submitting.current = true;
    setBusy(true);
    try {
      if (mode === "reset") {
        const { error } = await supabase.auth.resetPasswordForEmail(
          email.trim(),
          {
            redirectTo: window.location.origin + "/reset-password",
            captchaToken: captcha || undefined,
          },
        );
        if (error) throw error;
        setMessage(
          "Ако адресът е регистриран, ще получиш имейл за възстановяване.",
        );
      } else if (mode === "register") {
        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            data: {
              full_name: name.trim(),
              terms_version: TERMS_VERSION,
              privacy_version: PRIVACY_VERSION,
              terms_accepted: true,
              age_eligible: true,
            },
            captchaToken: captcha || undefined,
          },
        });
        if (error) throw error;
        if (analyticsOptIn && data.user) {
          setAnalyticsConsent(data.user.id, true);
          if (data.session) void recordEvent(data.user.id, "sign_up");
          else storage.set("analytics_pending_v1", data.user.id);
        }
        setMessage(
          data.session
            ? "Акаунтът е създаден."
            : "Провери пощата си за потвърждение на регистрацията.",
        );
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
          options: { captchaToken: captcha || undefined },
        });
        if (error) throw error;
        setMessage("Влезе успешно.");
      }
    } catch (error) {
      setMessage(accountError(error));
    } finally {
      submitting.current = false;
      setBusy(false);
      setCaptcha("");
      setCaptchaVersion((version) => version + 1);
    }
  }
  async function signOut() {
    try {
      const result = await supabase?.auth.signOut();
      if (result?.error) throw result.error;
      setMessage("Излезе от профила.");
    } catch (error) {
      setMessage(accountError(error));
    }
  }
  if (user)
    return (
      <main id="main-content" tabIndex={-1} className="account-page">
        <section className="account-card">
          <div className="account-avatar">
            <UserRound />
          </div>
          <span className="eyebrow">ПРОФИЛ</span>
          <h1>Здравей.</h1>
          <p>
            Влязъл си като <strong>{user.email}</strong>.
          </p>
          <p className="account-note">
            Входът използва Supabase Auth. Демо записите могат да се
            синхронизират с профила, но не се изпращат към салона.
          </p>
          <div className="account-actions">
            <Link className="button button-primary" to="/profile">
              Настройки на профила
            </Link>
            <button className="button button-secondary" onClick={signOut}>
              Изход
            </button>
          </div>
          {message && <p className="form-message">{message}</p>}
        </section>
      </main>
    );
  return (
    <main id="main-content" tabIndex={-1} className="account-page">
      <section className="account-card">
        <span className="eyebrow">BEAUTYSPOT АКАУНТ</span>
        <h1>
          {mode === "login"
            ? "Вход в профила."
            : mode === "reset"
              ? "Възстанови паролата."
              : "Създай профил."}
        </h1>
        <p>Можеш да разглеждаш и правиш демо записи и без акаунт.</p>
        <div className="auth-tabs">
          <button
            className={mode === "login" ? "active" : ""}
            onClick={() => {
              setMode("login");
              setMessage("");
              setAccepted(false);
            }}
          >
            Вход
          </button>
          <button
            className={mode === "register" ? "active" : ""}
            onClick={() => {
              setMode("register");
              setMessage("");
              setAccepted(false);
            }}
          >
            Регистрация
          </button>
        </div>
        <form onSubmit={submit}>
          {mode === "register" && (
            <>
              <label>
                Име
                <input
                  required
                  maxLength={70}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  autoComplete="name"
                />
              </label>
              <label>
                Месец и година на раждане
                <input
                  type="month"
                  required
                  value={birthMonth}
                  onChange={(e) => setBirthMonth(e.target.value)}
                />
              </label>
              <small>
                Проверката е по заявени данни. За регистрация са нужни навършени
                14 години.
              </small>
            </>
          )}
          <label>
            Имейл
            <input
              required
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="email"
            />
          </label>
          {mode !== "reset" && (
            <>
              <label>
                Парола
                <input
                  required
                  type="password"
                  minLength={8}
                  maxLength={128}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete={
                    mode === "login" ? "current-password" : "new-password"
                  }
                />
              </label>
              <small>
                Паролата трябва да е от 8 до 128 знака и да не съдържа само
                интервали.
              </small>
            </>
          )}
          {mode === "register" && (
            <label className="legal-check">
              <input
                type="checkbox"
                required
                checked={accepted}
                onChange={(e) => setAccepted(e.target.checked)}
              />
              <span>
                Приемам{" "}
                <Link to="/legal/terms" target="_blank" rel="noopener">
                  общите условия
                </Link>{" "}
                и се запознах с{" "}
                <Link to="/legal/privacy" target="_blank" rel="noopener">
                  информацията за поверителност
                </Link>
                .
              </span>
            </label>
          )}
          {mode === "register" && (
            <label className="legal-check">
              <input
                type="checkbox"
                checked={analyticsOptIn}
                onChange={(e) => setAnalyticsOptIn(e.target.checked)}
              />
              <span>
                По желание разрешавам общи броячи за регистрация и демо записи.
                Мога да изключа това от профила.
              </span>
            </label>
          )}
          {supabase && siteKey && (
            <Turnstile
              key={captchaVersion}
              siteKey={siteKey}
              options={{ language: "bg" }}
              onSuccess={setCaptcha}
              onExpire={() => setCaptcha("")}
              onError={() => {
                setCaptcha("");
                setMessage(
                  "Проверката за сигурност не успя. Презареди страницата.",
                );
              }}
            />
          )}
          <button className="button button-primary full" disabled={busy}>
            {busy
              ? "Изчакване…"
              : mode === "login"
                ? "Влез"
                : mode === "reset"
                  ? "Изпрати връзка"
                  : "Създай профил"}{" "}
            <ArrowRight size={16} />
          </button>
        </form>
        {mode !== "register" && (
          <button
            className="text-link"
            type="button"
            onClick={() => {
              setMode(mode === "reset" ? "login" : "reset");
              setMessage("");
              setCaptcha("");
              setCaptchaVersion((v) => v + 1);
            }}
          >
            {mode === "reset" ? "Обратно към входа" : "Забравена парола?"}
          </button>
        )}
        {message && (
          <p className="form-message" role="status">
            {message}
          </p>
        )}
        <p className="auth-footnote">
          Акаунтите използват Supabase Auth. Напомняния по имейл и синхронизиран
          календар изискват допълнителна услуга.
        </p>
      </section>
    </main>
  );
}
function ResetPasswordPage() {
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [allowed, setAllowed] = useState(() => {
    try {
      return sessionStorage.getItem("beautyspot:recovery") === "1";
    } catch {
      return false;
    }
  });
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!supabase || busy || !allowed) return;
    if (!validPassword(password) || password !== confirmation) {
      setMessage(
        "Въведи еднакви пароли от 8 до 128 знака, без само интервали.",
      );
      return;
    }
    setBusy(true);
    try {
      const { error } = await supabase.auth.updateUser({ password });
      if (error) throw error;
      try {
        sessionStorage.removeItem("beautyspot:recovery");
      } catch {
        /* Optional marker. */
      }
      setAllowed(false);
      setPassword("");
      setConfirmation("");
      setMessage("Паролата е променена.");
    } catch (error) {
      setMessage(accountError(error));
    } finally {
      setBusy(false);
    }
  }
  return (
    <main id="main-content" tabIndex={-1} className="account-page">
      <section className="account-card">
        <h1>Възстановяване на парола.</h1>
        {allowed ? (
          <form onSubmit={submit}>
            <label>
              Нова парола
              <input
                type="password"
                autoComplete="new-password"
                required
                minLength={8}
                maxLength={128}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </label>
            <label>
              Повтори паролата
              <input
                type="password"
                autoComplete="new-password"
                required
                minLength={8}
                maxLength={128}
                value={confirmation}
                onChange={(e) => setConfirmation(e.target.value)}
              />
            </label>
            <button className="button button-primary" disabled={busy}>
              {busy ? "Изчакване…" : "Промени паролата"}
            </button>
          </form>
        ) : (
          <p>
            Използвай връзката от имейла за възстановяване или поискай нова.
          </p>
        )}
        {message && <p role="status">{message}</p>}
        <Link to="/account" className="text-link">
          Към профила
        </Link>
      </section>
    </main>
  );
}
function DeleteAccount({ user }: { user: User }) {
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const pending = useRef(false);
  const [captcha, setCaptcha] = useState("");
  const [captchaVersion, setCaptchaVersion] = useState(0);
  const siteKey = import.meta.env.VITE_TURNSTILE_SITE_KEY as string | undefined;
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!supabase || !user.email || pending.current || confirm !== "ИЗТРИЙ")
      return;
    if (siteKey && !captcha) {
      setMessage("Завърши проверката за сигурност.");
      return;
    }
    pending.current = true;
    setBusy(true);
    setMessage("");
    try {
      const { error: loginError } = await supabase.auth.signInWithPassword({
        email: user.email,
        password,
        options: { captchaToken: captcha || undefined },
      });
      if (loginError) throw loginError;
      const { error } = await supabase.rpc("delete_own_account");
      if (error) {
        setMessage(
          "Изтриването не е възможно. Ако имаш реални записи или салон, е необходим преглед от поддръжката.",
        );
        return;
      }
      storage.removeAccount(user.id);
      await supabase.auth.signOut({ scope: "local" });
      setPassword("");
      setConfirm("");
      setMessage("Акаунтът е изтрит.");
    } catch (error) {
      setMessage(accountError(error));
    } finally {
      pending.current = false;
      setBusy(false);
      setCaptcha("");
      setCaptchaVersion((v) => v + 1);
    }
  }
  return (
    <section className="profile-panel">
      <h2>Изтриване на акаунт</h2>
      <p>
        Това действие е необратимо. За да продължиш, потвърди с паролата си и
        напиши ИЗТРИЙ.
      </p>
      <form onSubmit={submit}>
        <label>
          Парола
          <input
            type="password"
            autoComplete="current-password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </label>
        <label>
          Потвърждение
          <input
            required
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
          />
        </label>
        {siteKey && (
          <Turnstile
            key={captchaVersion}
            siteKey={siteKey}
            options={{ language: "bg" }}
            onSuccess={setCaptcha}
            onExpire={() => setCaptcha("")}
            onError={() => setCaptcha("")}
          />
        )}
        <button
          className="button button-secondary"
          disabled={busy || confirm !== "ИЗТРИЙ"}
        >
          {busy ? "Изчакване…" : "Изтрий акаунта"}
        </button>
      </form>
      {message && <p role="status">{message}</p>}
    </section>
  );
}
function AnalyticsPreference({ userId }: { userId: string }) {
  const [allowed, setAllowed] = useState(() => analyticsAllowed(userId));
  return (
    <section className="profile-panel">
      <h2>Статистика по желание</h2>
      <p>
        При включване отчитаме общ брой регистрации и демо записи. Използваме
        идентификатора на профила за ограничаване на злоупотреби.
      </p>
      <label className="legal-check">
        <input
          type="checkbox"
          checked={allowed}
          onChange={(e) => {
            setAnalyticsConsent(userId, e.target.checked);
            setAllowed(e.target.checked);
          }}
        />{" "}
        Разрешавам статистиката
      </label>
    </section>
  );
}
function ProfilePage({
  user,
  bookings,
  reminders,
  setReminders,
  syncStatus,
  retrySync,
  resolveConflict,
  conflictData,
}: {
  user: User | null;
  bookings: Booking[];
  reminders: boolean;
  setReminders: (value: boolean) => void;
  syncStatus: "guest" | "loading" | "ready" | "unavailable" | "conflict";
  retrySync: () => void;
  resolveConflict: (choice: "local" | "remote") => void;
  conflictData: unknown;
}) {
  const [name, setName] = useState(
    String(user?.user_metadata?.full_name || ""),
  );
  useEffect(() => {
    setName(String(user?.user_metadata?.full_name || ""));
  }, [user?.id, user?.user_metadata?.full_name]);
  const [saved, setSaved] = useState("");
  async function saveName(e: React.FormEvent) {
    e.preventDefault();
    if (!user || !supabase) return;
    try {
      const { error } = await supabase.auth.updateUser({
        data: { full_name: name },
      });
      setSaved(error ? accountError(error) : "Името е обновено в профила.");
    } catch (error) {
      setSaved(accountError(error));
    }
  }
  async function enableReminders() {
    if (reminders) {
      setReminders(false);
      setSaved("Известията са изключени.");
      return;
    }
    if (!("Notification" in window)) {
      setSaved("Този браузър не поддържа известия.");
      return;
    }
    let permission: NotificationPermission;
    try {
      permission =
        Notification.permission === "granted"
          ? "granted"
          : await Notification.requestPermission();
    } catch {
      setSaved("Известията не са достъпни в този браузър.");
      return;
    }
    if (permission === "granted") {
      setReminders(!reminders);
      setSaved(
        !reminders
          ? "Известията са включени, докато сайтът е отворен."
          : "Известията са изключени.",
      );
    } else
      setSaved(
        "Разреши известията от настройките на браузъра, ако искаш да ги включиш.",
      );
  }
  const syncCopy = {
    guest: "Гост режим: историята остава в този браузър.",
    loading: "Проверявам синхронизацията на историята…",
    ready: "Историята се синхронизира към профила.",
    unavailable:
      "Промените са запазени локално. Опитай отново, когато връзката е налична.",
    conflict:
      "Има различни промени на друго устройство. Изтегли копие, преди да избереш коя версия да използваш.",
  };
  return (
    <main id="main-content" tabIndex={-1} className="profile-page">
      <div className="profile-container">
        <span className="eyebrow">ПРОФИЛ И НАСТРОЙКИ</span>
        <h1>Твоето пространство.</h1>
        <p className="profile-lead">
          {user
            ? "Профилът ти е свързан с Supabase Auth."
            : "Като гост използваш локални демо данни. Входът не е задължителен."}
        </p>
        <div className="profile-grid">
          {user && <DeleteAccount user={user} />}
          {user && <AnalyticsPreference key={user.id} userId={user.id} />}
          <section className="profile-panel">
            <div className="panel-heading">
              <div className="profile-avatar">
                <UserRound />
              </div>
              <div>
                <h2>{user ? "Лични данни" : "Гост"}</h2>
                <p>{user?.email || "Няма активен акаунт"}</p>
              </div>
            </div>
            {user ? (
              <form onSubmit={saveName}>
                <label>
                  Име
                  <input
                    maxLength={70}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Твоето име"
                  />
                </label>
                <button className="button button-secondary">Запази име</button>
              </form>
            ) : (
              <Link to="/account" className="button button-primary">
                <LogIn size={16} /> Вход или регистрация
              </Link>
            )}
            {user && (
              <Link to="/account" className="text-link">
                Управление на акаунта <ArrowRight size={16} />
              </Link>
            )}
            {saved && (
              <p className="form-message" role="status">
                {saved}
              </p>
            )}
          </section>
          <section className="profile-panel">
            <div className="setting-title">
              <Bell />
              <div>
                <h2>Напомняния</h2>
                <p>Известията работят, докато BeautySpot е отворен.</p>
              </div>
            </div>
            <button
              className={"setting-toggle " + (reminders ? "on" : "")}
              onClick={enableReminders}
            >
              {reminders ? "Включени" : "Изключени"}
            </button>
            <p className="setting-disclaimer">
              Това са известия в браузъра. Автоматичен имейл или SMS не е
              настроен.
            </p>
          </section>
          <section className="profile-panel">
            <div className="setting-title">
              <Heart />
              <div>
                <h2>Моите часове</h2>
                <p>{bookings.length} локални демо записа</p>
              </div>
            </div>
            <p className="sync-copy" role="status">
              {syncCopy[syncStatus]}
            </p>
            {syncStatus === "unavailable" && (
              <button className="button button-secondary" onClick={retrySync}>
                Опитай синхронизация отново
              </button>
            )}
            {syncStatus === "conflict" && (
              <div className="success-actions">
                <button
                  className="button button-secondary"
                  onClick={() => {
                    const url = URL.createObjectURL(
                      new Blob([JSON.stringify(conflictData, null, 2)], {
                        type: "application/json",
                      }),
                    );
                    const link = document.createElement("a");
                    link.href = url;
                    link.download = "beautyspot-sync-backup.json";
                    link.click();
                    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
                  }}
                >
                  Изтегли двете копия
                </button>
                <button
                  className="button button-secondary"
                  onClick={() => {
                    if (
                      window.confirm(
                        "Да се използва ли локалното копие вместо сървърното?",
                      )
                    )
                      resolveConflict("local");
                  }}
                >
                  Използвай локалното
                </button>
                <button
                  className="button button-secondary"
                  onClick={() => {
                    if (
                      window.confirm(
                        "Да се използва ли сървърното копие вместо локалното?",
                      )
                    )
                      resolveConflict("remote");
                  }}
                >
                  Използвай сървърното
                </button>
              </div>
            )}
            <Link to="/my-bookings" className="text-link">
              Отвори историята <ArrowRight size={16} />
            </Link>
          </section>
          <section className="profile-panel">
            <div className="setting-title">
              <Cookie />
              <div>
                <h2>Поверителност и съхранение</h2>
                <p>Основните настройки се пазят локално.</p>
              </div>
            </div>
            <CookieControls />
          </section>
        </div>
      </div>
    </main>
  );
}
function OwnerDashboard({
  salons,
  setSalons,
  bookings,
  setBookings,
  user,
}: {
  salons: Salon[];
  setSalons: React.Dispatch<React.SetStateAction<Salon[]>>;
  bookings: Booking[];
  setBookings: React.Dispatch<React.SetStateAction<Booking[]>>;
  user: User | null;
}) {
  const [salonId, setSalonId] = useState(salons[0]?.id || "");
  const [serviceName, setServiceName] = useState(
    salons[0]?.services[0]?.name || "",
  );
  const salon = salons.find((s) => s.id === salonId);
  const salonBookings = bookings.filter(
    (booking) => booking.salonId === salonId,
  );
  const service = salon?.services.find((s) => s.name === serviceName);
  const [open, setOpen] = useState(
    (salon?.hours || "09:00 – 18:00").split(" – ")[0],
  );
  const [close, setClose] = useState(
    (salon?.hours || "09:00 – 18:00").split(" – ")[1] || "18:00",
  );
  const [price, setPrice] = useState(String(service?.price || 0));
  const [message, setMessage] = useState("");
  useEffect(() => {
    setServiceName(salon?.services[0]?.name || "");
    setOpen((salon?.hours || "09:00 – 18:00").split(" – ")[0]);
    setClose((salon?.hours || "09:00 – 18:00").split(" – ")[1] || "18:00");
    setPrice(String(salon?.services[0]?.price || 0));
  }, [salonId]);
  function saveSchedule(e: React.FormEvent) {
    e.preventDefault();
    if (!salon) return;
    if (!open || !close || close <= open) {
      setMessage("Часът на затваряне трябва да е след часа на отваряне.");
      return;
    }
    setSalons(
      salons.map((s) =>
        s.id === salon.id ? { ...s, hours: open + " – " + close } : s,
      ),
    );
    setMessage("Работното време е запазено в този браузър.");
  }
  function savePrice(e: React.FormEvent) {
    e.preventDefault();
    if (!salon || !service) return;
    setSalons(
      salons.map((s) =>
        s.id === salon.id
          ? {
              ...s,
              services: s.services.map((item) =>
                item.name === service.name
                  ? { ...item, price: Number(price) }
                  : item,
              ),
            }
          : s,
      ),
    );
    setMessage("Цената е обновена локално.");
  }
  return (
    <main id="main-content" tabIndex={-1} className="dashboard-page">
      <div className="dashboard-container">
        <div className="dashboard-head">
          <div>
            <span className="eyebrow">ПАНЕЛ НА САЛОН · ДЕМО</span>
            <h1>Управление.</h1>
            <p>
              {user
                ? "Влязъл си с акаунт, но тези примерни салони и настройки още се пазят локално."
                : "Виж как собственикът може да управлява демо салон."}
            </p>
          </div>
          <Link to="/for-salons" className="button button-secondary">
            Създай демо салон
          </Link>
        </div>
        {salons.length ? (
          <>
            <label className="salon-picker">
              Избери салон
              <select
                value={salonId}
                onChange={(e) => setSalonId(e.target.value)}
              >
                {salons.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} — {s.city}
                  </option>
                ))}
              </select>
            </label>
            <div className="dashboard-grid">
              <section className="profile-panel">
                <div className="setting-title">
                  <Clock3 />
                  <div>
                    <h2>Работно време</h2>
                    <p>Промяната отразява часовете в профила на салона.</p>
                  </div>
                </div>
                <form onSubmit={saveSchedule} className="schedule-form">
                  <label>
                    От
                    <input
                      type="time"
                      value={open}
                      onChange={(e) => setOpen(e.target.value)}
                    />
                  </label>
                  <label>
                    До
                    <input
                      type="time"
                      value={close}
                      onChange={(e) => setClose(e.target.value)}
                    />
                  </label>
                  <button className="button button-primary">
                    Запази график
                  </button>
                </form>
              </section>
              <section className="profile-panel">
                <div className="setting-title">
                  <Sparkles />
                  <div>
                    <h2>Цени на услугите</h2>
                    <p>Примерните цени са в евро (€).</p>
                  </div>
                </div>
                <form onSubmit={savePrice} className="price-form">
                  <label>
                    Услуга
                    <select
                      value={serviceName}
                      onChange={(e) => {
                        setServiceName(e.target.value);
                        setPrice(
                          String(
                            salon?.services.find(
                              (s) => s.name === e.target.value,
                            )?.price || 0,
                          ),
                        );
                      }}
                    >
                      {(salon?.services || []).map((s) => (
                        <option key={s.name}>{s.name}</option>
                      ))}
                    </select>
                  </label>
                  <label>
                    Нова цена (€)
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={price}
                      onChange={(e) => setPrice(e.target.value)}
                    />
                  </label>
                  <button className="button button-primary">Запази цена</button>
                </form>
              </section>
            </div>
            <section className="owner-bookings">
              <div className="section-head">
                <div>
                  <h2>Демо резервации</h2>
                  <p>Отмени локален запис, ако клиентът не може да дойде.</p>
                </div>
                <span>{salonBookings.length} записа</span>
              </div>
              {salonBookings.length ? (
                salonBookings.map((b) => (
                  <div className="owner-booking-row" key={b.id}>
                    <span>
                      {b.date} · {b.time}
                    </span>
                    <b>{b.salon}</b>
                    <span>
                      {b.service} · {b.price} €
                    </span>
                    <button
                      className="cancel-button"
                      onClick={() => {
                        setBookings(
                          bookings.filter((item) => item.id !== b.id),
                        );
                        setMessage("Демо резервацията е отменена локално.");
                      }}
                    >
                      <Trash2 size={15} /> Отмени
                    </button>
                  </div>
                ))
              ) : (
                <p className="empty-inline">Няма локални демо резервации.</p>
              )}
            </section>
          </>
        ) : (
          <div className="empty-state">
            <h3>Няма салони</h3>
            <Link to="/for-salons" className="button button-primary">
              Създай демо салон
            </Link>
          </div>
        )}
        {message && (
          <p className="form-message" role="status">
            {message}
          </p>
        )}
        <p className="dashboard-disclaimer">
          Важно: това е локален интерфейс за демонстрация. Промените не се
          изпращат към обща база или към истински салон.
        </p>
      </div>
    </main>
  );
}

function CookieControls() {
  return (
    <div className="cookie-controls">
      <Link className="button button-secondary" to="/legal/cookies">
        Виж информацията за съхранение
      </Link>
    </div>
  );
}
function CookieConsent() {
  const [show, setShow] = useState(
    () => !storage.get("storage_notice_v1", false),
  );
  function dismiss() {
    storage.set("storage_notice_v1", true);
    setShow(false);
  }
  if (!show) return null;
  return (
    <aside className="cookie-banner" aria-label="Информация за съхранение">
      <div className="cookie-mark">
        <Cookie size={19} />
      </div>
      <div className="cookie-copy">
        <b>Поверителност</b>
        <p>
          Използваме локално съхранение за заявените демо записи и настройки.
          Няма включена рекламна аналитика.
        </p>
      </div>
      <div className="cookie-actions">
        <Link
          className="button button-secondary"
          to="/legal/cookies"
          onClick={dismiss}
        >
          Подробности
        </Link>
        <button className="button button-primary" onClick={dismiss}>
          Разбрах
        </button>
      </div>
      <button className="cookie-close" aria-label="Затвори" onClick={dismiss}>
        <X size={16} />
      </button>
    </aside>
  );
}
function NotFound() {
  return (
    <main id="main-content" tabIndex={-1} className="not-found">
      <span className="eyebrow">404 · СТРАНИЦАТА НЕ Е НАМЕРЕНА</span>
      <h1>Не откриваме тази страница.</h1>
      <form action="/" method="get">
        <label>
          Търси салон <input name="q" maxLength={100} />
        </label>
        <button className="button button-secondary">Търси</button>
      </form>
      <Link to="/" className="button button-primary">
        Към салоните <ArrowRight size={16} />
      </Link>
      <Link to="/my-bookings" className="text-link">
        Моите часове
      </Link>
    </main>
  );
}
function Step({
  number,
  title,
  text,
}: {
  number: string;
  title: string;
  text: string;
}) {
  return (
    <article className="step-item">
      <span>{number}</span>
      <h3>{title}</h3>
      <p>{text}</p>
    </article>
  );
}
function Footer() {
  return (
    <footer className="site-footer">
      <div className="footer-inner">
        <div className="footer-intro">
          <Link to="/" className="brand">
            <span className="brand-icon">
              <BrandMark />
            </span>
            <span>
              Beauty<span className="brand-rose">Spot</span>
            </span>
          </Link>
          <p>Демонстрационен каталог за салони и примерни резервации.</p>
        </div>
        <nav aria-label="Разглеждане в края на страницата">
          <h2>Разгледай</h2>
          <Link to="/">Салони</Link>
          <Link to="/my-bookings">Моите часове</Link>
          <Link to="/favorites">Любими салони</Link>
          <Link to="/for-salons">За салони</Link>
        </nav>
        <nav aria-label="Правни връзки в края на страницата">
          <h2>Информация</h2>
          <Link to="/legal/privacy">Поверителност</Link>
          <Link to="/legal/terms">Общи условия</Link>
          <Link to="/legal/cookies">Бисквитки</Link>
          <Link to="/legal/refunds">Отказ и възстановяване</Link>
        </nav>
      </div>
      <div className="footer-bottom">
        <small>© BeautySpot</small>
        <span>Пловдив · София</span>
      </div>
    </footer>
  );
}
class AppErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { failed: boolean }
> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch() {
    // Keep diagnostic output free of user data and exception payloads.
    console.error("BeautySpot: rendering failed");
  }
  render() {
    if (this.state.failed)
      return (
        <main className="not-found" role="alert">
          <h1>Страницата не може да се зареди.</h1>
          <p>Опитай да презаредиш. Запазените локални данни не са изтрити.</p>
          <button
            className="button button-primary"
            onClick={() => window.location.reload()}
          >
            Презареди
          </button>
        </main>
      );
    return this.props.children;
  }
}
if (import.meta.env.MODE !== "test") {
  const root =
    import.meta.hot?.data.root ?? createRoot(document.getElementById("root")!);
  if (import.meta.hot) import.meta.hot.data.root = root;
  root.render(
    <React.StrictMode>
      <AppErrorBoundary>
        <BrowserRouter>
          <App />
        </BrowserRouter>
      </AppErrorBoundary>
    </React.StrictMode>,
  );
}

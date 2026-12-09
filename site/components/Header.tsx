"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { categories, ticker } from "@/lib/data";
import { tickerEn, articleTranslations } from "@/lib/i18n-articles";
import { ui, categoryLabels } from "@/lib/i18n";
import { searchNews } from "@/lib/search";
import { useLanguage } from "./LanguageProvider";
import ThemeToggle from "./ThemeToggle";
import LanguageToggle from "./LanguageToggle";
import MarketTicker from "./MarketTicker";
import CategoryNavItem from "./CategoryNavItem";
import SafeImage from "./SafeImage";

const API = process.env.NEXT_PUBLIC_BACKEND_URL || "http://localhost:5013";

type BreakingItem = { id: string; title: string; slug: string; href: string };

function useNow() {
  const [now, setNow] = useState<Date | null>(null);

  useEffect(() => {
    setNow(new Date());
    const id = setInterval(() => setNow(new Date()), 1000 * 30);
    return () => clearInterval(id);
  }, []);

  return now;
}

export default function Header() {
  const router = useRouter();
  const { lang } = useLanguage();
  const t = ui[lang];

  const [open, setOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [contributor, setContributor] = useState<{ name: string } | null>(null);
  const [profileOpen, setProfileOpen] = useState(false);
  const [servicesOpen, setServicesOpen] = useState(false);
  const [breakingUpdates, setBreakingUpdates] = useState<BreakingItem[]>([]);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const servicesRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);
  const now = useNow();

  useEffect(() => {
    const onPointerDown = (e: MouseEvent) => {
      const target = e.target as Node;
      if (servicesRef.current && !servicesRef.current.contains(target)) {
        setServicesOpen(false);
      }
      if (profileRef.current && !profileRef.current.contains(target)) {
        setProfileOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setServicesOpen(false);
        setProfileOpen(false);
      }
    };
    document.addEventListener("mousedown", onPointerDown);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    fetch(`${API}/api/public/breaking-updates`, { cache: "no-store" })
      .then((r) => r.json())
      .then((data) => {
        if (!cancelled && Array.isArray(data.items)) {
          setBreakingUpdates(data.items);
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    try {
      const saved = localStorage.getItem("iv_public_user");
      if (saved) setContributor(JSON.parse(saved));
    } catch {
      localStorage.removeItem("iv_public_user");
    }
    const syncAuth = () => {
      try {
        const saved = localStorage.getItem("iv_public_user");
        setContributor(saved ? JSON.parse(saved) : null);
      } catch { setContributor(null); }
    };
    window.addEventListener("iv-auth-changed", syncAuth);
    return () => window.removeEventListener("iv-auth-changed", syncAuth);
  }, []);

  function openService(path: string) {
    setServicesOpen(false);
    setOpen(false);
    if (typeof window !== "undefined" && localStorage.getItem("iv_public_token")) router.push(path);
    else router.push(`/login?next=${encodeURIComponent(path)}`);
  }

  async function publicLogout() {
    setProfileOpen(false);
    const token = localStorage.getItem("iv_public_token");
    try {
      if (token) await fetch(`${process.env.NEXT_PUBLIC_BACKEND_URL || "http://localhost:5013"}/api/auth/logout`, { method: "POST", headers: { Authorization: `Bearer ${token}` } });
    } catch { /* clear local login even when the API is unavailable */ }
    localStorage.removeItem("iv_public_token");
    localStorage.removeItem("iv_public_user");
    setContributor(null);
    window.dispatchEvent(new Event("iv-auth-changed"));
  }

  const dateLabel = now
    ? now.toLocaleDateString(t.locale, {
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric",
      })
    : "";
  const timeLabel = now
    ? now.toLocaleTimeString(t.locale, { hour: "2-digit", minute: "2-digit" })
    : "";

  const runSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = query.trim();
    if (!q) {
      searchInputRef.current?.focus();
      return;
    }
    router.push(`/search?q=${encodeURIComponent(q)}`);
    setSearchOpen(false);
  };

  return (
    <header className="sticky top-0 z-40 bg-paper dark:bg-ink">
      {/* masthead */}
      <div className="mx-auto flex max-w-wrap items-start justify-between gap-3 px-4 py-3 sm:px-6">
        <div className="flex items-start gap-3">
          <button
            className="-ml-1 flex h-9 w-9 flex-none items-center justify-center rounded-sm text-navy dark:text-white/80 md:hidden"
            aria-label={t.menu}
            aria-expanded={open}
            onClick={() => setOpen((v) => !v)}
          >
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
              {open ? (
                <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
              ) : (
                <path d="M4 7h16M4 12h16M4 17h16" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
              )}
            </svg>
          </button>

          <div>
            <Link href="/" className="font-serif text-2xl font-bold tracking-tight text-navyDeep dark:text-white sm:text-3xl">
              India Voice
            </Link>
            {/* date + live time, directly under the logo */}
            <p className="mt-0.5 text-xs text-ink/60 dark:text-white/50" suppressHydrationWarning>
              {dateLabel}
              {timeLabel ? <span className="ml-2 font-medium text-navy dark:text-marigold">{timeLabel}</span> : null}
            </p>
          </div>
        </div>

        {/* right side: services, market ticker, language toggle, search and theme */}
        <div className="flex flex-none items-center gap-2 sm:gap-3">
          <MarketTicker />
          <LanguageToggle />

          {/* search — desktop: expands inline, shows a live dropdown as you type, submits to /search?q= for the full results page */}
          <form role="search" onSubmit={runSearch} className="relative hidden items-center sm:flex">
            <div
              className={`flex items-center overflow-hidden rounded-full border border-line bg-white transition-all duration-200 dark:border-white/15 dark:bg-white/5 ${
                searchOpen ? "w-56 px-3" : "w-9 justify-center"
              }`}
            >
              <button
                type={searchOpen ? "submit" : "button"}
                aria-label={t.search}
                onClick={() => {
                  if (!searchOpen) {
                    setSearchOpen(true);
                    // input isn't mounted yet on this click — focus next tick
                    setTimeout(() => searchInputRef.current?.focus(), 0);
                  }
                }}
                className="flex h-9 w-9 flex-none items-center justify-center text-ink/60 dark:text-white/60"
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
                  <circle cx="11" cy="11" r="7" stroke="currentColor" strokeWidth="1.8" />
                  <path d="M21 21l-4-4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
                </svg>
              </button>
              {searchOpen && (
                <input
                  ref={searchInputRef}
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  onBlur={() => {
                    // small delay so a click on a dropdown item registers
                    // before we close/collapse the search box
                    setTimeout(() => {
                      if (!query) setSearchOpen(false);
                    }, 150);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Escape") {
                      setQuery("");
                      setSearchOpen(false);
                    }
                  }}
                  type="search"
                  placeholder={t.searchPlaceholder}
                  className="w-full bg-transparent py-2 text-sm text-ink placeholder:text-ink/40 focus:outline-none dark:text-white dark:placeholder:text-white/40"
                />
              )}
            </div>

            {/* live keyword matches — updates as you type */}
            {searchOpen && query.trim().length > 0 && (
              <div className="absolute right-0 top-full z-50 mt-2 w-80 overflow-hidden rounded-md border border-line bg-white shadow-xl dark:border-white/10 dark:bg-navyDeep">
                <SearchSuggestions query={query} lang={lang} onNavigate={() => setSearchOpen(false)} />
              </div>
            )}
          </form>

          {/* search icon only, for small screens — goes straight to the search page */}
          <Link
            href="/search"
            aria-label={t.search}
            className="flex h-9 w-9 items-center justify-center rounded-full border border-line text-ink/70 dark:border-white/15 dark:text-white/70 sm:hidden"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
              <circle cx="11" cy="11" r="7" stroke="currentColor" strokeWidth="1.8" />
              <path d="M21 21l-4-4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
            </svg>
          </Link>

          <div ref={servicesRef} className="relative">
            <button
              type="button"
              aria-haspopup="true"
              aria-expanded={servicesOpen}
              onClick={() => {
                setServicesOpen((v) => !v);
                setProfileOpen(false);
              }}
              className="flex items-center gap-1.5 whitespace-nowrap rounded-full bg-brick px-3 py-2 text-xs font-bold text-white transition hover:opacity-90 dark:bg-marigold dark:text-navyDeep sm:px-4 sm:text-sm"
            >
              <span>Services</span>
              <svg
                width="12"
                height="12"
                viewBox="0 0 24 24"
                fill="none"
                className={`transition-transform duration-150 ${servicesOpen ? "rotate-180" : ""}`}
              >
                <path d="M6 9l6 6 6-6" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
            {servicesOpen && (
              <div className="absolute right-0 top-full z-50 mt-2 w-60 rounded-xl border border-line bg-white p-1.5 text-sm text-ink shadow-xl dark:border-white/15 dark:bg-navyDeep dark:text-white">
                <button
                  type="button"
                  onClick={() => openService("/post-grievance")}
                  className="block w-full rounded-lg px-3 py-2 text-left font-medium transition hover:bg-paper dark:hover:bg-white/10"
                >
                  Grievance
                </button>
                <button
                  type="button"
                  onClick={() => openService("/job-application")}
                  className="block w-full rounded-lg px-3 py-2 text-left font-medium transition hover:bg-paper dark:hover:bg-white/10"
                >
                  Job – Join India Voice
                </button>
                <div className="my-1.5 border-t border-line dark:border-white/10" />
                <p className="px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-ink/50 dark:text-white/50">
                  Branding
                </p>
                <button
                  type="button"
                  onClick={() => openService("/branding/individual")}
                  className="block w-full rounded-lg px-3 py-2 text-left font-medium transition hover:bg-paper dark:hover:bg-white/10"
                >
                  Individual Branding
                </button>
                <button
                  type="button"
                  onClick={() => openService("/branding/organization")}
                  className="block w-full rounded-lg px-3 py-2 text-left font-medium transition hover:bg-paper dark:hover:bg-white/10"
                >
                  Organization Branding
                </button>
              </div>
            )}
          </div>
          {contributor ? (
            <div ref={profileRef} className="relative">
              <button
                type="button"
                aria-haspopup="true"
                aria-expanded={profileOpen}
                onClick={() => {
                  setProfileOpen((v) => !v);
                  setServicesOpen(false);
                }}
                className="flex items-center gap-1.5 whitespace-nowrap rounded-full bg-navy px-3 py-2 text-xs font-semibold text-white transition hover:opacity-90 dark:bg-marigold dark:text-navyDeep sm:px-3.5 sm:text-sm"
              >
                <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-white/20 text-[11px] font-bold dark:bg-navyDeep/15">
                  {contributor.name[0]?.toUpperCase()}
                </span>
                <span className="hidden max-w-[120px] truncate sm:inline">{contributor.name}</span>
                <svg
                  width="12"
                  height="12"
                  viewBox="0 0 24 24"
                  fill="none"
                  className={`transition-transform duration-150 ${profileOpen ? "rotate-180" : ""}`}
                >
                  <path d="M6 9l6 6 6-6" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </button>
              {profileOpen && (
                <div className="absolute right-0 top-full z-50 mt-2 w-52 overflow-hidden rounded-xl border border-line bg-white p-1.5 text-sm text-ink shadow-xl dark:border-white/15 dark:bg-navyDeep dark:text-white">
                  <div className="border-b border-line px-3 py-2 dark:border-white/10">
                    <p className="text-[11px] text-ink/50 dark:text-white/50">Signed in as</p>
                    <p className="truncate font-semibold">{contributor.name}</p>
                  </div>
                  <div className="py-1">
                    <Link
                      onClick={() => setProfileOpen(false)}
                      className="block rounded-lg px-3 py-2 font-medium transition hover:bg-paper dark:hover:bg-white/10"
                      href="/post-news"
                    >
                      Post News
                    </Link>
                    <Link
                      onClick={() => setProfileOpen(false)}
                      className="block rounded-lg px-3 py-2 font-medium transition hover:bg-paper dark:hover:bg-white/10"
                      href="/post-grievance"
                    >
                      Post Grievance
                    </Link>
                    <Link
                      onClick={() => setProfileOpen(false)}
                      className="block rounded-lg px-3 py-2 font-medium transition hover:bg-paper dark:hover:bg-white/10"
                      href="/feedback-status"
                    >
                      Feedback Status
                    </Link>
                  </div>
                  <div className="border-t border-line pt-1 dark:border-white/10">
                    <button
                      type="button"
                      onClick={publicLogout}
                      className="block w-full rounded-lg px-3 py-2 text-left font-medium text-red-600 transition hover:bg-red-50 dark:text-red-400 dark:hover:bg-white/10"
                    >
                      Logout
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : null}

          <ThemeToggle />
        </div>
      </div>

      {/* breaking news ticker */}
      <div className="border-y border-white/10 bg-gradient-to-r from-navyDeep via-[#13264d] to-navyDeep text-white shadow-sm">
        <div className="mx-auto flex max-w-wrap items-center gap-3 px-4 py-1.5 sm:px-6">
          <span className="flex shrink-0 items-center gap-2 whitespace-nowrap rounded-sm bg-brick px-3 py-1 text-[11px] font-extrabold uppercase tracking-wider text-white shadow-sm">
            <span className="relative flex h-2 w-2 shrink-0">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-white opacity-75" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-white" />
            </span>
            {t.newsFlash}
          </span>
          <div className="relative min-w-0 flex-1 overflow-hidden py-1">
            <div className="pointer-events-none absolute inset-y-0 left-0 z-10 w-6 bg-gradient-to-r from-navyDeep to-transparent" />
            <div className="pointer-events-none absolute inset-y-0 right-0 z-10 w-6 bg-gradient-to-l from-navyDeep to-transparent" />
            <div className="flex w-max animate-marquee items-center gap-12 whitespace-nowrap text-xs font-medium sm:text-sm hover:[animation-play-state:paused]">
              {breakingUpdates.length > 0
                ? Array.from({ length: breakingUpdates.length <= 2 ? 4 : 2 }, () => breakingUpdates)
                    .flat()
                    .map((item, i) => (
                      <Link
                        key={`${item.id}-${i}`}
                        href={item.href}
                        className="group flex shrink-0 items-center gap-2.5 whitespace-nowrap text-white/95 transition hover:text-marigold"
                      >
                        <span className="h-1.5 w-1.5 shrink-0 rotate-45 bg-marigold transition group-hover:scale-125" />
                        <span className="group-hover:underline">{String(item.title || "").replace(/\s+/g, " ")}</span>
                      </Link>
                    ))
                : (lang === "en" ? [...tickerEn, ...tickerEn] : [...ticker, ...ticker]).map((tk, i) => (
                    <span key={i} className="flex shrink-0 items-center gap-2.5 whitespace-nowrap text-white/90">
                      <span className="h-1.5 w-1.5 shrink-0 rotate-45 bg-marigold" />
                      {tk}
                    </span>
                  ))}
            </div>
          </div>
        </div>
      </div>

      {/* category nav — desktop */}
      <nav className="hidden border-b border-line bg-white dark:border-white/10 dark:bg-ink md:block">
        <div className="mx-auto max-w-wrap px-6">
          <ul className="flex flex-wrap items-center justify-center gap-x-6 gap-y-1 py-2.5 text-sm font-medium text-ink/80 dark:text-white/70">
            <li>
              <Link href="/" className="transition hover:text-brick dark:hover:text-marigold">
                {lang === "en" ? "Home" : "होम"}
              </Link>
            </li>
            {categories.map((c) => (
              <CategoryNavItem key={c} category={c} />
            ))}
          </ul>
        </div>
      </nav>

      {/* category nav — mobile drawer */}
      {open && (
        <nav className="border-b border-line bg-white dark:border-white/10 dark:bg-ink md:hidden">
          <ul className="flex flex-col divide-y divide-line px-4 text-[15px] font-medium text-ink/80 dark:divide-white/10 dark:text-white/70">
            <li className="py-2">
              <p className="py-2 text-xs font-bold uppercase tracking-wider text-brick dark:text-marigold">Services</p>
              <button onClick={() => openService("/post-grievance")} className="block w-full py-2 text-left">Grievance</button>
              <button onClick={() => openService("/job-application")} className="block w-full py-2 text-left">Job – Join India Voice</button>
              <button onClick={() => openService("/branding/individual")} className="block w-full py-2 text-left">Individual Branding</button>
              <button onClick={() => openService("/branding/organization")} className="block w-full py-2 text-left">Organization Branding</button>
            </li>
            <li>
              <Link href="/" onClick={() => setOpen(false)} className="block py-3">
                {lang === "en" ? "Home" : "होम"}
              </Link>
            </li>
            {categories.map((c) => (
              <li key={c}>
                <Link href={`/category/${encodeURIComponent(c)}`} onClick={() => setOpen(false)} className="block py-3">
                  {lang === "en" ? categoryLabels[c] ?? c : c}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      )}
    </header>
  );
}

function SearchSuggestions({
  query,
  lang,
  onNavigate,
}: {
  query: string;
  lang: "hi" | "en";
  onNavigate: () => void;
}) {
  const t = ui[lang];
  const matches = searchNews(query, 5);

  if (matches.length === 0) {
    return (
      <p className="p-4 text-sm text-ink/60 dark:text-white/50">
        {lang === "en" ? `No results for "${query}"` : `"${query}" से जुड़ी कोई खबर नहीं मिली`}
      </p>
    );
  }

  return (
    <div>
      <ul className="max-h-80 divide-y divide-line overflow-y-auto dark:divide-white/10">
        {matches.map((item) => {
          const translated = articleTranslations[item.id];
          const title = lang === "en" ? translated?.title ?? item.title : item.title;
          return (
            <li key={item.id}>
              <Link
                href={item.href || `/search?q=${encodeURIComponent(query)}`}
                onClick={onNavigate}
                className="flex gap-3 p-3 transition hover:bg-paper dark:hover:bg-white/5"
              >
                <span className="relative h-12 w-14 flex-none overflow-hidden rounded-sm bg-paperDim dark:bg-white/10">
                  <SafeImage src={item.image} alt="" fill sizes="56px" className="object-cover" />
                </span>
                <span className="line-clamp-2 text-sm leading-snug text-ink dark:text-white/90">
                  {title}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
      <Link
        href={`/search?q=${encodeURIComponent(query)}`}
        onClick={onNavigate}
        className="block bg-paper px-3 py-2 text-center text-xs font-semibold text-brick hover:underline dark:bg-white/5 dark:text-marigold"
      >
        {lang === "en" ? `See all results for "${query}"` : `"${query}" के सभी नतीजे देखें`}
      </Link>
    </div>
  );
}

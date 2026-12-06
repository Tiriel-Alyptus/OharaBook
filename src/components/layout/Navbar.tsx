"use client";

import { Menu, UserRound } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Logo } from "@/components/brand/Logo";
import { Drawer, IconButton, SearchField } from "@/components/ui";
import { LIBRARY_NAV_LINK, NAV_HIDDEN_PATTERNS, NAV_LINKS, SEARCH_PATH } from "@/config/site";
import { cn } from "@/lib/cn";

/** Seuil de défilement (px) à partir duquel la barre devient opaque. */
const SCROLL_THRESHOLD = 8;

function isActive(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`);
}

function SearchForm({ className }: { className?: string }) {
  return (
    <form action={SEARCH_PATH} role="search" className={className}>
      <SearchField name="q" />
    </form>
  );
}

/**
 * Barre de navigation globale, fixe en haut.
 * Transparente au-dessus du hero, puis noire translucide floutée après défilement
 * (classe `navbar--scrolled`). Sous `lg`, les liens et la recherche passent dans un tiroir.
 * `showLibrary` ajoute le lien de la bibliothèque locale (si `LOCAL_LIBRARY_DIR` est définie).
 */
export function Navbar({ showLibrary = false }: { showLibrary?: boolean }) {
  const pathname = usePathname();
  const links = showLibrary ? [...NAV_LINKS, LIBRARY_NAV_LINK] : NAV_LINKS;
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > SCROLL_THRESHOLD);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  if (NAV_HIDDEN_PATTERNS.some((pattern) => pattern.test(pathname))) return null;

  return (
    <header className={cn("navbar", scrolled && "navbar--scrolled")}>
      <div className="mx-auto flex h-navbar w-full max-w-7xl items-center gap-4 px-5 md:px-10">
        <IconButton
          label="Ouvrir le menu"
          icon={<Menu />}
          variant="ghost"
          className="-ml-2 lg:hidden"
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen(true)}
        />
        <Logo />

        <nav aria-label="Navigation principale" className="ml-6 hidden lg:block">
          <ul className="flex items-center gap-7">
            {links.map((link) => {
              const active = isActive(pathname, link.href);
              return (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "text-sm font-medium transition-colors duration-300 ease-ui hover:text-text-primary",
                      "rounded-sm focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent",
                      active ? "text-text-primary" : "text-text-secondary",
                    )}
                  >
                    {link.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="ml-auto flex items-center gap-3">
          <SearchForm className="hidden w-64 lg:block" />
          <IconButton label="Mon compte" variant="account" icon={<UserRound />} />
        </div>
      </div>

      <Drawer open={menuOpen} onClose={() => setMenuOpen(false)} title="Menu" side="left" widthClassName="max-w-xs">
        <SearchForm className="mb-6" />
        <nav aria-label="Navigation principale">
          <ul className="space-y-1">
            {links.map((link) => {
              const active = isActive(pathname, link.href);
              return (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    onClick={() => setMenuOpen(false)}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "relative flex items-center rounded-button py-3 pr-3 pl-4 text-base font-medium transition-colors duration-300 ease-ui",
                      "hover:bg-bg-input hover:text-text-primary focus-visible:outline-2 focus-visible:outline-accent",
                      active ? "bg-bg-accent text-text-primary" : "text-text-secondary",
                    )}
                  >
                    {active && (
                      <span aria-hidden className="absolute inset-y-2 left-0 w-1 rounded-full bg-accent" />
                    )}
                    {link.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
      </Drawer>
    </header>
  );
}

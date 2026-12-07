"use client";

import { BookOpen, ChevronRight, Compass, Menu, UserRound } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Logo } from "@/components/brand/Logo";
import { Drawer, IconButton } from "@/components/ui";
import { NAV_HIDDEN_PATTERNS, NAV_LINKS, type NavLink } from "@/config/site";
import { cn } from "@/lib/cn";

/** Seuil de défilement (px) à partir duquel la barre devient opaque. */
const SCROLL_THRESHOLD = 8;

const ICONS = { chapters: BookOpen, map: Compass } as const;

function isActive(pathname: string, link: NavLink) {
  if (link.active) return link.active.test(pathname);
  return pathname === link.href || pathname.startsWith(`${link.href}/`);
}

/**
 * Barre de navigation globale, fixe en haut.
 * Transparente au-dessus du hero, puis noire translucide floutée après défilement
 * (classe `navbar--scrolled`). Sous `lg`, les liens passent dans un tiroir.
 */
export function Navbar() {
  const pathname = usePathname();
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
            {NAV_LINKS.map((link) => {
              const active = isActive(pathname, link);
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
          <IconButton label="Mon compte" variant="account" icon={<UserRound />} />
        </div>
      </div>

      <Drawer open={menuOpen} onClose={() => setMenuOpen(false)} title="Menu" side="left" widthClassName="max-w-xs">
        <nav aria-label="Navigation principale">
          <ul className="space-y-1">
            {NAV_LINKS.map((link) => {
              const active = isActive(pathname, link);
              const Icon = ICONS[link.icon];
              return (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    onClick={() => setMenuOpen(false)}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "relative flex min-h-12 items-center gap-3 rounded-button py-3 pr-3 pl-4 text-base font-medium transition-colors duration-300 ease-ui",
                      "hover:bg-bg-input hover:text-text-primary focus-visible:outline-2 focus-visible:outline-accent",
                      active ? "bg-bg-accent text-text-primary" : "text-text-secondary",
                    )}
                  >
                    {active && <span aria-hidden className="absolute inset-y-2 left-0 w-1 rounded-full bg-accent" />}
                    <Icon aria-hidden className={cn("size-5 shrink-0", active ? "text-accent" : "text-text-muted")} />
                    <span className="flex-1">{link.label}</span>
                    <ChevronRight aria-hidden className="size-4 shrink-0 text-text-muted" />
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

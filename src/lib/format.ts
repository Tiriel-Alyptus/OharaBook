const rtf = new Intl.RelativeTimeFormat("fr", { numeric: "auto" });
const dtf = new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "short", year: "numeric" });

/** « Il y a 8 min », « Hier », « Il y a 3 jours »… */
export function relativeTime(iso: string, now = Date.now()): string {
  const diff = (new Date(iso).getTime() - now) / 1000;
  const abs = Math.abs(diff);
  const text =
    abs < 60
      ? "à l'instant"
      : abs < 3600
        ? rtf.format(Math.round(diff / 60), "minute")
        : abs < 86400
          ? rtf.format(Math.round(diff / 3600), "hour")
          : abs < 86400 * 30
            ? rtf.format(Math.round(diff / 86400), "day")
            : dtf.format(new Date(iso));
  return text.charAt(0).toUpperCase() + text.slice(1);
}

export function shortDate(iso: string): string {
  return dtf.format(new Date(iso));
}

export function formatNumber(n: number): string {
  return new Intl.NumberFormat("fr-FR").format(n);
}

/** Durée lisible : « 45 min », « 3 h 20 ». */
export function formatDuration(seconds: number): string {
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes} min`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m ? `${h} h ${String(m).padStart(2, "0")}` : `${h} h`;
}

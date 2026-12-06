"use client";

import { useSyncExternalStore } from "react";
import { relativeTime } from "@/lib/format";

const MINUTE = 60_000;

// L'heure n'est lue que dans le navigateur, minute par minute :
// le HTML prérendu reste stable et le texte se met à jour seul.
const subscribe = (onChange: () => void) => {
  const id = setInterval(onChange, MINUTE);
  return () => clearInterval(id);
};
const getMinute = () => Math.floor(Date.now() / MINUTE);
const getServerMinute = () => null;

/** Date relative (« Il y a 2 h ») avec la date exacte en infobulle. */
export function RelativeTime({ date, className }: { date: string; className?: string }) {
  const minute = useSyncExternalStore(subscribe, getMinute, getServerMinute);
  return (
    <time dateTime={date} className={className}>
      {minute === null ? " " : relativeTime(date, minute * MINUTE)}
    </time>
  );
}

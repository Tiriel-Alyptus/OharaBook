/**
 * Retient une case candidate comme visuel d'un arc (écrit dans backend/arc-art-overrides.json).
 *
 * Usage : node backend/arc-pick.mjs <id-arc> <numéro-de-case> [gauche,haut,droite,bas]
 * Le 3e argument rogne la case, en fractions (ex. 0,0,0.25,0 retire le quart droit : bulle, personnage…).
 */
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { tmpdir } from "node:os";

const here = dirname(fileURLToPath(import.meta.url));
const [id, index, trimArg] = process.argv.slice(2);
const sheet = JSON.parse(readFileSync(join(process.env.TEMP ?? tmpdir(), "arcsheets", `${id}.json`), "utf8"));
const c = sheet[Number(index)];
if (!c) throw new Error(`Case #${index} introuvable (${sheet.length} cases)`);

const [l, t, r, b] = (trimArg ?? "0,0,0,0").split(",").map(Number);
const rect = {
  left: Math.round(c.rect.left + c.rect.width * l),
  top: Math.round(c.rect.top + c.rect.height * t),
  width: Math.round(c.rect.width * (1 - l - r)),
  height: Math.round(c.rect.height * (1 - t - b)),
};

const file = join(here, "arc-art-overrides.json");
const all = existsSync(file) ? JSON.parse(readFileSync(file, "utf8")) : {};
all[id] = { chapter: c.chapter, page: c.page, rect };
writeFileSync(file, JSON.stringify(all, null, 2) + "\n");
console.log(id, all[id]);

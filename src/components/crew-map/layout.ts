/**
 * Mise en page du graphe des relations : simulation de forces en 3D, calculée une seule fois
 * et de façon déterministe (graine fixe). Les positions ne dépendent pas de la progression :
 * un personnage qui apparaît le fait toujours au même endroit, sans que le graphe ne bouge.
 *
 * L'équipage forme le cœur du graphe : Luffy au centre, les neuf autres en couronne.
 * Les autres personnages se rangent autour, attirés par leur camp et par leurs liens.
 */
import { CHARACTERS, CREW_IDS, RELATIONS, type GroupId, type MapCharacter, type RelationType } from "@/data/crew-map";
import { hash, rng } from "./math";

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

/** Point d'attache de chaque camp (vue de face : x vers la droite, y vers le haut). */
const ANCHORS: Record<GroupId, Vec3> = {
  crew: { x: 0, y: 0, z: 0 },
  marine: { x: -58, y: 8, z: 6 },
  government: { x: -38, y: 50, z: -4 },
  revolution: { x: 36, y: 52, z: 4 },
  pirate: { x: 62, y: -2, z: -6 },
  baroque: { x: 26, y: -52, z: 4 },
  civil: { x: -34, y: -50, z: -4 },
};

/** Longueur au repos d'un lien : les proches restent serrés, les ennemis se tiennent à distance. */
const LENGTH: Record<RelationType, number> = { crew: 14, family: 17, ally: 21, rival: 25, enemy: 28 };

const ITERATIONS = 420;
const REPULSION = 55;
const SPRING = 0.06;
const ANCHOR_PULL = 0.03;
/** Gravité vers le centre : empêche les personnages isolés de partir à la dérive. */
const GRAVITY = 0.006;
const CREW_RING = 17;
/** Écrasement en profondeur : le graphe se lit bien de face et garde du relief quand on le pivote. */
const DEPTH = 0.55;

/** Rayon d'un nœud : son portrait est un disque de ce rayon. La mise en page s'en sert pour que les portraits ne se chevauchent pas. */
export function nodeRadius(c: Pick<MapCharacter, "id" | "weight">): number {
  return c.id === "luffy" ? 3.1 : c.weight === 3 ? 2.4 : c.weight === 2 ? 1.8 : 1.4;
}

/** Marge entre deux portraits (anneau de couleur compris). */
const NODE_PAD = 1.3;
/** Dans la relaxation finale, la profondeur compte moitié moins : le graphe se lit de face. */
const Z_WEIGHT = 0.5;

interface Body {
  id: string;
  mass: number;
  radius: number;
  pos: Vec3;
  vel: Vec3;
  force: Vec3;
  anchor: Vec3;
  pinned: boolean;
}

/** Affiliation finale d'un personnage (celle où il se range sur la carte). */
function finalGroup(group: GroupId, changes: ReadonlyArray<readonly [number, GroupId]>): GroupId {
  return changes.length ? changes[changes.length - 1][1] : group;
}

/** Positions de tous les personnages (visibles ou non) ; calcul instantané, ~120 corps. */
export function computeLayout(): Map<string, Vec3> {
  const bodies: Body[] = [];
  const byId = new Map<string, Body>();

  // Couronne de l'équipage, dans l'ordre d'arrivée.
  const crew = CHARACTERS.filter((c) => CREW_IDS.has(c.id) && c.id !== "luffy").sort(
    (a, b) => (a.groupFrom[a.groupFrom.length - 1]?.[0] ?? 0) - (b.groupFrom[b.groupFrom.length - 1]?.[0] ?? 0),
  );
  const crewSlot = new Map<string, number>(crew.map((c, i) => [c.id, i]));

  for (const c of CHARACTERS) {
    const random = rng(hash(c.id));
    const group = finalGroup(c.group, c.groupFrom);
    const anchor = ANCHORS[group];
    const slot = crewSlot.get(c.id);
    const isLuffy = c.id === "luffy";
    const angle = slot === undefined ? 0 : -Math.PI / 2 + (slot / crew.length) * Math.PI * 2;
    const pos: Vec3 =
      slot !== undefined
        ? { x: Math.cos(angle) * CREW_RING, y: Math.sin(angle) * CREW_RING, z: slot % 2 === 0 ? 2.5 : -2.5 }
        : isLuffy
          ? { x: 0, y: 0, z: 0 }
          : {
              x: anchor.x + (random() - 0.5) * 34,
              y: anchor.y + (random() - 0.5) * 34,
              z: anchor.z + (random() - 0.5) * 26,
            };
    const body: Body = {
      id: c.id,
      mass: c.weight === 3 ? 3 : c.weight === 2 ? 1.8 : 1,
      radius: nodeRadius(c),
      pos,
      vel: { x: 0, y: 0, z: 0 },
      force: { x: 0, y: 0, z: 0 },
      anchor,
      pinned: isLuffy || slot !== undefined,
    };
    bodies.push(body);
    byId.set(c.id, body);
  }

  // Un ressort par lien, d'après son état final (le plus récent connu).
  const springs: Array<{ a: Body; b: Body; length: number }> = [];
  for (const rel of RELATIONS) {
    const a = byId.get(rel.a);
    const b = byId.get(rel.b);
    if (!a || !b) continue;
    let type: RelationType | null = null;
    for (const [, value] of rel.steps) if (value) type = value;
    if (type) springs.push({ a, b, length: LENGTH[type] });
  }

  const n = bodies.length;
  for (let it = 0; it < ITERATIONS; it++) {
    const cooling = 1 - it / ITERATIONS;
    const step = 0.35 + 0.65 * cooling;
    for (const body of bodies) body.force.x = body.force.y = body.force.z = 0;

    // Répulsion entre tous les corps.
    for (let i = 0; i < n; i++) {
      const a = bodies[i];
      for (let j = i + 1; j < n; j++) {
        const b = bodies[j];
        const dx = a.pos.x - b.pos.x;
        const dy = a.pos.y - b.pos.y;
        const dz = a.pos.z - b.pos.z;
        const d2 = dx * dx + dy * dy + dz * dz + 1.5;
        const d = Math.sqrt(d2);
        const s = (REPULSION * Math.sqrt(a.mass * b.mass)) / d2 / d;
        const fx = dx * s;
        const fy = dy * s;
        const fz = dz * s;
        a.force.x += fx;
        a.force.y += fy;
        a.force.z += fz;
        b.force.x -= fx;
        b.force.y -= fy;
        b.force.z -= fz;
      }
    }

    // Ressorts des liens.
    for (const { a, b, length } of springs) {
      const dx = b.pos.x - a.pos.x;
      const dy = b.pos.y - a.pos.y;
      const dz = b.pos.z - a.pos.z;
      const d = Math.sqrt(dx * dx + dy * dy + dz * dz) + 1e-6;
      const k = (SPRING * (d - length)) / d;
      a.force.x += dx * k;
      a.force.y += dy * k;
      a.force.z += dz * k;
      b.force.x -= dx * k;
      b.force.y -= dy * k;
      b.force.z -= dz * k;
    }

    // Attraction du camp, puis intégration.
    for (const body of bodies) {
      if (body.pinned) continue;
      body.force.x -= body.pos.x * GRAVITY;
      body.force.y -= body.pos.y * GRAVITY;
      body.force.z -= body.pos.z * GRAVITY * 2;
      body.force.x += (body.anchor.x - body.pos.x) * ANCHOR_PULL;
      body.force.y += (body.anchor.y - body.pos.y) * ANCHOR_PULL;
      body.force.z += (body.anchor.z - body.pos.z) * ANCHOR_PULL * 2;
      for (const axis of ["x", "y", "z"] as const) {
        body.vel[axis] = (body.vel[axis] + body.force[axis] * step) * 0.82;
        body.pos[axis] += Math.max(-4, Math.min(4, body.vel[axis]));
      }
    }
  }

  // Écrasement en profondeur, puis relaxation finale : aucune paire de portraits ne doit se chevaucher.
  for (const body of bodies) body.pos.z *= DEPTH;
  for (let pass = 0; pass < 40; pass++) {
    let moved = false;
    for (let i = 0; i < n; i++) {
      for (let j = i + 1; j < n; j++) {
        const a = bodies[i];
        const b = bodies[j];
        const dx = a.pos.x - b.pos.x;
        const dy = a.pos.y - b.pos.y;
        const dz = a.pos.z - b.pos.z;
        const d = Math.sqrt(dx * dx + dy * dy + dz * dz * Z_WEIGHT * Z_WEIGHT) + 1e-6;
        const gap = a.radius + b.radius + NODE_PAD;
        if (d >= gap) continue;
        moved = true;
        const push = (gap - d) / 2;
        const share = a.pinned ? 0 : b.pinned ? 2 : 1;
        const shareB = b.pinned ? 0 : a.pinned ? 2 : 1;
        a.pos.x += (dx / d) * push * share;
        a.pos.y += (dy / d) * push * share;
        a.pos.z += (dz / d) * push * share;
        b.pos.x -= (dx / d) * push * shareB;
        b.pos.y -= (dy / d) * push * shareB;
        b.pos.z -= (dz / d) * push * shareB;
      }
    }
    if (!moved) break;
  }

  const out = new Map<string, Vec3>();
  for (const body of bodies) out.set(body.id, { x: body.pos.x, y: body.pos.y, z: body.pos.z });
  return out;
}

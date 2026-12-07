"""
Construit les îles de la carte de l'équipage.

    blender -b -P tools/islands/build.py -- foosha shells        # ces îles
    blender -b -P tools/islands/build.py -- all                  # toutes
    blender -b -P tools/islands/build.py -- foosha --preview     # avec un aperçu dans tools/islands/preview/
    blender -b -P tools/islands/build.py -- foosha --dry         # aperçu seul, sans toucher au modèle publié

Chaque île est décrite par `models/<id>.py` (une fonction `build(k)`), et produit :
  - public/models/islands/<id>.glb     le modèle, compressé (Draco) ;
  - tools/islands/meta/<id>.json       son gabarit (rayon, hauteur, contour de la rive) ;
  - src/data/crew-map/island-models.ts la table lue par la carte, refaite à partir de tous les gabarits.
"""

import importlib
import json
import os
import sys
import tempfile
import traceback

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
sys.path.insert(0, HERE)

from lib import Kit  # noqa: E402

GLB_DIR = os.path.join(ROOT, "public", "models", "islands")
META_DIR = os.path.join(HERE, "meta")
PREVIEW_DIR = os.path.join(HERE, "preview")
MANIFEST = os.path.join(ROOT, "src", "data", "crew-map", "island-models.ts")


def available():
    return sorted(f[:-3] for f in os.listdir(os.path.join(HERE, "models")) if f.endswith(".py") and not f.startswith("_"))


def build(island_id, preview, dry, views):
    module = importlib.import_module(f"models.{island_id}")
    kit = Kit(island_id)
    module.build(kit)
    camera = dict(getattr(module, "CAMERA", {}))
    previews = []
    if preview:
        for name, extra in views:
            suffix = "" if name == "main" else f"-{name}"
            previews.append((os.path.join(PREVIEW_DIR, f"{island_id}{suffix}.png"), {**camera, **extra}))
    if dry:
        glb = os.path.join(tempfile.gettempdir(), f"ohara-island-{island_id}.glb")
        meta = kit.finish(glb, previews, None)
        os.remove(glb)
    else:
        meta = kit.finish(os.path.join(GLB_DIR, f"{island_id}.glb"), previews, os.path.join(META_DIR, f"{island_id}.json"))
    print(f"[île] {island_id}: {meta['triangles']} triangles, {meta['bytes'] / 1024:.1f} Ko, "
          f"rayon {meta['radius']}, hauteur {meta['top']}")


def write_manifest():
    entries = {}
    for name in sorted(os.listdir(META_DIR)):
        if not name.endswith(".json"):
            continue
        with open(os.path.join(META_DIR, name), encoding="utf-8") as fh:
            meta = json.load(fh)
        if os.path.exists(os.path.join(GLB_DIR, name[:-5] + ".glb")):
            entries[name[:-5]] = {key: meta[key] for key in ("radius", "top", "coast", "version")}
    lines = [
        "// Fichier écrit par tools/islands/build.py : ne pas le modifier à la main.",
        "",
        "/** Gabarit d'une île modelée dans Blender : de quoi poser l'anneau, l'étiquette et l'écume avant que le modèle n'arrive. */",
        "export interface IslandModel {",
        "  radius: number;",
        "  top: number;",
        "  coast: { radius: number; amp: readonly [number, number, number]; phase: readonly [number, number, number] } | null;",
        "  /** Empreinte du fichier, pour que le navigateur ne garde pas une ancienne version. */",
        "  version: string;",
        "}",
        "",
        "export const ISLAND_MODELS: Readonly<Record<string, IslandModel>> = {",
    ]
    for island_id, meta in entries.items():
        lines.append(f"  {island_id}: {json.dumps(meta, separators=(', ', ': '))},")
    lines += ["};", ""]
    with open(MANIFEST, "w", encoding="utf-8", newline="\n") as fh:
        fh.write("\n".join(lines))
    print(f"[île] table mise à jour : {len(entries)} île(s)")


def main():
    args = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else []
    preview = "--preview" in args or "--dry" in args
    dry = "--dry" in args
    views = [("main", {})]
    if "--top" in args:
        views.append(("top", {"polar": 0.35}))
    if "--back" in args:
        views.append(("back", {"azimuth": 3.14159}))
    if "--side" in args:
        views.append(("side", {"azimuth": 1.5708}))
    ids = [a for a in args if not a.startswith("--")]
    if "all" in ids:
        ids = available()
    if not ids:
        print("Îles disponibles :", ", ".join(available()))
        return
    failed = []
    for island_id in ids:
        try:
            build(island_id, preview, dry, views)
        except Exception:
            traceback.print_exc()
            failed.append(island_id)
    if not dry:
        write_manifest()
    if failed:
        print("[île] ÉCHEC :", ", ".join(failed))
        sys.exit(1)


main()

# API chapitres OharaBook

Les chapitres (`local-library/ONE_PIECE_CHAPTERS`, un dossier `scan_OP<n>` par chapitre) sont stockés sur le VPS dans `/var/www/ohara-chapters`.
Un conteneur nginx (`ohara-api`) les expose derrière le Traefik de Coolify, en HTTPS (certificat Let's Encrypt géré par Traefik).

- `https://api.nemosyne.fr` : backend API (`/v1/...`, index JSON).
- `https://scan.nemosyne.fr` : images (`/pages/...`).

Chaque domaine ne répond que pour son préfixe ; les domaines et le routage sont définis dans `compose.yaml` et `/opt/ohara-api/.env` sur le VPS.

## Fonctionnement

| Route | Accès | Contenu |
|---|---|---|
| `GET /v1/chapters.json` | en-tête `X-Api-Key` | `{ chapters: [{ number, pageCount }] }` |
| `GET /v1/chapters/<n>.json` | en-tête `X-Api-Key` | `{ number, folder, pageCount, pages: [{ index, file, width, height }] }` |
| `GET /pages/<dossier>/<fichier>?e=<exp>&s=<sig>` | URL signée | l'image (WebP ou PNG) |

- **Index JSON** : réservé au serveur Next (`src/lib/remote.ts`). La clé d'API n'est jamais envoyée au navigateur.
- **Images** : le navigateur les charge directement sur le VPS, via une URL signée par le serveur Next.
  `sig = base64url(md5("<exp><chemin> <secret>"))` (module `secure_link` de nginx). L'expiration est arrondie au jour :
  l'URL est stable pendant la journée (cache navigateur) et valable de 24 h à 48 h. Signature fausse ou absente : 403 ; expirée : 410.
- Limite de débit sur `/pages/` (30 req/s par IP, rafale de 60).

## Variables d'environnement du front (`.env.local`, jamais committé)

```
OHARA_API_URL=https://api.nemosyne.fr
OHARA_IMAGES_URL=https://scan.nemosyne.fr
OHARA_API_KEY=...
OHARA_SIGNING_SECRET=...
```

Les mêmes variables doivent exister sur l'hébergeur du front en production. Les valeurs sont dans `/etc/ohara/secrets.env` sur le VPS (root uniquement).

## Mettre à jour

**Nouveaux chapitres** : copier le dossier `scan_OP<n>` dans `/var/www/ohara-chapters/`, puis régénérer et envoyer l'index.

```bash
node backend/build-index.mjs            # écrit backend/dist/v1/...
scp -r backend/dist/v1 ubuntu@<vps>:/var/www/ohara-api/
```

**Pages de crédits « Manga Moins »** : elles ne sont pas supprimées du disque mais exclues de l'index (`backend/credit-pages.json`, lu par `build-index.mjs`). Après l'ajout de nouveaux chapitres, relancer `node backend/find-credit-pages.mjs` (plusieurs minutes) puis régénérer l'index. Détection : grand fond vert, ou même image qui revient dans au moins 3 chapitres. Pour réafficher ces pages, vider la liste (`[]`) et reconstruire.

**Visuels des arcs** (fonds des cartes d'arc, `/covers/arcs/<id-de-l-arc>.webp`) : générés depuis les pages couleur du dossier local, une page par arc (modifiable dans `backend/arc-art-overrides.json`).

```bash
node backend/build-arc-art.mjs          # écrit backend/dist/covers/arcs/
scp -r backend/dist/covers/arcs ubuntu@<vps>:/var/www/ohara-api/covers/
```

**Portraits des personnages** (carte de l'équipage, `/portraits/<id>.webp`) : bustes de 192 × 192 px recadrés depuis les illustrations d'[AniList](https://anilist.co) (API GraphQL publique, sans clé). La fiche AniList de chaque personnage et les recadrages particuliers sont dans `backend/character-portraits.json` ; les originaux téléchargés sont gardés dans `backend/dist/.cache/anilist/`. Le site réécrit `/portraits/*` vers `<OHARA_IMAGES_URL>/covers/characters/*` (même origine, indispensable pour les textures WebGL) ; tant qu'une image manque, la pastille retombe sur les initiales.

```bash
node backend/build-character-portraits.mjs   # écrit backend/dist/covers/characters/
scp -r backend/dist/covers/characters ubuntu@<vps>:/var/www/ohara-api/covers/
```

Nouveau personnage sur la carte : l'ajouter dans `src/data/crew-map/characters.ts`, renseigner son identifiant AniList dans `backend/character-portraits.json`, relancer le script puis renvoyer le dossier.

Pensez aussi à mettre à jour `chapterCount` de One Piece dans `src/data/catalog.json`.

**Config nginx / secrets** (sur le VPS) :

```bash
sudo bash install-nginx-conf.sh nginx/ohara-api.conf.template /etc/ohara/ohara-api.conf
docker exec ohara-api nginx -s reload
```

**Changer de nom de domaine** : modifier `API_HOST` / `IMAGES_HOST` dans `/opt/ohara-api/.env` sur le VPS, puis `docker compose -f /opt/ohara-api/compose.yaml up -d`, et mettre à jour `OHARA_API_URL` / `OHARA_IMAGES_URL`.

**Renouveler les secrets** : modifier `/etc/ohara/secrets.env`, relancer la commande de config ci-dessus, et reporter les nouvelles valeurs dans `.env.local` et chez l'hébergeur du front.

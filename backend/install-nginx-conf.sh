#!/usr/bin/env bash
# À exécuter sur le VPS : génère la config nginx du conteneur à partir du modèle
# et des secrets de /etc/ohara/secrets.env (API_KEY, SIGNING_SECRET).
# Usage : sudo bash install-nginx-conf.sh <modèle> <fichier-de-sortie>
set -euo pipefail
tpl="$1"; out="$2"
. /etc/ohara/secrets.env
sed -e 's/\r$//' -e "s/__API_KEY__/$API_KEY/" -e "s/__SIGNING_SECRET__/$SIGNING_SECRET/" "$tpl" > "$out"
# Lisible par l'utilisateur « nginx » du conteneur (lecture seule), pas par les autres comptes.
chmod 644 "$out"

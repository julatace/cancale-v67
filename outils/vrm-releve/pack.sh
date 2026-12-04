#!/usr/bin/env bash
# VRM Relevé — fabrique le zip à installer : UN dossier « vrm-releve » à la racine (règle de Julien).
# Usage : outils/vrm-releve/pack.sh [chemin-du-zip]   (défaut : ./vrm-releve.zip, à côté de l'endroit où on le lance)
# ⚠️ Le zip ne monte JAMAIS dans le dépôt (public) : .gitignore de ce dossier.
set -euo pipefail
ici="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
sortie="${1:-$PWD/vrm-releve.zip}"
case "$sortie" in /*) ;; *) sortie="$PWD/$sortie" ;; esac
tmp="$(mktemp -d)"
trap 'rm -rf "$tmp"' EXIT
mkdir "$tmp/vrm-releve"
for f in manifest.json background.js regle.js page.js relais.js popup.html popup.js style.css aide.html icone-16.png icone-32.png icone-48.png icone-128.png; do
  cp "$ici/$f" "$tmp/vrm-releve/$f"
done
rm -f "$sortie"
(cd "$tmp" && zip -qrX "$sortie" vrm-releve)
echo "✓ $sortie ($(unzip -Z1 "$sortie" | wc -l | tr -d ' ') entrées, un dossier : vrm-releve/)"

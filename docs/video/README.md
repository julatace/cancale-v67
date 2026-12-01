# La vidéo de la page d'accueil — tout est prêt pour le jour J (1er déc. 2026)

Julien : « un accueil vraiment incroyable… avec une vidéo explicative à voix magnifique ». La vidéo se
tournera quand l'app sera finie ; la page est déjà prête à l'accueillir.

| quoi | où |
|---|---|
| Script de la voix off (~2 min, français) | `script-voix-off.md` |
| Découpage plan par plan + liste de tournage | `decoupage.md` |
| Échantillons de voix (10 s chacun, faits en local) | `echantillons/*.mp3` |
| La section de la page (lecteur, fenêtre, transcription) | `src/accueil/AccueilVideo.jsx` |
| **La seule constante à remplir** | `src/accueil/video.js` |
| Le contrôle | `node scripts/audit-accueil-video.cjs --mutation` |

En attendant : la section montre le **film de 45 s** (40 s réelles, sans voix, sous-titré, tourné dans l'app actuelle
en mode exemple — `scripts/films/accueil-video.cjs`), jamais un lecteur vide.

## La voix — sans frais à l'usage, sans clé (CLAUDE.md §2.9)
Deux chemins, au choix de Julien.

### A. La voix de Julien, au téléphone (recommandé si sa voix lui plaît : la plus chaleureuse, la plus vraie)
- Pièce petite et meublée (rideaux, canapé, vêtements) ; jamais une cuisine ni une salle de bains (écho).
- iPhone à 20–30 cm de la bouche, légèrement de côté (pas de souffle sur le micro), mode avion.
- App « Dictaphone » : réglages → Qualité audio → **Sans perte** ; enregistrer **bloc par bloc** (les 9 blocs du
  script), 3 prises chacun, une seconde de silence avant et après.
- Lire debout, sourire en parlant, ralentir : ~135 mots par minute. Boire de l'eau, pas de lait.
- Ensuite (montage, gratuit) : `ffmpeg -i bloc.m4a -af "highpass=f=80,afftdn=nf=-25,loudnorm=I=-16:TP=-1.5:LRA=11" bloc.wav`.

### B. Une synthèse vocale libre qui tourne en LOCAL (aucun service, aucune clé)
Échantillons faits ici, sur la machine, avec la phrase : « Bonjour. Avec VRM, chaque matin commence au calme… »
| fichier | moteur | voix | licences | remarque |
|---|---|---|---|---|
| `echantillons/kokoro-siwis-pose.mp3` | Kokoro-82M (modèle Apache-2.0) via `kokoro-onnx` (MIT), int8 | `ff_siwis`, vitesse 0,88 | voix entraînée sur le corpus SIWIS (CC BY 4.0 : citer « SIWIS French Speech Synthesis Database » dans les mentions) | la plus posée |
| `echantillons/kokoro-siwis-naturel.mp3` | idem | `ff_siwis`, vitesse 1,0 | idem | débit naturel |
| `echantillons/piper-siwis-medium.mp3` | Piper (`piper-tts`, GPL-3.0 — le programme ; le son produit est libre d'usage) | `fr-siwis-medium` (version v0.0.2 des voix Piper, CC BY 4.0) | idem | ⚠️ la seule voix Piper téléchargeable ici (Hugging Face est bloqué par le réseau de la machine) est l'ancienne : les voyelles nasales (« an », « on », « in ») sont abîmées ; une voix plus récente (`fr_FR-siwis-medium`, `fr_FR-tom-medium`, `fr_FR-upmc-medium`) se télécharge sur Hugging Face depuis un autre ordinateur |
Les deux moteurs utilisent espeak-ng (GPL-3.0) pour la phonétique, en local. Aucune donnée ne quitte la machine.
Fabriquer la voix complète : `python kokoro.py` (exemple dans « Pipeline ») bloc par bloc, puis la même chaîne
`loudnorm` que pour la voix de Julien.

## La musique — libre de droits, licence vérifiée AU MOMENT du téléchargement
Rien n'a été téléchargé (le choix est esthétique, il revient à Julien). Deux sources sûres :
- **Kevin MacLeod (incompetech.com)** : licence **CC BY 4.0** — attribution obligatoire (« Musique : <titre>,
  Kevin MacLeod (incompetech.com), CC BY 4.0 ») dans le pied de la page ou les mentions légales.
- **Pixabay Music** : « Pixabay Content License » — usage commercial permis sans attribution, mais pas de revente du
  morceau seul ; garder la capture de la page de licence du morceau.
Ranger la preuve (page de licence en PDF, date, lien) dans `docs/video/licences/` avant le montage. Ambiance
conseillée : piano ou guitare légère, 80–100 BPM, sans voix, mixée à −22 LUFS sous la voix (« ducking »).

## Pipeline (tout en local, gratuit)
1. **Tournage** : un script `scripts/films/accueil-2min.cjs` sur le modèle de `scripts/films/accueil-video.cjs`
   (classe `Film` de `scripts/films/_commun.cjs` : app construite, mode exemple, monde inventé, caméra, onde du doigt),
   un plan par ligne de `decoupage.md`, en 1920 × 1080 et 1080 × 1920.
2. **Voix** : bloc par bloc (A ou B), normalisée `loudnorm=I=-16:TP=-1.5`.
3. **Montage** (ffmpeg) : plans bout à bout, voix calée par bloc, musique en dessous avec
   `sidechaincompress` (la musique baisse quand la voix parle), fondus de 300 ms.
4. **Sous-titres** : les phrases du script, horodatées par bloc ⇒ `*.vtt` en fr (puis en, es, it, de, traduits
   comme le reste de l'app, `tr()`), une phrase par réplique.
5. **Exports** : MP4 H.264 (`-c:v libx264 -crf 23 -preset slow -movflags +faststart -c:a aac -b:a 128k`), WebM
   (`-c:v libvpx-vp9 -crf 34 -b:v 0 -c:a libopus`), affiche WebP (une image du plan 2, aux dimensions de la vidéo).
6. **Mise en ligne** : copier dans `public/accueil/`, remplir `src/accueil/video.js` (`etat: 'definitive'`,
   `voix: true`, chemins, `duree`, `largeur`, `hauteur`, `sousTitres`), lancer `node scripts/audit-accueil-video.cjs
   --mutation` et le banc `scripts/bancs/accueil.cjs`, puis regarder la section sur iPhone et ordinateur.
   ⚠️ Poids : `scripts/audit-aide-videos.cjs` borne chaque fichier vidéo de `public/` à 1,5 Mo — une vidéo de 2 min
   en 1080p le dépassera : décider alors de la borne (ou d'un hébergement des fichiers lourds hors du dépôt public).

Exemple Kokoro (local) :
```python
import soundfile as sf
from kokoro_onnx import Kokoro            # pip install kokoro-onnx soundfile
k = Kokoro("kokoro-v1.0.int8.onnx", "voices-v1.0.bin")   # fichiers des « releases » GitHub de kokoro-onnx
s, sr = k.create("Le matin, tu ouvres VRM.", voice="ff_siwis", speed=0.9, lang="fr-fr")
sf.write("bloc-2.wav", s, sr)
```

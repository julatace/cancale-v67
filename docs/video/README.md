# La vidéo de la page d'accueil — tout est prêt pour le jour J (1er déc. 2026)

Julien : « un accueil vraiment incroyable… avec une vidéo explicative ». Décision du 1er déc. : une vraie voix humaine
(a) ou une version sans voix, en musique et grands textes (b) — aucune voix de synthèse. La vidéo se
tournera quand l'app sera finie ; la page est déjà prête à l'accueillir.

| quoi | où |
|---|---|
| Script de la voix off (~2 min, français) | `script-voix-off.md` |
| Découpage plan par plan + liste de tournage | `decoupage.md` |
| La section de la page (lecteur, fenêtre, transcription) | `src/accueil/AccueilVideo.jsx` |
| **La seule constante à remplir** | `src/accueil/video.js` |
| Le contrôle | `node scripts/audit-accueil-video.cjs --mutation` |

En attendant : la section montre le **film de 45 s** (40 s réelles, sans voix, sous-titré, tourné dans l'app actuelle
en mode exemple — `scripts/films/accueil-video.cjs`), jamais un lecteur vide.

## Deux chemins (décision de Julien, 1er déc. : aucune voix de synthèse)
Le lecteur marche dans les deux cas : `son: true` (la vidéo a une piste audio, lue avec le son), `voix: true`
seulement pour le chemin (a) — `audit-accueil-video.cjs` le vérifie.

### (a) Une vraie voix humaine
**Soit Julien, au téléphone** (la plus vraie) :
- Pièce petite et meublée (rideaux, canapé, vêtements) ; jamais une cuisine ni une salle de bains (écho).
- iPhone à 20–30 cm de la bouche, légèrement de côté (pas de souffle sur le micro), mode avion.
- App « Dictaphone » : réglages → Qualité audio → **Sans perte** ; enregistrer **bloc par bloc** (les 9 blocs du
  script), 3 prises chacun, une seconde de silence avant et après. Lire debout, sourire, ~135 mots par minute.
- Nettoyage (gratuit) : `ffmpeg -i bloc.m4a -af "highpass=f=80,afftdn=nf=-25,loudnorm=I=-16:TP=-1.5:LRA=11" bloc.wav`.

**Soit un comédien voix off, payé une seule fois** — brief prêt à envoyer :

> **Objet : voix off, vidéo de présentation d'une app (2 min, français)**
> Bonjour, je cherche une voix pour la vidéo de présentation de VRM, une application qui aide les revendeurs en
> ligne (Vinted, Leboncoin, eBay, Vestiaire) à gérer leurs colis, leurs numéros de rangement et leur compta.
> - **Ton** : chaleureux, posé, proche ; on tutoie l'auditeur. Ni publicité criée, ni voix de répondeur. Des
>   silences entre les phrases. Référence d'ambiance : les films produit sobres et calmes.
> - **Voix** : française, timbre naturel (homme ou femme, à votre proposition), 25–45 ans à l'oreille.
> - **Durée** : ~2 min, ~270 mots, 9 blocs courts (script joint : `script-voix-off.md`).
> - **Livraison** : **WAV 48 kHz, 24 bits, mono**, un fichier par bloc (`bloc-1.wav` … `bloc-9.wav`) + un fichier
>   complet ; voix sèche (sans musique, sans effets), 0,5 s de silence en tête et en fin de chaque fichier ;
>   niveau autour de −16 LUFS, crêtes sous −1 dBTP.
> - **Prises** : une prise principale + une alternative pour les blocs 1 et 9 ; une série de corrections incluse.
> - **Droits d'usage** : **cession pour le web, monde entier, durée illimitée** — page d'accueil vrm.center,
>   centre d'aide, réseaux sociaux, fiches des boutiques d'extensions ; pas de télévision, radio ni affichage.
>   Une facture avec mention de la cession.
> - **Budget et délai** : merci d'indiquer votre forfait (une seule fois, sans redevance) et votre délai.
> Merci !

### (b) Sans voix : musique et grands textes à l'écran
Comme les films produit sobres : l'app montrée en grand, une phrase courte par plan, en très grand, au centre ou
en bas (Inter 700, 64–96 px en 1080p, approche serrée, apparition en fondu + 8 px), musique continue.
- Les textes à l'écran = les titres du découpage (`decoupage.md`, colonne « texte à l'écran »), une idée par plan,
  4 à 6 mots ; aucun prix, aucune durée d'essai dans la vidéo (une vidéo publiée ne se met pas à jour).
- Langues : textes **incrustés en français** + les mêmes textes en **pistes WebVTT** (en, es, it, de), affichées par
  le lecteur dans la langue de la page ; ou une vidéo par langue si Julien préfère (5 fichiers, même constante).
- Dans `src/accueil/video.js` : `son: true`, `voix: false`.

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
2. **Son** : (a) la voix, bloc par bloc, normalisée `loudnorm=I=-16:TP=-1.5` ; (b) la musique seule, à −14 LUFS.
3. **Montage** (ffmpeg) : plans bout à bout, voix calée par bloc, musique en dessous avec
   `sidechaincompress` (la musique baisse quand la voix parle), fondus de 300 ms.
4. **Sous-titres** : les phrases du script, horodatées par bloc ⇒ `*.vtt` en fr (puis en, es, it, de, traduits
   comme le reste de l'app, `tr()`), une phrase par réplique.
5. **Exports** : MP4 H.264 (`-c:v libx264 -crf 23 -preset slow -movflags +faststart -c:a aac -b:a 128k`), WebM
   (`-c:v libvpx-vp9 -crf 34 -b:v 0 -c:a libopus`), affiche WebP (une image du plan 2, aux dimensions de la vidéo).
   Chemin (b) : textes incrustés au montage (`drawtext`, ou une scène HTML filmée par Playwright, plus nette).
6. **Mise en ligne** : copier dans `public/accueil/`, remplir `src/accueil/video.js` (`etat: 'definitive'`,
   `son: true`, `voix: true` pour (a) ou `false` pour (b), chemins, `duree`, `largeur`, `hauteur`, `sousTitres`), lancer `node scripts/audit-accueil-video.cjs
   --mutation` et le banc `scripts/bancs/accueil.cjs`, puis regarder la section sur iPhone et ordinateur.
   ⚠️ Poids : `scripts/audit-aide-videos.cjs` borne chaque fichier vidéo de `public/` à 1,5 Mo — une vidéo de 2 min
   en 1080p le dépassera : décider alors de la borne (ou d'un hébergement des fichiers lourds hors du dépôt public).

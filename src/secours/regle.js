// ═══════════════════════════════════════════════════════════════════════════
// LE MODE SECOURS — la règle (22 déc., lot lancement-secours)
// ═══════════════════════════════════════════════════════════════════════════
// Demandé pour le lancement (conversation B, 22 déc.) : « si Vinted bloque l'extension, VRM reste en lecture, dit quoi faire
// et reprend seul ». Règle PURE (aucune lecture, aucun rendu, aucune langue) : elle lit les lignes `ext_appareil_*` du
// vendeur DÉJÀ lues par la source de la porte (`SourceAgir`, src/App.jsx — projection de `requeteConnexions`) et rend UN
// état, ou null. Le dessin : src/secours/BandeauSecours.jsx ; la porte des gestes : src/agir/peutAgir.js (code `page`).
//
// CE QUI MET EN SECOURS (Vinted seulement — le lancement est « Vinted seul », décision de Julien du 22 déc.) :
//   · `verification` : l'extension s'est arrêtée sur un contrôle de Vinted (arrêt `captcha`). ⚠️ L'arrêt au captcha est
//     INTOUCHABLE (CLAUDE.md §3) : VRM ne le passe jamais, ne relance rien ; c'est le vendeur qui ouvre vinted.fr ;
//   · `session`      : la session Vinted de ce navigateur a expiré (arrêt `session`) ;
//   · `page`         : Vinted a changé sa page — l'extension a refusé un geste faute de trouver ce qu'elle attendait
//     (arrêts `champ-introuvable`, `supprimer-confirmation-ambigu`) ⇒ `sorte: 'geste'` ; ou la vigie des adresses
//     (`data.vc`, ext. `vigievinted`, branche claude/detecteur-vinted-22dec) a vu une réponse de Vinted changer de forme,
//     pas encore revenue ⇒ `sorte: 'lecture'` ;
//   · `frein`        : Vinted a refusé des demandes (403 / 429) et l'extension a posé SA pause (arrêt `pause`).
// Un arrêt compte 30 min (`ARRET_RECENT_MS`, la même durée que la porte) ; un écart de la vigie compte 6 h tant que le
// navigateur qui l'a vu a été vu lui-même dans ces 6 h. Passé ce temps, plus rien : VRM « reprend seul » (l'extension a
// republié sa fiche sans arrêt, ou rien n'a été revu).
// Priorité : verification → session → page (geste, puis lecture) → frein (le geste du vendeur d'abord, l'attente en dernier).
// « Pas su » (lignes en cours de lecture, lecture ratée) ⇒ null : rien n'est affirmé, ni panne ni « tout va bien ».
// Exécutée par scripts/audit-mode-secours.cjs et le banc scripts/bancs/mode-secours.cjs.
// ═══════════════════════════════════════════════════════════════════════════

export const SECOURS_ARRET_MS = 30 * 60000;
export const SECOURS_VIGIE_MS = 6 * 3600000;
export const CODES_SECOURS = Object.freeze(['verification', 'session', 'page', 'frein']);
const ARRET_VERS = Object.freeze({ captcha: 'verification', session: 'session', pause: 'frein', 'champ-introuvable': 'page', 'supprimer-confirmation-ambigu': 'page' });
const RANG = { verification: 0, session: 1, page: 2, frein: 4 };
const RE_VIGIE_CH = /^(?:statut:(?:400|404|410)|pas-json|cle-disparue:[a-z_]+(?:\[\])?(?:\.[a-z_]+)?|type-change:[a-z_]+(?:\[\])?(?:\.[a-z_]+)?:[a-z]{2,10}>[a-z]{2,10})$/;

const str = (v) => String(v == null ? '' : v).trim();
const ms = (v) => { const t = Number(v); return Number.isFinite(t) && t > 1e11 && t < 1e14 ? t : null; };
const obj = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : null);
const siteVinted = (s) => { const x = str(s).toLowerCase(); return x === '' || x === 'vinted'; };

// rows : undefined (on lit) · null (pas su) · [lignes ext_appareil_* : { id, atMs, arret, vc }].
// Rend null, ou { code, sorte, at, appareil } — `sorte` : 'geste' | 'lecture' pour `page`, '' sinon.
// (24 déc., bulle-forme-24dec) `vigie: false` : sans les écarts de LECTURE de la vigie — la pastille flottante ne les dit plus
// (rien à faire de son côté : ils sont dits à leur place, avec leur effet concret, src/secours/vigieLecture.js).
export function etatSecours({ rows, maintenant = Date.now(), vigie = true } = {}) {
  if (!Array.isArray(rows)) return null;
  const t0 = Number(maintenant) || Date.now();
  let meilleur = null;
  const garder = (e) => {
    const r = RANG[e.code] + (e.code === 'page' && e.sorte === 'lecture' ? 1 : 0);
    const rm = meilleur ? RANG[meilleur.code] + (meilleur.code === 'page' && meilleur.sorte === 'lecture' ? 1 : 0) : 99;
    if (r < rm || (r === rm && e.at > meilleur.at)) meilleur = e;
  };
  for (const row of rows) {
    const r = obj(row); if (!r) continue;
    const appareil = str(r.id).replace(/^ext_appareil_/, '');
    if (!/^[0-9a-f]{6,32}$/.test(appareil)) continue;
    // 1. L'arrêt nommé par l'extension (5.448) : récent, sur Vinted.
    const a = obj(r.arret);
    const at = a ? ms(a.at) : null;
    if (a && at != null && t0 - at >= 0 && t0 - at < SECOURS_ARRET_MS && siteVinted(a.site)) {
      const code = ARRET_VERS[str(a.code)];
      if (code) garder({ code, sorte: code === 'page' ? 'geste' : '', at, appareil });
    }
    // 2. La vigie : un écart pas revenu, revu dans les 6 h, par un navigateur vu dans les 6 h.
    const vu = ms(r.atMs);
    const vc = Array.isArray(r.vc) ? r.vc : [];
    if (vigie && vu != null && t0 - vu < SECOURS_VIGIE_MS) {
      for (const x of vc) {
        const e = obj(x); if (!e) continue;
        const dern = ms(e.dern);
        if (dern == null || e.rev != null || !RE_VIGIE_CH.test(str(e.ch))) continue;
        if (t0 - dern >= 0 && t0 - dern < SECOURS_VIGIE_MS) garder({ code: 'page', sorte: 'lecture', at: dern, appareil });
      }
    }
  }
  return meilleur;
}

// La porte des gestes (src/agir/peutAgir.js) : Vinted a changé une page OÙ l'extension agit ⇒ aucun geste Vinted ne part
// tant que l'arrêt est récent (lecture claire). Les autres codes sont déjà jugés par navigateur dans la porte.
export function secoursCoupeGestes(etat) {
  return !!(etat && etat.code === 'page' && etat.sorte === 'geste');
}

// Ce que le dessin affiche : la clé de la phrase, la clé du « Pourquoi ? », et le geste (ou null : ça reprend seul).
export function texteSecours(etat) {
  if (!etat || !CODES_SECOURS.includes(etat.code)) return null;
  const k = etat.code === 'page' ? 'page.' + (etat.sorte === 'lecture' ? 'lecture' : 'geste') : etat.code;
  return {
    cle: 'secours.' + k + '.phrase',
    pourquoi: 'secours.' + k + '.pourquoi',
    geste: etat.code === 'verification' || etat.code === 'session' ? 'ouvrir-vinted' : null,
  };
}

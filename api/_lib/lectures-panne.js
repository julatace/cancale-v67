// api/_lib/lectures-panne.js
// ────────────────────────────────────────────────────────────────────────────
// (24 déc.) « LECTURE VINTED EN PANNE » — AU PROPRIÉTAIRE DE VRM, LUI SEUL, VITE.
// Depuis la garde de fraîcheur du 24 déc. (api/_lib/garde-fraicheur.js, `avecGeste`), une vraie cassure « Vinted a changé
// une page » ne sonne plus chez les vendeurs : ils n'ont rien à faire (§2.7). Mais celui qui corrige (table de routes
// signée de la config distante, nouvelle version de l'extension) doit le savoir dans l'heure, pas au rapport du matin.
//
// LA SOURCE (vérifiée dans vinted-sync-extension/background.js, `noterPanneLecture` / `pannesPourFiche`, 5.613 `autodiag`) :
// le champ `pl` de chaque ligne `ext_appareil_{id}` (UNE par navigateur, colonne `owner` = le vendeur) :
//   [{ c: clé de la lecture, s: code (404, 410, 403, 'forme', 'geste'…), p: chemin ramené à sa forme (chiffres ⇒ {n}),
//      n: échecs dans les 24 h, d: première fois signalée (ms), at: dernier échec (ms), v: version }]
// Une entrée n'y entre qu'au 3e échec en 24 h, et en SORT dès que la lecture revient (`panneLectureRevenue` republie la
// fiche). Aucun n° de compte, aucun pseudo, aucune valeur lue. (Les compteurs `diag` du jour disent la même chose, mais
// sans heure ni chemin : impossibles à regrouper sur une heure sans faux réveil — `pl` est leur résumé daté.)
//
// LA RÈGLE :
//   · fenêtre d'UNE heure : seul un échec dont `at` a moins d'1 h compte (une fiche plus publiée vieillit seule) ;
//   · seulement ce qui dit « la page a changé » : 404, 410, forme inconnue. JAMAIS un 403/429/401/5xx (Vinted freine CE
//     compte — décision du 17 déc., `ALERTE_MODERATION=false`), ni « geste » (un geste pour le vendeur), ni la ROUTE MORTE
//     abandonnée (`/api/v2/my_orders`, morte depuis le 23 nov., que l'extension essaie encore avant la nouvelle liste) ;
//   · regroupé par clé · code · chemin ; À PARTIR DE 2 VENDEURS DIFFÉRENTS (colonne `owner`) ⇒ un incident.
//     Un seul vendeur : son compte, pas Vinted — rien.
// UNE NOTIFICATION PAR INCIDENT : la clé est RÉSERVÉE dans le mémo `vrm_lectures_panne_dites` du propriétaire
// (comparer-et-échanger sur `rev`, comme `vrm_arret_dit`) AVANT d'envoyer ; déjà là ⇒ rien. L'incident reste tant qu'un
// vendeur au moins le voit encore ; plus personne ⇒ résolu, le mémo est nettoyé ; revenu ⇒ nouvel incident (nouvelle
// `ouvertLe`, nouvelle clé d'envoi). La nuit (22 h – 8 h, Paris, horloge `instantNotif`) : rangée sans sonner.
// « PAS SU » (une lecture ratée, un mémo illisible ou pas écrit) ⇒ rien n'est envoyé ; lecture ratée ⇒ rien écrit.
// Le corps ne porte jamais un pseudo ni un n° de compte : la lecture, le code, le nombre de vendeurs, depuis quand.
// Le même regroupement monte dans l'Administration (onglet Fiabilité, api/_lib/admin-technique.js).
// docs/passation/2026-12-24-alerte-proprio.md
// ────────────────────────────────────────────────────────────────────────────

export const MEMO_LECTURES = 'vrm_lectures_panne_dites';
export const FENETRE_MS = 3600e3;                       // regroupé sur 1 h
export const VENDEURS_MIN = 2;                          // 2 vendeurs différents sur la même lecture
export const CODES_CASSE = Object.freeze(['404', '410', 'forme']);
export const ROUTES_MORTES = Object.freeze(['/api/v2/my_orders']);
export const MEMO_MAX = 50;
export const CORPS_MAX = 90;
// Projection seule (jamais `select=data`, §4.4) ; TOUS les vendeurs (clé de service), toutes les pages.
export const REQ_APPAREILS_PL = 'app_data?id=like.ext_appareil_*&select=owner,id,at:data->>atMs,pl:data->pl';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const NEUTRE = '00000000-0000-0000-0000-000000000000';
const num = (v) => { const n = Number(v); return Number.isFinite(n) ? n : 0; };

// PUR. Les lectures en panne sur la dernière heure : [{ cle, c, s, p, vendeurs, depuis (ms), dernier (ms) }], les plus
// touchées d'abord. `null` si la lecture des fiches a raté (« pas su »).
export function lecturesEnPanne(rows, { maintenant = Date.now() } = {}) {
  if (!Array.isArray(rows)) return null;
  const groupes = new Map();
  for (const r of rows) {
    if (!/^ext_appareil_[a-f0-9]{16}$/.test(String((r && r.id) || ''))) continue;
    const owner = String((r && r.owner) || '').toLowerCase();
    if (!UUID.test(owner) || owner === NEUTRE) continue;
    for (const e of Array.isArray(r.pl) ? r.pl : []) {
      if (!e || typeof e !== 'object') continue;
      const c = String(e.c || ''), s = String(e.s == null ? '' : e.s), p = String(e.p || '');
      if (!/^[A-Za-z0-9_]{1,40}$/.test(c) || !/^\/[\w{}./-]{0,119}$/.test(p)) continue;
      if (!CODES_CASSE.includes(s)) continue;                       // 403/429/401/5xx, « geste » : pas une page changée
      if (ROUTES_MORTES.includes(p)) continue;                      // la route morte abandonnée
      const at = num(e.at);
      if (!(at > 0) || maintenant - at > FENETRE_MS || at > maintenant + 5 * 60e3) continue;
      const d = num(e.d) > 0 && num(e.d) <= at ? num(e.d) : at;
      const cle = `${c}|${s}|${p}`;
      const g = groupes.get(cle) || { cle, c, s, p, owners: new Set(), depuis: d, dernier: at };
      g.owners.add(owner); g.depuis = Math.min(g.depuis, d); g.dernier = Math.max(g.dernier, at);
      groupes.set(cle, g);
    }
  }
  return [...groupes.values()].map(({ owners, ...g }) => ({ ...g, vendeurs: owners.size }))
    .sort((a, b) => b.vendeurs - a.vendeurs || a.depuis - b.depuis || (a.cle < b.cle ? -1 : 1));
}

// PUR. Le nouveau mémo et les incidents neufs. `memo` : la donnée lue (null = absente). Rend { data, neufs, finis } ;
// `data` undefined = rien à écrire.
export function decisionLectures({ groupes, memo, maintenant = Date.now() }) {
  const avant = memo && memo.incidents && typeof memo.incidents === 'object' && !Array.isArray(memo.incidents) ? memo.incidents : {};
  const vus = new Map(groupes.map((g) => [g.cle, g]));
  const incidents = {}, neufs = [], finis = [];
  for (const [cle, i] of Object.entries(avant)) {
    const g = vus.get(cle);
    if (!g) { finis.push(cle); continue; }                          // plus personne : résolu, nettoyé
    incidents[cle] = { ...i, vendeurs: g.vendeurs, depuis: Math.min(num(i.depuis) || g.depuis, g.depuis) };   // encore vu : gardé, jamais redit
  }
  for (const g of groupes) {
    if (incidents[g.cle] || g.vendeurs < VENDEURS_MIN) continue;
    incidents[g.cle] = { ouvertLe: maintenant, vendeurs: g.vendeurs, depuis: g.depuis };
    neufs.push({ ...g, ouvertLe: maintenant });
  }
  const change = neufs.length > 0 || finis.length > 0
    || Object.keys(incidents).some((k) => avant[k].vendeurs !== incidents[k].vendeurs || avant[k].depuis !== incidents[k].depuis);
  if (!change) return { data: undefined, neufs, finis };
  const garde = Object.entries(incidents).sort((x, y) => num(y[1].ouvertLe) - num(x[1].ouvertLe)).slice(0, MEMO_MAX);
  return { data: { ...(memo || {}), incidents: Object.fromEntries(garde), at: maintenant }, neufs, finis };
}

// ── LE TEXTE (français ; destiné au propriétaire seul) ──
const NOMS = { commandes_liste_sold: 'Ventes', commandes_liste_purchased: 'Achats', boite: 'Messages' };
const nomLecture = (c) => NOMS[c] || (/^forme_/.test(c) ? `Forme ${c.slice(6)}` : /^lecture_/.test(c) ? c.slice(8) : c);
const heureParis = (t) => { try { return new Intl.DateTimeFormat('fr-FR', { timeZone: 'Europe/Paris', hour: '2-digit', minute: '2-digit' }).format(new Date(t)).replace(':', ' h '); } catch (_) { return ''; } };
const jourParis = (t) => { try { return new Intl.DateTimeFormat('fr-CA', { timeZone: 'Europe/Paris' }).format(new Date(t)); } catch (_) { return ''; } };
const dateCourte = (t) => new Date(t).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', timeZone: 'Europe/Paris' });
export function texteLectures(neufs, maintenant = Date.now()) {
  const l = Array.isArray(neufs) ? neufs : [];
  if (!l.length) return null;
  const g = l[0];
  const quand = jourParis(g.depuis) === jourParis(maintenant) ? heureParis(g.depuis) : `${dateCourte(g.depuis)} ${heureParis(g.depuis)}`;
  const autres = l.length > 1 ? ` (+${l.length - 1} autre${l.length > 2 ? 's' : ''})` : '';
  // Corps ≤ 90 caractères (règle de rédaction, api/_lib/push.js) : l'essentiel d'abord, le chemin raccourci par le DÉBUT
  // (sa fin dit la lecture) ; le chemin entier est dans l'Administration.
  const tete = `${nomLecture(g.c)} · ${g.s} · ${g.vendeurs} vendeurs · depuis ${quand}${autres} · `;
  const place = CORPS_MAX - tete.length;
  let ch = g.p;
  if (ch.length > place) { ch = ch.slice(-(place - 1)); const i = ch.indexOf('/'); ch = '…' + (i >= 0 ? ch.slice(i) : ch); }
  return { title: 'Lecture Vinted en panne', body: place >= 8 ? tete + ch : tete.slice(0, -3) };
}

// ── LE PASSAGE (injecté : la route passe ses lectures, l'audit une fausse base) ──
//   lireAppareils() → lignes | null ; modifierMemo(fn) → true (écrit) | false (rien à écrire) | null (pas su / pas écrit) ;
//   envoyer({ title, body, tag, cle, discret }) ; nuit(horloge) → vrai la nuit (22 h – 8 h, Paris).
export async function passageLecturesPanne({ lireAppareils, modifierMemo, envoyer, nuit, maintenant = Date.now(), horloge = maintenant }) {
  const groupes = lecturesEnPanne(await lireAppareils(), { maintenant });
  if (!groupes) return { fait: false, raison: 'lecture ratée — rien écrit ni envoyé' };
  let d = null;
  const ecrit = await modifierMemo((memo) => { d = decisionLectures({ groupes, memo, maintenant }); return d.data; });
  if (ecrit === null || ecrit === undefined) return { fait: false, raison: 'mémo illisible ou pas écrit — rien envoyé', groupes: groupes.length };
  if (ecrit !== true || !d || !d.neufs.length) return { fait: true, raison: d && d.finis.length ? 'incident résolu — mémo nettoyé' : 'rien de neuf', groupes: groupes.length, neufs: 0, finis: d ? d.finis.length : 0 };
  const tx = texteLectures(d.neufs, maintenant);
  const discret = !!(typeof nuit === 'function' && nuit(horloge));
  let envoi = null;
  try {
    envoi = await envoyer({ ...tx, ...(discret ? { discret: true } : {}), tag: 'vrm-lecture-panne',
      cle: 'lecture-panne:' + d.neufs.map((g) => `${g.cle}@${g.ouvertLe}`).join('|').slice(0, 300) });
  } catch (e) { envoi = { erreur: String((e && e.message) || e).slice(0, 120) }; }
  return { fait: true, raison: 'envoyé', groupes: groupes.length, neufs: d.neufs.length, finis: d.finis.length, sonne: !discret, envoi: envoi && (envoi.coupe || envoi.erreur || envoi.sent) };
}

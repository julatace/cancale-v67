// ═══════════════════════════════════════════════════════════════════════════
// « OBSERVER VINTED » DANS VRM (24 nov., ext. 5.440.3) — la RÈGLE, pure
// ═══════════════════════════════════════════════════════════════════════════
// L'extension (5.440.3, `observation`) note pendant 10 min le chemin que prend la page Vinted quand Julien envoie,
// à la main ou avec un autre outil, un message ou une offre à un favori. La frise est rangée dans
// `observation_vinted_{compte}_{navigateur}` (formes seulement, voir inject.js `<observation-regle>`). Ici : chaque
// entrée dite en une phrase simple (« ouvre la cloche · 12 lignes · clic sur la ligne (lien want_it) · POST
// messaging/main/inquiries 201 · page /inbox/{uuid} »), dans la langue de l'écran (tr). Rien n'est recalculé :
// on dit ce que la ligne porte. Exécutée par scripts/audit-observation-vinted-app.cjs.
// ═══════════════════════════════════════════════════════════════════════════
import { tr } from './i18n/index.js';

// Le « nom » court d'un lien : le mot qui le reconnaît (want_it, messaging, inbox…), jamais la forme entière.
export function motDuLien(forme) {
  const f = String(forme || '');
  if (!f) return '';
  if (/want_it/.test(f)) return 'want_it';
  if (/^[a-z][a-z0-9+.-]*:\/\/messaging/.test(f)) return 'messaging (app)';
  if (/\/inbox\/\{uuid\}/.test(f)) return 'inbox/{uuid}';
  if (/\/notifications?\b/.test(f)) return 'notifications';
  const p = f.replace(/^[^/]*(?=\/)/, '').split('?')[0].split('/').filter(Boolean);
  return p.slice(0, 2).join('/') || f.slice(0, 30);
}
// Le chemin d'une requête, raccourci : sans « /api/v2 » ni hôte, comme Julien le lit.
export function cheminCourt(e) {
  const p = String((e && e.p) || '').replace(/^\/api\/v\d+\//, '').replace(/^\//, '');
  return p || '/';
}
const estCloche = (e) => e && e.k === 'clic' && (/notif|benachrichtigung/.test(String(e.aria || '')) || /notif|bell/i.test(String(e.tid || '')));

// UNE entrée ⇒ { texte, ton } ; ton : 'clic' · 'requete' · 'page' · 'cloche' · 'refus' (statut ≥ 400 ou 0).
export function phraseObservation(e) {
  if (!e || typeof e !== 'object') return null;
  const qui = e.k === 'clic' && e.conf === false ? ' ' + tr('obs.f.script') : '';
  const onglet = Number(e.o) > 1 ? ' · ' + tr('obs.f.onglet', { n: Number(e.o) }) : '';
  if (e.k === 'page') return { ton: 'page', texte: tr('obs.f.page', { p: e.p || '/' }) + onglet };
  if (e.k === 'notifs') return { ton: 'cloche', texte: tr('obs.f.notifs', { n: Number(e.n) || 0 }) + (Number(e.page) > 1 ? ' · ' + tr('obs.f.pageN', { n: Number(e.page) }) : '') + ((e.formes || []).length ? ' · ' + tr('obs.f.liens', { l: [...new Set(e.formes.map(motDuLien))].join(', ') }) : '') + onglet };
  if (e.k === 'cloche') return { ton: 'cloche', texte: tr(e.pourquoi === 'page' ? 'obs.f.lignesPage' : 'obs.f.lignes', { n: Number(e.lignes) || 0 }) + onglet };
  if (e.k === 'defile') return { ton: 'cloche', texte: tr('obs.f.defile', { n: Number(e.lignes) || 0, avant: Number(e.avant) || 0 }) + onglet };
  if (e.k === 'req') {
    const st = Number(e.st) || 0;
    return { ton: st >= 400 || st === 0 ? 'refus' : 'requete', texte: `${e.m || 'GET'} ${e.h ? e.h + ' ' : ''}${cheminCourt(e)} ${st || tr('obs.f.sansReponse')}` + onglet };
  }
  if (e.k === 'clic') {
    if (estCloche(e)) return { ton: 'clic', texte: tr('obs.f.cloche') + qui + onglet };
    if (e.href) return { ton: 'clic', texte: tr('obs.f.clicLien', { l: motDuLien(e.href) }) + qui + onglet };
    if (e.tag === 'textarea' || e.tag === 'input') return { ton: 'clic', texte: tr('obs.f.champ') + qui + onglet };
    const nom = e.aria && e.aria !== '{texte}' ? `« ${e.aria} »` : e.tid ? e.tid : e.tag || '?';
    return { ton: 'clic', texte: tr('obs.f.clic', { quoi: nom }) + qui + onglet };
  }
  return null;
}

// Les entrées dites, dans l'ordre (chacune son `id` : heure + rang) ; deux requêtes identiques qui se suivent (la même lecture deux fois) ⇒ « ×2 ».
export function frisePhrases(ev) {
  const out = [];
  for (const e of Array.isArray(ev) ? ev : []) {
    const p = phraseObservation(e);
    if (!p) continue;
    const prec = out[out.length - 1];
    if (prec && prec.texte === p.texte && p.ton === 'requete') { prec.fois = (prec.fois || 1) + 1; continue; }
    out.push({ t: Number(e.t) || null, id: `${Number(e.t) || 0}-${out.length}`, ...p });   // identité : l'heure de l'entrée et son rang dans la frise
  }
  return out;
}

// ═══ (14 déc., ext. 5.647.0, `obsrecettes`) LA RECETTE DE VRM COMPARÉE À CE QUE VINTED A ACCEPTÉ ═══════════════════════
// L'extension compare (background.js `comparerRecettes`) la FORME des requêtes que la page Vinted envoie quand Julien publie
// ou écrit à un favori LUI-MÊME, à la recette de VRM ; la ligne d'observation porte le verdict (`conformite`). Ici : une
// phrase par geste, rien de recalculé. `null`/absent ⇒ rien à dire (une extension plus ancienne ne compare pas).
//   etat : 'conforme' · 'differente' · 'refusee' (Vinted a refusé son geste : rien à copier) · 'autre-chemin' · 'pas-observe'
const GESTES = ['publication', 'favori'];
// Les clés écrites en entier (audit-traduction : aucune clé fabriquée).
const NOM_GESTE = { publication: () => tr('obs.rc.geste.publication'), favori: () => tr('obs.rc.geste.favori') };
const NOM_ETAT = { conforme: () => tr('obs.rc.etat.conforme'), differente: () => tr('obs.rc.etat.differente'), refusee: () => tr('obs.rc.etat.refusee'), 'autre-chemin': () => tr('obs.rc.etat.autre-chemin'), 'pas-observe': () => tr('obs.rc.etat.pas-observe') };
const NOM_ETAPE = { demande: () => tr('obs.rc.etape.demande'), offre: () => tr('obs.rc.etape.offre'), message: () => tr('obs.rc.etape.message'), photo: () => tr('obs.rc.etape.photo'), brouillon: () => tr('obs.rc.etape.brouillon'), mise_en_ligne: () => tr('obs.rc.etape.mise_en_ligne'), directe: () => tr('obs.rc.etape.directe') };
const etapeDite = (e) => (NOM_ETAPE[e] ? NOM_ETAPE[e]() : String(e || ''));
export function champsDifferents(etapes) {
  const out = [];
  for (const e of Array.isArray(etapes) ? etapes : []) {
    if (!e || e.etat !== 'differente') continue;
    for (const k of e.manquants || []) out.push(tr('obs.rc.manque', { champ: k, etape: etapeDite(e.etape) }));
    for (const k of e.enTrop || []) out.push(tr('obs.rc.enTrop', { champ: k, etape: etapeDite(e.etape) }));
    for (const t of e.types || []) out.push(tr('obs.rc.type', { champ: t.champ, vinted: t.vinted, vrm: t.vrm }));
    const a = e.annonce;
    if (a && !a.pasVu) { for (const k of a.manquants || []) out.push(tr('obs.rc.manque', { champ: k, etape: etapeDite(e.etape) })); for (const k of a.enTrop || []) out.push(tr('obs.rc.enTrop', { champ: k, etape: etapeDite(e.etape) })); }
  }
  return out;
}
export function phrasesConformite(conf) {
  if (!conf || typeof conf !== 'object' || !Array.isArray(conf.gestes)) return [];
  const out = [];
  for (const g of conf.gestes) {
    if (!g || !GESTES.includes(g.geste)) continue;
    const etat = ['conforme', 'differente', 'refusee', 'autre-chemin', 'pas-observe'].includes(g.etat) ? g.etat : 'pas-observe';
    const vues = (g.etapes || []).filter((e) => e && (e.etat === 'conforme' || e.etat === 'differente')).map((e) => etapeDite(e.etape));
    const pasVu = (g.etapes || []).some((e) => e && e.annonce && e.annonce.pasVu);
    out.push({ geste: g.geste, etat, titre: NOM_GESTE[g.geste]() + ' · ' + NOM_ETAT[etat](),
      detail: etat === 'differente' ? champsDifferents(g.etapes) : [],
      sous: [vues.length ? tr('obs.rc.vues', { l: vues.join(', ') }) : '', pasVu ? tr('obs.rc.annoncePasVue') : ''].filter(Boolean).join(' · ') });
  }
  return out;
}

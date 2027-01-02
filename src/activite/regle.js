// ── src/activite/regle.js — CE QUE VRM FAIT EN CE MOMENT, sur tous ses ordinateurs (1er janv. 2027, v25-direct) ─────────────
// Julien : « pour pouvoir voir en temps réel ce qui est fait dans l'application […] quand il y a une action qui est menée, que ce soit
// republication ou pas ». RÈGLE PURE, sans lecture : elle range ce que l'app sait DÉJÀ (`faitsAgir`, src/agir/porte.js) :
//   · l'extension de CE navigateur : `etat.direct.action` (sorte, fait / total, compte, prochain, vérification) ;
//   · chaque ordinateur allumé (ses présences) : l'envoi aux favoris (fait / total, compte), la phrase « … en cours » de son robot
//     (la sorte et le N°, sans compteur : l'extension ne le publie pas), une commande prise (« un geste », sans plus).
// Une action sans nouvelle depuis 3 min n'est plus dite « en cours ». Un même travail vu par deux sources = UNE ligne.
//   activite(F, maintenant) → { code: 'lecture' | 'passu' | 'arret' | 'rien' | 'cours', actions: [{ cle, sorte, fait, total, uid, num,
//     etat: 'cours' | 'prochain' | 'apres' | 'pause' | 'verification', prochain, nav, ici }] }
// « Pas su » n'est jamais « rien » : présences illisibles ou relues il y a trop longtemps, et aucune action vue ⇒ 'passu'.
import { nomAppareil } from '../extension/peutFaire.js';

export const FRAIS_MS = 3 * 60000;
export const LECTURE_MS = 4 * 60000;   // au-delà, la dernière lecture des présences ne dit plus rien de maintenant
const SORTE = { republier: 'republier', favoris: 'favoris', favori: 'favoris', baisse: 'baisse' };
export const SORTES_ACT = Object.freeze(['republier', 'favoris', 'baisse', 'masquer', 'supprimer', 'publier', 'lot', 'message', 'offre', 'reponse', 'agent', 'relance',
  'bordereau', 'vacances', 'evaluation', 'apresvente', 'pause', 'retrait', 'prix', 'autre']);
const sorteDe = (s) => { const x = SORTE[s] || String(s || ''); return SORTES_ACT.includes(x) ? x : 'autre'; };
const str = (v) => String(v == null ? '' : v);
const n = (v) => { const x = Number(v); return Number.isFinite(x) && x > 0 ? Math.round(x) : 0; };
const RANG = { verification: 0, cours: 1, prochain: 2, apres: 2, pause: 3 };   // apres : le message suivant part après l'article en cours

export function activite(F, maintenant = Date.now()) {
  if (!F) return { code: 'lecture', actions: [] };
  if (F.toutArrete && F.toutArrete.on === true) return { code: 'arret', actions: [] };
  const par = new Map(), poser = (a) => { const k = a.sorte + '|' + a.nav0;
    const v = par.get(k) || [...par.values()].find((x) => x.sorte === a.sorte && ((x.uid && x.uid === a.uid) || (x.nav0 === 'ici' && (!x.uid || !a.uid))));
    // Le même travail, sur le même navigateur : la source qui compte (fait / total) gagne, l'autre complète (le N°, le compte).
    if (!v) { par.set(k, a); return; }
    if (!v.total && a.total) { v.fait = a.fait; v.total = a.total; }
    if (!v.uid && a.uid) v.uid = a.uid;
    if (!v.num && a.num) v.num = a.num;
    if (RANG[a.etat] < RANG[v.etat]) v.etat = a.etat; };
  const frais = (ms) => n(ms) > 0 && maintenant - n(ms) < FRAIS_MS;
  const etat = F.ext && F.ext.present ? F.ext.etat : null, d = etat && etat.direct && typeof etat.direct === 'object' ? etat.direct : null;
  const moi = str(etat && etat.ici && etat.ici.appareil);
  const P = Array.isArray(F.presences) ? F.presences.filter((p) => p && frais(p.atMs)) : [];
  const a = d && d.action && typeof d.action === 'object' ? d.action : null;
  if (a && a.actif === true && frais(a.maj) && SORTE[a.sorte]) {
    const attend = !a.enCours && n(a.prochain) > maintenant;
    poser({ sorte: sorteDe(a.sorte), nav0: moi || 'ici', nav: '', ici: true, fait: n(a.fait), total: n(a.total), uid: /^\d{1,20}$/.test(str(a.uid)) ? str(a.uid) : '', num: '',
      prochain: attend ? n(a.prochain) : 0, etat: a.verification ? 'verification' : attend ? 'prochain' : 'cours' });
  }
  for (const p of P) {
    const ici = !!moi && str(p.id) === moi, nav0 = ici ? moi : str(p.id), nav = ici ? '' : nomAppareil(p), base = { nav0, nav, ici };
    const f = p.favoris, avant = par.size;
    if (f && f.actif && (!f.maj || frais(f.maj))) {
      const attend = !f.cours && n(f.prochain) > maintenant;
      poser({ ...base, sorte: 'favoris', fait: n(f.fait), total: n(f.total), uid: str(f.uid), num: '', prochain: attend ? n(f.prochain) : 0,
        etat: f.verification ? 'verification' : f.pause || n(f.vintedJusqua) > maintenant ? 'pause' : attend ? 'prochain' : f.attente === 'apres_repub' ? 'apres' : 'cours' });
    }
    // (2 janv. 2027, Julien : « on ne sait pas du tout quand est-ce que ça part ») les favoris AUTOMATIQUES de ce navigateur (`agentFavoris`,
    //   la même avance que la barre de Favoris) : le prochain et son heure, envoyés / total. En veille, éteint ou à l'arrêt ⇒ rien ne tourne.
    for (const x of (!(f && f.actif) && Array.isArray(p.agentFavoris) ? p.agentFavoris : [])) {
      const v = x && x.avance, q = v && v.prochain && n(v.prochain.at), ralentit = v && v.etat === 'arret' && v.code === 'vinted' && n(v.jusqua) > maintenant;
      if (!v || [...par.values()].some((y) => y.sorte === 'favoris' && y.uid === str(x.uid)) || !(ralentit || (v.etat === 'marche' && ['prochain', 'tri', 'apres_repub'].includes(v.code)))) continue;
      const k = 'favoris|' + nav0 + '|' + str(x.uid), quand = n(v.jusqua) > maintenant ? n(v.jusqua) : q > maintenant ? q : 0;
      par.set(k, { ...base, sorte: 'favoris', fait: n(v.envoyes), total: n(v.total), uid: str(x.uid), num: '', prochain: ralentit ? 0 : quand, etat: ralentit ? 'pause' : v.code === 'apres_repub' ? 'apres' : quand ? 'prochain' : 'cours' });
    }
    const r = p.robot;
    if (r && frais(r.at) && /^m_cours(_|$)/.test(str(r.cle))) poser({ ...base, sorte: sorteDe(r.s), fait: 0, total: 0, uid: '', num: str(r.n), prochain: 0, etat: 'cours' });
    // Une commande prise, sans autre nouvelle de ce navigateur : un geste est en cours, sa sorte n'est pas publiée.
    if (p.enCours && par.size === avant && ![...par.values()].some((x) => x.nav0 === nav0)) poser({ ...base, sorte: 'autre', fait: 0, total: 0, uid: '', num: '', prochain: 0, etat: 'cours' });
  }
  const actions = [...par.values()].map(({ nav0, ...x }) => ({ cle: x.sorte + ':' + nav0 + (x.sorte === 'favoris' && x.uid ? ':' + x.uid : ''), ...x, fait: x.total ? Math.min(x.fait, x.total) : x.fait }))
    .sort((x, y) => RANG[x.etat] - RANG[y.etat] || Number(y.ici) - Number(x.ici) || y.total - x.total);
  if (actions.length) return { code: 'cours', actions };
  if (F.presences === undefined) return { code: 'lecture', actions };
  const vieille = n(F.presencesA) > 0 && maintenant - n(F.presencesA) > LECTURE_MS;
  if (F.presences === null || vieille || (F.ext && F.ext.present && etat === null)) return { code: 'passu', actions };
  return { code: 'rien', actions };
}

// « 3/12 » : celui qui est en train de se faire, jamais au-delà du total.
export const avancement = (a) => (a && a.total > 0 ? { n: Math.min(a.total, a.fait + (a.etat === 'cours' && a.fait < a.total ? 1 : 0)), total: a.total } : null);

// La forme de la pastille selon la place RÉELLE laissée à droite du titre : elle ne resserre jamais le titre.
export const formePastille = (px) => (px >= 190 ? 'texte' : px >= 112 ? 'court' : px >= 76 ? 'compte' : 'rond');

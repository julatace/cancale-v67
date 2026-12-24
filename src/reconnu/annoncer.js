// ══════════════════════════════════════════════════════════════════════════════
//  « J'AI RECONNU TA PAIRE N° X » — L'ÎLE DE RECONNAISSANCE (14 déc. 2026, lot filigrane-dossiers)
// ══════════════════════════════════════════════════════════════════════════════
// Julien : « Si on ne prévient pas l'application qu'on poste sur un compte et que l'extension lit une nouvelle annonce, elle doit
// reconnaître le filigrane et dire à l'utilisateur : "j'ai reconnu que tu as publié l'annonce sur un autre compte, voici le
// numéro" […] Je veux vraiment un accompagnement dans l'application. » — « toujours sous la forme de pop-up, un peu comme la
// Dynamic Island des derniers iPhone ».
//
// LA FORME : l'île dynamique de l'app (src/natif/Ile.jsx, la SEULE — aucun second pop-up). Repliée : le petit robot qui LIT la
// marque puis sourit, « N° 231 reconnu » (et « +2 » s'il y en a d'autres : UNE île, jamais trois). Un toucher la DÉPLIE : une ligne
// par paire (photo, « Republiée sur Marc », « N° 231 gardé », « Lucie → Marc ») et ses gestes : « Compris », « Pas la même paire »,
// « Voir le dossier ». Personne n'y touche : elle se replie et part seule. Glisser vers le haut la ferme.
// UNE FOIS par événement (l'historique « Reconnu par VRM », synchronisé : jamais redit, ni ici ni sur un autre appareil) ; l'app
// en arrière-plan : la notification de l'appareil à la place. La PREMIÈRE fois : la courte explication du filigrane (trois étapes
// animées, src/reconnu/Explication.jsx), un toucher, jamais revue.
// « Pas la même paire » (src/reconnu/regle.js `refuseePour`) : la marque ne relie plus CETTE annonce à CE dossier ; au passage
// suivant, l'annonce reçoit un N° NEUF (à écrire sur son carton) — le N° du dossier n'est donné à personne d'autre (§5).
import { montrerIle, majIle } from '../natif/ile.js';
import { tr } from '../i18n/index.js';
import { ouvrirAtelierVente } from '../atelier/ouvrir.js';
import { classerReconnue, ajouterHistorique, idEvenement, CLE_HISTORIQUE, CLE_REFUS, CLE_EXPLIQUE } from './regle.js';
import { agirMaintenant, envoyerGeste } from '../agir/porte.js';
import { voieCarte, supprimerAncienne, lienAnnonce, phraseToi } from './supprimerAncienne.js';

const str = (v) => String(v == null ? '' : v).trim();
const noter = (mot) => { try { const h = document.documentElement; h.setAttribute('data-reconnu-journal', (h.getAttribute('data-reconnu-journal') || '') + mot + ';'); } catch (_) {} };
// `M` : le module de l'app (load, save) — passé par le banc ; sinon l'app elle-même, chargée à la demande.
const appM = (M) => (M && typeof M.load === 'function' ? Promise.resolve(M) : import('../App.jsx'));

// Les événements à dire, construits par la numérotation : reconnues PAR LA MARQUE (annonces) et conflits.
export function evenementsDe({ reconnues = [], conflits = [], repub = [], numeros = {}, presents = new Set(), fiches = {}, nomCompte = () => '', cle, at = new Date().toISOString() } = {}) {
  const out = [];
  // (16 déc., repub-reconnu — src/reconnu/ancienne.js `aDire`) LA NOUVELLE D'UNE REPUBLICATION À LA MAIN, reconnue PAR SA MARQUE :
  // « N° 12 reconnu » ; et si l'ancienne est PROUVÉE encore en ligne, « L'ancienne annonce est encore en ligne · Supprime-la ».
  for (const r of Array.isArray(repub) ? repub : []) {
    if (!r || !str(r.id) || !str(r.item) || !str(r.numero)) continue;
    const ancienne = !!str(r.ancien);
    out.push({ id: str(r.id), ...(ancienne && str(r.idReconnu) ? { vus: [str(r.idReconnu)] } : {}), sorte: ancienne ? 'ancienne' : 'repub', numero: str(r.numero), item: str(r.item),
      de: '', vers: str(r.uid), deNom: '', versNom: nomCompte(r.uid) || '', ancien: str(r.ancien), compteAncien: str(r.uidAncien) || str(r.uid), siteAncien: str(r.siteAncien) || 'vinted', fiche: '', photo: r.photo || null, titre: str(r.titre).slice(0, 80), ...(r.achat && !ancienne ? { achat: true } : {}), at });
  }
  for (const r of Array.isArray(reconnues) ? reconnues : []) {
    if (!r || r.par !== 'marque' || r.sorte !== 'annonce' || !str(r.numero)) continue;
    const item = str(r.id) || str(r.cible).replace(/^annonce:/, '');
    if (!item) continue;
    const c = classerReconnue({ itemId: item, uid: r.uid, numero: r.numero, numeros, presents, cle });
    const f = fiches[str(r.fiche)] || null;
    const ailleurs = !!(f && ((f.lienLbc && f.lienLbc.adId) || (f.lienVc && f.lienVc.productId) || (f.ebayMarque && f.ebayMarque.itemId)));
    const sorte = c.sorte === 'republiee' ? 'republiee' : ailleurs ? 'aussi' : 'publiee';
    out.push({ id: idEvenement(sorte, item, r.numero), sorte, numero: str(r.numero), item, de: c.de, vers: c.vers, deNom: c.de ? nomCompte(c.de) || '' : '', versNom: nomCompte(c.vers) || '',
      ancien: c.ancien, fiche: str(r.fiche), photo: r.photo || null, titre: str(r.titre).slice(0, 80), at });
  }
  for (const k of Array.isArray(conflits) ? conflits : []) {
    if (!k || !str(k.id) || !str(k.numero)) continue;
    out.push({ id: idEvenement('conflit', k.id, k.numero), sorte: 'conflit', numero: str(k.numero), item: str(k.id), de: '', vers: str(k.uid), deNom: '', versNom: nomCompte(k.uid) || '',
      ancien: '', fiche: str(k.fiche), photo: k.photo || null, titre: str(k.titre).slice(0, 80), at });
  }
  return out;
}

// Les textes d'un événement (≤ 8 mots chacun ; le reste sous « Pourquoi ? » dans « Mes articles »).
export function textesEvenement(e) {
  const n = e.numero, vers = e.versNom || tr('rec.unCompte');
  if (e.sorte === 'republiee') return { t0: tr('rec.republiee', { compte: vers }), t1: tr('rec.garde', { n }), t2: e.deNom ? tr('rec.deVers', { de: e.deNom, vers }) : '' };
  if (e.sorte === 'aussi') return { t0: tr('rec.aussi', { compte: vers }), t1: tr('rec.numero', { n }), t2: '' };
  if (e.sorte === 'conflit') return { t0: tr('rec.conflit'), t1: tr('rec.numero', { n }), t2: tr('rec.conflitSous') };
  // (20 déc.) Sans l'extension prête pour CE compte : la phrase de Julien (« supprime-la toi-même »), jamais un bouton qui n'agit pas.
  if (e.sorte === 'ancienne') return { t0: tr('rec.ancienne'), t1: tr('rec.numero', { n }), t2: e.voie === 'toi' ? phraseToi(e.siteAncien) : tr('rec.ancienneSous') };
  // (24 déc., republication-filigrane) l'achat de l'ancienne a suivi (la reprise copie sa fiche) : « Fiche continuée, achat repris ».
  if (e.sorte === 'repub') return { t0: tr('rec.republiee', { compte: vers }), t1: tr('rec.numero', { n }), t2: e.achat ? tr('rec.ficheContinuee') : '' };
  return { t0: tr('rec.publiee', { compte: vers }), t1: tr('rec.numero', { n }), t2: '' };
}

// SON « Ce n'est pas la même paire » : écrit le refus (synchronisé) et marque l'événement « défait » dans l'historique.
export async function pasLaMemePaire(e, M0 = null) {
  const M = await appM(M0);
  const refus = M.load(CLE_REFUS, {}) || {};
  M.save(CLE_REFUS, { ...refus, [str(e.item)]: { fiche: str(e.fiche), numero: str(e.numero), at: new Date().toISOString() } });
  const h = M.load(CLE_HISTORIQUE, []) || [];
  M.save(CLE_HISTORIQUE, (Array.isArray(h) ? h : []).map((x) => (x && x.id === e.id ? { ...x, defait: new Date().toISOString() } : x)));
  noter('defait');
  montrerIle({ cle: 'reconnu-defait:' + e.item, icone: 'link', t0: tr('rec.numero', { n: e.numero }), t1: tr('rec.defait'), t2: tr('rec.defaitSous'), duree: 4200, attrs: { 'data-reconnu-defait': e.item } });
}

// L'île : repliée (le robot, « N° 231 reconnu », « +2 »), dépliée (une ligne par paire et ses gestes).
export function montrerReconnus(evts, M = null) {
  const l = (Array.isArray(evts) ? evts : []).filter(Boolean);
  if (!l.length) return null;
  const premier = l[0];
  const conflit = l.some((e) => e.sorte === 'conflit');
  const ancienne = l.some((e) => e.sorte === 'ancienne');
  const fin = conflit || ancienne ? 'souci' : l.some((e) => e.sorte === 'republiee' || e.sorte === 'repub') ? 'relie' : 'bien';
  const detail = l.map((e0, i) => {
    // (20 déc., repub-reconnu-20dec) La voie de « Supprimer » : la porte `peutAgir` pour le compte de l'ANCIENNE (src/reconnu/supprimerAncienne.js).
    const e = e0.sorte === 'ancienne' ? { ...e0, voie: voieCarte((() => { try { return agirMaintenant(e0.siteAncien || 'vinted', e0.compteAncien || e0.vers, 'supprimer', 'file'); } catch (_) { return null; } })(), e0.siteAncien || 'vinted') } : e0;
    const t = textesEvenement(e);
    return {
      cle: e.id, photo: e.photo || '', icone: 'tag', t0: t.t0, t1: t.t1, t2: t.t2,
      attrs: { 'data-reconnu-ligne': e.sorte, 'data-reconnu-numero': e.numero, 'data-reconnu-item': e.item, ...(e.sorte === 'ancienne' ? { 'data-reconnu-voie': e.voie, 'data-reconnu-site': e.siteAncien || 'vinted' } : {}) },
      ouvrir: e.sorte === 'ancienne' || e.sorte === 'repub' ? undefined : () => ouvrirAtelierVente({ articles: true, ficheId: e.fiche }),
      // (16 déc., repub-reconnu) L'ancienne encore en ligne : « Voir l'ancienne » ouvre SON annonce sur Vinted (supprimer reste
      // SON clic, confirmé, §3 — rien n'est supprimé d'ici), puis « Compris ».
      actions: e.sorte === 'ancienne' || e.sorte === 'repub' ? [
        // (20 déc.) Extension prête pour CE compte ⇒ « Supprimer » (SA confirmation « sans retour », puis l'extension) ; sinon
        // « Voir l'ancienne » seul (il la supprime lui-même sur Vinted) — rien ne part.
        ...(e.sorte === 'ancienne' && e.voie === 'agir' && lienAnnonce(e.ancien, e.siteAncien) ? [{ forme: 'touche', libelle: tr('rec.supprimer'), faire: () => { noter('supprimer');
          appM(M).then((A) => supprimerAncienne({ ancien: e.ancien, uid: e.compteAncien || e.vers, numero: e.numero, titre: e.titre, nomCompte: e.versNom, site: e.siteAncien || 'vinted' },
            { agir: agirMaintenant, envoyer: envoyerGeste, confirmer: A.askConfirm, load: A.load, save: A.save, dire: (x) => { try { A.toast(x); } catch (_) {} }, appelEbay: A.appelEbay, corpsEbay: A.corpsCompteEbay })).then((r) => noter(r && r.fait ? 'supprime' : 'pas-supprime'), () => noter('pas-supprime')); },
          attrs: { 'data-reconnu-supprimer': e.ancien } }] : []),
        ...(e.sorte === 'ancienne' && e.voie !== 'agir' && lienAnnonce(e.ancien, e.siteAncien) ? [{ forme: 'touche', libelle: tr('rec.voirAncienne'), faire: () => { try { window.open(lienAnnonce(e.ancien, e.siteAncien), '_blank', 'noopener'); } catch (_) {} noter('ancienne'); }, attrs: { 'data-reconnu-ancienne': e.ancien, 'data-reconnu-toi': '' } }] : []),
        ...(i === l.length - 1 ? [{ forme: 'plein', libelle: tr('rec.compris'), faire: () => noter('compris'), attrs: { 'data-reconnu-compris': '' } }] : []),
      ] : [
        { forme: 'touche', libelle: tr('rec.voir'), faire: () => ouvrirAtelierVente({ articles: true, ficheId: e.fiche }), attrs: { 'data-reconnu-voir': '' } },
        ...(e.sorte === 'conflit' ? [] : [{ forme: 'touche', libelle: tr('rec.pasMeme'), faire: () => { pasLaMemePaire(e, M); }, attrs: { 'data-reconnu-pas-meme': '' } }]),
        // UN seul plein par île (§7) : « Compris » vaut pour tout ce qu'elle dit, sous la dernière ligne.
        ...(i === l.length - 1 ? [{ forme: 'plein', libelle: tr('rec.compris'), faire: () => noter('compris'), attrs: { 'data-reconnu-compris': '' } }] : []),
      ],
    };
  });
  noter('ile');
  return montrerIle({
    cle: 'reconnu:' + l.map((e) => e.id).join('|'), sorte: 'reconnu', robot: ['lit', fin],
    t1: conflit && l.length === 1 ? tr('rec.pilConflit', { n: premier.numero }) : tr('rec.pilule', { n: premier.numero }),
    // (16 déc.) « et 1 autre » / « et 2 autres » : un « +1 » seul ne disait rien à Julien.
    t2: l.length > 2 ? tr('rec.plus', { n: l.length - 1 }) : l.length === 2 ? tr('rec.plus1') : '',
    // (16 déc.) L'ancienne encore en ligne : l'île reste jusqu'à SON toucher (il a oublié de la supprimer — elle ne part pas seule).
    detail, duree: 6500, ...(ancienne ? { garder: true } : {}),
    attrs: { 'data-reconnu-ile': String(l.length), 'data-reconnu-numero': premier.numero, 'data-reconnu-sorte': premier.sorte },
  });
}

// La courte explication, la première fois (trois étapes animées), puis l'île. Rend une promesse résolue quand elle est fermée.
export function expliquerUneFois(M) {
  if (M.load(CLE_EXPLIQUE, null)) return Promise.resolve(false);
  return import('./Explication.jsx').then((x) => x.ouvrirExplication()).then(() => { M.save(CLE_EXPLIQUE, { at: new Date().toISOString() }); noter('explique'); return true; }).catch(() => false);
}

// L'entrée de la numérotation. `alerte(titre, corps)` : la notification de l'appareil (app en arrière-plan).
export async function annoncerReconnus({ reconnues, conflits, repub, numeros, presents, nomCompte, alerte = null, cle, M: M0 = null } = {}) {
  const M = await appM(M0);
  const fiches = M.load('vrm_fiches_neuves', {}) || {};
  const evts = evenementsDe({ reconnues, conflits, repub, numeros, presents, fiches, nomCompte, cle });
  if (!evts.length) return [];
  const { liste, neufs } = ajouterHistorique(M.load(CLE_HISTORIQUE, []) || [], evts);
  if (!neufs.length) return [];
  M.save(CLE_HISTORIQUE, liste);
  try { window.dispatchEvent(new CustomEvent('vrm:reconnu', { detail: neufs.length })); } catch (_) {}
  const cache = typeof document !== 'undefined' && document.visibilityState === 'hidden';
  if (cache && typeof alerte === 'function') {
    const e = neufs[0], t = textesEvenement(e);
    try { await alerte(tr('rec.pilule', { n: e.numero }), [t.t0, t.t1].filter(Boolean).join(' · ')); } catch (_) {}
    return neufs;
  }
  await expliquerUneFois(M);
  montrerReconnus(neufs, M);
  return neufs;
}
export { majIle };

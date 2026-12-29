// ═══════════════════════════════════════════════════════════════════════════
// LE PARCOURS DE DÉMARRAGE — LES LECTURES (23 déc. 2026, lot accueil-parcours)
// ═══════════════════════════════════════════════════════════════════════════
// Les preuves des PREMIERS GESTES (src/parcoursEssai/regle.js), lues par les chemins de toujours — aucune requête lourde,
// jamais `select=data` sur `main` :
//   numeros   — `vinted_annonce_numeros` (la fiche porte un `numero`), déjà chargé par l'app ;
//   benefice  — `vrm_benefice_jours` (publié par Ventes) : des ventes finalisées dont l'achat est connu (`nCout`) ;
//   colis     — `vinted_bords_printed` (bordereaux imprimés) ;
//   republier — le journal `vrm_repub_journal` (src/historiqueRepub.js, sa ligne dédiée) ;
//   favoris   — `favoris_reponses_%` projeté sur `e` (la même lecture que Statistiques).
// Trois états partout : `undefined` on lit · `null` pas su · nombre lu. Rien n'est écrit ici, sauf l'état du parcours, par
// le SERVEUR (`/api/compte?mode=parcours`).
// ═══════════════════════════════════════════════════════════════════════════
import React from 'react';
import { load, lireTout, enTeteSession, isCloudReady, onCloudReady, BENEF_CHAMPS, SUPABASE_URL, sbAuth, withOwner, AUTH, CLOISONNE } from '../App.jsx';
import { lireJournal } from '../historiqueRepub.js';
const ctxLigne = () => ({ url: SUPABASE_URL, entetes: sbAuth, avecOwner: withOwner, owner: AUTH.user && AUTH.user.id, cloisonne: CLOISONNE });

const I_NCOUT = Math.max(0, (BENEF_CHAMPS || []).indexOf('nCout'));
export function compterNumeros(fiches) {
  if (!fiches || typeof fiches !== 'object') return null;
  let n = 0;
  for (const k in fiches) { const v = fiches[k]; if (v && typeof v === 'object' && v.numero != null && String(v.numero).trim()) n++; }
  return n;
}
export function compterBenefice(pub) {
  if (!pub || typeof pub !== 'object' || !pub.jours || typeof pub.jours !== 'object') return null;
  let n = 0;
  for (const k in pub.jours) { const j = pub.jours[k]; const v = Array.isArray(j) ? j[I_NCOUT] : j && j.nCout; n += Number(v) || 0; }
  return n;
}
export function compterBordereaux(imprimes) {
  if (!imprimes || typeof imprimes !== 'object') return null;
  return Object.keys(imprimes).length;
}
export function compterFavoris(lignes) {
  if (!Array.isArray(lignes)) return null;
  return lignes.reduce((s, r) => s + (Array.isArray(r && r.e) ? r.e.length : 0), 0);
}

// L'état du parcours rangé par le serveur : { parcours, essai, inscritLe } · null pas su · undefined on lit.
export async function lireParcoursServeur() {
  try {
    const r = await fetch('/api/compte?mode=parcours', { headers: { ...enTeteSession() }, cache: 'no-store' });
    if (!r.ok) return null;
    const j = await r.json();
    return j && j.ok ? j : null;
  } catch (_) { return null; }
}
export async function ecrireParcoursServeur(demande) {
  try {
    const r = await fetch('/api/compte?mode=parcours', { method: 'POST', headers: { ...enTeteSession(), 'Content-Type': 'application/json' }, body: JSON.stringify(demande || {}) });
    if (!r.ok) return null;
    const j = await r.json();
    return j && j.ok ? j : null;
  } catch (_) { return null; }
}

const pret = () => new Promise((ok) => { if (isCloudReady()) ok(); else onCloudReady(ok); });

export function usePremiersGestes({ actif = true } = {}) {
  const [v, setV] = React.useState({ numeros: undefined, benefice: undefined, colis: undefined, republier: undefined, favoris: undefined });
  const [serveur, setServeur] = React.useState(undefined);
  React.useEffect(() => {
    if (!actif) return undefined;
    let mort = false;
    const poser = (k, x) => { if (!mort) setV((a) => ({ ...a, [k]: x })); };
    lireParcoursServeur().then((s) => { if (!mort) setServeur(s); });
    pret().then(() => {
      if (mort) return;
      try { poser('numeros', compterNumeros(load('vinted_annonce_numeros', null))); } catch (_) { poser('numeros', null); }
      // (28 déc., banc v18-parcours-client) Rien de PUBLIÉ encore (Ventes ne s'est jamais ouvert : le cas de TOUT nouveau) n'est pas
      // une lecture ratée : l'étape est « à faire » (son geste, ouvrir Ventes, la publie), jamais « Pas pu vérifier — réessaie plus
      // tard » (réessayer n'y changeait rien). Une publication illisible reste « pas su » ; « fait » ne vient que d'un nCout lu.
      try { const pub = load('vrm_benefice_jours', null); poser('benefice', pub == null ? 0 : compterBenefice(pub)); } catch (_) { poser('benefice', null); }
      // Même règle (mesuré au banc, 1512 sombre) : après le nuage, aucun bordereau rangé = aucun imprimé ⇒ « à faire ».
      try { const imp = load('vinted_bords_printed', null); poser('colis', imp == null ? 0 : compterBordereaux(imp)); } catch (_) { poser('colis', null); }
      lireJournal(ctxLigne()).then((l) => poser('republier', l && typeof l === 'object' ? Object.keys(l).length : null), () => poser('republier', null));   // { nouvelId: entrée } ; null = pas lu
      lireTout('id=like.favoris_reponses_%25&select=id,e:data->e').then((l) => poser('favoris', compterFavoris(l)), () => poser('favoris', null));
    });
    return () => { mort = true; };
  }, [actif]);
  const ranger = React.useCallback(async (demande) => { const s = await ecrireParcoursServeur(demande); if (s) setServeur(s); return s; }, []);
  return { nombres: v, serveur, ranger };
}

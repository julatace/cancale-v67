// ── src/favorisPilote/copieFavoris.js — LA DERNIÈRE LECTURE DES FAVORIS, GARDÉE SUR L'APPAREIL (31 déc., favoris-iphone) ──────
// Julien : l'onglet s'ouvre TOUT DE SUITE avec ce qui était lu, puis la lecture prend sa place. Une copie par compte VRM ET compte
// Vinted (la clé porte les deux, la valeur aussi : vérifiée), trois comptes au plus, effacée avec les données locales (préfixe `vrm_`,
// `wipeLocalData`). Une copie n'agit pas : ni envoi en cours, ni prochain message, ni lot — seulement ce qui est ARRIVÉ. L'heure de
// la lecture voyage avec elle et l'écran la dit tant que rien de plus frais n'est lu.
export const PREFIXE = 'vrm_favoris_copie:';
const MAX_COMPTES = 3, MAX_FAVORIS = 400;
const CHAMPS = ['id', 'itemId', 'titre', 'pseudo', 'photo', 'prix', 'offre', 'taille', 'date', 'acheteurId', 'envoi', 'raisonEnvoi', 'pasEnvoye', 'raison', 'deja', 'exclu', 'cochable', 'offreFaite'];
const cle = (owner, uid) => PREFIXE + owner + ':' + uid;
const slim = (x) => { const o = {}; for (const k of CHAMPS) if (x[k] !== undefined && x[k] !== null && x[k] !== '') o[k] = x[k]; return o; };

export function copieDe({ owner, uid, apercu, vue, reponses, at }) {
  if (!owner || !uid || !apercu || !Array.isArray(apercu.tous) || !(at > 0)) return null;
  const tous = apercu.tous.filter((x) => x && x.id).slice().sort((a, b) => (Date.parse(b.date || '') || 0) - (Date.parse(a.date || '') || 0)).slice(0, MAX_FAVORIS).map(slim);
  const a = vue && vue.auto;
  return { v: 1, owner, uid, at, apercu: { etat: apercu.etat, reglages: apercu.reglages || null, tous },
    vue: vue ? { active: false, lot: null, prochain: 0, jobs: (Array.isArray(vue.jobs) ? vue.jobs : []).filter((j) => j && j.etat === 'envoye').slice(-MAX_FAVORIS),
      auto: a ? { reglages: a.reglages || null, ...(a.pauseAgent ? { pauseAgent: a.pauseAgent } : {}), jour: a.jour || null, journal: (Array.isArray(a.journal) ? a.journal : []).slice(-30), aVenir: null, suivant: null } : null } : undefined,
    reponses: Array.isArray(reponses) ? reponses : undefined };
}
export function ecrireCopie(c, ls = localStorage) {
  if (!c) return false;
  try {
    const autres = [];
    for (let i = 0; i < ls.length; i++) { const k = ls.key(i); if (k && k.startsWith(PREFIXE) && k !== cle(c.owner, c.uid)) autres.push(k); }
    const dates = autres.map((k) => { let at = 0; try { at = Number(JSON.parse(ls.getItem(k)).at) || 0; } catch (_) { /* illisible : la plus vieille */ } return { k, at: k.startsWith(PREFIXE + c.owner + ':') ? at : 0 }; }).sort((a, b) => b.at - a.at);
    for (const x of dates.filter((d, i) => i >= MAX_COMPTES - 1 || !d.at)) ls.removeItem(x.k);
    ls.setItem(cle(c.owner, c.uid), JSON.stringify(c)); return true;
  } catch (_) { try { ls.removeItem(cle(c.owner, c.uid)); } catch (e) { /* rien */ } return false; }
}
export function lireCopie(owner, uid, ls = localStorage) {
  if (!owner || !uid) return null;
  try { const c = JSON.parse(ls.getItem(cle(owner, uid)) || 'null'); return c && c.v === 1 && c.owner === owner && String(c.uid) === String(uid) && c.apercu && Array.isArray(c.apercu.tous) ? c : null; } catch (_) { return null; }
}

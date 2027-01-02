// ── src/favorisPilote/avanceApp.js — LA BARRE DES FAVORIS AUTOMATIQUES, VUE DE L'APP (27 déc.) ──
// Les NOMBRES viennent du serveur (`vue.auto` : bilan du jour, à venir, le prochain) ; la RAISON d'un arrêt vient de l'ordinateur
// qui envoie (sa présence publie la même avance que le panneau). Aucun ordinateur allumé ⇒ rien ne tourne : c'est dit.
import { favorisAvance, avanceDerniers } from '../favorisAvance.js';

export function avanceApp({ auto, presences, uid, maintenant, apercu } = {}) {
  if (!auto || !auto.reglages || auto.reglages.actif !== true) return null;   // éteint, ou pas lu : la barre n'a rien à dire
  let ici = null;
  for (const p of (Array.isArray(presences) ? presences : [])) {
    if (!p || p.allume !== true) continue;
    for (const x of (Array.isArray(p.agentFavoris) ? p.agentFavoris : [])) if (x && String(x.uid) === String(uid) && x.avance && typeof x.avance === 'object' && ['marche', 'arret', 'passu', 'eteint'].includes(x.avance.etat)) { if (!ici || Number(p.atMs) > Number(ici.at)) ici = { at: Number(p.atMs) || 0, a: x.avance }; }
  }
  const l = apercu && Array.isArray(apercu.tous) ? apercu.tous : [], s = auto.suivant || null, fv = s ? l.find((y) => y && String(y.id) === String(s.n)) : null;
  const suivant = s ? { ...s, nom: (fv && fv.pseudo) || s.nom || '', titre: (fv && fv.titre) || s.titre || (ici && ici.a.prochain && ici.a.prochain.itemId === s.itemId ? ici.a.prochain.titre : '') || '' } : null;
  const vintedJusqua = Number(auto.pauseJusqua) > maintenant ? Number(auto.pauseJusqua) : 0;
  // 28 déc. : le TRI en cours (serveur) se dit tel quel, avec l'heure du tour suivant.
  const tri = auto.etat === 'tri' && Number(auto.prochain) > maintenant - 5 * 60000;
  const dernier = vintedJusqua ? { etat: 'pause', at: maintenant, jusqua: vintedJusqua } : ici && ici.a.etat === 'marche' ? { etat: ['occupe', 'apres_repub'].includes(ici.a.code) ? ici.a.code : tri || ici.a.code === 'tri' ? 'tri' : 'veille', at: maintenant, ...(tri && Number(auto.prochain) > maintenant ? { jusqua: Number(auto.prochain) } : {}) } : null;
  const r = favorisAvance({ actif: true, pause: auto.pauseAgent || false, toutArrete: ici && ici.a.code === 'tout' ? { at: ici.a.depuis, ou: ici.a.ou } : null, dernier, jour: auto.jour || null, envoyes: 0,
    avenir: auto.aVenir, suivant, ia: auto.reglages.ia !== false, derniers: avanceDerniers(auto.journal) }, maintenant);
  // L'arrêt vu par l'ordinateur (session, vérification, onglet, limite) : tel quel, avec les nombres du serveur.
  if (r.code === 'endormi' && ici && ici.a.etat === 'arret') return { ...r, etat: 'arret', code: String(ici.a.code), geste: String(ici.a.geste || ''), depuis: Number(ici.a.depuis) || 0, jusqua: Number(ici.a.jusqua) > maintenant ? Number(ici.a.jusqua) : 0, ...(Number(ici.a.max) > 0 ? { max: Number(ici.a.max), sur: ici.a.sur === 'actions' ? 'actions' : 'favoris' } : {}), prochain: null };
  if (r.code === 'endormi' && !Array.isArray(presences)) return { ...r, code: 'passu', geste: '' };   // présences pas lues : pas su, jamais « rien ne tourne »
  return r;
}

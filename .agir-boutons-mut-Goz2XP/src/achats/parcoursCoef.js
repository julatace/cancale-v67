// ════════════════════════════════════════════════════════════════════════════
//  LE PARCOURS DU COEFFICIENT (15 déc. 2026, lot stats-achats-2) — module PUR (scripts/audit-coefficient-achats.cjs l'exécute).
//  Julien (mot pour mot) : « ça doit être après que VRM ait tout capté. […] Ça demande au vendeur est-ce que tu veux tout relier
//  toi-même. Donc ça montre un exemple, clairement […] une animation de l'exemple. Et après ça dit sinon, je peux faire la somme
//  de tous tes achats, de tous tes comptes, et je divise par les ventes […]. Il faut bien sûr que le vendeur dise si tous ses
//  comptes d'achat sont connectés. Et si tout n'est pas connecté, on attend bien sûr. Et pareil, ça doit aussi accompagner sur Kops. »
//
//  LES ÉTAPES (`etapeParcours`), dans l'ordre — jamais un calcul avant la dernière :
//   1. 'lecture'  : VRM n'a pas tout capté. Les deux sources ne sont PUBLIÉES qu'une fois leur lecture COMPLÈTE (Achats : tous
//                   les sites lus, sinon rien n'est publié — src/ecrans/Comptabilite.jsx ; Ventes : tous les comptes, Leboncoin et
//                   eBay lus, sinon rien) : achats pas publiés ou relevé des ventes pas publié ⇒ « lecture en cours », avec
//                   l'avancement (`avancement` : achats lus ?, ventes lues ?). `undefined` (la lecture du relevé pas finie) compte
//                   comme pas encore lu.
//   2. 'relier'   : « Tu veux relier tes achats toi-même ? » (l'exemple animé). Sa réponse : 'moi' (le chemin précis, relier un
//                   à un — les outils existants, par identité) ou 'estimer'.
//   3. 'moi'      : il relie lui-même ; l'écran dit où il en est (ventes au prix d'achat relié) et garde « Estimer le reste ».
//   4. 'comptes'  : « Tous tes comptes d'achat sont connectés ? » — la liste des comptes connus et leur état ; un compte apparu
//                   depuis sa dernière confirmation REPOSE la question (rien n'est confirmé à sa place).
//   5. 'attente'  : il a dit « Il en manque » : on ATTEND (le geste par compte), aucun calcul.
//   6. 'calcul'   : le coefficient (src/achats/coefficientAchats.js).
//  Sa réponse est un CHOIX synchronisé (`vrm_coef_parcours`, SYNC_KEYS) : { relier: 'moi'|'estimer'|'', comptes: 'oui'|'manque'|'',
//  confirmes: [clés des comptes au moment du « oui »], at } — écrit seulement par SES touchers, modifiable.
// ════════════════════════════════════════════════════════════════════════════
export const CLE_PARCOURS_COEF = 'vrm_coef_parcours';
export const REPONSE_VIDE = Object.freeze({ relier: '', comptes: '', confirmes: [], at: 0 });

export function lireReponse(v) {
  const o = v && typeof v === 'object' && !Array.isArray(v) ? v : {};
  return {
    relier: o.relier === 'moi' || o.relier === 'estimer' ? o.relier : '',
    comptes: o.comptes === 'oui' || o.comptes === 'manque' ? o.comptes : '',
    confirmes: Array.isArray(o.confirmes) ? o.confirmes.map(String).slice(0, 500) : [],
    at: Number.isFinite(Number(o.at)) ? Number(o.at) : 0,
  };
}
// Un geste ⇒ la réponse suivante (pure). `geste` : { type: 'relier', valeur } · { type: 'comptes', valeur, cles } · { type: 'revoir' }.
export function repondre(rep, geste, maintenant = Date.now()) {
  const r = lireReponse(rep);
  if (geste.type === 'relier' && (geste.valeur === 'moi' || geste.valeur === 'estimer')) return { ...r, relier: geste.valeur, at: maintenant };
  if (geste.type === 'comptes' && geste.valeur === 'oui') return { ...r, comptes: 'oui', confirmes: [...new Set((geste.cles || []).map(String))].sort(), at: maintenant };
  if (geste.type === 'comptes' && geste.valeur === 'manque') return { ...r, comptes: 'manque', confirmes: [], at: maintenant };
  if (geste.type === 'revoir') return { ...REPONSE_VIDE, at: maintenant };
  return r;
}

const bas = (x) => String(x == null ? '' : x).trim().toLowerCase();
// LES COMPTES D'ACHAT CONNUS et leur état. Sources :
//  · `pub` : la publication des achats (src/achats/statsAchats.js) — un compte qui y a des achats est « lu » (N achats) ;
//  · `vinted` : les comptes Vinted reliés à VRM (`vinted_accounts` : { vinted_user_id, login }) — absents de la publication ⇒
//    « aucun achat lu » ; `null` = pas su (aucun ajouté) ;
//  · `tiers` : les comptes vus par Kops ou V-Tools (src/kopsCapte.js `comptesDeLignesTiers` : { id, pseudo, via }) ; `null` = pas su.
// Un compte = une clé stable (site + nom en minuscules). Rend null quand la publication n'est pas lue.
export function comptesAchat({ pub, vinted = null, tiers = null } = {}) {
  if (!pub || !Array.isArray(pub.L)) return null;
  const par = new Map();
  const cle = (site, nom) => site + ':' + bas(nom);
  for (const r of pub.L) {
    if (!Array.isArray(r)) continue;
    const site = String(r[1] || ''), nom = String(r[2] || '');
    if (!site) continue;
    const k = cle(site, nom || '');
    const e = par.get(k) || { cle: k, site, nom, via: '', n: 0 };
    e.n += 1; par.set(k, e);
  }
  for (const a of Array.isArray(vinted) ? vinted : []) {
    const noms = [a && a.login, a && a.vinted_user_id].filter((x) => x != null && String(x).trim());
    if (!noms.length) continue;
    if (noms.some((n) => par.has(cle('vinted', n)))) continue;
    const k = cle('vinted', noms[0]);
    par.set(k, { cle: k, site: 'vinted', nom: String(noms[0]), via: '', n: 0 });
  }
  for (const t of Array.isArray(tiers) ? tiers : []) {
    const noms = [t && t.pseudo, t && t.id].filter((x) => x != null && String(x).trim());
    if (!noms.length) continue;
    const deja = noms.map((n) => par.get(cle('vinted', n))).find(Boolean);
    if (deja) { if (!deja.via) deja.via = String(t.via || ''); continue; }
    const k = cle('vinted', noms[0]);
    par.set(k, { cle: k, site: 'vinted', nom: String(noms[0]), via: String(t.via || ''), n: 0 });
  }
  return [...par.values()].map((e) => ({ ...e, etat: e.n > 0 ? 'lu' : 'aucun' }))
    .sort((a, b) => (b.n > 0) - (a.n > 0) || b.n - a.n || (a.cle < b.cle ? -1 : 1));
}

// L'étape où il en est. `ventes` : undefined (lecture) · null (pas publié) · tableau ; `comptes` : comptesAchat(…) ou undefined.
export function etapeParcours({ pub, ventes, reponse, comptes }) {
  const achatsLus = !!(pub && Array.isArray(pub.L)), ventesLues = Array.isArray(ventes);
  if (!achatsLus || !ventesLues) return { etape: 'lecture', avancement: { achats: achatsLus, ventes: ventesLues, ventesEnCours: ventes === undefined } };
  const r = lireReponse(reponse);
  if (!r.relier) return { etape: 'relier' };
  if (r.relier === 'moi') return { etape: 'moi' };
  if (comptes === undefined) return { etape: 'comptes', enLecture: true, nouveaux: [] };
  const cles = (comptes || []).map((c) => c.cle);
  const nouveaux = r.comptes === 'oui' ? cles.filter((k) => !r.confirmes.includes(k)) : [];
  if (r.comptes === 'manque') return { etape: 'attente' };
  if (r.comptes !== 'oui' || nouveaux.length) return { etape: 'comptes', nouveaux };
  return { etape: 'calcul' };
}

// Le geste qui fait lire un compte qui n'a aucun achat lu (une clé de texte par cas, l'écran la traduit).
export function gesteCompte(c) {
  if (!c) return '';
  if (c.via === 'kops') return 'kops';
  if (c.via === 'vtools') return 'vtools';
  if (c.via === 'souk') return 'souk';   // (21 déc., ext. 5.753)
  if (c.site === 'vinted') return 'vinted';
  if (c.site === 'leboncoin') return 'leboncoin';
  if (c.site === 'ebay') return 'ebay';
  return 'autre';
}

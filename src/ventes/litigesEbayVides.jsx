// ── src/ventes/litigesEbayVides.jsx — AVANT DE DIRE « AUCUN RETOUR NI LITIGE » (2 janv. 2027) ───────────────────────────────────
// §5 : rien lu ne vaut pas rien. Les cartes ne portent que les retours ; une réclamation « objet non reçu », un litige de paiement ou un cas
// ouvert chez eBay ne se voyait qu'en ouvrant « Répondre… ». L'écran lit la route existante `litiges` (les
// trois d'un coup), un appel par compte relié, gardé 10 min ; une lecture ratée se dit, avec son geste, et ne conclut rien.
// (2 janv., suite) Le NOMBRE de la case compte ces litiges depuis tous les onglets (`avecLitiges`) : la même lecture, la même règle.
import React from 'react';
import { allerComptesEbay } from '../App.jsx';
import { tr, date as dateTr } from '../i18n/index.js';
import { appelerEbay } from '../ebayRequetes.js';
import { litigesOuverts } from '../ebay/tableau.js';
import { GESTE_RECONNECTER } from '../ebay/gesteReconnecter.js';
import { lienRepondre } from '../ebay/apresVente.js';
import { vrmSaitRepondre, ouvrirLitigeEbay } from '../ebay/litigeCible.js';
import { Groupe, Rangee, Bouton } from '../natif/index.js';

const DUREE = 10 * 60 * 1000, DUREE_KO = 60 * 1000, SORTE = { paiement: 'paiement', reclamations: 'reclamation', cas: 'cas' };
const cache = new Map();   // cle -> { at, duree, v } ; `at: 0` = à relire (la dernière valeur reste montrée)
const enVol = new Map();   // cle -> promesse : la liste et son double caché ne demandent qu'une fois
// `lus` : [{ compte, litiges | null, raison }] → { lignes, ko: [{ compte, reconnecter }] } ; une seule des trois parties refusée suffit.
export function litigesEnUn(lus) {
  const lignes = [], ko = [];
  for (const { compte, litiges, raison } of lus) {
    const o = litigesOuverts(litiges), raisons = [raison, ...['paiement', 'reclamations', 'cas'].map((k) => litiges && litiges[k] && litiges[k].ko && litiges[k].ko.raison)];
    if (!o || o.ko.length) ko.push({ compte, reconnecter: raisons.some((r) => GESTE_RECONNECTER.has(r)) });
    for (const l of o ? o.lignes : []) lignes.push({ sorte: SORTE[l.partie], id: String(l.id), compte, orderId: String(l.orderId || ''), itemId: String(l.itemId || ''), limite: l.repondreAvant || null });
  }
  return { lignes, ko };
}
// Le nombre de la case : les retours (`n`, déjà comptés), plus chaque commande en litige qu'aucun ne porte (`couvertes` : leurs n° de commande).
// Litiges en cours de lecture (`undefined`) ou pas lus ⇒ null : jamais 0, jamais un nombre qui en tait.
export function avecLitiges(n, litiges, couvertes) {
  if (n == null || !litiges || litiges.ko.length) return null;
  return n + new Set(litiges.lignes.filter((l) => !(l.orderId && couvertes.has(l.orderId))).map((l) => l.orderId || l.sorte + ':' + l.id)).size;
}
const lireTous = (cle, comptes, entetes) => {
  if (!enVol.has(cle)) enVol.set(cle, Promise.all(comptes.map((compte) => appelerEbay('litiges', compte === 'principal' ? {} : { compte }, entetes).then((litiges) => ({ compte, litiges }), (e) => ({ compte, litiges: null, raison: e && e.reason }))))
    .then((lus) => { const v = litigesEnUn(lus); cache.set(cle, { at: Date.now(), duree: v.ko.some((k) => !k.reconnecter) ? DUREE_KO : DUREE, v }); enVol.delete(cle); }));
  return enVol.get(cle);
};
// `comptes` : les références reliées. Rend [undefined (pas lu) | { lignes, ko }, relire]. Rien ne part tant que `lire` est faux.
export function useLitigesEbay({ qui, comptes, lire, entetes }) {
  const cle = qui + '|' + comptes.join(',');
  const [, maj] = React.useReducer((n) => n + 1, 0);
  const garde = cache.get(cle), faut = lire && comptes.length > 0 && !(garde && Date.now() - garde.at < garde.duree);
  React.useEffect(() => {
    if (!faut) return undefined;
    let vivant = true; lireTous(cle, comptes, entetes).then(() => { if (vivant) maj(); });
    return () => { vivant = false; };
  }, [faut, cle]);   // eslint-disable-line react-hooks/exhaustive-deps
  return [garde && garde.v, () => { cache.delete(cle); maj(); }];
}
const perimer = () => { for (const g of cache.values()) g.at = 0; };   // un litige qu'on va traiter : relu au retour
// Ce qui empêche de dire « aucun » : les litiges ouverts (chacun s'ouvre), puis ce qui n'a pas été lu, avec le geste qui le répare.
export function LitigesEbayAVoir({ litiges, onRelire, nomDe = null, ordinateur = false }) {
  const rate = (liste, attr, mot, geste) => (liste.length ? <Groupe><Rangee titre={tr('eav.rep.passu', { quoi: tr('eav.rep.ko.litiges') })} sousTitre={nomDe ? liste.map((k) => nomDe(k.compte)).filter(Boolean).join(', ') : ''}
    attrs={{ 'data-pas-su': 'litiges' }} pied={<Bouton variante="teinte" onClick={geste} attrs={{ [attr]: '' }}>{mot}</Bouton>}/></Groupe> : null);
  return <div data-litiges-ebay-avoir={String(litiges.lignes.length)} data-litiges-ebay-ko={String(litiges.ko.length)} style={{ padding: '8px 0', margin: ordinateur ? 0 : '0 -6px' }}>
    {litiges.lignes.length ? <Groupe>{litiges.lignes.map((l) => <Rangee key={l.sorte + l.id} titre={tr('crm.sorte.' + l.sorte)}
      sousTitre={[l.orderId ? tr('etv.rec.commande', { id: l.orderId }) : '', l.limite ? tr('eav.rep.avant', { date: dateTr(l.limite, { day: 'numeric', month: 'short' }) }) : ''].filter(Boolean).join(' · ')} sousLignes={2} fin="chevron"
      onClick={() => { perimer(); if (vrmSaitRepondre(l)) { ouvrirLitigeEbay(l); return; } const u = lienRepondre(l); if (u) { try { window.open(u, '_blank', 'noopener'); } catch (_) { /* rien */ } } }} attrs={{ 'data-litige-ebay': l.sorte }}/>)}</Groupe> : null}
    {rate(litiges.ko.filter((k) => k.reconnecter), 'data-litiges-ebay-reconnecter', tr('eban.reconnecter'), () => { perimer(); allerComptesEbay(); })}
    {rate(litiges.ko.filter((k) => !k.reconnecter), 'data-litiges-ebay-relire', tr('eban.reessayer'), onRelire)}
  </div>;
}

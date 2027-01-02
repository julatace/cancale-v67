// ── src/ventes/litigesEbayVides.jsx — AVANT DE DIRE « AUCUN RETOUR NI LITIGE » (2 janv. 2027) ───────────────────────────────────
// §5 : rien lu ne vaut pas rien. Les cartes ne portent que les retours ; une réclamation « objet non reçu », un litige de paiement ou un cas
// ouvert chez eBay ne se voyait qu'en ouvrant « Répondre… ». Quand tout le reste est lu et vide, l'écran lit la route existante `litiges` (les
// trois d'un coup), un appel par compte relié, gardé 10 min ; une lecture ratée se dit, avec « Relire », et ne conclut rien.
import React from 'react';
import { tr, date as dateTr } from '../i18n/index.js';
import { appelerEbay } from '../ebayRequetes.js';
import { litigesOuverts } from '../ebay/tableau.js';
import { lienRepondre } from '../ebay/apresVente.js';
import { vrmSaitRepondre, ouvrirLitigeEbay } from '../ebay/litigeCible.js';
import { Groupe, Rangee, Bouton } from '../natif/index.js';

const DUREE = 10 * 60 * 1000, SORTE = { paiement: 'paiement', reclamations: 'reclamation', cas: 'cas' };
const cache = new Map();   // cle -> { at, v }
// `lus` : [{ compte, litiges | null }] → { lignes, ko } ; un compte refusé, ou une des trois parties, est dans `ko`.
export function litigesEnUn(lus) {
  const lignes = [], ko = [];
  for (const { compte, litiges } of lus) {
    const o = litigesOuverts(litiges); if (!o) { ko.push(compte); continue; }
    if (o.ko.length) ko.push(compte);
    for (const l of o.lignes) lignes.push({ sorte: SORTE[l.partie], id: String(l.id), compte, orderId: String(l.orderId || ''), itemId: String(l.itemId || ''), limite: l.repondreAvant || null });
  }
  return { lignes, ko };
}
// `comptes` : les références reliées. Rend [undefined (pas lu) | { lignes, ko }, relire]. Rien ne part tant que `lire` est faux.
export function useLitigesEbay({ qui, comptes, lire, entetes }) {
  const cle = qui + '|' + comptes.join(',');
  const [, maj] = React.useReducer((n) => n + 1, 0), [tour, setTour] = React.useState(0);
  const garde = cache.get(cle), v = garde && Date.now() - garde.at < DUREE ? garde.v : undefined, faut = lire && comptes.length > 0 && v === undefined;
  React.useEffect(() => {
    if (!faut) return undefined;
    let vivant = true;
    Promise.all(comptes.map((compte) => appelerEbay('litiges', compte === 'principal' ? {} : { compte }, entetes).then((litiges) => ({ compte, litiges }), () => ({ compte, litiges: null }))))
      .then((lus) => { cache.set(cle, { at: Date.now(), v: litigesEnUn(lus) }); if (vivant) maj(); });
    return () => { vivant = false; };
  }, [faut, cle, tour]);   // eslint-disable-line react-hooks/exhaustive-deps
  return [v, () => { cache.delete(cle); setTour((n) => n + 1); }];
}
// Ce qui empêche de dire « aucun » : les litiges ouverts (chacun s'ouvre), puis ce qui n'a pas été lu.
export function LitigesEbayAVoir({ litiges, onRelire, ordinateur = false }) {
  return <div data-litiges-ebay-avoir={String(litiges.lignes.length)} data-litiges-ebay-ko={String(litiges.ko.length)} style={{ padding: '8px 0', margin: ordinateur ? 0 : '0 -6px' }}>
    {litiges.lignes.length ? <Groupe>{litiges.lignes.map((l) => <Rangee key={l.sorte + l.id} titre={tr('crm.sorte.' + l.sorte)}
      sousTitre={[l.orderId ? tr('etv.rec.commande', { id: l.orderId }) : '', l.limite ? tr('eav.rep.avant', { date: dateTr(l.limite, { day: 'numeric', month: 'short' }) }) : ''].filter(Boolean).join(' · ')} sousLignes={2} fin="chevron"
      onClick={() => { if (vrmSaitRepondre(l)) { ouvrirLitigeEbay(l); return; } const u = lienRepondre(l); if (u) { try { window.open(u, '_blank', 'noopener'); } catch (_) { /* rien */ } } }} attrs={{ 'data-litige-ebay': l.sorte }}/>)}</Groupe> : null}
    {litiges.ko.length ? <Groupe><Rangee titre={tr('eav.rep.passu', { quoi: tr('eav.rep.ko.litiges') })} attrs={{ 'data-pas-su': 'litiges' }} pied={<Bouton variante="teinte" onClick={onRelire} attrs={{ 'data-litiges-ebay-relire': '' }}>{tr('eban.reessayer')}</Bouton>}/></Groupe> : null}
  </div>;
}

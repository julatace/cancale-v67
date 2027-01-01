// ═══════════════════════════════════════════════════════════════════════════
// LE PRIX D'ACHAT SE POSE SEUL, DEPUIS LE REÇU (19 nov. 2026, décision de Julien)
// ═══════════════════════════════════════════════════════════════════════════
// Julien, 19 nov. (« 2 oui », texte exact : docs/passation/2026-11-19-demandes-julien.md,
// « DÉCISIONS DE JULIEN » §2) : « Le montant du REÇU de CET achat (son n° de transaction)
// est posé quand l'achat reçoit son N° (ou quand il est relié par identité) ; jamais
// deviné ; un LOT n'est jamais divisé (demandé) ; une saisie de Julien n'est jamais
// écrasée ; dit une fois (« prix d'achat repris du reçu »). » — remplace §2.5.
//
// LA RÈGLE (une seule, ici ; l'app, l'atelier « Compléter » la consomment) :
//   • l'article (fiche `vinted_annonce_numeros` ou vente `vinted_sale_overrides`) porte
//     `buyFromId` : l'achat qui lui est RELIÉ par identité (son toucher, l'atelier
//     d'arrivée qui lui a donné son N°) — jamais un titre, jamais une ressemblance ;
//   • son prix d'achat est VIDE (une saisie, même « 0 », n'est jamais touchée — et
//     l'écriture le revérifie sur la valeur relue : `champsSiVide`) ;
//   • l'achat est LU (dans la liste des achats, au même n° de transaction) ;
//   • ce n'est PAS un lot — dit tel quel par l'appelant (`estLot(achat)` : true / false ;
//     `null` = pas su ⇒ rien), et aucun autre article ne porte le même achat sous un
//     autre N° (deux paires sur un achat = un lot, même si personne ne l'a dit) ;
//   • son REÇU est lu, relié par SON n° de transaction, et tombe juste au centime
//     (« Montant payé » = la somme de ses lignes) : c'est ce qu'il a payé. Le prix de
//     l'article seul (sans port ni frais) N'EST PAS posé : ce n'est pas le reçu.
//   • autre devise, achat remboursé / annulé ⇒ rien.
// Une lecture ratée (fiches, ventes, achats, reçus, lots : `undefined` / `null`) ⇒ rien.
// ─────────────────────────────────────────────────────────────────────────────
import { ACHAT_SANS_COUT, texteCentimes } from './prixAchatPropose.js';
import { prixAchatParNum } from './fichePaire.js';
import { cleNum } from '../api/_lib/numerotation.js';
import { achatRembourse } from './argentARevenir.js';

export const SOURCE_RECU = 'recu';
const txDe = (v) => { const t = String(v == null ? '' : v).trim(); return /^\d{6,}$/.test(t) ? t : ''; };
const vide = (v) => v == null || String(v).trim() === '';
const estObjet = (v) => !!v && typeof v === 'object' && !Array.isArray(v);

// Le montant du reçu de CET achat, ou null. `lot` : true / false / null (pas su).
export function prixDuRecu({ achat = null, ventilation = null, lot = null } = {}) {
  const tx = txDe(achat && achat.transaction_id);
  if (!tx || lot !== false) return null;
  if (ACHAT_SANS_COUT.test(String((achat && achat.status) || ''))) return null;
  if (achatRembourse(achat)) return null;   // (29 déc., revue vinted-achats n° 22) LA règle publiée : remboursé par l'outil (`_rembourse`), annulé
  const devise = String((achat.price && achat.price.currency_code) || 'EUR').toUpperCase();
  if (devise !== 'EUR') return null;
  const v = ventilation;
  if (!v || !v.trouve || v.somme !== 'juste' || !Number.isSafeInteger(v.paye) || v.paye <= 0) return null;
  return { tx, centimes: v.paye, valeur: (v.paye / 100).toFixed(2).replace('.', ','), texte: texteCentimes(v.paye), source: SOURCE_RECU };
}

// (29 déc., revue achats) Un reçu peut-il, à lui seul, poser un prix ? Seulement s'il vient de Vinted : l'authenticité rangée
// par le serveur (api/email-inbound.js) n'est ni « imité », ni « autre site », ni « aucun domaine Vinted ». Une ligne
// d'avant (champ absent) : comme avant. Sinon le reçu reste montré et proposé — jamais écrit sans son clic.
export const recuDeVinted = (r) => !!r && !['imite', 'autre-site', 'inconnu'].includes(String(r.expediteur == null ? '' : r.expediteur));
// (29 déc., revue vinted-achats n° 17) La pose AUTOMATIQUE (sans son clic) exige un reçu SIGNÉ : DKIM/DMARC « pass » du domaine de Vinted
// (« authentifie ») ou l'alias Apple exact (« relais »). Un From Vinted sans signature (« domaine »), un transfert lu dans le corps
// (« transfert »), une ligne d'avant sans verdict que rien ne
// prouve (`recuPoseSeul`) : montrés et proposés, écrits seulement sur SON clic — « pas su » ne vaut pas « oui ».
export const RECU_SIGNE = Object.freeze(['authentifie', 'relais']);
export const recuSigneVinted = (r) => !!r && RECU_SIGNE.includes(String(r.expediteur == null ? '' : r.expediteur));
// (1er janv. 2027, coordination — sa décision du 19 nov.) Un reçu RANGÉ AVANT que le serveur note l'expéditeur (champ absent, jamais un
// verdict défavorable) pose seul lui aussi quand Vinted le PROUVE : son n° de transaction est celui d'un achat de SA liste Vinted, et le
// montant payé est, au centime, celui de cet achat. Prix de la liste pas lu ou différent ⇒ proposé, sur son clic.
// Mesuré (copie du 27 déc.) : 336 reçus sans verdict, 219 avec un n°, 210 dans la liste, 210 sur 210 au même centime.
export const centimesListe = (achat) => { const t = String((achat && achat.price && achat.price.amount) ?? '').trim().replace(',', '.'); const c = /^\d+(\.\d+)?$/.test(t) ? Math.round(Number(t) * 100) : null; return Number.isSafeInteger(c) && c > 0 ? c : null; };
export function recuPoseSeul(r, { tx = '', achat = null, paye = null } = {}) {
  if (recuSigneVinted(r)) return true;
  if (!r || r.expediteur != null) return false;
  const t = txDe(tx);
  return !!t && !!achat && txDe(achat.transaction_id) === t && Number.isSafeInteger(paye) && paye === centimesListe(achat);
}

// Les prix à poser. fiches / ventes : les objets LUS (sinon rien) ; achatDe(tx) → l'achat lu
// ou null ; ventilationDe(tx) → la ventilation de SON reçu ou null ; estLot(achat) → true / false / null.
// (29 déc., revue achats) buyByNum : `vinted_buyprice_by_num` LU — une saisie par N° (ou sur la fiche derrière une
// vente) est une saisie : jamais écrasée. autres : les autres cartes LUES qui portent un `buyFromId` (fiches « En
// attente », articles des autres sites) — un article relié là compte comme un second article du même achat (un lot).
// Une de ces cartes pas lue (null) ⇒ rien.
export function prixAPoser({ fiches, ventes, achatDe, ventilationDe, estLot, buyByNum = {}, autres = [] } = {}) {
  if (!estObjet(fiches) || !estObjet(ventes)) return [];
  if (!estObjet(buyByNum) || !Array.isArray(autres) || autres.some((c) => !estObjet(c))) return [];
  if (typeof achatDe !== 'function' || typeof ventilationDe !== 'function' || typeof estLot !== 'function') return [];
  const lignes = [
    ...Object.entries(fiches).map(([cle, e]) => ({ ou: 'fiche', cle, e })),
    ...Object.entries(ventes).map(([cle, e]) => ({ ou: 'vente', cle, e })),
  ].filter((x) => estObjet(x.e) && txDe(x.e.buyFromId));
  // Les N° qui portent chaque achat : plus d'un N° (ou un article sans N° à côté d'un autre) ⇒ un lot.
  const parTx = new Map();
  for (const x of lignes) {
    const tx = txDe(x.e.buyFromId), n = String(x.e.numero == null ? '' : x.e.numero).trim();
    if (!parTx.has(tx)) parTx.set(tx, []);
    parTx.get(tx).push(n || '∅' + x.ou + ':' + x.cle);
  }
  autres.forEach((carte, i) => {
    for (const [cle, e] of Object.entries(carte)) {
      if (!estObjet(e) || !txDe(e.buyFromId) || e.retireeAt) continue;
      const tx = txDe(e.buyFromId), n = String(e.numero == null ? '' : e.numero).trim();
      if (!parTx.has(tx)) parTx.set(tx, []);
      parTx.get(tx).push(n || '∅autre' + i + ':' + cle);
    }
  });
  // Le prix SAISI de cet article : sur la ligne, par son N°, ou (une vente) sur la fiche du même N°.
  const parCle = new Map();
  for (const f of Object.values(fiches)) if (estObjet(f) && !vide(f.buyPrice) && cleNum(f.numero)) parCle.set(cleNum(f.numero), true);
  const saisi = (x) => {
    const e = x.e;
    if (!vide(e.buyPrice)) return true;
    if (!vide(prixAchatParNum(buyByNum, e.numero))) return true;
    return x.ou === 'vente' && !!cleNum(e.numero) && parCle.has(cleNum(e.numero));
  };
  const plusieurs = (tx) => new Set(parTx.get(tx) || []).size > 1;
  const out = [];
  for (const x of lignes) {
    const e = x.e, tx = txDe(e.buyFromId);
    if (saisi(x)) continue;                                           // sa saisie (ligne, N°, fiche) : jamais touchée
    if (e.buyFrom && (e.buyFrom.aSaisir || e.buyFrom.lot === true)) continue;   // un article de lot : à saisir
    if (plusieurs(tx)) continue;                                      // un achat, plusieurs paires : un lot
    const a = achatDe(tx);
    if (!a || txDe(a.transaction_id) !== tx) continue;                // l'achat pas lu (ou un autre) : rien
    const p = prixDuRecu({ achat: a, ventilation: ventilationDe(tx), lot: estLot(a) });
    if (!p) continue;
    out.push({ ou: x.ou, cle: String(x.cle), numero: String(e.numero == null ? '' : e.numero).trim(), tx, buyPrice: p.valeur, centimes: p.centimes,
      titre: String((e.title || (e.buyFrom && e.buyFrom.title) || (a && a.title) || '')).trim() });   // (29 déc.) nommé même sans N°
  }
  return out;
}

// Les écritures (moteur src/gesteAnnulable.js, chemin comparer-et-échanger des gestes) :
// `champsSiVide` / `cleSiVide` revérifient sur la valeur RELUE au moment d'écrire que le prix est
// toujours vide — une saisie posée entre-temps gagne.
export function opsPrixRecu(aPoser) {
  const ops = [];
  for (const c of (Array.isArray(aPoser) ? aPoser : [])) {
    if (!c || vide(c.buyPrice)) continue;
    const k = c.ou === 'fiche' ? 'vinted_annonce_numeros' : c.ou === 'vente' ? 'vinted_sale_overrides' : null;
    if (!k) continue;
    ops.push({ k, type: 'champsSiVide', garde: 'buyPrice', id: String(c.cle), apres: { buyPrice: String(c.buyPrice), buyPriceSource: SOURCE_RECU, buyPriceRecuTx: c.tx } });
    if (c.ou === 'fiche' && c.numero) ops.push({ k: 'vinted_buyprice_by_num', type: 'cleSiVide', id: c.numero, apres: String(c.buyPrice) });
  }
  return ops;
}

// Ce qui est DIT, une fois, à l'écriture (seul l'appareil dont l'écriture a pris le dit : la valeur relue
// porte déjà le prix ailleurs) : « 1 prix d'achat repris du reçu · N°12 · 41,50 € » ; plusieurs : leurs N°.
export function texteRepris(aPoser) {
  const l = (Array.isArray(aPoser) ? aPoser : []).filter(Boolean);
  if (!l.length) return '';
  // (29 déc., revue vinted-achats n° 14) Un article SANS N° est nommé par son titre (sinon son montant) : jamais tu, jamais « · » suivi de rien.
  const nom = (c) => (c.numero ? 'N°' + c.numero : c.titre ? '« ' + String(c.titre).slice(0, 30) + ' »' : texteCentimes(c.centimes));
  if (l.length === 1) return [l[0].numero ? 'N°' + l[0].numero : l[0].titre ? '« ' + String(l[0].titre).slice(0, 30) + ' »' : '', texteCentimes(l[0].centimes)].filter(Boolean).join(' · ');
  const noms = l.map(nom).filter(Boolean);
  return noms.slice(0, 5).join(', ') + (noms.length > 5 ? '…' : '');
}

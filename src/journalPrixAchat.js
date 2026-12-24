// ── LE JOURNAL DU PRIX D'ACHAT (24 déc. 2026, compta-juste-2, proposition 160 validée par Julien) ─────────────────────────
// Julien a validé : « Tenir un journal des modifications du prix d'achat (avant → après, date, appareil, “posé depuis le
// reçu” ou “tapé”) avec “revenir à l'ancien”. » Bénéfice, registres, inventaire et TVA sur marge en dépendent ; avant, une
// saisie écrasée par erreur ne se retrouvait pas.
//
// LA RÈGLE (le modèle : le journal des N°, src/historiqueNumero.js) :
//   · `vrm_prix_achat_journal` est APPEND-ONLY : une ligne par prix d'achat qui CHANGE dans une écriture de
//     `vinted_annonce_numeros` (fiche), `vinted_sale_overrides` (vente) ou `vinted_buyprice_by_num` (par N°), notée AU
//     MOMENT de l'écriture (`save`, App.jsx), avec l'appareil ; une ligne déjà là ne bouge jamais ;
//   · `avant` illisible (rien sur l'appareil) ⇒ AUCUNE ligne : on ne sait pas ce qui a changé ;
//   · la source : « reçu » (`buyPriceSource` 'recu' posé dans la même écriture), « tapé » sinon ;
//   · « Revenir à l'ancien » est SON toucher : il écrit l'ancien prix comme une saisie (le geste annulable, la même
//     écriture que « Enregistrer ») — il ne retire aucune ligne ; le retour lui-même est noté. Rien n'est jamais écrasé
//     sans trace ; rien n'est posé seul.
// Module PUR. Exécuté par scripts/audit-compta-juste-2.cjs.
export const CLE_JOURNAL_PRIX = 'vrm_prix_achat_journal';
export const CLES_PRIX_JOURNAL = Object.freeze(['vinted_annonce_numeros', 'vinted_sale_overrides', 'vinted_buyprice_by_num']);
export const JOURNAL_PRIX_MAX = 3000;   // les plus anciennes au-delà sortent (le journal est sur la ligne `main`, chaque octet voyage)

const str = (v) => String(v == null ? '' : v).trim();
const estObjet = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
const prixDe = (k, v) => (k === 'vinted_buyprice_by_num' ? str(v) : estObjet(v) ? str(v.buyPrice) : '');
const memePrix = (a, b) => { const n = (x) => (x === '' ? '' : String(Math.round(Number(x.replace(',', '.')) * 100))); return a === b || (a !== '' && b !== '' && n(a) === n(b) && n(a) !== 'NaN'); };

// Les lignes à AJOUTER pour une écriture de la clé `k`. `appareil` : le nom de l'appareil (jamais un identifiant).
export function evenementsPrixAchat(k, avant, apres, { maintenant = new Date().toISOString(), appareil = '' } = {}) {
  if (!CLES_PRIX_JOURNAL.includes(k) || !estObjet(avant) || !estObjet(apres)) return [];
  const out = [];
  const ids = new Set([...Object.keys(apres), ...Object.keys(avant)]);
  for (const id of ids) {
    const de = prixDe(k, avant[id]), vers = prixDe(k, apres[id]);
    if (memePrix(de, vers)) continue;
    const f = estObjet(apres[id]) ? apres[id] : null;
    const num = k === 'vinted_buyprice_by_num' ? id : str(f ? f.numero : estObjet(avant[id]) ? avant[id].numero : '');
    // « reçu » seulement si CETTE écriture a posé la source (une saisie tapée ne retire pas l'ancienne source : « tapé »).
    const a0 = estObjet(avant[id]) ? avant[id] : {};
    const recu = !!(f && f.buyPriceSource === 'recu' && (a0.buyPriceSource !== 'recu' || str(a0.buyPriceRecuTx) !== str(f.buyPriceRecuTx)));
    out.push({ at: maintenant, k: k === 'vinted_annonce_numeros' ? 'f' : k === 'vinted_sale_overrides' ? 'v' : 'n', id: String(id), num, de, vers, src: recu ? 'recu' : 'tape', ap: str(appareil).slice(0, 40) });
  }
  return out;
}

// Ajouter : APPEND-ONLY, une ligne identique n'est pas doublée ; au-delà du maximum, les plus anciennes sortent.
export function ajouterAuJournalPrix(journal, lignes) {
  const base = Array.isArray(journal) ? journal.slice() : [];
  const vus = new Set(base.map((l) => JSON.stringify(l)));
  for (const l of (Array.isArray(lignes) ? lignes : [])) { const s = JSON.stringify(l); if (!vus.has(s)) { vus.add(s); base.push(l); } }
  return base.length > JOURNAL_PRIX_MAX ? base.slice(base.length - JOURNAL_PRIX_MAX) : base;
}

// L'histoire du prix d'un article : les lignes de SES fiches (ids) ou de SON N° (clé), la plus récente d'abord.
export function historiquePrix(journal, { ids = [], num = '', cle = (x) => str(x).toUpperCase() } = {}) {
  if (!Array.isArray(journal)) return null;
  const I = new Set((ids || []).map(String)), K = num ? cle(num) : '';
  return journal.filter((l) => l && ((l.k !== 'n' && I.has(String(l.id))) || (K && l.k === 'n' && cle(l.id) === K) || (K && l.k !== 'n' && l.num && cle(l.num) === K)))
    .slice().sort((a, b) => String(b.at).localeCompare(String(a.at)));
}

// « Revenir à l'ancien » : les opérations du geste (src/gesteAnnulable.js) qui reposent `ligne.de` comme une saisie, sur la
// valeur RELUE. Refusé (null) : ancien vide (rien à remettre), fiche absente, valeur actuelle déjà l'ancienne.
export function opsRevenir(ligne, { fiches, ventes, parNum } = {}) {
  if (!ligne || !str(ligne.de)) return null;
  const de = str(ligne.de);
  if (ligne.k === 'f' || ligne.k === 'v') {
    const carte = ligne.k === 'f' ? fiches : ventes;
    const f = estObjet(carte) ? carte[ligne.id] : null;
    if (!estObjet(f) || memePrix(str(f.buyPrice), de)) return null;
    const ops = [{ k: ligne.k === 'f' ? 'vinted_annonce_numeros' : 'vinted_sale_overrides', type: 'champs', id: String(ligne.id), apres: { buyPrice: de, buyPriceSource: undefined, buyPriceRecuTx: undefined }, avant: { buyPrice: f.buyPrice, buyPriceSource: f.buyPriceSource, buyPriceRecuTx: f.buyPriceRecuTx } }];
    const num = str(f.numero);
    if (ligne.k === 'f' && num && estObjet(parNum)) ops.push({ k: 'vinted_buyprice_by_num', type: 'cle', id: num, apres: de, avant: parNum[num] });
    return ops;
  }
  if (ligne.k === 'n') {
    if (!estObjet(parNum) || memePrix(str(parNum[ligne.id]), de)) return null;
    return [{ k: 'vinted_buyprice_by_num', type: 'cle', id: String(ligne.id), apres: de, avant: parNum[ligne.id] }];
  }
  return null;
}

// Le nom court de l'appareil (jamais un identifiant) : 'iPhone' · 'iPad' · 'Android' · 'Mac' · 'Windows' · 'Linux' · ''.
export function appareilDe(ua) {
  const s = String(ua || '');
  if (/iPhone/.test(s)) return 'iPhone';
  if (/iPad/.test(s)) return 'iPad';
  if (/Android/.test(s)) return 'Android';
  if (/Macintosh|Mac OS X/.test(s)) return 'Mac';
  if (/Windows/.test(s)) return 'Windows';
  if (/Linux/.test(s)) return 'Linux';
  return '';
}

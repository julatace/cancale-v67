// ════════════════════════════════════════════════════════════════════════════
//  LA FICHE DU VENDEUR — la part LÉGÈRE de la règle de la Facture Pro (24 déc., vitesse)
// ════════════════════════════════════════════════════════════════════════════
// Déplacée TELLE QUELLE de ./regle.js, qui la réexporte (mêmes noms, même code : une seule règle, §11). Ceux qui ne
// vérifient qu'un SIRET ou une fiche (src/compteProSiret.js, src/entrepriseRecherche.js, src/CompteProSiret.jsx) l'importent
// ici : par ./regle.js, ils tiraient à CHAQUE ouverture de l'app tout le gabarit des e-mails (api/_lib/mail-textes.js…,
// ≈ 45 Ko compressés). PUR : aucun accès réseau, aucun DOM.

export const MENTION_FRANCHISE = 'TVA non applicable, art. 293 B du CGI';
export const MENTION_MARGE = "Régime particulier – Biens d'occasion (art. 297 A du CGI)";
export const NATURE = 'Livraison de biens';
export const TAUX_TVA = [20, 10, 5.5, 2.1];

// Les régimes de TVA proposés, dans l'ordre de l'écran.
export const REGIMES_TVA = [
  { v: 'franchise', l: 'Franchise de TVA', d: 'Micro-entreprise sous le seuil : pas de TVA, la mention « art. 293 B » est écrite.' },
  { v: 'marge', l: 'TVA sur la marge', d: "Revente de biens d'occasion : le prix est écrit sans TVA, avec la mention « Biens d'occasion »." },
  { v: 'normal', l: 'TVA classique', d: 'La TVA est calculée sur le prix et écrite sur la facture.' },
];
export const FORMES = [
  { v: 'EI', l: 'Entrepreneur individuel (EI)', societe: false },
  { v: 'EURL', l: 'EURL', societe: true },
  { v: 'SASU', l: 'SASU', societe: true },
  { v: 'SARL', l: 'SARL', societe: true },
  { v: 'SAS', l: 'SAS', societe: true },
];
export const estSociete = (forme) => !!(FORMES.find((f) => f.v === forme) || {}).societe;


export const txt = (v) => (typeof v === 'string' ? v.replace(/\s+/g, ' ').trim() : v == null ? '' : String(v).replace(/\s+/g, ' ').trim());

// ── SIREN / SIRET : clé de Luhn (La Poste à part) ───────────────────────────
const luhnOk = (ch) => { let s = 0; for (let i = 0; i < ch.length; i++) { let n = Number(ch[ch.length - 1 - i]); if (i % 2 === 1) { n *= 2; if (n > 9) n -= 9; } s += n; } return s % 10 === 0; };
export function verifierSiret(brut) {
  const ch = String(brut || '').replace(/[\s.-]/g, '');
  if (!ch) return { etat: 'vide' };
  if (!/^\d+$/.test(ch)) return { etat: 'invalide', raison: 'il ne doit contenir que des chiffres' };
  if (ch.length !== 9 && ch.length !== 14) return { etat: 'invalide', raison: `${ch.length} chiffres — un SIREN en a 9, un SIRET 14` };
  const siren = ch.slice(0, 9);
  if (!luhnOk(siren)) return { etat: 'invalide', raison: 'la clé de contrôle ne correspond pas (faute de frappe ?)' };
  if (ch.length === 14 && !(siren === '356000000' ? ch.split('').reduce((s, c) => s + Number(c), 0) % 5 === 0 : luhnOk(ch))) return { etat: 'invalide', raison: 'la clé de contrôle du SIRET ne correspond pas (faute de frappe ?)' };
  return { etat: 'ok', siren, siret: ch.length === 14 ? ch : '' };
}
// N° de TVA intracommunautaire français : FR + 2 caractères + SIREN.
export const tvaIntraValide = (v) => /^FR[0-9A-Z]{2}\d{9}$/.test(String(v || '').replace(/\s/g, '').toUpperCase());
export const emailValide = (v) => /^[^\s@<>"',;]+@[^\s@<>"',;]+\.[a-z]{2,}$/i.test(String(v || '').trim());
export const prefixeValide = (v) => /^[A-Z0-9]{1,6}$/.test(String(v || ''));

// ── LA FICHE DU VENDEUR (ligne `vrm_pro_facture`) ───────────────────────────
// Rend la liste de ce qui manque pour émettre une facture conforme, en mots,
// chacun avec le nom du champ (l'écran met le doigt dessus). Vide = prête.
export function manquantsVendeur(cfg) {
  const c = cfg && typeof cfg === 'object' ? cfg : {};
  const m = [];
  if (!txt(c.nom)) m.push({ champ: 'nom', l: c.forme === 'EI' || !c.forme ? 'ton nom et prénom (ou ton nom commercial)' : 'la raison sociale' });
  if (!FORMES.some((f) => f.v === c.forme)) m.push({ champ: 'forme', l: 'la forme de ton entreprise (EI, SASU…)' });
  const s = verifierSiret(c.siret);
  if (s.etat === 'vide') m.push({ champ: 'siret', l: 'ton SIRET' });
  else if (s.etat !== 'ok') m.push({ champ: 'siret', l: `un SIRET valide (${s.raison})` });
  if (!txt(c.adresse)) m.push({ champ: 'adresse', l: "l'adresse de ton entreprise" });
  if (!/^\d{5}$/.test(txt(c.codePostal))) m.push({ champ: 'codePostal', l: 'le code postal (5 chiffres)' });
  if (!txt(c.ville)) m.push({ champ: 'ville', l: 'la ville' });
  if (!REGIMES_TVA.some((r) => r.v === c.tva_regime)) m.push({ champ: 'tva_regime', l: 'ton régime de TVA' });
  if (c.tva_regime === 'normal' && !TAUX_TVA.includes(Number(c.tva_taux))) m.push({ champ: 'tva_taux', l: 'le taux de TVA' });
  if ((c.tva_regime === 'normal' || c.tva_regime === 'marge') && !tvaIntraValide(c.tva)) m.push({ champ: 'tva', l: 'ton n° de TVA intracommunautaire (FR + 11 caractères)' });
  if (estSociete(c.forme)) {
    if (!txt(c.rcs)) m.push({ champ: 'rcs', l: "l'immatriculation (ex. RCS Rennes)" });
    if (!txt(c.capital)) m.push({ champ: 'capital', l: 'le capital social' });
  }
  if (c.prefixe != null && c.prefixe !== '' && !prefixeValide(c.prefixe)) m.push({ champ: 'prefixe', l: 'un préfixe de numéro en lettres majuscules et chiffres (6 au plus)' });
  return m;
}

export const euros = (c) => {
  const neg = c < 0; const a = Math.abs(Math.round(c));
  const e = String(Math.floor(a / 100)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  return `${neg ? '-' : ''}${e},${String(a % 100).padStart(2, '0')}\u00a0€`;
};
const pad = (n) => String(n).padStart(2, '0');
// Une date « jj/mm/aaaa » à l'heure de Paris (une vente à 23 h 30 le 31 ne
// devient pas le 1er sur un serveur réglé en UTC).
export function jourParis(t) {
  const d = new Date(typeof t === 'number' ? t : Date.parse(t || ''));
  if (isNaN(d)) return '';
  try {
    const p = new Intl.DateTimeFormat('fr-FR', { timeZone: 'Europe/Paris', day: '2-digit', month: '2-digit', year: 'numeric' }).formatToParts(d);
    const g = (k) => (p.find((x) => x.type === k) || {}).value;
    return `${g('day')}/${g('month')}/${g('year')}`;
  } catch (_) { return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`; }
}
export const anneeParis = (t) => Number(jourParis(t).slice(-4)) || new Date(t).getFullYear();

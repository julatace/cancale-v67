// ── LE MOYEN DE PAIEMENT D'UN ACHAT, LU SUR SON REÇU (24 déc. 2026, compta-juste-2, proposition 163 validée par Julien) ───
// Julien a validé : « Retenir le moyen de paiement de chaque achat (porte-monnaie Vinted ou carte), lu sur le reçu. » Un
// achat payé avec le porte-monnaie n'apparaît jamais sur le relevé bancaire : le rapprochement ne doit pas le chercher.
//
// MESURÉ (lecture seule, 24 déc., les reçus `email_achat_*` de sa base) — le bloc après la ventilation :
//   « Mode de paiement* le porte-monnaie Vinted (6,20 €) »                                     (31 reçus)
//   « Mode de paiement* MasterCard, **********0275 (20,90 €) »  /  « Visa, **********9640 (13,66 €) »
//   « Mode de paiement* Porte-monnaie Vinted (2,77 €) MasterCard, **********4203 ⏎(20,35 €) »  (paiement MIXTE)
//   suivi de « *Date du paiement* » ; 36 reçus sans ce bloc (les « Commande mise à jour », pas des reçus).
// LA RÈGLE : chaque moyen nommé avec SON montant entre parenthèses ; la somme doit tomber juste au centime sur le
// « Montant payé » du même reçu (sinon « pas su ») ; un moyen qu'on ne reconnaît pas reste `autre` (jamais deviné en
// carte). Le numéro de carte n'est PAS gardé (ni les 4 derniers chiffres : inutiles au rapprochement).
//   · `banque` = la part payée par carte (ce qui peut apparaître sur un relevé) ; `porteMonnaie` = la part du porte-monnaie.
// Module PUR. Exécuté par scripts/audit-compta-juste-2.cjs.
const RE_DEBUT = /mode\s+de\s+paiement\s*\*?\s*:?\s*/i;
const RE_FIN = /\*?\s*(?:date\s+du\s+paiement|n[°º]?\s*de\s+transaction)\b/i;
const RE_PART = /([^()]+?)\s*\(\s*(\d{1,6}(?:[.,]\d{2})?)\s*(?:€|eur)\s*\)/gi;
const centimes = (t) => { const n = Math.round(Number(String(t).replace(',', '.')) * 100); return Number.isSafeInteger(n) ? n : null; };

export const typeMoyen = (lib) => {
  const s = String(lib || '').toLowerCase();
  if (/porte[\s-]?monnaie|wallet|portefeuille/.test(s)) return 'porteMonnaie';
  if (/\b(visa|master\s?card|maestro|american\s+express|amex|carte\s+bancaire|\bcb\b|cartes?\b)/.test(s)) return 'carte';
  return 'autre';
};

// texte : le texte du reçu ; paye : le « Montant payé » lu (centimes, `ventilationRecuAchat(texte).paye`) ou null.
// Rend null (pas de bloc) ou { moyens: [{ type, centimes }], porteMonnaie, banque, autre, juste, texte }.
export function moyenPaiementRecu(texte, { paye = null } = {}) {
  const t = String(texte == null ? '' : texte);
  const i = t.search(RE_DEBUT);
  if (i < 0) return null;
  let bloc = t.slice(i).replace(RE_DEBUT, '');
  const f = bloc.search(RE_FIN);
  if (f >= 0) bloc = bloc.slice(0, f);
  bloc = bloc.slice(0, 400).replace(/\*/g, ' ').replace(/\s+/g, ' ');
  const moyens = [];
  for (const m of bloc.matchAll(RE_PART)) { const c = centimes(m[2]); if (c != null) moyens.push({ type: typeMoyen(m[1]), centimes: c }); }
  if (!moyens.length) return { moyens: [], porteMonnaie: null, banque: null, autre: null, juste: false };
  const somme = (ty) => moyens.filter((x) => x.type === ty).reduce((s, x) => s + x.centimes, 0);
  const total = moyens.reduce((s, x) => s + x.centimes, 0);
  const juste = Number.isSafeInteger(paye) ? total === paye : false;
  if (!juste) return { moyens, porteMonnaie: null, banque: null, autre: null, juste: false };
  return { moyens, porteMonnaie: somme('porteMonnaie'), banque: somme('carte'), autre: somme('autre'), juste: true };
}

// Le libellé du règlement d'une ligne du registre (livre de police, export) : 'porteMonnaie' · 'carte' · 'mixte' · 'autre' · ''.
export function reglementDe(m) {
  if (!m || !m.juste) return '';
  const types = new Set(m.moyens.filter((x) => x.centimes > 0).map((x) => x.type));
  if (types.size > 1) return 'mixte';
  return [...types][0] || '';
}

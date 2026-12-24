// ── api/_lib/ebay-gpsr.js — LA SÉCURITÉ DES PRODUITS (GPSR) À LA PUBLICATION eBAY (24 déc. 2026, lot ebay-europe-24dec, n° 69) ──
// Julien a validé le 24 déc. : « les champs sécurité des produits (GPSR) qu'eBay demande aux vendeurs pros de l'UE :
// fabricant, personne responsable, avertissements, dans la fiche eBay ». Sans eux, eBay peut bloquer ou retirer les
// annonces d'un vendeur pro (règlement européen 2023/988, en vigueur depuis le 13 déc. 2024).
//
// LA RÈGLE :
//   · c'est le VENDEUR qui tape ces informations (retenues par marque dans l'app, src/ebay/gpsr.js) ; rien n'est deviné,
//     rien n'est cherché ailleurs ;
//   · la route les relit champ par champ (`gpsrPropre`) — jamais recopiées telles que le navigateur les envoie : longueur
//     bornée, pays en code ISO à 2 lettres, e-mail de forme correcte ; un fabricant ou une personne responsable sans nom
//     ou sans moyen de contact (adresse complète, e-mail ou téléphone) est REFUSÉ (rien ne part : un bloc à moitié rempli
//     ferait refuser l'annonce par eBay ou, pire, l'afficherait faux) ;
//   · rien de saisi ⇒ rien n'est émis : l'annonce part au caractère près comme avant ;
//   · Trading (AddFixedPriceItem, VerifyAddFixedPriceItem) : `<Item><Regulatory>` — `Manufacturer`,
//     `ResponsiblePersons/ResponsiblePerson` (type `EUResponsiblePerson`), `ProductSafety/Component` (les avertissements,
//     en texte libre, 120 caractères au plus). Les pictogrammes et phrases codées d'eBay (`Pictograms`, `Statements`) ne
//     sont pas proposés : ils demandent la liste d'eBay par catégorie (non lue ici).
// ⚠️ NON MESURÉ : la forme vient de la documentation d'eBay (Trading `ItemType.Regulatory`) ; aucune réponse réelle vue.

const COURT = 100;
const champ = (v, max = COURT) => String(v == null ? '' : v).replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max);
const esc = (s) => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const EMAIL = /^[^\s@<>]{1,64}@[^\s@<>]{1,190}\.[A-Za-z]{2,24}$/;
const TEL = /^[+0-9 ().-]{6,30}$/;
export const AVERTISSEMENT_MAX = 120;

// Une partie (fabricant ou personne responsable). Rend { partie } (null si vide) ou { err }.
export function partiePropre(p, quoi) {
  if (p == null || typeof p !== 'object' || Array.isArray(p)) return { partie: null };
  const x = {
    nom: champ(p.nom), rue: champ(p.rue, 180), ville: champ(p.ville, 80), codePostal: champ(p.codePostal, 20),
    // le pays jamais tronqué : « France » n'est pas « FR », « Germany » n'est pas « GE » (Géorgie)
    pays: champ(p.pays, 10).toUpperCase(), email: champ(p.email, 250), telephone: champ(p.telephone, 30),
  };
  if (!Object.values(x).some(Boolean)) return { partie: null };
  if (!x.nom) return { err: `${quoi} : le nom manque — rien n'a été envoyé à eBay.` };
  if (x.pays && !/^[A-Z]{2}$/.test(x.pays)) return { err: `${quoi} : le pays doit être un code à 2 lettres (FR, DE…) — rien n'a été envoyé à eBay.` };
  if (x.email && !EMAIL.test(x.email)) return { err: `${quoi} : l'e-mail n'a pas la bonne forme — rien n'a été envoyé à eBay.` };
  if (x.telephone && !TEL.test(x.telephone)) return { err: `${quoi} : le téléphone n'a pas la bonne forme — rien n'a été envoyé à eBay.` };
  const adresse = !!(x.rue && x.ville && x.codePostal && x.pays);
  if (!adresse && !x.email && !x.telephone) return { err: `${quoi} : il faut une adresse complète, un e-mail ou un téléphone — rien n'a été envoyé à eBay.` };
  return { partie: x };
}
// Le bloc envoyé par l'app (`item.gpsr` : { fabricant, responsable, avertissements }) ⇒ { regulatory } (null si vide) ou { err }.
export function gpsrPropre(g) {
  if (g == null) return { regulatory: null };
  if (typeof g !== 'object' || Array.isArray(g)) return { err: 'Sécurité des produits illisible — rien n\'a été envoyé à eBay.' };
  const f = partiePropre(g.fabricant, 'Fabricant');
  if (f.err) return { err: f.err };
  const r = partiePropre(g.responsable, 'Personne responsable dans l\'UE');
  if (r.err) return { err: r.err };
  const brut = String(g.avertissements == null ? '' : g.avertissements).replace(/\s+/g, ' ').trim();
  if (brut.length > AVERTISSEMENT_MAX) return { err: `Avertissements : ${AVERTISSEMENT_MAX} caractères au plus (la limite d'eBay) — rien n'a été envoyé à eBay.` };
  const avertissements = champ(brut, AVERTISSEMENT_MAX);
  if (!f.partie && !r.partie && !avertissements) return { regulatory: null };
  return { regulatory: { fabricant: f.partie, responsable: r.partie, avertissements } };
}
const partieXml = (p) => `<CompanyName>${esc(p.nom)}</CompanyName>`
  + (p.rue ? `<Street1>${esc(p.rue)}</Street1>` : '') + (p.ville ? `<CityName>${esc(p.ville)}</CityName>` : '')
  + (p.codePostal ? `<PostalCode>${esc(p.codePostal)}</PostalCode>` : '') + (p.pays ? `<Country>${esc(p.pays)}</Country>` : '')
  + (p.email ? `<Email>${esc(p.email)}</Email>` : '') + (p.telephone ? `<Phone>${esc(p.telephone)}</Phone>` : '');
// Le bloc `<Regulatory>` d'un `regulatory` déjà relu par `gpsrPropre`. Vide ⇒ ''.
export function regulatoryXml(r) {
  if (!r || typeof r !== 'object') return '';
  const m = r.fabricant ? `<Manufacturer>${partieXml(r.fabricant)}</Manufacturer>` : '';
  const p = r.responsable ? `<ResponsiblePersons><ResponsiblePerson>${partieXml(r.responsable)}<Types><Type>EUResponsiblePerson</Type></Types></ResponsiblePerson></ResponsiblePersons>` : '';
  const s = r.avertissements ? `<ProductSafety><Component>${esc(r.avertissements)}</Component></ProductSafety>` : '';
  return m || p || s ? `<Regulatory>${m}${p}${s}</Regulatory>` : '';
}

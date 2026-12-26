// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
// LE FORMULAIRE SUIT LA CATÉGORIE (26 déc. 2026 — Julien : « sur une paire de chaussures, Vinted ne propose pas d'office les
// mesures ; ça les propose quand je mets un trench »). Pour TOUTES les catégories : la source est Vinted, jamais une liste écrite ici.
//
// Module PUR, UNE règle pour l'app (la fiche, « Photos en vrac ») et l'extension (copie empaquetée, bloc <gardes-app> et
// vrm-vrac-regles.js — jamais réécrite à la main). Entrée : le schéma d'une catégorie tel que la page de Vinted l'a reçu
// (`champsGrilleVinted`, src/publier/catalogueVinted.js, rangé dans `vinted_champs_{catégorie}` : aucune donnée de vendeur).
//   · lu ⇒ SEULEMENT ses champs, dans SON ordre, avec SES valeurs et SES obligatoires ; marque et couleur toujours (le formulaire
//     de Vinted les demande à part quand la réponse ne les nomme pas) ;
//   · pas lu ⇒ les champs de base (marque, état, couleur) et c'est dit ; ni taille, ni matière, ni mesures devinées ;
//   · un champ qui disparaît quand la catégorie change GARDE sa valeur en mémoire et ne part pas (`valeursQuiPartent`).
// ⚠️ LES MESURES : le nom des deux champs de l'annonce est mesuré (`measurement_length`, `measurement_width`, corps du 7 déc.) ;
//    la façon dont la réponse d'une catégorie les PROPOSE ne l'est pas encore (aucune réponse réelle rangée au dépôt). Un
//    attribut dont le code commence par `measurement` les ouvre ; sa forme est relevée à la première lecture (extension,
//    `formeMesures`). Absent ⇒ aucune mesure montrée.
// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
import { CODES_FICHE, normVinted } from './catalogueVinted.js';

export const CHAMPS_BASE = Object.freeze(['marque', 'etat', 'couleur']);
const RE_MESURE = /^measurements?(_|$)/;
export const estMesure = (code) => RE_MESURE.test(String(code || ''));
const MESURES = Object.freeze({ measurement_length: 'longueur', measurement_width: 'largeur' });
// Une mesure saisie en centimètres : nombre de 0,1 à 999,9, sinon null.
export function mesureLue(v) {
  const t = String(v == null ? '' : v).trim().replace(',', '.').replace(/\s*cm$/i, '');
  if (!/^\d{1,3}(\.\d)?$/.test(t)) return null;
  const n = Number(t); return n > 0 ? n : null;
}

// Les champs à montrer pour CE schéma. Rend { lu, mesures: [clé], champs: [{ cle, code, nom, requis, multi, max, options }] }.
// `cle` : taille · etat · couleur · marque · matiere · mesures · 'attr:<code>'.
export function formulaireCategorie(champs) {
  const vide = (cle) => ({ cle, code: '', nom: '', requis: false, multi: false, max: 1, options: [] });
  if (!Array.isArray(champs)) return { lu: false, mesures: [], champs: CHAMPS_BASE.map(vide) };
  const out = []; const mes = [];
  for (const c of champs) {
    if (!c || typeof c.code !== 'string' || !c.code) continue;
    if (estMesure(c.code)) {
      const k = MESURES[c.code];
      if (k) { if (!mes.includes(k)) mes.push(k); } else for (const x of ['longueur', 'largeur']) if (!mes.includes(x)) mes.push(x);
      const deja = out.find((x) => x.cle === 'mesures');
      if (deja) deja.requis = deja.requis || c.requis === true;
      else out.push({ ...vide('mesures'), code: 'measurements', nom: MESURES[c.code] ? '' : c.nom || '', requis: c.requis === true });
      continue;
    }
    const cle = CODES_FICHE[c.code] || 'attr:' + c.code;
    if (out.some((x) => x.cle === cle)) continue;
    const options = Array.isArray(c.options) ? c.options : [];
    if (cle.startsWith('attr:') && !options.length && !c.requis) continue;   // rien à choisir, rien d'exigé : rien à montrer
    out.push({ cle, code: c.code, nom: c.nom || '', requis: c.requis === true, multi: c.multi === true, max: c.multi ? c.max || 10 : 1, options });
  }
  if (!out.some((x) => x.cle === 'marque')) out.unshift(vide('marque'));
  if (!out.some((x) => x.cle === 'couleur')) { const i = out.findIndex((x) => x.cle === 'etat'); out.splice(i < 0 ? out.length : i + 1, 0, vide('couleur')); }
  return { lu: true, mesures: mes, champs: out };
}

const dedans = (options, t) => !options.length || options.some((o) => normVinted(o.t) === normVinted(t));
const listeTextes = (v) => (Array.isArray(v) ? v : [v]).map((x) => String(x == null ? '' : x).trim()).filter(Boolean);
const estPlein = (v) => (Array.isArray(v) ? v.length > 0 : v && typeof v === 'object' ? Object.values(v).some((x) => String(x == null ? '' : x).trim()) : String(v == null ? '' : v).trim() !== '');
// CE QUI PART : de tout ce qu'il a tapé (`valeurs` : { taille, etat, marque, couleurs: [], matiere, mesures: { longueur, largeur },
// attributs: { code: [ids] } }), seulement les champs que CETTE catégorie propose, avec une valeur de SA liste.
// Rend { valeurs, gardes: [clé], refuses: [clé] } — `gardes` : tapés, gardés en mémoire, PAS envoyés (le champ n'existe pas ici) ;
// `refuses` : le champ existe mais la valeur n'est pas dans la liste de Vinted. Rien n'est effacé ici.
export function valeursQuiPartent(valeurs, champs) {
  const v = valeurs && typeof valeurs === 'object' ? valeurs : {}; const F = formulaireCategorie(champs);
  const de = (cle) => F.champs.find((c) => c.cle === cle) || null;
  const out = {}; const gardes = [], refuses = [];
  const texte = (cle, k) => { if (!estPlein(v[k])) return; const c = de(cle); if (!c) { gardes.push(cle); return; } if (dedans(c.options, v[k])) out[k] = String(v[k]).trim(); else refuses.push(cle); };
  texte('marque', 'marque'); texte('etat', 'etat'); texte('taille', 'taille'); texte('matiere', 'matiere');
  if (estPlein(v.couleurs)) { const c = de('couleur'); const l = listeTextes(v.couleurs).slice(0, 2); if (!c) gardes.push('couleur'); else if (l.every((x) => dedans(c.options, x))) out.couleurs = l; else refuses.push('couleur'); }
  if (estPlein(v.mesures)) {
    if (!F.mesures.length) gardes.push('mesures');
    else { const m = {}; let faux = false; for (const k of ['longueur', 'largeur']) { if (!estPlein(v.mesures[k])) continue; if (!F.mesures.includes(k)) continue; const n = mesureLue(v.mesures[k]); if (n == null) faux = true; else m[k] = n; } if (faux) refuses.push('mesures'); if (Object.keys(m).length) out.mesures = m; }
  }
  for (const [code, ids] of Object.entries(v.attributs && typeof v.attributs === 'object' ? v.attributs : {})) {
    if (!Array.isArray(ids) || !ids.length) continue;
    const c = de('attr:' + code); if (!c) { gardes.push('attr:' + code); continue; }
    const bons = ids.map(Number).filter((x) => c.options.some((o) => Number(o.id) === x)).slice(0, c.max);
    if (bons.length) out.attributs = { ...(out.attributs || {}), [code]: bons }; else refuses.push('attr:' + code);
  }
  return { valeurs: out, gardes, refuses };
}
// Ce que Vinted EXIGE et qui manque encore : [{ cle, nom }]. Schéma pas lu ⇒ null (« pas su » ne vaut pas « rien ne manque »).
export function manqueCategorie(valeurs, champs) {
  if (!Array.isArray(champs)) return null;
  const p = valeursQuiPartent(valeurs, champs).valeurs;
  const a = (cle) => (cle === 'couleur' ? p.couleurs : cle === 'mesures' ? p.mesures : cle.startsWith('attr:') ? (p.attributs || {})[cle.slice(5)] : p[cle]);
  return formulaireCategorie(champs).champs.filter((c) => c.requis && !estPlein(a(c.cle))).map((c) => ({ cle: c.cle, nom: c.nom }));
}
// Les deux champs de l'annonce (forme mesurée le 7 déc.) : { measurement_length, measurement_width } — null = non rempli.
export const mesuresVinted = (mesures) => ({ measurement_length: mesureLue(mesures && mesures.longueur), measurement_width: mesureLue(mesures && mesures.largeur) });
// La FORME de l'attribut des mesures (noms de clés et types, jamais une valeur) : relevée à la première lecture.
export function formeMesures(json) {
  let trouve = null;
  const forme = (x, n) => (n > 3 ? '…' : Array.isArray(x) ? [x.length ? forme(x[0], n + 1) : null] : x && typeof x === 'object' ? Object.fromEntries(Object.keys(x).slice(0, 20).map((k) => [k, k === 'code' && typeof x[k] === 'string' ? x[k].slice(0, 40) : forme(x[k], n + 1)])) : x === null ? 'null' : typeof x);
  const voir = (o, n) => { if (trouve || !o || typeof o !== 'object' || n > 8) return; if (!Array.isArray(o) && (estMesure(o.code) || Object.keys(o).some((k) => /measurement/i.test(k)))) { trouve = forme(o, 0); return; } for (const x of Object.values(o)) voir(x, n + 1); };
  voir(json, 0);
  return trouve;
}

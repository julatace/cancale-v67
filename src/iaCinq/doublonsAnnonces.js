// ══════════════════════════════════════════════════════════════════════════════
//  UN ARTICLE PUBLIÉ DEUX FOIS (22 déc. 2026, lot ia-cinq-idees)
// ══════════════════════════════════════════════════════════════════════════════
//  Deux annonces EN LIGNE (même compte ou deux de ses comptes, n'importe quel site) qui portent :
//   · la même PHOTO EXACTE (`photos` : les clés de fichier de `photoKey` d'App.jsx / `photoK` de la fiche — la règle
//     d'identité de `entryKeyByPhoto` / `jumellesParPhoto`, §5) ⇒ preuve 'photo' (SÛR) ;
//   · la même MARQUE VRM lue dans la photo (le filigrane, `marqueVrm`) ⇒ preuve 'marque' (SÛR) ;
//   · une EMPREINTE locale très proche (src/photoEmpreinte.js, sous `SEUIL_PHOTO`) ⇒ preuve 'empreinte' : un RISQUE à
//     montrer (« semble »), jamais une identité (photoEmpreinte.js : « un doublon de photo est un RISQUE à montrer »).
//  Une ressemblance de TITRE, de marque ou de taille ne suffit JAMAIS (aucun de ces champs n'est lu ici).
//  Affichage : « Cet article semble en ligne 2 fois : compte A et compte B » ; geste : OUVRIR les deux. Supprimer reste
//  SON toucher sur le site (CLAUDE.md §3) : rien n'est supprimé ni masqué d'ici.
//  Ce module ÉTEND `enLigneDeuxFois` (src/enLigneDeuxFois.js, Vinted, photo exacte + `recreeDe`) aux autres sites, à la
//  marque VRM et à l'empreinte ; la carte de Ma journée reste celle d'avant.
//  Module PUR. Exécuté par scripts/audit-ia-cinq-idees.cjs.
// ══════════════════════════════════════════════════════════════════════════════
import { memePhoto, empreinteValide, SEUIL_PHOTO } from '../photoEmpreinte.js';

const str = (v) => String(v == null ? '' : v).trim();
export const PREUVES_SURES = Object.freeze(['photo', 'marque']);

// `annonces` : [{ site, compte, compteNom, id, enLigne, photos: [clé exacte], empreinte, marqueVrm, url }].
// Rend [{ cle, annonces, comptes, memeCompte, preuves, sur }] : `sur` = au moins une preuve d'identité (photo, marque).
export function doublonsAnnonces(annonces, { seuil = SEUIL_PHOTO } = {}) {
  const parts = [], vus = new Set();
  for (const a of Array.isArray(annonces) ? annonces : []) {
    if (!a || a.enLigne !== true || !str(a.id) || !str(a.site)) continue;
    const k = str(a.site) + ':' + str(a.compte) + ':' + str(a.id);
    if (vus.has(k)) continue;
    vus.add(k);
    parts.push({ k, site: str(a.site), compte: str(a.compte), compteNom: str(a.compteNom || a.compte), id: str(a.id), url: str(a.url),
      photos: [...new Set((Array.isArray(a.photos) ? a.photos : [a.photo]).map(str).filter(Boolean))],
      empreinte: empreinteValide(a.empreinte) ? a.empreinte : null, marque: str(a.marqueVrm).toUpperCase() });
  }
  const parent = parts.map((_, i) => i);
  const racine = (i) => { while (parent[i] !== i) { parent[i] = parent[parent[i]]; i = parent[i]; } return i; };
  const preuves = new Map();
  const lie = (i, j, p) => {
    const a = racine(i), b = racine(j);
    const s = new Set([...(preuves.get(a) || []), ...(preuves.get(b) || []), p]);
    if (a !== b) { parent[a] = b; preuves.delete(a); }
    preuves.set(b, s);
  };
  const parPhoto = new Map(), parMarque = new Map();
  parts.forEach((p, i) => {
    for (const ph of p.photos) { if (parPhoto.has(ph)) lie(i, parPhoto.get(ph), 'photo'); else parPhoto.set(ph, i); }
    if (p.marque) { if (parMarque.has(p.marque)) lie(i, parMarque.get(p.marque), 'marque'); else parMarque.set(p.marque, i); }
  });
  for (let i = 0; i < parts.length; i++) for (let j = i + 1; j < parts.length; j++) {
    if (parts[i].empreinte && parts[j].empreinte && memePhoto(parts[i].empreinte, parts[j].empreinte, seuil)) lie(i, j, 'empreinte');
  }
  const groupes = new Map();
  parts.forEach((p, i) => { const r = racine(i); if (!groupes.has(r)) groupes.set(r, []); groupes.get(r).push(p); });
  const out = [];
  for (const [r, g] of groupes) {
    if (g.length < 2) continue;
    const pr = [...(preuves.get(r) || [])].sort();
    const comptes = [...new Set(g.map((p) => p.site + ':' + p.compte))];
    out.push({ cle: g.map((p) => p.k).sort().join('+'), annonces: g.map(({ k, empreinte, marque, photos, ...x }) => x), comptes, memeCompte: comptes.length === 1,
      preuves: pr, sur: pr.some((p) => PREUVES_SURES.includes(p)) });
  }
  return out.sort((a, b) => (Number(b.sur) - Number(a.sur)) || a.cle.localeCompare(b.cle));
}
// Les noms à dire (« compte A et compte B ») : un par annonce, dans l'ordre, sans doublon.
export const nomsDuGroupe = (g) => [...new Set((g && g.annonces ? g.annonces : []).map((a) => a.compteNom || a.compte).filter(Boolean))];

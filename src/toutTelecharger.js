// ═══════════════════════════════════════════════════════════════════════════
// « TOUT TÉLÉCHARGER » ET SA RESTAURATION (30 déc. 2026, décision écrite de Julien)
// ═══════════════════════════════════════════════════════════════════════════
// Julien : les données d'un vendeur sans abonnement depuis 6 mois sont effacées (api/_lib/clients-partis.js) ;
// « les données après elles peuvent être relues comme on veut avec VRM ». C'est vrai de ce que les plateformes
// redonnent (annonces, ventes, achats, messages : l'extension les recapte) — PAS de ce que lui seul a saisi :
//   · les NUMÉROS DE RANGEMENT (écrits sur de vrais cartons) : `vinted_annonce_numeros`, `vinted_used_numeros` ;
//   · les PRIX D'ACHAT saisis : `vinted_buyprice_by_num` (et `buyPrice` de la fiche) ;
//   · le registre « J'ai déclaré » de l'URSSAF : `vrm_urssaf_declare` ;
//   · ses NOTES et ses RÉGLAGES (toute la ligne `main`).
// Ce module rend sa phrase VRAIE :
//   1. `assemblerTout` : UN fichier JSON, tout ce qui est à lui (les mêmes pages que « Exporter mes données », lues par le
//      serveur avec projections et pagination — api/_lib/export-rgpd.js), SANS les octets des PDF (`pieces=0` : leur
//      résumé seulement), et le fichier le DIT (`sans_pdf`) ;
//   2. `lireSauvegarde` + `planRestauration` : ce fichier, réimporté dans un compte NEUF ou VIDE, rend ce qui ne se relit
//      pas — et ne remplace JAMAIS ce qui est déjà là :
//        · une valeur déjà posée reste (un objet ne gagne que ses sous-clés ABSENTES, une liste ses éléments absents) ;
//        · le pool des N° ne fait que grandir (union par `cleNum`) ;
//        · un N° n'est JAMAIS redonné à un AUTRE article (§5, par identité d'annonce, jamais par titre) : une fiche du
//          fichier dont le N° est déjà porté ici par une autre annonce n'est PAS posée, c'est un conflit dit ; un prix
//          d'achat, une note « n:… », un article mis de côté, une vente rangés sous un N° porté ici par un autre article
//          non plus ;
//        · jamais `vrm_numerotation` (écrit par le serveur seul), jamais `vinted_accounts` ni une clé de jeton.
// Module PUR (aucun stockage) : exécuté tel quel par scripts/audit-purge-inactifs.cjs ; branché dans src/App.jsx.
// ═══════════════════════════════════════════════════════════════════════════
import { toutesMesDonnees } from './exportRgpd.js';
import { cleNumNote } from './notePaire.js';
import { jourParis } from './dateParis.js';
import { lireJSON } from './stockageSur.js';
import { trOu } from './i18n/index.js';

export const FORMAT_TOUT = 'vrm-tout-telecharger';
export const VERSION_TOUT = 1;
// (31 déc.) Écrits dans le fichier, dans la langue du vendeur.
export const sansPdf = () => trOu('purge.fichier.sansPdf', "Les PDF (bordereaux, factures, pièces jointes des e-mails) ne sont PAS dans ce fichier : seul leur résumé y est (« resumes » : identifiant, date, résumé). Ils se retéléchargent depuis la plateforme ou ton e-mail.");
export const aLire = () => trOu('purge.fichier.aLire', "Garde ce fichier. Dans un compte VRM neuf : Paramètres → Données et sécurité → « Restaurer « Tout télécharger » ». Il rend tes numéros de rangement, tes prix d’achat, ton registre URSSAF, tes notes et tes réglages, sans jamais remplacer ce qui est déjà là. Ventes, achats et annonces se relisent depuis les plateformes.");
// Ce qui ne se relit nulle part : la restauration le compte à part.
export const CLE_FICHES = 'vinted_annonce_numeros';
export const CLE_POOL = 'vinted_used_numeros';
export const CLE_PRIX = 'vinted_buyprice_by_num';
export const CLE_URSSAF = 'vrm_urssaf_declare';
export const CLE_NOTES = 'vrm_notes_paires';
export const CLES_NOTES = [CLE_NOTES, 'vinted_achat_notes'];
// Jamais depuis un fichier.
export const EXCLUES = ['vrm_numerotation', 'vinted_accounts', 'vrm_widget_token', 'vrm_sms_token', 'push_subs'];
// Les cartes rangées PAR N° (la clé est un N°) et celles dont chaque entrée PORTE un N° (`numero`).
export const PAR_NUMERO = [CLE_PRIX, 'vrm_de_cote'];
export const PORTENT_NUMERO = ['vinted_sale_overrides'];

const estObjet = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
const vide = (v) => v === undefined || v === null || v === '' || (Array.isArray(v) && !v.length) || (estObjet(v) && !Object.keys(v).length);
const stable = (v) => {
  if (v === undefined) return 'null';
  if (v === null || typeof v !== 'object') return JSON.stringify(v);
  if (Array.isArray(v)) return '[' + v.map(stable).join(',') + ']';
  return '{' + Object.keys(v).sort().filter((k) => v[k] !== undefined).map((k) => JSON.stringify(k) + ':' + stable(v[k])).join(',') + '}';
};
const numDe = (f) => (estObjet(f) && f.numero != null && String(f.numero).trim() ? String(f.numero).trim() : '');

// ── 1. LE FICHIER ───────────────────────────────────────────────────────────
// `fichiers` : [{ nom, texte }] de `toutesMesDonnees` (chaque nom commence par le dossier). Rend { ok, fichier } ou
// { ok:false, raison } — jamais un fichier qui aurait l'air complet sans l'être.
export function assemblerTout({ fichiers, maintenant = Date.now() }) {
  if (!Array.isArray(fichiers)) return { ok: false, raison: 'forme' };
  const lignes = [], resumes = [], suites = {};
  let compte = null, lisezmoi = '';
  try {
    for (const f of fichiers) {
      const nom = String((f && f.nom) || '').split('/').slice(1).join('/');
      if (/^donnees\/.+\.json$/.test(nom)) { const o = lireJSON(f.texte); if (!o) return { ok: false, raison: 'forme' }; lignes.push({ id: o.id, modifie: o.modifie || null, donnees: o.donnees }); }
      else if (/^resumes\/.+\.json$/.test(nom)) { const l = lireJSON(f.texte); if (!Array.isArray(l)) return { ok: false, raison: 'forme' }; resumes.push(...l); }
      else if (nom === 'compte.json') { compte = lireJSON(f.texte); if (!compte) return { ok: false, raison: 'forme' }; }
      else if (/^suite\/.+-\d+\.json$/.test(nom)) { const l = lireJSON(f.texte); if (!Array.isArray(l)) return { ok: false, raison: 'forme' }; const k = nom.slice(6).replace(/-\d+\.json$/, ''); suites[k] = (suites[k] || []).concat(l); }   // (31 déc.) la suite des listes de plus de 1 000 lignes
      else if (nom === 'LISEZMOI.txt') lisezmoi = String(f.texte || '');
      else if (/^pieces\//.test(nom)) return { ok: false, raison: 'pieces' };   // demandé sans pièces : un PDF ici est une erreur
    }
  } catch (_) { return { ok: false, raison: 'forme' }; }
  if (!compte) return { ok: false, raison: 'incomplet' };   // la page « compte » est la DERNIÈRE : sans elle, l'export n'est pas fini
  if (Object.keys(suites).length) compte = { ...compte, suite: suites };
  return { ok: true, fichier: { format: FORMAT_TOUT, version: VERSION_TOUT, exporte_le: new Date(maintenant).toISOString(), a_lire: aLire(), sans_pdf: sansPdf(), lisezmoi, compte, lignes, resumes } };
}
export const nomTout = (maintenant = Date.now()) => 'VRM-tout-' + jourParis(maintenant) + '.json';

// Le geste du bouton : lit les pages (sans PDF), assemble, télécharge. `telecharger(blob, nom, type)` : l'outil de l'app.
export async function telechargerTout({ entetes, fetcher, telecharger, maintenant = Date.now(), surPage = null }) {
  const t = await toutesMesDonnees({ entetes, fetcher, surPage, sansPieces: true });
  if (!t.ok) return { ok: false, raison: t.raison || 'page' };
  const a = assemblerTout({ fichiers: t.fichiers, maintenant });
  if (!a.ok) return a;
  const texte = JSON.stringify(a.fichier);
  const nom = nomTout(maintenant);
  telecharger(new Blob([texte], { type: 'application/json' }), nom, 'application/json');
  return { ok: true, nom, octets: texte.length, lignes: a.fichier.lignes.length };
}

// ── 2. LA RESTAURATION ──────────────────────────────────────────────────────
// Rend { ok, cles, exporteLe } (les clés de SA ligne `main`) ou { ok:false, raison }. Accepte aussi la « Sauvegarde complète »
// d'avant (`_cancale_backup`, ses `keys`).
export function lireSauvegarde(texte) {
  let d;
  try { d = typeof texte === 'string' ? JSON.parse(texte) : texte; } catch (_) { return { ok: false, raison: 'json' }; }
  if (!estObjet(d)) return { ok: false, raison: 'format' };
  if (d.format === FORMAT_TOUT && Array.isArray(d.lignes)) {
    const main = d.lignes.find((l) => l && l.id === 'main');
    if (!main || !estObjet(main.donnees)) return { ok: false, raison: 'sans-main' };
    return { ok: true, cles: main.donnees, exporteLe: typeof d.exporte_le === 'string' ? d.exporte_le : null };
  }
  if (d._cancale_backup && estObjet(d.keys)) return { ok: true, cles: d.keys, exporteLe: typeof d.exportDate === 'string' ? d.exportDate : null };
  return { ok: false, raison: 'format' };
}

// `cles` : la ligne `main` du fichier ; `actuel(k)` : la valeur ICI (undefined = rien) ; `synchro` : les clés que l'app
// synchronise (SYNC_KEYS) — seules elles s'écrivent. Rend { ecrire: [[k, v]], compte, conflits }.
export function planRestauration({ cles, actuel, synchro, cleNum = cleNumNote }) {
  const compte = { numeros: 0, pool: 0, prix: 0, urssaf: 0, notes: 0, reglages: 0, gardes: 0 };
  const conflits = [];
  const ecrire = [];
  if (!estObjet(cles) || typeof actuel !== 'function') return { ecrire, compte, conflits };
  const permises = new Set((Array.isArray(synchro) ? synchro : []).filter((k) => !EXCLUES.includes(k)));
  const lu = (k) => { const v = actuel(k); return v === undefined ? undefined : JSON.parse(JSON.stringify(v)); };
  const cn = (n) => { try { return cleNum(n) || ''; } catch (_) { return ''; } };

  // a) Les fiches N° — par IDENTITÉ d'annonce (la clé de la carte), jamais par titre.
  const fichesAct = estObjet(lu(CLE_FICHES)) ? lu(CLE_FICHES) : {};
  const fichesImp = estObjet(cles[CLE_FICHES]) ? cles[CLE_FICHES] : {};
  const porteurIci = new Map();                  // cleNum → id de l'annonce qui le porte ICI
  for (const [id, f] of Object.entries(fichesAct)) { const n = cn(numDe(f)); if (n && !porteurIci.has(n)) porteurIci.set(n, id); }
  const porteurFichier = new Map();              // cleNum → id dans le fichier
  for (const [id, f] of Object.entries(fichesImp)) { const n = cn(numDe(f)); if (n && !porteurFichier.has(n)) porteurFichier.set(n, id); }
  const fiches = { ...fichesAct };
  let fichesChangees = false;
  if (permises.has(CLE_FICHES)) {
    for (const [id, fi] of Object.entries(fichesImp)) {
      if (!estObjet(fi)) continue;
      const n = cn(numDe(fi));
      const autre = n && porteurIci.has(n) && porteurIci.get(n) !== id;
      const fa = fichesAct[id];
      if (!estObjet(fa)) {
        if (autre) { conflits.push({ cle: CLE_FICHES, id, numero: numDe(fi), raison: 'numero-porte-par-un-autre-article' }); continue; }
        fiches[id] = fi; fichesChangees = true;
        if (n) { porteurIci.set(n, id); compte.numeros++; }
        if (!vide(fi.buyPrice)) compte.prix++;
        continue;
      }
      const m = { ...fa }; let ch = false;
      for (const [k, v] of Object.entries(fi)) {
        if (k === 'numero') {
          if (!n) continue;
          if (numDe(fa)) { if (cn(numDe(fa)) !== n) { conflits.push({ cle: CLE_FICHES, id, numero: numDe(fi), ici: numDe(fa), raison: 'numero-different-garde' }); compte.gardes++; } continue; }
          if (autre) { conflits.push({ cle: CLE_FICHES, id, numero: numDe(fi), raison: 'numero-porte-par-un-autre-article' }); continue; }
          m.numero = v; porteurIci.set(n, id); compte.numeros++; ch = true; continue;
        }
        if (vide(fa[k]) && !vide(v)) { m[k] = v; ch = true; if (k === 'buyPrice') compte.prix++; }
        else if (!vide(fa[k]) && stable(fa[k]) !== stable(v)) compte.gardes++;
      }
      if (ch) { fiches[id] = m; fichesChangees = true; }
    }
    if (fichesChangees) ecrire.push([CLE_FICHES, fiches]);
  }
  // Un N° rangé dans le fichier sous l'article `idFichier` : libre ICI pour lui ? (personne ne le porte, ou lui-même)
  const libre = (numero) => { const n = cn(numero); if (!n) return true; const ici = porteurIci.get(n); return !ici || ici === porteurFichier.get(n); };

  // b) Le pool : union, jamais un N° retiré.
  if (permises.has(CLE_POOL)) {
    const pAct = Array.isArray(lu(CLE_POOL)) ? lu(CLE_POOL) : [];
    const deja = new Set(pAct.map((x) => cn(x)).filter(Boolean));
    const ajout = [];
    const pousser = (x) => { const c = cn(x); if (c && !deja.has(c)) { deja.add(c); ajout.push(x); } };
    for (const x of Array.isArray(cles[CLE_POOL]) ? cles[CLE_POOL] : []) pousser(x);
    for (const f of Object.values(fiches)) if (numDe(f)) pousser(numDe(f));
    if (ajout.length) { ecrire.push([CLE_POOL, [...pAct, ...ajout]]); compte.pool = ajout.length; }
  }

  // c) Toutes les autres clés de SA ligne : jamais rien de remplacé.
  for (const k of Object.keys(cles)) {
    if (k === CLE_FICHES || k === CLE_POOL || !permises.has(k)) continue;
    const vi = cles[k], va = lu(k);
    if (vide(vi)) continue;
    const parNum = PAR_NUMERO.includes(k), notes = k === CLE_NOTES, portent = PORTENT_NUMERO.includes(k);
    const quoi = k === CLE_PRIX ? 'prix' : k === CLE_URSSAF ? 'urssaf' : CLES_NOTES.includes(k) ? 'notes' : 'reglages';
    if (estObjet(vi) && (va === undefined || estObjet(va))) {
      const base = estObjet(va) ? va : {};
      const presents = new Set(Object.keys(base).map((s) => (parNum ? cn(s) : s)));
      const out = { ...base }; let n = 0;
      for (const [s, v] of Object.entries(vi)) {
        if (presents.has(parNum ? cn(s) : s)) { if (stable(base[s]) !== stable(v)) compte.gardes++; continue; }
        const numero = parNum ? s : notes && /^n:/.test(s) ? s.slice(2) : portent && estObjet(v) ? numDe(v) : '';
        if (numero && !libre(numero)) { conflits.push({ cle: k, sous: s, numero, raison: 'numero-porte-par-un-autre-article' }); continue; }
        out[s] = v; n++;
      }
      if (n) { ecrire.push([k, out]); compte[quoi] += n; }
      continue;
    }
    if (Array.isArray(vi) && (va === undefined || Array.isArray(va))) {
      const base = Array.isArray(va) ? va : [];
      const vus = new Set(base.map(stable));
      const ajout = vi.filter((x) => { const c = stable(x); if (vus.has(c)) return false; vus.add(c); return true; });
      if (ajout.length) { ecrire.push([k, [...base, ...ajout]]); compte[quoi] += ajout.length; }
      continue;
    }
    if (vide(va)) { ecrire.push([k, vi]); compte[quoi]++; }
    else if (stable(va) !== stable(vi)) compte.gardes++;
  }
  return { ecrire, compte, conflits };
}

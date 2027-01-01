// ═══════════════════════════════════════════════════════════════════════════
// « RESTAURER UNE SAUVEGARDE » (Paramètres → Données et sécurité) : LA RÈGLE ET L'ÉCRITURE (1er janv. 2027)
// ═══════════════════════════════════════════════════════════════════════════
// Avant, l'import réécrivait TOUTE la ligne `main` depuis ce navigateur, sans condition : un N° donné entre-temps sur un
// autre appareil (ou par le serveur) était effacé, `data.rev` disparaissait, et un compte NEUF (pas encore de ligne) lisait
// « restaurée » alors que rien n'était écrit. Désormais :
//   · on relit la ligne, on la fusionne avec cet appareil (la règle de tous les envois), on pose le fichier DESSUS, et on
//     écrit en comparer-et-échanger ; devancé ⇒ on relit et on recommence ; pas de ligne ⇒ on la crée ; pas su ⇒ rien ;
//   · les NUMÉROS ne reculent jamais (§5) : le pool est une union, une fiche en place gagne, et une fiche du fichier dont le
//     N° est porté ici par un AUTRE article n'est pas posée (comptée, dite) ;
//   · ce qui a été saisi depuis reste : prix d'achat, notes, mois déclarés absents du fichier ;
//   · une valeur d'une autre forme que celle attendue (fichier abîmé) ne remplace rien.
// Module PUR : exécuté tel quel par scripts/audit-reglages-appliques-2.cjs.
import { CLES_FICHES, CLE_POOL, CLE_SERVEUR, unionPool } from './fusionNuage.js';
import { CLES_NOTES, CLE_FICHES, CLE_PRIX, CLE_URSSAF } from './toutTelecharger.js';

export const JAMAIS_DU_FICHIER = ['vinted_accounts', 'vrm_widget_token', 'vrm_sms_token', CLE_SERVEUR];
const estObjet = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
const forme = (v) => (Array.isArray(v) ? 'liste' : estObjet(v) ? 'objet' : 'simple');
const copie = (v) => JSON.parse(JSON.stringify(v));

// Les clés d'un fichier qui portent les N° et les prix ont la bonne forme ? Sinon le fichier est refusé EN ENTIER.
export const fichierAbime = (cles) => !estObjet(cles)
  || (cles[CLE_POOL] != null && !Array.isArray(cles[CLE_POOL]))
  || [...CLES_FICHES, CLE_PRIX, CLE_URSSAF].some((k) => cles[k] != null && !estObjet(cles[k]));

// Un fichier d'une AUTRE numérotation (avant la remise à zéro, migration 013) : ses anciens N° reviendraient en chiffres et la
// numérotation repartirait d'eux. `ici` : la version de ce compte (null = ce compte n'a jamais eu de remise à zéro).
export function autreNumerotation(cles, ici) {
  if (ici == null) return false;
  let m = cles && cles[CLE_SERVEUR];
  if (typeof m === 'string') { try { m = JSON.parse(m); } catch (_) { m = null; } }
  return !(estObjet(m) && Number(m.version) === ici);
}

// `actuel` : la ligne telle qu'elle est MAINTENANT (nuage + cet appareil). Rend { data, conflits } — `conflits` : les fiches
// du fichier laissées de côté parce que leur N° est porté ici par un autre article.
export function poserFichier({ cles, actuel, synchro, cleNum }) {
  const A = estObjet(actuel) ? actuel : {};
  const data = { ...A };
  const conflits = [];
  const permises = new Set(synchro.filter((k) => !JAMAIS_DU_FICHIER.includes(k)));
  const num = (f) => (estObjet(f) && f.numero != null && String(f.numero).trim() ? cleNum(f.numero) : '');
  const porteurs = (carte) => { const m = new Map(); for (const [id, f] of Object.entries(estObjet(carte) ? carte : {})) { const n = num(f); if (n && !m.has(n)) m.set(n, id); } return m; };
  const iciPar = porteurs(A[CLE_FICHES]), fichierPar = porteurs(cles[CLE_FICHES]);
  const autreArticle = (n) => iciPar.has(n) && iciPar.get(n) !== fichierPar.get(n);
  for (const [k, v] of Object.entries(cles)) {
    if (!permises.has(k) || v === undefined || v === null) continue;
    const a = A[k];
    if (a !== undefined && a !== null && forme(a) !== forme(v)) continue;
    if (k === CLE_POOL) { data[k] = unionPool(v, a, cleNum); continue; }
    if (CLES_FICHES.includes(k)) {
      const out = { ...(a || {}) }, pris = porteurs(a);
      for (const [id, f] of Object.entries(v)) {
        if (id in out) continue;
        const n = num(f), autre = n && (k === 'vinted_sale_overrides' ? autreArticle(n) : pris.has(n));
        if (autre) { conflits.push({ cle: k, id, numero: String(f.numero) }); continue; }
        out[id] = f; if (n && !pris.has(n)) pris.set(n, id);
      }
      data[k] = out; continue;
    }
    if (k === CLE_PRIX) {
      const out = { ...(a || {}) };
      for (const [n, p] of Object.entries(v)) {
        const c = cleNum(n); if (autreArticle(c)) continue;
        for (const d of Object.keys(out)) if (d !== n && cleNum(d) === c) delete out[d];
        out[n] = p;
      }
      data[k] = out; continue;
    }
    if (k === CLE_URSSAF) { data[k] = { ...v, ...(a || {}) }; continue; }
    if (CLES_NOTES.includes(k) && estObjet(v)) { data[k] = { ...(a || {}), ...v }; continue; }
    data[k] = v;
  }
  // Un N° remis par une fiche du fichier est réservé, lui aussi.
  const portes = CLES_FICHES.flatMap((k) => Object.values(estObjet(data[k]) ? data[k] : {}).filter((f) => num(f)).map((f) => f.numero));
  if (portes.length) data[CLE_POOL] = unionPool(portes, data[CLE_POOL], cleNum);
  return { data, conflits };
}

// `lire()` ⇒ { existe, data, rev } ou undefined (pas su) ; `fusion(nuage)` ⇒ { data } ou { conflit } ; `ecrire(data, rev)` et
// `creer(data)` ⇒ { ok } | { devance } | { status, texte }. Rend { etat: 'ok', data, conflits } | 'passu' | 'conflit' | 'refus'.
// `local()` : ce que CET appareil porte — une fiche numérotée que le nuage a perdue reste « en place » et gagne sur le fichier.
export async function ecrireFichier({ cles, synchro, cleNum, lire, fusion, ecrire, creer, local = () => ({}), essais = 5 }) {
  for (let i = 0; i < essais; i++) {
    const n = await lire();
    if (!n) return { etat: 'passu' };
    const f = fusion(n.data);
    if (!f || f.conflit) return { etat: 'conflit', motif: f && f.conflit };
    const ici = local() || {};
    const fichesIci = Object.fromEntries(CLES_FICHES.filter((k) => estObjet(ici[k])).map((k) => [k, ici[k]]));
    const enPlace = poserFichier({ cles: fichesIci, actuel: copie(f.data), synchro, cleNum }).data;
    const { data, conflits } = poserFichier({ cles, actuel: enPlace, synchro, cleNum });
    const ligne = { ...data, rev: (n.rev == null ? 0 : n.rev) + 1 };
    const r = n.existe ? await ecrire(ligne, n.rev) : await creer(ligne);
    if (r && r.ok) return { etat: 'ok', data, conflits };
    if (r && r.devance) continue;
    // Un 5xx (522…) : la base n'a PAS répondu, ce n'est pas un refus.
    return r && r.status >= 400 && r.status < 500 ? { etat: 'refus', texte: r.texte || '' } : { etat: 'passu' };
  }
  return { etat: 'passu' };
}

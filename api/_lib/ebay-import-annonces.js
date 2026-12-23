// ═══════════════════════════════════════════════════════════════════════════
// IMPORTER TOUTES SES ANNONCES eBAY, MÊME AU-DELÀ DE 1 000 (23 déc., lot ebay-bases)
// ═══════════════════════════════════════════════════════════════════════════
// Julien : « eBay n'était pas utilisable ; fais tout ». La synchronisation (`handleSync`, api/ebay.js
// `listeVendeur`) lit au plus 5 pages de 200 annonces en un appel : un vendeur à 1 200 annonces voyait
// 1 000 annonces et la liste disait `complet:false` pour toujours. Ici, la lecture COMPLÈTE, page par page,
// REPRISE d'un appel à l'autre (une fonction serverless est bornée en temps) :
//   · un appel = au plus `IMPORT_PAGES_PAR_APPEL` pages de `GetMyeBaySelling` (ActiveList, 200 par page) ;
//     l'app rappelle tant que ce n'est pas fini (src/ebay/demarrage.js) ;
//   · la reprise vit dans la ligne `import_ebay_annonces{suffixe}` (page suivante + annonces déjà lues,
//     dédoublonnées par `itemId` — jamais par titre, §5) ;
//   · `ebay_listings{suffixe}` n'est réécrite qu'UNE fois, quand TOUTES les pages sont lues : une lecture
//     à moitié faite n'écrase jamais une liste (§4.2) ; le détail déjà lu d'une annonce (`detail`, photo)
//     est gardé (fusion par `itemId`) ;
//   · « complète » se PROUVE : le nombre d'annonces distinctes lues égale le total qu'eBay annonce
//     (`TotalNumberOfEntries`) et toutes les pages annoncées ont été lues. Une annonce vendue PENDANT
//     l'import décale les pages : le total d'eBay change entre deux pages ⇒ `complet:false`, dit (« relis »), jamais
//     présenté entier ;
//   · `capturedAt` = l'heure où la PREMIÈRE page est partie (la plus ancienne : la règle « en ligne » juge
//     sur la date la plus prudente) ;
//   · lecture de la ligne ratée ⇒ AUCUN appel à eBay, rien d'écrit ; page refusée par eBay ou d'une forme
//     inconnue ⇒ rien n'avance (reprise au même endroit) ; base qui refuse ⇒ rien n'avance.
// Lecture seule chez eBay. Aucune règle de N° ici : les N° des annonces importées sont donnés par l'app
// (src/articles/numerosSites.js `annoncesSitesANumeroter`, `numEbayLu` : le SKU `VRM-{n}` est une identité).
// `fusionListePartielle` sert la synchronisation : sa liste tronquée à 1 000 ne remplace plus une liste
// complète plus riche (elle met à jour les annonces qu'elle a lues, garde les autres et leur date).
// Module PUR (dépendances injectées) : scripts/audit-ebay-import-annonces.cjs l'exécute avec 1 200 annonces.
// ═══════════════════════════════════════════════════════════════════════════

export const IMPORT_PAR_PAGE = 200;
export const IMPORT_PAGES_PAR_APPEL = 6;
export const IMPORT_PAGES_MAX = 100;   // 20 000 annonces : au-delà, la liste est dite incomplète
const echec = (error, status = 502, reason) => ({ status, body: { ok: false, error, ...(reason ? { reason } : {}) } });

export function etatImportNeuf(now) {
  return { v: 1, type: 'import-annonces', plateforme: 'ebay', debut: now, page: 1, pages: null, total: null, lues: 0, items: [], fini: false, complet: null, bouge: false, cause: null, at: now, fin: null };
}

// Une page rendue par `lirePage` est LISIBLE si elle porte un tableau d'annonces qui ont toutes un identifiant.
export function pageLisible(p) {
  return !!(p && p.ok === true && Array.isArray(p.items) && p.items.every((x) => x && /^\d{1,24}$/.test(String(x.itemId || '')))
    && Number.isInteger(p.pages) && p.pages >= 0 && (p.total === null || (Number.isInteger(p.total) && p.total >= 0)));
}

// Ajoute les annonces d'une page (dédoublonnées par identifiant). Rend la liste neuve.
export function ajouterPage(items, page) {
  const vus = new Set(items.map((x) => String(x.itemId)));
  const out = items.slice();
  for (const x of page) { const id = String(x.itemId); if (!vus.has(id)) { vus.add(id); out.push(x); } }
  return out;
}

// La liste rangée à la fin : le détail déjà lu (GetItem de la synchro) gardé par identifiant.
export function listeFinale(precedente, items, { complet, capturedAt }) {
  const avant = new Map((precedente && Array.isArray(precedente.items) ? precedente.items : []).filter((x) => x && x.itemId).map((x) => [String(x.itemId), x]));
  const out = items.map((x) => {
    const a = avant.get(String(x.itemId));
    if (!a) return x;
    return { ...x, ...(a.detail && !x.detail ? { detail: a.detail } : {}), ...(!x.photo && a.photo ? { photo: a.photo } : {}) };
  });
  return { ...(precedente && typeof precedente === 'object' ? precedente : {}), items: out, complet: !!complet, capturedAt, import: { at: capturedAt, n: out.length } };
}

// La synchro (≤ 1 000 annonces, `complet:false`) face à une liste complète plus riche : elle n'écrase pas.
// Rend la ligne à écrire. `lst` = annonces lues par la synchro, `at` = heure de sa lecture.
export function fusionListePartielle(precedente, lst, meta) {
  const m = meta || {};
  const neuve = { items: lst, ack: m.ack, status: m.status, complet: !!m.complet, capturedAt: m.at };
  if (m.complet || !precedente || precedente.complet !== true || !Array.isArray(precedente.items) || precedente.items.length <= lst.length) return neuve;
  const fraiches = new Map(lst.filter((x) => x && x.itemId).map((x) => [String(x.itemId), x]));
  const items = precedente.items.map((x) => (x && fraiches.has(String(x.itemId)) ? { ...fraiches.get(String(x.itemId)), ...(x.detail && !fraiches.get(String(x.itemId)).detail ? { detail: x.detail } : {}) } : x));
  const deja = new Set(items.map((x) => String(x && x.itemId)));
  for (const [id, x] of fraiches) if (!deja.has(id)) items.push(x);
  // La date et la complétude restent celles de l'import complet (plus de 24 h ⇒ « à confirmer », règle en ligne).
  return { ...precedente, items, ack: m.ack, status: m.status, partielAt: m.at };
}

export function resumeImport(st) {
  return { v: st.v, debut: st.debut, page: st.page, pages: st.pages, total: st.total, lues: st.lues, fini: st.fini, complet: st.complet, bouge: !!st.bouge, cause: st.cause, at: st.at, fin: st.fin,
    etat: st.fini ? 'fini' : st.cause ? 'pause' : st.lues > 0 ? 'encours' : 'attente' };
}

// `lire(id, owner)` : undefined pas su · null absente · data. `modifier(id, owner, f)` : true · false · null.
// `jeton(ctx)` : { ok, token } · `lirePage(token, page)` : { ok, items, pages, total } | { ok:false, cause }.
export function creerImportAnnoncesEbay({ lire, modifier, jeton, lirePage, maintenant = () => Date.now(), pagesParAppel = IMPORT_PAGES_PAR_APPEL }) {
  return async (ctx, b = {}) => {
    const suffixe = (ctx && ctx.compte && ctx.compte.suffixe) || '';
    const ligneEtat = 'import_ebay_annonces' + suffixe, ligneListe = 'ebay_listings' + suffixe;
    const lu = await lire(ligneEtat, ctx.owner);
    if (lu === undefined) return echec('L’import de tes annonces n’a pas pu être relu. Rien n’a été lu chez eBay.', 502, 'pas-su');
    const now = maintenant();
    const repartir = (b && b.depuisDebut === true) || !lu || lu.v !== 1 || !Array.isArray(lu.items);
    let st = repartir ? etatImportNeuf(now) : { ...lu, items: lu.items.slice() };
    if (st.fini && !(b && b.depuisDebut === true)) return { status: 200, body: { ok: true, deja: true, etat: resumeImport(st) } };
    const a = await jeton(ctx);
    if (!a || !a.ok || !a.token) return echec((a && a.error) || 'Compte eBay indisponible.', (a && a.status) || 502, a && a.reason);
    st.cause = null;
    let lusIci = 0;
    while (lusIci < pagesParAppel && !st.fini) {
      const p = await lirePage(a.token, st.page);
      lusIci++;
      if (!p || p.ok !== true) { st.cause = p && p.cause === 'ebay-freine' ? 'ebay-freine' : 'ebay'; break; }
      if (!pageLisible(p)) { st.cause = 'forme'; break; }
      st.items = ajouterPage(st.items, p.items);
      st.lues = st.items.length;
      st.pages = p.pages;
      // Le total d'eBay doit rester le MÊME d'une page à l'autre : une annonce vendue ou ajoutée pendant l'import décale les
      // pages (une annonce peut glisser sur une page déjà lue) ⇒ la liste ne sera pas dite complète, même si le compte tombe juste.
      if (p.total !== null) { if (Number.isInteger(st.total) && st.total !== p.total) st.bouge = true; st.total = p.total; }
      if (st.page >= p.pages || p.pages === 0 || st.page >= IMPORT_PAGES_MAX) {
        st.fini = true; st.fin = now;
        st.complet = st.page >= p.pages && !st.bouge && Number.isInteger(st.total) && st.items.length === st.total;
        break;
      }
      st.page += 1;
    }
    st.at = now;
    if (st.fini) {
      // La liste n'est rangée qu'ICI, entière ; refusée ⇒ l'import reste « à finir » (rien n'est perdu, relu au prochain appel).
      const capturedAt = st.debut;
      const ok = await modifier(ligneListe, ctx.owner, (cur) => listeFinale(cur, st.items, { complet: st.complet, capturedAt }));
      if (ok !== true) { st.fini = false; st.fin = null; st.cause = 'base'; st.page = Math.max(1, st.page); }
    }
    const ecrit = await modifier(ligneEtat, ctx.owner, (cur) => {
      // « Tout relire » touché ailleurs PENDANT cette étape : sa reprise gagne.
      if (cur && cur.debut && Number(cur.debut) !== Number(st.debut) && !(b && b.depuisDebut === true)) return undefined;
      // Fini : les annonces vivent dans `ebay_listings` ; la ligne d'état n'en garde pas de copie.
      return { ...st, items: st.fini ? [] : st.items, capturedAt: new Date(now).toISOString() };
    });
    if (ecrit !== true) return echec('La progression n’a pas pu être notée.', 502, 'base');
    return { status: 200, body: { ok: true, pages: lusIci, etat: resumeImport(st) } };
  };
}

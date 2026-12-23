// « Relier mes annonces » — les LECTURES dont le calcul a besoin (19 nov.), déplacées TELLES QUELLES d'App.jsx pour
// tenir le budget du démarrage : chargées avec le parcours (src/liaisonActions.js), jamais au démarrage. Elles ne
// lisent que ce que l'app leur passe (`d`). Seule écriture : `donnerNumero` ajoute le N° donné au pool (append-only), comme avant.
import { statutVinted } from './relierEnVente.js';   // (15 déc.) le statut d'une annonce Vinted, par identifiant

export function creerDonneesLiaison(d) {
  const { load, lireAnnoncesVintedEnLigne, chezMoiProposables, chezMoiEntrees, placesAnnonces, ouDansMeubles, lireBaseRelue, SUPABASE_URL, lirePreuvesVenteVinted, vendusVoulus } = d;
  // Pour `donnerNumero` (la règle des numéros, §5) : tout vient d'App.jsx, rien n'est recopié ici.
  const { numeroEcritActif, numerotationPermise, isCloudReady, lireEnVol, CLES_ECRITURE_NUMEROS, saveTimers, cleNum, numerosReserves, ajouterNumerosHorsEcran, prochainLibre, prefixeNumeros, entreePool, save, triPool, emettreClesRelues } = d;
  // Ses paires Vinted PRÉSENTES qui portent un N° : en ligne (la lecture de `lireAnnoncesVintedEnLigne`, celle de
  // l'écran eBay et de la coque, §11) ou « toujours chez moi ». `paires: null` = pas su (aucun compte lisible).
  // (15 déc., relier-en-vente) Chaque paire porte son STATUT (src/relierEnVente.js `statutVinted`, par identifiant) :
  //   · `paires` (les règles de toujours : même photo, contradictions) = EN LIGNE (lecture complète < 24 h, 'enVente') et
  //     « toujours chez moi » ('pasEnLigne') ;
  //   · `horsVente` (la liste des candidates seulement, sous leur titre) = lues il y a plus de 24 h ('aConfirmer', les
  //     `_vrmAConfirmer` de la règle) et VENDUES ('vendu' : `lirePreuvesVenteVinted`, <preuve-vente-regle>). Preuves pas
  //     lues ⇒ aucune « vendue » (`vendusLus: false`, dit), jamais une déduction.
  // Une vente prouvée GAGNE sur une lecture en ligne (l'état le plus frais) : elle n'est plus proposée « en vente ».
  async function pairesVintedLiaison() {
    let comptes = []; try { comptes = load('vinted_accounts', []) || []; } catch (_) { comptes = []; }
    if (!Array.isArray(comptes)) return { paires: null, horsVente: [], toutesLues: false, sansNumero: 0, vendusLus: false };
    // Aucun compte Vinted relié : c'est SU (pas « pas su ») — ses annonces des autres sites se relient entre elles.
    if (!comptes.length) return { paires: [], horsVente: [], toutesLues: true, sansNumero: 0, vendusLus: true };
    // Les preuves de vente : seulement pour le parcours OUVERT (`vendusVoulus`) — le calcul de fond n'en lit rien (`vendusLus: null`).
    const voulus = typeof vendusVoulus !== 'function' || vendusVoulus();
    const [lu, pv] = await Promise.all([lireAnnoncesVintedEnLigne(comptes),
      voulus && typeof lirePreuvesVenteVinted === 'function' ? Promise.resolve().then(() => lirePreuvesVenteVinted()).catch(() => null) : Promise.resolve(null)]);
    if (!lu.enLigne) return { paires: null, horsVente: [], toutesLues: false, sansNumero: 0, vendusLus: false };
    const vendus = pv && pv.vendus && typeof pv.vendus.has === 'function' ? pv.vendus : null;
    const aConfirmer = lu.aConfirmer && typeof lu.aConfirmer.has === 'function' ? lu.aConfirmer : new Set();
    const infoAC = (lu.infoAConfirmer && typeof lu.infoAConfirmer === 'object') ? lu.infoAConfirmer : {};
    const fiches = load('vinted_annonce_numeros', {}) || {};
    let chezMoi = new Set(); try { chezMoi = chezMoiProposables(fiches, chezMoiEntrees(fiches, lu.enLigne)); } catch (_) { chezMoi = new Set(); }
    const login = (uid) => { const a = comptes.find((x) => String(x && x.vinted_user_id) === String(uid)); return (a && a.login) || ''; };
    const pl = placesAnnonces();
    const ensembles = { enLigne: lu.enLigne, aConfirmer, chezMoi, vendus };
    const out = [], horsVente = [], vus = new Set(); let sansNumero = 0;
    const ligne = (id, statut) => {
      const f = fiches[id] || {}, ac = infoAC[id] || {};
      const numero = f.numero != null ? String(f.numero).trim() : '';
      if (!numero) return null;
      const uid = lu.compte[id] || ac.compte || String(f.accountId || '');
      const ou = ouDansMeubles(numero, pl.meubles, pl.slots);
      const pf = Number(f.price);
      const prixLu = lu.prix[id] != null ? lu.prix[id] : ac.prix != null ? ac.prix : null;
      return { id, numero, titre: f.title || lu.titre[id] || ac.titre || '', photo: (typeof f.photo === 'string' ? f.photo : (f.photo && f.photo.url)) || lu.couv[id] || ac.photo || null,
        taille: lu.taille[id] || ac.taille || f.size || '', prix: prixLu != null ? prixLu : (pf > 0 ? pf : null), marque: lu.marque[id] || ac.marque || '', compte: uid, compteNom: login(uid),
        place: ou ? [ou.meuble && ou.meuble.name, ou.libelle].filter(Boolean).join(' · ') : '', enLigne: lu.enLigne.has(id), statut,
        // (23 déc.) Un ACHAT relié par identité à cette annonce (`buyFromId`) : son N° est celui proposé quand deux N° sont en jeu.
        achatRelie: f.buyFromId != null && String(f.buyFromId) !== '', ...(statut === 'vendu' ? { venduSur: 'Vinted' } : {}) };
    };
    for (const id0 of [...lu.enLigne, ...chezMoi]) {
      const id = String(id0); if (vus.has(id)) continue; vus.add(id);
      const statut = statutVinted(id, ensembles) || 'aConfirmer';
      const p = ligne(id, statut);
      if (!p) { sansNumero++; continue; }
      (statut === 'vendu' || statut === 'aConfirmer' ? horsVente : out).push(p);
    }
    for (const id0 of [...aConfirmer, ...(vendus ? [...vendus].filter((x) => fiches[String(x)]) : [])]) {
      const id = String(id0); if (vus.has(id)) continue; vus.add(id);
      const statut = statutVinted(id, ensembles);
      if (statut !== 'aConfirmer' && statut !== 'vendu') continue;
      const p = ligne(id, statut);
      if (p) horsVente.push(p);
    }
    return { paires: out, horsVente, toutesLues: lu.toutesLues === true, sansNumero, vendusLus: voulus ? !!vendus : null };
  }
  // Les paires que VRM a PUBLIÉES sur un site (marque de publication), dont l'annonce créée n'a pas été gardée par
  // son identifiant : un fait (jamais une ressemblance), montré « à vérifier » quand aucune annonce lue ne porte
  // leur N° (la règle `construireLiaison` filtre celles qui en ont une). Lecture ratée ⇒ null (aucune piste).
  async function pistesLiaison() {
    try {
      const r = await lireBaseRelue(`${SUPABASE_URL}/rest/v1/app_data?id=in.(vinted_lbc_posted,vc_listings)&select=id,ids:data->ids,liens:data->liens`);
      if (!Array.isArray(r)) return null;
      const fiches = load('vinted_annonce_numeros', {}) || {};
      const out = { Leboncoin: [], Vestiaire: [], eBay: [] };
      for (const l of r) {
        if (l && l.id === 'vinted_lbc_posted') for (const id of (Array.isArray(l.ids) ? l.ids : [])) { const f = fiches[String(id)]; if (f && f.numero != null && String(f.numero).trim()) out.Leboncoin.push(String(f.numero)); }
        if (l && l.id === 'vc_listings' && l.liens && typeof l.liens === 'object') for (const n of Object.values(l.liens)) if (n != null && String(n).trim()) out.Vestiaire.push(String(n));
      }
      return out;
    } catch (_) { return null; }
  }
  // « Elle n'est pas sur Vinted » (Leboncoin) : SON N°, par LA règle des numéros — `prochainLibre` sur TOUS les
  // numéros déjà servis (la même récolte que `numeroterVestiaire`), après le plus haut, jamais un trou, jamais un
  // N° d'archive ; le pool d'abord (append-only : un N° donné reste servi, même si le geste est annulé).
  // Il numérote lui-même ⇒ aucun N° neuf (`sans-numero`). Une lecture qui manque ⇒ `pas-su`, rien n'est donné.
  async function donnerNumeroLiaison() {
    if (numeroEcritActif()) return { refus: 'sans-numero' };
    if (!numerotationPermise() || !isCloudReady()) return { refus: 'pas-su' };
    const [jl, jv, jr] = await Promise.all([
      lireBaseRelue(`${SUPABASE_URL}/rest/v1/app_data?id=eq.vc_listings&select=items:data->items,liens:data->liens`),
      lireBaseRelue(`${SUPABASE_URL}/rest/v1/app_data?id=eq.vc_ventes&select=ventes:data->ventes`),
      lireEnVol('panel_num_reserves', () => lireBaseRelue(`${SUPABASE_URL}/rest/v1/app_data?id=eq.panel_num_reserves&select=data`)),
    ]);
    if (!Array.isArray(jl) || !Array.isArray(jv) || !Array.isArray(jr) || !numerotationPermise() || !isCloudReady()) return { refus: 'pas-su' };
    if (CLES_ECRITURE_NUMEROS.some((k) => saveTimers[k])) return { refus: 'pas-su' };
    const pris = new Set(), prisK = new Set();
    const add = (v) => { const c = cleNum(v); if (!c) return; prisK.add(c); if (/^\d+$/.test(c)) pris.add(Number(c)); };
    const L0 = jl[0] || {}, V0 = jv[0] || {};
    Object.values(load('vinted_annonce_numeros', {}) || {}).forEach((e) => add(e && e.numero));
    Object.values(load('vinted_sale_overrides', {}) || {}).forEach((e) => add(e && e.numero));
    Object.values(load('vrm_lbc_liens', {}) || {}).forEach(add);
    Object.values((L0.liens && typeof L0.liens === 'object') ? L0.liens : {}).forEach(add);
    numerosReserves(jr[0] ? jr[0].data : null).cles.forEach(add);
    for (const it of Object.values((L0.items && typeof L0.items === 'object') ? L0.items : {})) if (it && it.ref) add(it.ref);
    for (const v of Object.values((V0.ventes && typeof V0.ventes === 'object') ? V0.ventes : {})) if (v && v.ref) add(v.ref);
    ajouterNumerosHorsEcran(pris, prisK);
    const servis = new Set(prisK);
    const numero = prochainLibre(pris, prisK, prefixeNumeros());
    const ep = entreePool(numero);
    if (ep == null || servis.has(cleNum(numero))) return { refus: 'pas-su' };
    const pool = (load('vinted_used_numeros', []) || []).slice();
    if (!pool.map(cleNum).includes(cleNum(ep))) { pool.push(ep); save('vinted_used_numeros', pool.sort(triPool)); emettreClesRelues(['vinted_used_numeros']); }
    return { numero, servis };
  }
  return { pairesVinted: pairesVintedLiaison, pistes: pistesLiaison, donnerNumero: donnerNumeroLiaison };
}

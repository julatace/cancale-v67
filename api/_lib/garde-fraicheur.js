// api/_lib/garde-fraicheur.js
// ────────────────────────────────────────────────────────────────────────────
// (1er déc.) LE CHIEN DE GARDE DE LA FRAÎCHEUR — « je veux que toutes les données
// soient beaucoup plus fiables » (Julien).
//
// Le 23 nov., Vinted a fait répondre 404 à `/api/v2/my_orders` sur tous les
// comptes. Pendant 9 jours VRM n'a plus lu ni ventes ni achats, alors que les
// annonces et les messages arrivaient : la fraîcheur d'un compte était « la plus
// récente de ses lignes » (api/_lib/comptes-a-relire.js), donc le compte avait
// l'air à jour. Personne n'a été prévenu.
//
// Ce module juge chaque FLUX (ventes, achats, annonces, messages, avis ; Vestiaire ;
// eBay ; e-mails reçus ; suivi des colis) À PART, compte par compte, et ne crie
// qu'à une CASSURE, jamais à un simple âge :
//   · un flux en retard ALORS QUE ses frères du même compte sont frais (la
//     signature du 23 nov.), ou alors que l'extension a VU ce compte ouvert
//     depuis moins de 12 h (`vus` de sa ligne d'appareil) ;
//   · un flux que l'extension dit illisible (404/410, forme inconnue, commandes
//     sans identité : ses compteurs `diag` du jour et de la veille, ou une ligne
//     `harvest_{uid}_forme_inconnue`) et qui n'a rien rangé depuis 24 h ;
//   · un flux que le SERVEUR lit lui-même (eBay, e-mails, suivi) qui s'est arrêté.
// Tout s'arrête parce que l'extension n'est plus ouverte ⇒ UN incident plus doux,
// « l'extension n'est pas ouverte depuis X », jamais « Vinted a changé ».
//
// LES DÉLAIS ATTENDUS (mesurés le 1er déc. sur la vraie base, en lecture seule,
// comptes seulement — docs/passation/2026-12-01-garde-fraicheur.md) :
//   · Vinted, ce que l'extension relit à chaque visite d'un compte : ventes
//     (`orders_sold`), achats (`orders_purchased`), annonces (`listings`), messages
//     (`inbox`) — attendus au plus 48 h derrière leurs frères (une fenêtre
//     inchangée n'est pas réécrite pendant 1 h, FENETRE_CMD_VALIDITE_MS) ;
//     avis (`feedbacks`) : 7 jours (lus moins souvent) ;
//   · les « frères » (le pouls du compte) : annonces, messages, profil,
//     notifications, porte-monnaie, ventes, achats — frais = moins de 24 h ;
//   · PAS surveillés, exprès : offres et détail des transactions (`wreq_*`,
//     captés au passage d'une page : leur absence est normale), Leboncoin (ses
//     lectures sont par compte : la garde de capture les juge déjà,
//     api/_lib/garde-capture.js) ;
//   · Vestiaire : ventes, annonces, messages (lus ensemble, `vc_*`), 48 h ;
//   · eBay : relu par le serveur matin et soir ⇒ commandes de plus de 48 h ;
//   · e-mails reçus (`email_reception_*`) : rien depuis 72 h alors que 10 au
//     moins sont arrivés dans les 21 jours (un vendeur qui ne vend rien ne reçoit
//     rien : sans ce volume, aucune alerte) ;
//   · suivi chez le transporteur (`transp_*` au point relais ou en route, pas
//     fini) : pas relu depuis plus de 24 h (le passage de 15 min l'aurait fait).
//
// UNE ALERTE PAR INCIDENT : la ligne `vrm_fraicheur` (écrite par le serveur seul)
// garde les incidents EN COURS (clé `casse:{site}:{flux}` ou `extension`) ; un
// incident déjà dit ne resonne pas ; il disparaît dès que le flux est frais (la
// ligne de « Tout va bien ? » et la date « données du … » des écrans aussi) ;
// revenu plus tard, c'est un nouvel incident. La ligne est écrite AVANT la
// notification : écriture ratée ⇒ rien envoyé (on ne resonnerait pas sans fin).
// Toute lecture ratée ⇒ rien écrit, rien envoyé (« pas su » ≠ « tout va bien »).
// ────────────────────────────────────────────────────────────────────────────
import { ligneDeSaSession, dateCapture, SELECT_CAPTURES } from './comptes-a-relire.js';
import { compteEcarte } from './ventes-regle.js';
import { RYTHME_MS } from './transporteurs.js';

export const LIGNE_FRAICHEUR = 'vrm_fraicheur';
export const H = 3600e3, J = 24 * H;
export const POULS_FRAIS_MS = 24 * H;          // un frère lu depuis moins de 24 h : le compte est visité
export const VU_ACTIF_MS = 12 * H;             // l'extension a VU ce compte depuis moins de 12 h
export const EXT_SILENCE_MS = 48 * H;          // l'extension muette depuis 48 h : l'incident doux
export const INDICE_MIN = 3;                   // 3 refus 404/410 ou formes inconnues dans la journée
export const INDICE_RETARD_MS = 24 * H;        // …et rien rangé depuis 24 h
export const EMAILS_SILENCE_MS = 72 * H, EMAILS_FENETRE_MS = 21 * J, EMAILS_VOLUME = 10;
export const SUIVI_RETARD_MS = 24 * H;
// (1er déc., audit des données) « En ligne » du widget : la règle vit dans api/_lib/enligne-widget.js (la route
// du widget l'importe sans tirer ce module).
export { enLigneWidget, ENLIGNE_WIDGET_MS, ENLIGNE_INCIDENT_MS } from './enligne-widget.js';
import { ENLIGNE_INCIDENT_MS } from './enligne-widget.js';
// Le nombre de comptes dans « annonces pas lues (2 comptes) » (le texte de l'app), sinon null.
const comptesDeRaison = (r) => { const m = /\((\d+) comptes?\)/.exec(String(r || '')); return m ? Number(m[1]) : null; };

// Les flux Vinted d'un compte : la famille `harvest_{uid}_{fam}` et le retard admis.
export const FLUX_VINTED = Object.freeze([
  { flux: 'ventes', fam: 'orders_sold', max: 48 * H },
  { flux: 'achats', fam: 'orders_purchased', max: 48 * H },
  { flux: 'annonces', fam: 'listings', max: 48 * H },
  { flux: 'messages', fam: 'inbox', max: 48 * H },
  { flux: 'avis', fam: 'feedbacks', max: 7 * J },
]);
// Le pouls d'un compte : ce que l'extension relit à chaque visite.
export const POULS_VINTED = Object.freeze(['listings', 'inbox', 'profile', 'notifications', 'billing', 'orders_sold', 'orders_purchased']);
export const FAMILLES_LUES = Object.freeze([...new Set([...POULS_VINTED, ...FLUX_VINTED.map((f) => f.fam)])]);
export const FLUX_VESTIAIRE = Object.freeze([
  { flux: 'ventes', ligne: 'vc_ventes', max: 48 * H },
  { flux: 'annonces', ligne: 'vc_listings', max: 48 * H },
  { flux: 'messages', ligne: 'vc_messages', max: 48 * H },
]);
// Une famille nommée dans un compteur de l'extension ⇒ son flux.
const FAM_DE_DIAG = [['orders_sold', 'ventes'], ['orders_purchased', 'achats'], ['listings', 'annonces'], ['inbox', 'messages'], ['conversation', 'messages'], ['feedbacks', 'avis']];
// Les compteurs qui disent « la page ne se lit plus » (jamais un refus de VRM lui-même).
export const RE_DIAG_CASSE = /(?:^|_)(?:404|410)$|^forme_(?:inconnue|bloquee)_|^ignore_commandes_sans_identite_/;
// (2 déc., extension 5.485+) Le 404 de `my_orders` est compté `lecture_commandes_absentes_{sold|purchased}` et la
// liste est mise en pause 24 h : au plus 1 par jour et par navigateur. Une seule occurrence est CERTAINE (la page
// des ventes ou des achats n'existe plus) : elle vaut INDICE_MIN à elle seule.
export const RE_COMMANDES_ABSENTES = /^lecture_commandes_absentes_(sold|purchased)$/;

// ── LES REQUÊTES (projections seules, jamais `select=data`, §4.4) ────────────
export const REQ = Object.freeze({
  comptes: 'vinted_accounts?select=vinted_user_id,login',
  // Une requête par famille utile (jamais toutes les moissons : les `wreq_*` d'un gros vendeur pèsent des centaines de Ko).
  captures: (fam) => `app_data?id=like.harvest_%25_${fam}&meta->>supprime=is.null&select=${SELECT_CAPTURES}`,
  formes: 'app_data?id=like.harvest_%25_forme_inconnue&select=id,f:data->formes',
  appareils: 'app_data?id=like.ext_appareil_%25&select=id,at:data->>atMs,vus:data->vus,diag:data->diag',
  vc: 'app_data?id=in.(vc_ventes,vc_listings,vc_messages)&select=id,cap:meta->>capturedAt,updated_at',
  ebay: 'app_data?id=like.ebay_orders%25&select=id,cap:data->>capturedAt',
  widget: ['widget_stats', ['onlineAt', 'onlineRaison']],
  transp: 'app_data?id=like.transp_%25&select=id,etat:meta->>etat,lu:meta->>lu,essai:meta->>essai,fini:meta->>fini',
  emails: (depuisIso) => `app_data?id=like.email_reception_%25&updated_at=gte.${encodeURIComponent(depuisIso)}&select=updated_at`,
});

const ms = (v) => { if (v == null || v === '') return null; const n = /^\d+$/.test(String(v)) ? Number(v) : Date.parse(String(v)); return Number.isFinite(n) && n > 0 ? n : null; };
const objet = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : {});
const ensemble = (v) => new Set(Array.isArray(v) ? v.map(String) : []);

// « 23 nov. » (heure de Paris).
export const dateCourte = (t) => new Date(t).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', timeZone: 'Europe/Paris' });
export function dureeCourte(d) {
  const h = Math.floor(d / H);
  if (h < 48) return `${Math.max(1, h)} h`;
  return `${Math.floor(d / J)} jours`;
}

// ── LES APPAREILS : dernier signe, comptes vus, compteurs de cassure ────────
export function lireAppareilsFraicheur(rows) {
  if (!Array.isArray(rows)) return null;
  const out = [];
  for (const r of rows) {
    if (!/^ext_appareil_[a-f0-9]{16}$/.test(String((r && r.id) || ''))) continue;
    const at = ms(r.at); if (!at) continue;
    const vus = {};
    for (const [id, t] of Object.entries(objet(objet(r.vus).vinted))) { const x = ms(t); if (x && /^\d{1,20}$/.test(id)) vus[id] = x; }
    const diag = {};
    for (const jour of ['auj', 'hier']) for (const [k, n] of Object.entries(objet(objet(objet(r.diag)[jour]).n))) {
      if ((RE_DIAG_CASSE.test(k) || RE_COMMANDES_ABSENTES.test(k)) && Number(n) > 0) diag[k] = Math.max(diag[k] || 0, Number(n));
    }
    out.push({ at, vus, diag });
  }
  return out;
}
// Les flux que l'extension dit illisibles : { ventes: n, … } (le plus haut compteur).
export function indicesCasse(appareils, formes) {
  const out = {};
  const noter = (cle, n) => { for (const [fam, flux] of FAM_DE_DIAG) if (cle.includes(fam)) out[flux] = Math.max(out[flux] || 0, n); };
  for (const a of appareils || []) for (const [k, n] of Object.entries(a.diag)) {
    const abs = RE_COMMANDES_ABSENTES.exec(k);
    if (abs) { const flux = abs[1] === 'sold' ? 'ventes' : 'achats'; out[flux] = Math.max(out[flux] || 0, INDICE_MIN); continue; }
    noter(k, n);
  }
  for (const f of formes || []) for (const type of Object.keys(objet(f && f.f))) noter(type, INDICE_MIN);
  return out;
}

// ── LES INCIDENTS ────────────────────────────────────────────────────────────
// Entrées LUES (tableaux / objets ; l'appelant a déjà rendu `null` si une lecture a raté).
// Rend [{ cle, type:'casse'|'extension', site, flux, cause:'site'|'compte'|'serveur'|'extension',
//         depuis (ms), comptes (n), nom (un compte seul) }].
export function incidentsFraicheur({ comptes = [], captures = [], appareils = [], formes = [], vc = [], ebay = null, transp = [], emails = null, widget = null, maintenant = Date.now() } = {}) {
  const out = [];
  // Les lignes de chaque compte Vinted : uid → { fam → ms }.
  const parUid = {};
  for (const r of captures) {
    const m = ligneDeSaSession(r && r.id); if (!m) continue;
    const fam = String(r.id).slice(('harvest_' + m[1] + '_').length);
    const t = dateCapture(r); if (!(t > 0)) continue;
    const u = (parUid[m[1]] = parUid[m[1]] || {});
    if (!u[fam] || t > u[fam]) u[fam] = t;
  }
  const dernierSigne = appareils.reduce((x, a) => Math.max(x, a.at), 0);
  const vuDe = (uid) => appareils.reduce((x, a) => Math.max(x, a.vus[uid] || 0), 0);
  const indices = indicesCasse(appareils, formes);

  // 1. L'extension n'est plus ouverte : TOUT s'arrête, et c'est la seule chose à dire pour Vinted.
  const actifs = comptes.filter((c) => !c.ecarte);
  const poulsMax = actifs.reduce((x, c) => Math.max(x, ...POULS_VINTED.map((f) => (parUid[c.id] || {})[f] || 0)), 0);
  const extensionMuette = appareils.length > 0 && maintenant - dernierSigne > EXT_SILENCE_MS && (!poulsMax || maintenant - poulsMax > EXT_SILENCE_MS);
  if (extensionMuette && actifs.length) {
    out.push({ cle: 'extension', type: 'extension', site: 'vinted', flux: [], cause: 'extension', depuis: Math.max(dernierSigne, poulsMax), comptes: actifs.length });
  }

  // 2. Vinted : un flux cassé, compte par compte, regroupé par flux. (Extension muette ⇒ aucun frère
  //    frais : rien ne peut s'y dire « cassé », l'incident doux ci-dessus parle seul.)
  {
    const casses = {};   // flux → [{ uid, nom, t, indice }]
    for (const c of actifs) {
      const l = parUid[c.id]; if (!l) continue;
      const vu = vuDe(c.id);
      for (const F of FLUX_VINTED) {
        const t = l[F.fam]; if (!t) continue;                     // jamais lu : pas su, rien dit
        const age = maintenant - t;
        const freres = POULS_VINTED.filter((f) => f !== F.fam).reduce((x, f) => Math.max(x, l[f] || 0), 0);
        const pouls = Math.max(freres, maintenant - vu <= VU_ACTIF_MS ? vu : 0);
        const poulsFrais = pouls && maintenant - pouls <= POULS_FRAIS_MS;
        const sig = poulsFrais && age > F.max && pouls - t > F.max;                       // la signature du 23 nov.
        const ind = (indices[F.flux] || 0) >= INDICE_MIN && age > INDICE_RETARD_MS && poulsFrais;   // l'extension le dit illisible
        if (sig || ind) (casses[F.flux] = casses[F.flux] || []).push({ uid: c.id, nom: c.nom, t, indice: ind });
      }
    }
    for (const F of FLUX_VINTED) {
      const l = casses[F.flux]; if (!l) continue;
      // Plusieurs comptes à la fois, ou l'extension qui dit la page illisible : c'est Vinted qui a changé.
      const site = l.length >= 2 || l.some((x) => x.indice);
      out.push({ cle: `casse:vinted:${F.flux}`, type: 'casse', site: 'vinted', flux: [F.flux], cause: site ? 'site' : 'compte',
        depuis: l.reduce((x, y) => Math.max(x, y.t), 0), comptes: l.length, ...(site ? {} : { nom: String(l[0].nom || '') || `n° ${l[0].uid}` }) });
    }
  }

  // 3. Vestiaire : ses trois lectures, les unes frères des autres (aucune ligne ⇒ rien dit).
  const vct = {};
  for (const r of vc || []) { const t = ms(r && r.cap) || ms(r && r.updated_at); if (t) vct[r.id] = t; }
  for (const F of FLUX_VESTIAIRE) {
    const t = vct[F.ligne]; if (!t) continue;
    const freres = Math.max(0, ...FLUX_VESTIAIRE.filter((x) => x !== F).map((x) => vct[x.ligne] || 0));
    if (freres && maintenant - freres <= POULS_FRAIS_MS && maintenant - t > F.max && freres - t > F.max) {
      out.push({ cle: `casse:vestiaire:${F.flux}`, type: 'casse', site: 'vestiaire', flux: [F.flux], cause: 'site', depuis: t, comptes: 1 });
    }
  }

  // 4. eBay (relu par le serveur matin et soir) : les comptes ACTIFS qui ont déjà eu une lecture.
  if (Array.isArray(ebay) && ebay.length) {
    const vieux = ebay.filter((e) => e.t && maintenant - e.t > 48 * H);
    if (vieux.length) out.push({ cle: 'casse:ebay:commandes', type: 'casse', site: 'ebay', flux: ['commandes'], cause: 'serveur', depuis: Math.max(...vieux.map((e) => e.t)), comptes: vieux.length });
  }

  // 5. Les e-mails reçus : un silence de 72 h après un volume régulier.
  if (Array.isArray(emails)) {
    const ts = emails.map((r) => ms(r && r.updated_at)).filter(Boolean);
    const dernier = Math.max(0, ...ts);
    if (ts.length >= EMAILS_VOLUME && maintenant - dernier > EMAILS_SILENCE_MS) out.push({ cle: 'casse:emails:reception', type: 'casse', site: 'emails', flux: ['emails'], cause: 'serveur', depuis: dernier, comptes: 1 });
  }

  // 5 bis. « En ligne » du widget figé : les annonces d'au moins un compte ne se lisent plus (la photo n'est
  //    réécrite que sur des annonces TOUTES lues). Aucune photo, ou jamais datée ⇒ rien (pas su).
  if (widget && widget.oa) {
    const t = Date.parse(String(widget.oa) + 'T12:00:00+01:00');
    if (Number.isFinite(t) && maintenant - t > ENLIGNE_INCIDENT_MS) out.push({ cle: 'casse:vinted:enligne', type: 'casse', site: 'vinted', flux: ['enligne'], cause: 'enligne', depuis: t, comptes: comptesDeRaison(widget.r) || 0 });
  }

  // 6. Le suivi chez le transporteur : un colis actif pas relu depuis 24 h au-delà de son rythme.
  let pire = 0;
  for (const t of transp || []) {
    if (!t || t.fini === true || t.fini === 'true' || !(t.etat === 'disponible' || t.etat === 'en_route')) continue;
    const base = ms(t.lu) || ms(t.essai); if (!base) continue;
    if (maintenant - base > RYTHME_MS[t.etat] + SUIVI_RETARD_MS && (!pire || base > pire)) pire = base;
  }
  if (pire) out.push({ cle: 'casse:suivi:colis', type: 'casse', site: 'suivi', flux: ['suivi'], cause: 'serveur', depuis: pire, comptes: 1 });

  return out;
}

// ── LA DÉCISION : qui est neuf, qui est fini ─────────────────────────────────
// `memo` : la ligne `vrm_fraicheur` (undefined = illisible ⇒ rien). Rend
// { ecrire, envoyer, neufs[], finis[], ligne } — `ligne` est la nouvelle donnée.
export function decisionFraicheur({ liste, memo, maintenant = Date.now() }) {
  if (!Array.isArray(liste)) return { ecrire: false, envoyer: false, raison: 'lecture ratée — rien changé', neufs: [], finis: [] };
  if (memo === undefined) return { ecrire: false, envoyer: false, raison: 'ligne illisible — rien changé', neufs: [], finis: [] };
  const avant = objet(memo && memo.incidents);
  const at = new Date(maintenant).toISOString();
  const incidents = {}, neufs = [];
  for (const i of liste) {
    const deja = avant[i.cle];
    if (deja) incidents[i.cle] = { ...i, ouvertLe: deja.ouvertLe || at, notifieLe: deja.notifieLe || null };
    else { incidents[i.cle] = { ...i, ouvertLe: at, notifieLe: at }; neufs.push(incidents[i.cle]); }
  }
  const finis = Object.keys(avant).filter((k) => !incidents[k]);
  const change = neufs.length > 0 || finis.length > 0 || Object.keys(avant).length !== Object.keys(incidents).length
    || liste.some((i) => avant[i.cle] && (avant[i.cle].depuis !== i.depuis || avant[i.cle].comptes !== i.comptes));
  return { ecrire: change || !memo, envoyer: neufs.length > 0, raison: neufs.length ? 'incident neuf' : finis.length ? 'incident fini' : liste.length ? 'déjà prévenu' : 'tout est frais',
    neufs, finis, ligne: { incidents, at } };
}

// ── LE TEXTE (une notification, sans jargon) ─────────────────────────────────
const NOM_FLUX = { ventes: 'Ventes', achats: 'Achats', annonces: 'Annonces', messages: 'Messages', avis: 'Avis', commandes: 'Commandes eBay', emails: 'E-mails', suivi: 'Suivi des colis' };
const PAGE_FLUX = { ventes: 'sa page des ventes', achats: 'sa page des achats', annonces: 'sa page des annonces', messages: 'sa messagerie', avis: 'sa page des avis' };
const NOM_SITE = { vinted: 'Vinted', vestiaire: 'Vestiaire' };
const et = (l) => (l.length <= 1 ? l.join('') : `${l.slice(0, -1).join(', ')} et ${l[l.length - 1]}`);
// « 23 nov. » porte déjà son point : on n'en ajoute pas un second.
const fin = (d) => (/\.$/.test(d) ? d : d + '.');
const minuscule = (s) => s.charAt(0).toLowerCase() + s.slice(1);

export function texteIncidents(neufs, maintenant = Date.now()) {
  const l = Array.isArray(neufs) ? neufs.filter(Boolean) : [];
  if (!l.length) return null;
  const ext = l.find((i) => i.type === 'extension');
  if (ext) return { title: `Extension pas ouverte depuis ${dureeCourte(maintenant - ext.depuis)}`, body: `Tes données s’arrêtent au ${fin(dateCourte(ext.depuis))} Ouvre le navigateur où elle est installée.` };
  // Les flux d'un même site et d'une même cause se disent ensemble : « Ventes et Achats en retard ».
  const groupes = [];
  for (const i of l) {
    const k = `${i.site}:${i.cause}:${i.nom || ''}`;
    let g = groupes.find((x) => x.k === k);
    if (!g) groupes.push((g = { k, site: i.site, cause: i.cause, nom: i.nom, flux: [], depuis: 0, comptes: 0 }));
    g.flux.push(...i.flux); g.depuis = Math.max(g.depuis, i.depuis); g.comptes = Math.max(g.comptes, i.comptes || 0);
  }
  const phrase = (g) => {
    const date = fin(dateCourte(g.depuis));   // « 23 nov. » finit déjà la phrase
    if (g.site === 'ebay') return `eBay ne répond plus à VRM depuis le ${date} Reconnecte eBay dans Réglages.`;
    if (g.site === 'emails') return `Plus aucun e-mail Vinted reçu depuis le ${date} Vérifie le transfert de ta boîte.`;
    if (g.cause === 'enligne') return `Compté le ${date} : ${g.comptes ? `annonces pas lues sur ${g.comptes} compte${g.comptes > 1 ? 's' : ''}` : 'annonces pas toutes lues'}. Ouvre-les sur Vinted ou masque-les.`;
    if (g.site === 'suivi') return `Pas relu chez le transporteur depuis le ${date} On corrige.`;
    // Le titre dit déjà quoi (« Ventes et Achats en retard ») : le corps dit pourquoi, depuis quand, et le geste (90 car.).
    if (g.cause === 'compte') return `VRM ne les lit plus depuis le ${date} Ouvre ${NOM_SITE[g.site] || g.site} sur ce compte.`;
    return `${NOM_SITE[g.site] || g.site} a changé ${g.flux.length > 1 ? 'ses pages' : PAGE_FLUX[g.flux[0]] || 'une page'} : VRM ne les lit plus depuis le ${date} On corrige.`;
  };
  const titre = (g) => {
    const noms = et(g.flux.map((f) => NOM_FLUX[f] || f));
    if (g.cause === 'enligne') return 'Nombre « en ligne » figé';
    return g.cause === 'compte' ? `${noms} de ${g.nom} en retard` : `${g.site === 'vestiaire' ? 'Vestiaire : ' : ''}${g.site === 'vestiaire' ? minuscule(noms) : noms} en retard`;
  };
  if (groupes.length === 1) return { title: titre(groupes[0]), body: phrase(groupes[0]) };
  return { title: `${groupes.length} données en retard dans VRM`, body: groupes.map(titre).join(' · ') + '. Ouvre Tout va bien ? pour le détail.' };
}

// ── LE PASSAGE (matin et soir, pour CE vendeur) ─────────────────────────────
// Les lectures sont INJECTÉES (le cron passe les siennes, cloisonnées par vendeur ;
// l'audit, une fausse base qui sert les vraies formes) :
//   lireToutes(path) → tableau | null ; lireLigne(id, cles) → objet projeté | null | undefined ;
//   lireDonnee(id) → la donnée d'une petite ligne | null | undefined (`panel_accounts_off`, `vrm_fraicheur`) ;
//   ecrireMemo(data) → vrai si la base a confirmé ; envoyer(notif) (famille et heures calmes : `sendPushToAll`).
export async function passageFraicheur({ lireToutes, lireLigne, lireDonnee, ecrireMemo, envoyer, normaliserRegistre, comptesActifs, maintenant = Date.now() }) {
  const depuisEmails = new Date(maintenant - EMAILS_FENETRE_MS).toISOString();
  const [comptesL, m, panneau, etats, noirs, captures, formes, appRows, vc, ebayRows, reg, transp, emails, wst] = await Promise.all([
    lireToutes(REQ.comptes), lireLigne('main', ['vinted_accounts_hidden']), lireDonnee('panel_accounts_off'),
    lireLigne('panel_comptes_etat', ['comptes']), lireLigne('vrm_blocked_accounts', ['uids']),
    Promise.all(FAMILLES_LUES.map((f) => lireToutes(REQ.captures(f)))).then((l) => (l.every(Array.isArray) ? l.flat() : null)), lireToutes(REQ.formes), lireToutes(REQ.appareils), lireToutes(REQ.vc),
    lireToutes(REQ.ebay), lireLigne('ebay_comptes', ['comptes']), lireToutes(REQ.transp), lireToutes(REQ.emails(depuisEmails)),
    lireLigne(...REQ.widget),
  ]);
  const appareils = lireAppareilsFraicheur(appRows);
  if (!Array.isArray(comptesL) || m === undefined || panneau === undefined || etats === undefined || noirs === undefined || !Array.isArray(captures)
    || !Array.isArray(formes) || !appareils || !Array.isArray(vc) || !Array.isArray(ebayRows) || reg === undefined || !Array.isArray(transp) || !Array.isArray(emails) || wst === undefined) {
    return { fait: false, raison: 'lecture ratée — rien écrit ni envoyé' };
  }
  const masques = ensemble(m && m.vinted_accounts_hidden), supprimes = ensemble(noirs && noirs.uids), et_ = objet(etats && etats.comptes);
  const pan = objet(panneau);
  const comptes = [];
  for (const c of comptesL) {
    const uid = String((c && c.vinted_user_id) || ''); if (!/^\d+$/.test(uid)) continue;
    comptes.push({ id: uid, nom: String((c && c.login) || '').trim(), ecarte: supprimes.has(uid) || compteEcarte(uid, masques, pan) || !!(et_[uid] && et_[uid].etat === 'banni') });
  }
  // eBay : les comptes ACTIFS du registre (jamais le principal sous-entendu) qui ont une ligne de commandes.
  let ebay = [];
  if (reg && typeof normaliserRegistre === 'function' && typeof comptesActifs === 'function') {
    const caps = new Map(ebayRows.map((r) => [String(r && r.id), ms(r && r.cap)]));
    for (const c of comptesActifs(normaliserRegistre(reg))) {
      if (c.implicite) continue;
      const id = 'ebay_orders' + (c.suffixe || '');
      if (caps.has(id)) ebay.push({ id, t: caps.get(id) });
    }
  }
  const liste = incidentsFraicheur({ comptes, captures, appareils, formes, vc, ebay, transp, emails, widget: wst ? { oa: wst.onlineAt, r: wst.onlineRaison } : null, maintenant });
  const memo = await lireDonnee(LIGNE_FRAICHEUR);
  const d = decisionFraicheur({ liste, memo, maintenant });
  if (!d.ecrire) return { fait: true, raison: d.raison, n: liste.length, neufs: 0, finis: 0 };
  if (!(await ecrireMemo(d.ligne))) return { fait: false, raison: 'ligne non écrite — rien envoyé', n: liste.length };
  if (!d.envoyer) return { fait: true, raison: d.raison, n: liste.length, neufs: 0, finis: d.finis.length };
  const tx = texteIncidents(d.neufs, maintenant);
  // `cle` : un incident revenu plus tard (nouvelle ouverture) n'est pas pris pour un doublon du jour.
  const envoi = await envoyer({ ...tx, tag: 'fraicheur-' + d.neufs.map((i) => i.cle).join('|').slice(0, 60), cle: 'fraicheur:' + d.neufs.map((i) => `${i.cle}@${i.ouvertLe}`).join('|') });
  return { fait: true, raison: 'envoyé', n: liste.length, neufs: d.neufs.length, finis: d.finis.length, envoi: envoi && (envoi.coupe || envoi.erreur || envoi.sent) };
}

// ═══════════════════════════════════════════════════════════════════════════
// « ÉTAT DES COMPTES » — LE TABLEAU DE BORD DE CHAQUE COMPTE (5 déc., lot sante-comptes)
// ═══════════════════════════════════════════════════════════════════════════
// Julien veut UN endroit, à regarder, qui dit pour chaque compte (Vinted, Leboncoin, Vestiaire, eBay) : branché ou non et
// où, lu quand, en pause ou sous vérification Vinted (jusqu'à quand, quelle demande refusée si on la connaît), les envois
// du jour face aux plafonds, et LE geste qui répare. Ce n'est pas un nouvel écran : c'est la santé du panneau (ext. 5.420
// `santecomptes`, qui vivait repliée dans « Détails » de « Brancher VRM ») étendue à tous les sites.
//
// RÈGLE PURE (aucune lecture, aucun React). Elle ne recalcule rien, elle RANGE ce que d'autres règles ont dit :
//   · `vm`   = pageExtension(faits)  (src/extension/peutFaire.js : ouverture, dernière lecture, vérification, jauge) ;
//   · `etat` = etatBrancher(vm, …)   (src/brancher/etatBrancher.js : branché · à ouvrir · vérification · délié · pas su,
//               et LE geste : ouvrir le site, relier eBay, reprendre, revoir) ;
//   · `faits.ext.etat` : ce que l'extension de CE navigateur a répondu (`pause`, `sante.comptes` de la 5.420) ;
//   · `ebay`  : les comptes eBay lus (src/comptesLies.js `comptesEbayLies` : `lu`) ;
//   · `diag`  : la dernière pause posée par une extension de ce compte VRM (`panel_diag_capture.rates.vinted_pause`,
//               { statut, quoi, minutes, at }) — sert quand CET appareil n'a pas d'extension qui répond (téléphone).
// Trois états partout (§5) : `undefined` on lit · `null` pas su · valeur lue. « Pas su » n'est jamais « 0 » ni « rien ».
// Vérifié par scripts/audit-tableau-comptes.cjs (et par mutation), rendu par scripts/bancs/tableau-comptes.cjs.
// ═══════════════════════════════════════════════════════════════════════════
import { LECTURE_FRAICHE_MS } from './etatBrancher.js';

export const SITES_TABLEAU = ['vinted', 'leboncoin', 'vestiaire', 'ebay'];
const VERIFS = { verification: 'captcha', captcha: 'captcha', moderation: 'moderation', deconnecte: 'deconnecte' };

const nb = (v) => (v !== null && v !== undefined && v !== '' && Number.isFinite(Number(v)) ? Number(v) : null);
const avenir = (ms, maintenant) => { const t = nb(ms); return t != null && t > maintenant ? t : null; };
const paire = (n, max) => (nb(n) == null ? null : { n: nb(n), max: nb(max) != null && nb(max) > 0 ? nb(max) : null });
// La forme d'une requête refusée telle que l'extension la range avec la pause (5.475 : méthode, hôte court, chemin sans
// identifiant) ; toute autre forme ⇒ `null` (jamais une requête inventée).
function formeReq(r) {
  if (!r || typeof r !== 'object' || typeof r.c !== 'string' || !r.c) return null;
  return { m: String(r.m || '').replace(/[^A-Z]/g, '').slice(0, 7), h: String(r.h || '').replace(/[^a-z0-9-]/gi, '').slice(0, 12), c: String(r.c).slice(0, 90) };
}

// LA PAUSE VINTED (après un 403/429) : celle de l'extension de CE navigateur fait foi quand elle a répondu ; sinon la
// dernière posée par une de ses extensions (diagnostic, même compte VRM), seulement si elle court encore.
export function pauseVinted({ faits, diag, maintenant }) {
  const et = faits && faits.ext ? faits.ext.etat : undefined;
  if (et && typeof et === 'object') {
    const jusqua = avenir(et.pause && et.pause.jusqua, maintenant);
    if (!jusqua) return null;
    const s = et.sante && Array.isArray(et.sante.comptes) ? et.sante.comptes.find((c) => c && nb(c.pauseStatut)) : null;
    const d = diag && typeof diag === 'object' ? diag : null;
    const dJusqua = d ? nb(Date.parse(d.at)) + (nb(d.minutes) || 0) * 60000 : null;
    // La famille vient du diagnostic seulement s'il parle de CETTE pause (même fin, à 2 min près).
    const memePause = dJusqua != null && Math.abs(dJusqua - jusqua) < 2 * 60000;
    return { jusqua, statut: s ? nb(s.pauseStatut) : memePause ? nb(d.statut) : null, famille: memePause ? String(d.quoi || '') || null : null, req: formeReq(et.pause.req), source: 'ici' };
  }
  if (!diag || typeof diag !== 'object') return null;
  const at = Date.parse(diag.at);
  const jusqua = Number.isFinite(at) ? avenir(at + (nb(diag.minutes) || 0) * 60000, maintenant) : null;
  if (!jusqua) return null;
  return { jusqua, statut: nb(diag.statut), famille: String(diag.quoi || '') || null, req: formeReq(diag.req), source: 'base' };
}

// La dernière lecture : { at, vieux } · { at: null, su: true } (jamais lu) · { at: null, su: false } (pas su).
function lecture(at, maintenant, su = true) {
  const t = nb(at) || (typeof at === 'string' ? nb(Date.parse(at)) : null);
  if (t && t > 0) return { at: t, su: true, vieux: maintenant - t > LECTURE_FRAICHE_MS };
  return { at: null, su: !!su, vieux: false };
}

// Le nom du navigateur de CETTE extension (ses lignes `ext_appareil_*`), sinon ''.
function nomIci(faits) {
  const id = String((faits && faits.ext && faits.ext.etat && faits.ext.etat.ici && faits.ext.etat.ici.appareil) || '');
  if (!id) return '';
  const a = (Array.isArray(faits.appareils) ? faits.appareils : []).find((x) => x && String(x.id || '').replace(/^ext_appareil_/, '') === id);
  return a ? String(a.nom || '') : '';
}

// UN compte Vinted.
function ligneVinted(c, ec, f, pause, maintenant) {
  const et = f.ext ? f.ext.etat : undefined;
  const sante = et && et.sante && Array.isArray(et.sante.comptes) ? et.sante.comptes.find((x) => x && String(x.uid) === c.id) || null : null;
  const code = c.etat && c.etat.code;
  // Branché où ?
  let connexion;
  if (c.ouverture === 'ici') connexion = { code: 'ici', ou: nomIci(f) };
  else if (c.ouverture === 'relais') connexion = { code: 'relais', ou: '' };
  else if (code === 'ailleurs') connexion = { code: 'ailleurs', ou: (c.lu && c.lu.ou) || '' };
  else if (c.ouverture === 'passu') connexion = { code: 'passu', ou: '' };
  else if (c.ouverture === 'ext' && !f.telephone && et === undefined) connexion = { code: 'lecture', ou: '' };
  else if (c.ouverture === 'ext' && !(c.lu && c.lu.at)) connexion = { code: 'passu', ou: '' };
  else connexion = { code: 'ferme', ou: '' };
  // Lu quand ?
  const at = Math.max(nb(ec && ec.lu) || 0, nb(c.lu && c.lu.at) || 0) || null;
  const lu = lecture(at, maintenant, !(ec && ec.etat === 'passu'));
  // Les freins de Vinted : vérification (jauge, reprise comprise), pause 403/429 (navigateur), prudence 24 h (jauge).
  const j = c.jauge;   // undefined on lit · null pas su · objet
  let frein;
  if (VERIFS[code]) frein = { code: VERIFS[code], jusqua: null, depuis: j && nb(j.captcha) };
  else if (pause) frein = { code: 'pause', jusqua: pause.jusqua };
  else if (j && avenir(j.prudence, maintenant)) frein = { code: 'prudence', jusqua: avenir(j.prudence, maintenant) };
  else if (sante && sante.arret && VERIFS[sante.arret.quoi]) frein = { code: VERIFS[sante.arret.quoi], jusqua: null, depuis: nb(sante.arret.depuis) };
  else if (j === undefined && !sante) frein = { code: 'lecture', jusqua: null };
  else if (j === null && !sante) frein = { code: 'passu', jusqua: null };
  else frein = { code: 'aucun', jusqua: null };
  // Les envois face aux plafonds : la jauge (tous navigateurs du compte) d'abord, sinon la santé de CE navigateur.
  // Favoris : seule l'extension de ce navigateur les compte (5.420) ; pas d'extension qui répond ⇒ pas su.
  const heure = j ? paire(j.n, j.max) : sante && nb(sante.h) != null ? paire(sante.h, sante.maxH) : j === undefined && et === undefined ? undefined : null;
  const jour = j && nb(j.nJour) != null ? paire(j.nJour, j.maxJour) : sante && nb(sante.j) != null ? paire(sante.j, sante.maxJ) : j === undefined && et === undefined ? undefined : null;
  const favoris = sante && nb(sante.favH) != null ? paire(sante.favH, sante.favMaxH) : et === undefined && !f.telephone ? undefined : null;
  // LE geste : celui de « Brancher VRM » (ouvrir le site, reprendre, revoir) ; une pause repart seule (aucun bouton).
  let geste = ec && ec.etat !== 'branche' && ec.geste ? ec.geste : null;
  if (!geste && VERIFS[frein.code]) geste = 'reprendre';
  if (!geste && lu.vieux) geste = 'ouvrir-vinted';
  return { connexion, lu, frein, envois: { heure, jour, favoris }, geste };
}

// UN compte Leboncoin ou Vestiaire : branché (session de l'onglet), lu quand ; ni pause ni plafond Vinted.
function ligneAutreSite(c, ec, maintenant) {
  const code = c.etat && c.etat.code;
  const connexion = code === 'ouvert' ? { code: 'ouvert', ou: '' } : code === 'non-identifie' ? { code: 'passu', ou: '' } : { code: 'ferme', ou: '' };
  const lu = lecture(Math.max(nb(ec && ec.lu) || 0, nb(c.lu && c.lu.at) || 0) || null, maintenant);
  let geste = ec && ec.etat !== 'branche' && ec.geste ? ec.geste : null;
  if (!geste && lu.vieux) geste = 'ouvrir-' + c.site;
  return { connexion, lu, frein: { code: 'sansObjet', jusqua: null }, envois: null, geste };
}

// UN compte eBay : relié à eBay (le serveur parle à eBay, aucune extension) ou délié ⇒ « Relier ».
function ligneEbay(ec, lie, maintenant) {
  const delie = ec.etat === 'delie';
  return { connexion: { code: delie ? 'delie' : 'lie', ou: '' }, lu: lecture(lie ? lie.lu : null, maintenant), frein: { code: 'sansObjet', jusqua: null }, envois: null,
    geste: delie ? 'relier-ebay' : null };
}

// Le ton d'une ligne : 'geste' (un toucher la répare) · 'attente' (Vinted fait attendre, ça repart seul) · 'passu' · 'ok'.
function ton(l) {
  if (l.geste) return 'geste';
  if (l.frein.code === 'pause' || l.frein.code === 'prudence') return 'attente';
  if (l.connexion.code === 'passu' || l.connexion.code === 'lecture' || l.frein.code === 'passu' || l.frein.code === 'lecture' || !l.lu.su) return 'passu';
  return 'ok';
}

// LE TABLEAU. `ebay` : la liste lue (undefined · null · [...]) ; `ecarte(site, id)` déjà appliqué par `etat`.
export function tableauComptes({ vm, etat, faits = {}, listes = {}, ebay, diag, maintenant = Date.now() }) {
  const pause = pauseVinted({ faits, diag, maintenant });
  const parCle = new Map(((etat && etat.comptes) || []).map((c) => [c.site + ':' + c.id, c]));
  const lignes = [];
  for (const s of (vm && vm.sites) || []) for (const c of s.comptes) {
    const ec = parCle.get(s.site + ':' + c.id);
    if (!ec) continue;   // retiré de ses totaux (`ecarte`) : ni montré ni compté
    const l = s.site === 'vinted' ? ligneVinted(c, ec, faits, pause, maintenant) : ligneAutreSite({ ...c, site: s.site }, ec, maintenant);
    lignes.push({ cle: s.site + ':' + c.id, site: s.site, id: c.id, nom: c.nom || '', ...l });
  }
  const lus = new Map((Array.isArray(ebay) ? ebay : []).map((c) => [String(c.ref || c.id || ''), c]));
  for (const ec of (etat && etat.comptes) || []) {
    if (ec.site !== 'ebay') continue;
    lignes.push({ cle: 'ebay:' + ec.id, site: 'ebay', id: ec.id, nom: ec.nom || '', ...ligneEbay(ec, lus.get(ec.id), maintenant) });
  }
  for (const l of lignes) l.ton = ton(l);
  // Les sites dont la liste n'a pas pu être lue : dits, jamais « aucun compte ».
  const e3 = etat && Array.isArray(etat.etapes) ? etat.etapes.find((e) => e.cle === 'comptes') : null;
  const sitesPasSu = SITES_TABLEAU.filter((s) => (listes || {})[s] === null || (e3 && e3.vars && Array.isArray(e3.vars.sites) && e3.vars.sites.includes(s)));
  const enLecture = !e3 || e3.etat === 'lecture';
  const code = !lignes.length ? (enLecture ? 'lecture' : sitesPasSu.length || (e3 && e3.etat === 'passu') ? 'passu' : 'aucun')
    : lignes.some((l) => l.ton === 'geste') ? 'geste' : lignes.some((l) => l.ton === 'attente') ? 'attente' : lignes.some((l) => l.ton === 'passu') || sitesPasSu.length ? 'passu' : 'ok';
  return { code, pause, lignes, sitesPasSu: [...new Set(sitesPasSu)], aFaire: lignes.filter((l) => l.ton === 'geste').length };
}

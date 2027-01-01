// tiers-relais.js — 5.486 (1er déc.) — monde isolé d'un autre outil Vinted : le RELAIS. 5.577 : + achats, comptes, conversations sûrs.
// Il ne lit rien lui-même : il revérifie ce que tiers-forme.js a relevé (des chemins, des noms de clés et des
// SORTES — jamais une valeur) et le passe au fond. Enregistré par le fond seulement quand l'interrupteur est
// allumé (voir tiers-forme.js). Un message ne vient que de CETTE page (`event.source === window`) et porte
// notre étiquette ; l'adresse de la page est lue par le FOND sur l'onglet, jamais dictée par la page.
(() => {
  'use strict';
  if (window.__vrmTiersRelais) return; window.__vrmTiersRelais = true;
  const ETIQ = '__vrmTiersForme1';
  const RE_LIGNE = /^[A-Za-z0-9_$#.\[\]()-]{1,200}:(?:objet|liste\[\d{1,4}\]|table\[\d{1,4}\]|null|texte|texte-vide|texte-chiffres|texte-uuid|texte-date|texte-adresse|texte-nombre|texte-code3|entier|nombre|booleen|autre)$/;
  const RE_CHEMIN = /^\/(?:(?:[a-z][a-z_-]{0,29}|v\d{1,2}|:x)(?:\/(?:[a-z][a-z_-]{0,29}|v\d{1,2}|:x)){0,11})?(?:\?[A-Za-z_][\w.-]{0,29}(?:&[A-Za-z_][\w.-]{0,29}){0,11})?$/;
  // Après users/profile… le segment est TOUJOURS « :x » (un pseudo en minuscules passerait la forme seule).
  const APRES_NOM = /^(?:users?|members?|profiles?|profile|sellers?|buyers?|accounts?|comptes?|u|by|username|pseudo|login)$/;
  const apresNomMasque = (c) => { const sg = c.split('?')[0].split('/').filter(Boolean); return sg.every((x, i) => i === 0 || !APRES_NOM.test(sg[i - 1]) || x === ':x'); };
  let n = 0;
  const vivant = () => { try { return !!(chrome && chrome.runtime && chrome.runtime.id); } catch (_) { return false; } };
  // 5.577 (`kopscapte`) — les ACHATS, COMPTES et liens de conversation SÛRS tirés par tiers-forme.js : seulement des champs
  // de la liste blanche, de la bonne sorte (jamais un e-mail ni un jeton : aucun champ pour) ; le fond revérifie TOUT
  // (`achatsTiersCertains`, `tiersCompteNet`). Un hôte d'API d'un autre domaine : son NOM seul.
  const ETIQ_A = '__vrmTiersAchats1';
  const CHAMPS = { cle: 's', tx: 's', items: 'a', compte: 's', compteId: 's', role: 's', titre: 's', tailles: 'a', photo: 's', nb: 'n', prixC: 'n', totalC: 'n', protectionC: 'n', portC: 'n', devise: 's',
    montantIncertain: 'b', depasse: 'b', source: 's', formulation: 's', statut: 's', groupe: 's', codeStatut: 's', statutCode: 'n', commandee: 's', expediee: 's', disponible: 's', livree: 's', limite: 's', transporteur: 's', suivi: 's', point: 's', adressePoint: 's', codeRetrait: 's', conv: 's',
    // 21 déc. (`kopstout`) : le point en morceaux, sa sorte, le mode de livraison, le QR, le suivi, le vendeur (pseudo + id), le reste.
    ruePoint: 's', cpPoint: 's', villePoint: 's', typePoint: 's', idPoint: 's', horairesPoint: 's', transporteurPoint: 's', livraison: 's', qrRetrait: 's', lienSuivi: 's', etapeSuivi: 's',
    prevueLe: 's', majLe: 's', annuleeLe: 's', vendeur: 's', vendeurId: 's', autres: 'o' };
  // `autres` : un objet plat { nom réduit : nombre | oui/non | texte court sans « @ » ni lien }, 40 au plus.
  const autresPropres = (v) => {
    if (!v || typeof v !== 'object' || Array.isArray(v)) return null;
    const o = {}; let n = 0;
    for (const [k, x] of Object.entries(v)) {
      if (n >= 40 || !/^[a-z0-9.]{1,60}$/.test(k)) continue;
      if (typeof x === 'boolean' || (typeof x === 'number' && Number.isFinite(x))) { o[k] = x; n++; }
      else if (typeof x === 'string' && x.length <= 80 && !/@|https?:|www\./i.test(x)) { o[k] = x; n++; }
    }
    return n ? o : null;
  };
  const propre = (r, exigeIdentite) => {
    if (!r || typeof r !== 'object') return null;
    if (exigeIdentite && !/^\d{5,20}$/.test(String(r.tx || '')) && !(Array.isArray(r.items) && r.items.some((x) => /^\d{4,20}$/.test(String(x))))) return null;
    const o = {};
    for (const [k, t] of Object.entries(CHAMPS)) {
      const v = r[k]; if (v == null) continue;
      if (t === 's' && typeof v === 'string' && v.length <= 600 && !/@/.test(v)) o[k] = v;
      else if (t === 'n' && Number.isSafeInteger(v) && v >= 0) o[k] = v;
      else if (t === 'b' && v === true) o[k] = true;
      else if (t === 'a' && Array.isArray(v)) o[k] = v.slice(0, 20).filter((x) => typeof x === 'string' && x.length <= 40);
      else if (t === 'o') { const a = autresPropres(v); if (a) o[k] = a; }
    }
    return o;
  };
  const RE_PS = /^[\p{L}\p{N}._-]{2,40}$/u;
  // 5.577 (7 déc.) : l'e-mail DU COMPTE seulement (son compte d'achat), exact, minuscules, sans espace — le seul « @ » qui passe.
  const RE_EM = /^[a-z0-9._%+-]{1,64}@[a-z0-9-]{1,63}(?:\.[a-z0-9-]{1,63})*\.[a-z]{2,24}$/;
  const email = (v) => (typeof v === 'string' && v.length <= 254 && RE_EM.test(v) ? v : '');
  const compte = (c) => (c && typeof c === 'object' && (RE_PS.test(String(c.pseudo || '')) || /^\d{1,20}$/.test(String(c.id || ''))) ? { pseudo: RE_PS.test(String(c.pseudo || '')) ? String(c.pseudo) : '', id: /^\d{1,20}$/.test(String(c.id || '')) ? String(c.id) : '', etat: typeof c.etat === 'string' && c.etat.length <= 30 && !/@/.test(c.etat) ? c.etat : '', email: email(c.email),
    ...(/^[A-Z]{2}$/.test(String(c.pays || '')) ? { pays: c.pays } : {}), ...(typeof c.actif === 'boolean' ? { actif: c.actif } : {}), ...(Number.isSafeInteger(c.nbCommandes) && c.nbCommandes >= 0 && c.nbCommandes < 1e6 ? { nbCommandes: c.nbCommandes } : {}),
    ...(typeof c.photo === 'string' && /^https:\/\/[^\s"'<>]{4,600}$/i.test(c.photo) ? { photo: c.photo } : {}) } : null);   // 5.753 : + la photo du compte (https)
  const discussion = (x) => {
    if (!x || typeof x !== 'object' || !/^\d{5,20}$/.test(String(x.id || ''))) return null;
    const o = { id: String(x.id) };
    for (const k of ['compte', 'autre']) if (RE_PS.test(String(x[k] || ''))) o[k] = String(x[k]);
    if (/^\d{1,20}$/.test(String(x.autreId || ''))) o.autreId = String(x.autreId);
    if (/^\d{5,20}$/.test(String(x.tx || ''))) o.tx = String(x.tx);
    if (typeof x.texte === 'string' && x.texte.length <= 300 && !/@/.test(x.texte)) o.texte = x.texte;
    if (typeof x.maj === 'string' && x.maj.length <= 40 && Number.isFinite(Date.parse(x.maj))) o.maj = x.maj;
    if (typeof x.nonLu === 'boolean') o.nonLu = x.nonLu;
    if (x.fantome === true) o.fantome = true;
    if (Number.isSafeInteger(x.nb) && x.nb > 0 && x.nb < 1000) o.nb = x.nb;
    if (typeof x.etape === 'string' && /^[a-z][a-z_]{1,29}$/.test(x.etape)) o.etape = x.etape;
    if (typeof x.photo === 'string' && /^https:\/\/[^\s"'<>]{4,600}$/i.test(x.photo)) o.photo = x.photo;
    if (typeof x.masquee === 'boolean') o.masquee = x.masquee;
    return o.compte || o.autre ? o : null;
  };
  // 21 déc. (`kopsretours`) : le DÉTAIL d'une conversation — n°, transaction, état, événements, messages, retour ; revérifié.
  const RE_HTTPS = /^https:\/\/[^\s"'<>]{4,600}$/i;
  const court = (v, n) => (typeof v === 'string' && v.length <= n ? v : '');
  const detail = (x) => {
    if (!x || typeof x !== 'object' || !/^\d{5,20}$/.test(String(x.conv || ''))) return null;
    const o = { conv: String(x.conv) };
    if (/^\d{5,20}$/.test(String(x.tx || ''))) o.tx = String(x.tx);
    const st = court(x.statut, 80); if (st && !/@/.test(st)) o.statut = st;
    if (RE_PS.test(String(x.compte || ''))) o.compte = String(x.compte);
    if (x.litige === true) o.litige = true;
    const date = (v) => (typeof v === 'string' && v.length <= 40 && Number.isFinite(Date.parse(v)) ? v : '');
    if (Array.isArray(x.evenements)) { const l = x.evenements.slice(-30).map((e) => { if (!e || typeof e !== 'object') return null; const r = {}; const a = date(e.at); if (a) r.at = a; const t = court(e.titre, 160); if (t && !/@/.test(t)) r.titre = t; const s2 = court(e.sous, 160); if (s2 && !/@/.test(s2)) r.sous = s2; return r.titre || r.sous ? r : null; }).filter(Boolean); if (l.length) o.evenements = l; }
    const nbm = Number(x.nbMessages); if (Number.isInteger(nbm) && nbm > 0 && nbm < 1000) o.nbMessages = nbm;   // le NOMBRE de messages, jamais leur texte
    if (x.retour && typeof x.retour === 'object') { const r = {}; if (/^\d{4}-\d{2}-\d{2}$/.test(String(x.retour.limite || ''))) r.limite = x.retour.limite; if (RE_HTTPS.test(String(x.retour.lien || ''))) r.lien = x.retour.lien; const t = court(x.retour.transporteur, 40); if (t) r.transporteur = t; const p2 = court(x.retour.point, 80); if (p2 && !/@/.test(p2)) r.point = p2; if (r.limite || r.lien) o.retour = r; }
    if (RE_HTTPS.test(String(x.page || ''))) o.page = String(x.page);
    return o.evenements || o.statut || o.retour ? o : null;
  };
  // 5.826 (1er janv.) : le plafond de messages est PAR HEURE. Il comptait pour toute la vie de la page : un onglet Kops laissé ouvert
  //   (relu toutes les 8 à 14 min) atteignait 2000 en quelques jours, puis ne transmettait plus RIEN, sans un mot.
  let na = 0, naDepuis = Date.now();
  // 5.817 (Julien : « que la capture parte quelle que soit la page ») : les adresses apprises sont gardées par le FOND (`tiersAdresses`, qui revérifie) et rendues
  // ici à l'ouverture d'une page de l'outil ; tiers-forme.js les revérifie et ne les redemande que si la page ne l'a pas fait.
  // ⚠️⚠️ 29 déc. (revue sécurité) — LE CANAL PRIVÉ (voir tiers-forme.js). On ne croit que le PREMIER port remis par
  //    tiers-forme.js (même fenêtre, même origine) ; un message posé sur `window` par un script de la page, même avec
  //    nos étiquettes, n'est plus relayé au fond. Pas de port après 1,5 s : une demande (`__vrmTiersPret1`) pour qu'un
  //    nouveau soit remis. Sans `MessageChannel` (bancs en vm seulement) : `window`, comme avant.
  const SANS_CANAL = typeof MessageChannel !== 'function';
  let canal = null, enAttenteForme = null;
  const routes = [];
  const versForme = (m) => {
    try { if (canal) canal.postMessage(m); else if (SANS_CANAL) window.postMessage(m, location.origin); else enAttenteForme = m; } catch (_) {}
  };
  const router = (d) => { for (let i = 0; i < routes.length; i++) { try { routes[i]({ source: window, data: d }); } catch (_) {} } };
  window.addEventListener('message', (ev) => {
    try {
      if (ev.source !== window) return;
      const d = ev.data;
      if (!canal && !SANS_CANAL && d && d.__vrmTiersCanal1 === 1 && ev.ports && ev.ports[0] && ev.origin === location.origin) {
        canal = ev.ports[0];
        canal.onmessage = (e) => { const m = e && e.data; if (!m || typeof m !== 'object' || Array.isArray(m)) return; router(m); };
        try { canal.postMessage({ __vrmTiersRecu1: 1 }); } catch (_) {}
        if (enAttenteForme) { const m = enAttenteForme; enAttenteForme = null; versForme(m); }
        return;
      }
      if (SANS_CANAL) router(d);
    } catch (_) {}
  });
  if (!SANS_CANAL) { try { const t = setTimeout(() => { try { if (!canal) window.postMessage({ __vrmTiersPret1: 1 }, location.origin); } catch (_) {} }, 1500); void t; } catch (_) {} }
  try { chrome.runtime.sendMessage({ from: 'vrm-tiers', action: 'adresses' }, (r) => { try { void chrome.runtime.lastError; if (r && r.stop) versForme({ __vrmTiersStop1: 1 }); else if (r && Array.isArray(r.adresses) && r.adresses.length) versForme({ __vrmTiersAdresses1: 1, adresses: r.adresses.slice(0, 5) }, location.origin); } catch (_) {} }); } catch (_) {}
  routes.push((ev) => {
    try {
      if (Date.now() - naDepuis >= 3600000) { na = 0; naDepuis = Date.now(); }
      if (ev.source !== window || !ev.data || ev.data[ETIQ_A] !== 1 || na >= 2000 || !vivant()) return;   // 5.700 : 2000 (la lecture par requêtes lit toutes les pages)
      const d = ev.data;
      // 5.826 : la session de l'outil a expiré (un mot, rien d'autre).
      if (d.session === 'expiree') { na++; chrome.runtime.sendMessage({ from: 'vrm-tiers', action: 'session' }, () => { try { void chrome.runtime.lastError; } catch (_) {} }); return; }
      if (typeof d.ailleurs === 'string') {
        const h = d.ailleurs.toLowerCase();
        if (/^[a-z0-9.-]{3,80}$/.test(h)) { na++; chrome.runtime.sendMessage({ from: 'vrm-tiers', action: 'ailleurs', hote: h }, () => { try { void chrome.runtime.lastError; } catch (_) {} }); }
        return;
      }
      // 5.817 : l'ADRESSE d'une liste d'achats que LA PAGE a demandée (https, le domaine de l'outil, sans « @ »), et la sorte de session — jamais un jeton.
      if (d.adresse && typeof d.adresse === 'object') { na++; chrome.runtime.sendMessage({ from: 'vrm-tiers', action: 'adresse', adresse: { u: String(d.adresse.u || '').slice(0, 501), s: String(d.adresse.s || ''), c: String(d.adresse.c || ''), refus: d.adresse.refus === true, ...(d.adresse.d === 'tx' || d.adresse.d === 'ido' ? { d: d.adresse.d } : {}) } }, () => { try { void chrome.runtime.lastError; } catch (_) {} }); return; }
      if (Array.isArray(d.details)) {
        const ds = d.details.slice(0, 20).map(detail).filter(Boolean);
        if (ds.length) { na++; chrome.runtime.sendMessage({ from: 'vrm-tiers', action: 'details', details: ds }, () => { try { void chrome.runtime.lastError; } catch (_) {} }); }
        return;
      }
      // 21 déc. (`kopsretours`) : le PDF d'un bordereau de retour que la page a téléchargé (« %PDF », 4 Mo au plus).
      if (d.retourPdf && typeof d.retourPdf === 'object') {
        const r = d.retourPdf; const b64 = typeof r.b64 === 'string' ? r.b64 : '';
        if (/^\d{5,20}$/.test(String(r.tx || '')) && b64.length <= 4400000 && /^JVBER/.test(b64)) { na++; chrome.runtime.sendMessage({ from: 'vrm-tiers', action: 'retourpdf', tx: String(r.tx), conv: /^\d{5,20}$/.test(String(r.conv || '')) ? String(r.conv) : '', b64 }, () => { try { void chrome.runtime.lastError; } catch (_) {} }); }
        return;
      }
      // 5.700 (`kopsmessages`) : les CONVERSATIONS de ses comptes d'achat — n° (chiffres), pseudos, aperçu, date, non lu ; rien d'autre.
      if (Array.isArray(d.discussions)) {
        const ds = d.discussions.slice(0, 100).map(discussion).filter(Boolean);
        if (ds.length) { na++; chrome.runtime.sendMessage({ from: 'vrm-tiers', action: 'discussions', discussions: ds }, () => { try { void chrome.runtime.lastError; } catch (_) {} }); }
        return;
      }
      const achats = (Array.isArray(d.achats) ? d.achats : []).slice(0, 100).map((r) => propre(r, true)).filter(Boolean);
      const complements = (Array.isArray(d.complements) ? d.complements : []).slice(0, 200).filter((c) => c && /^(?:tx:\d{5,20}|item:\d{4,20})$/.test(String(c.cle || ''))).map((c) => propre(c, false)).filter(Boolean);
      const comptes = (Array.isArray(d.comptes) ? d.comptes : []).slice(0, 500).map(compte).filter(Boolean);
      const ecartes = {}; for (const k of ['vente', 'pas-un-achat', 'autre-devise', 'sans-identite']) { const v = d.ecartes && d.ecartes[k]; if (Number.isSafeInteger(v) && v > 0) ecartes[k] = Math.min(v, 9999); }
      // 5.584 (`bilanlecture`) : les identités des écartés (chiffres et raison seuls), pour la marque « écarté » de la page.
      const ecartesIds = (Array.isArray(d.ecartesIds) ? d.ecartesIds : []).slice(0, 100).filter((x) => x && ['vente', 'pas-un-achat', 'autre-devise'].includes(x.raison) && (/^\d{5,20}$/.test(String(x.tx || '')) || (Array.isArray(x.items) && x.items.some((y) => /^\d{4,20}$/.test(String(y)))))).map((x) => ({ tx: /^\d{5,20}$/.test(String(x.tx || '')) ? String(x.tx) : '', items: (Array.isArray(x.items) ? x.items : []).map(String).filter((y) => /^\d{4,20}$/.test(y)).slice(0, 3), raison: x.raison }));
      const inconnue = typeof d.inconnue === 'string' && /^\/[a-z_:\/-]{0,300}$/.test(d.inconnue) && !/@/.test(d.inconnue) ? d.inconnue : '';
      // 5.785 (`botstout`) : l'ÉTAT des listes lues (chemin réduit, pages, complète / partielle + raison) — jamais une valeur.
      const listes = (Array.isArray(d.listes) ? d.listes : []).slice(0, 20).filter((x) => x && /^\/[a-z_:\/-]{0,300}$/.test(String(x.chemin || '')) && Number.isSafeInteger(x.pages) && x.pages >= 0 && x.pages <= 100000 && ['en-cours', 'complete', 'partielle'].includes(x.etat))
        .map((x) => ({ chemin: String(x.chemin), pages: x.pages, etat: x.etat, ...(typeof x.raison === 'string' && /^[a-z0-9-]{2,20}$/.test(x.raison) ? { raison: x.raison } : {}) }));
      if (!achats.length && !complements.length && !comptes.length && !Object.keys(ecartes).length && !inconnue && !listes.length) return;
      na++;
      chrome.runtime.sendMessage({ from: 'vrm-tiers', action: 'achats', achats, complements, comptes, ecartes, ecartesIds, inconnue, listes }, (r) => { try { void chrome.runtime.lastError; if (r && (r.code === 'offre' || r.code === 'offre-kops')) versForme({ __vrmTiersStop1: 1 }); } catch (_) {} });
    } catch (_) {}
  });
  routes.push((ev) => {
    try {
      if (ev.source !== window || !ev.data || ev.data[ETIQ] !== 1 || n >= 60 || !vivant()) return;
      const d = ev.data;
      const hote = String(d.hote || '').toLowerCase();
      const chemin = String(d.chemin || '');
      if (!/^[a-z0-9.-]{3,80}$/.test(hote) || !RE_CHEMIN.test(chemin) || !apresNomMasque(chemin)) return;
      const forme = (Array.isArray(d.forme) ? d.forme : []).slice(0, 200).map(String).filter((l) => RE_LIGNE.test(l));
      if (!forme.length) return;
      const methode = /^(?:GET|POST|PUT|PATCH|DELETE)$/.test(String(d.methode)) ? String(d.methode) : 'GET';
      const op = /^[A-Za-z_]\w{0,59}$/.test(String(d.op || '')) ? String(d.op) : '';
      const statut = Number.isInteger(d.statut) && d.statut >= 100 && d.statut < 600 ? d.statut : 0;
      n++;
      chrome.runtime.sendMessage({ from: 'vrm-tiers', action: 'forme', hote, chemin, methode, op, statut, forme }, () => { try { void chrome.runtime.lastError; } catch (_) {} });
    } catch (_) {}
  });
})();

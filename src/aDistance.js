// ═════════════════════════════════════════════════════════════════════════════
//  À DISTANCE (22 nov. 2026, extension 5.436.0 — capacité `adistance`)
// ═════════════════════════════════════════════════════════════════════════════
// Julien : accéder à ses comptes Vinted (et Leboncoin, Vestiaire) À DISTANCE, « comme Bleam
// Cloud mais sans risque de ban », pour TOUS les vendeurs VRM. Décision (confirmée par lui) :
// PAS de navigateur dans le cloud, PAS d'adresse IP ni d'empreinte par compte (§3). Le relais,
// c'est SON ordinateur : son Chrome avec l'extension, chez lui, exécute ; l'app (iPhone,
// n'importe où) montre et commande.
//
//   · PRÉSENCE — chaque navigateur publie SA ligne `presence_{appareil}` (jamais `main`) :
//     allumé, version, comptes ouverts dans ses onglets (Vinted, Leboncoin, Vestiaire), ce
//     qu'il a lu (48 h), ce qui retient une commande. L'app dit « Ton ordinateur (Chrome · Mac)
//     est allumé · comptes X, Y » ou « éteint depuis 21:40 — tes gestes attendront ».
//   · FILE — une ligne `cmd_dist_{id}` = UNE commande = UN geste = UN compte (le modèle de
//     `cmd_prix_*`, src/prixAttente.js, étendu) : déposée par SA session (RLS, `owner`), son
//     empreinte (rien ne change après le dépôt), 24 h au plus, prise UNE fois par une écriture
//     conditionnelle (`attente → pris`, notée avant d'agir), annulable tant qu'elle attend.
//     L'extension ne l'exécute que dans l'onglet de CE compte, par le chemin du clic (interface
//     de la page, compte de l'onglet, cadence du compte, une à la fois, pause 403/429, arrêt à
//     une vérification VISIBLE) et écrit l'issue : fait (avant → après) · refusé (raison) ·
//     pas sûr. Jamais deux comptes en même temps.
//   · INSTANTANÉ — la base prévient (Supabase Realtime, diffusion privée `vrm-lignes:<owner>`,
//     migration 040 posée) : l'extension prend la commande dans la seconde, l'app voit « en
//     cours » puis « fait ». Realtime muet ⇒ sondage, et c'est DIT.
//
// Le bloc <a-distance-regle> est RECOPIÉ tel quel dans vinted-sync-extension/background.js
// (`node scripts/audit-a-distance.cjs --recopie`) : l'app et l'extension jugent une commande
// avec la MÊME règle. Module PUR au-dessus des entrées/sorties du bas.
// ═════════════════════════════════════════════════════════════════════════════
import { signalDelai } from './compatSafari.js';   // (24 nov.) AbortSignal.timeout manque à Safari < 16 (audit-safari)

// <a-distance-regle> — COPIE de src/aDistance.js (scripts/audit-a-distance.cjs --recopie). Ne pas modifier ici.
const ADIST_MS = 24 * 3600000;                 // une commande à distance périme après 24 h
const ADIST_PRIS_MS = 15 * 60000;              // prise sans issue depuis 15 min ⇒ « pas sûr »
const ADIST_ALLUME_MS = 3 * 60000;             // présence plus vieille ⇒ ordinateur éteint (ou Chrome fermé)
const ADIST_REPORTS = 40;                      // remise en attente au plus 40 fois
const ADIST_RE_ID = /^cmd_dist_[a-z0-9]{8,40}$/;
const ADIST_RE_PRESENCE = /^presence_[a-f0-9]{16}$/;
const ADIST_SITES = ['vinted', 'leboncoin', 'vestiaire'];
// Les gestes permis, et sur quels sites. Rien d'autre ne part (jamais une suppression sans SA confirmation,
// jamais une requête arbitraire, jamais un achat).
const ADIST_GESTES = {
  repondre: ['vinted', 'leboncoin', 'vestiaire'],
  accepter: ['vinted', 'leboncoin'], refuser: ['vinted', 'leboncoin'], contreOffre: ['vinted', 'leboncoin'],   // 5.466 (`lbcaccepteroffre`) : + Leboncoin   // 5.472 (`lbccontreoffre`) : la contre-offre Leboncoin
  prix: ['vinted', 'leboncoin', 'vestiaire'],
  masquer: ['vinted'], afficher: ['vinted'],
  republier: ['vinted'],
  bordereau: ['vinted'],
  relire: ['vinted', 'leboncoin'],
  // 5.450 (24 nov., Julien : « faire absolument TOUT depuis VRM si l'extension est connectée ») — par les chemins du clic
  // existants, avec leurs gardes : messages aux favoris (la file 5.440.1), mode vacances, créer un brouillon ; Leboncoin
  // pause, suppression (confirmée, sans retour), publication ; Vestiaire réponse à une offre, offre aux « aimés » (recettes
  // APPRISES de son propre geste). Publier sur Vestiaire n'y est PAS : VRM n'y clique jamais « Publier » à sa place.
  favoris: ['vinted'], vacances: ['vinted'], creer: ['vinted'],
  pause: ['leboncoin'], supprimer: ['leboncoin', 'vinted'], publier: ['leboncoin'],
  // 5.483 (1er déc., `repubmain` — Julien : « je supprime moi-même, ou VRM le fait la prochaine fois que j'ouvre ») : UNE
  // annonce Vinted supprimée sur SON clic confirmé « sans retour » (`confirme`), depuis « Republier à la main », APRÈS ses
  // photos enregistrées (src/republierMain.js). Exécutée par le chemin du clic du panneau (`supprimerVintedCoeur`, mêmes
  // gardes : compte de l'onglet, dressing relu, vendue / fermée / brouillon refusées, 10 par heure, captcha, pause 403/429).
  offre: ['vestiaire'], aimes: ['vestiaire'],
  // 5.560 (`favorispilote`, 5 déc., Julien : « je veux aussi pouvoir contrôler depuis VRM les envois de messages aux favoris ») :
  // SON geste sur l'envoi aux favoris EN COURS de CE compte — « pause », « reprendre » (SA pause, la même que la fenêtre de
  // vinted.fr), « arreter » (« Tout arrêter » de la fenêtre). Rien ne part chez Vinted par cette commande : elle pilote la file.
  favorisPilote: ['vinted'],
  // 23 déc. (`pausetout`, Julien : « Les 8 ») : « Tout mettre en pause » / « Reprendre » de l'ordinateur qui a CE compte dans son
  // onglet — toutes les écritures de CE navigateur (files, créneaux, moteurs), les lectures continuent. Rien ne part chez Vinted.
  pauseTout: ['vinted'],
  // 5.569 (`modifannonce`, 7 déc., Julien : « tu fais tout pareil » que Vintex) : SA modification d'UNE annonce Vinted (prix,
  // titre, description, couleurs de la liste de Vinted), confirmée, faite EN PLACE par la séquence de la page (jamais une
  // suppression, jamais une création) : `modifierAnnonceVinted` de l'extension, toutes ses gardes.
  modifier: ['vinted'],
  // 5.784 (`photomessage`, 23 déc. — Julien : « envoyer une photo, absolument tout ») : SES photos (1 à 4) dans UNE conversation Vinted,
  //    et SON texte s'il en a écrit un ; par les requêtes de la page vinted.fr (`envoyerPhotosConversation`). Chaque photo voyage par
  //    une ligne `cmd_photo_*` (compressée dans le navigateur, empreinte SHA-256, effacée quand la commande finit) ou par l'adresse
  //    vinted.net d'une photo de SON annonce. Rien d'autre (jamais un fichier dans la commande elle-même, jamais `main`).
  photo: ['vinted'],
  confirmerAchat: ['vinted'],   // 5.828 (`confirmerachat`) : SON « Tout est conforme » sur UN achat reçu, confirmé (irréversible)
  // 5.783 (`lotgroupe`, 23 déc., Julien : « vas-y fais tout ») : SON « Envoyer le lot » depuis Favoris dans VRM — le chemin du
  // panneau (`envoyerLotFavoriSuivi` : tout recalculé, liste et prix vus comparés, garde du prix, exclusions, rythme), confirmé.
  lot: ['vinted'],
  // 5.770 (22 déc., concurrents-vinted — `remettreretour`) : SON toucher confirmé « Remettre en vente » sur un RETOUR revenu chez
  // lui : l'annonce VENDUE de CE retour (par identité : SON annonce, jamais un titre) est remise en ligne depuis le coffre par le
  // moteur de republication en mode `dupliquer` (l'annonce vendue n'est jamais supprimée), toutes ses gardes, le N° repris.
  remettre: ['vinted'],
};
const ADIST_PHOTO_MAX = 4;                     // photos par message
const ADIST_PHOTO_OCTETS = 1500000;            // une photo, déjà compressée par l'app
const ADIST_RE_PHOTO = /^cmd_photo_[a-z0-9]{8,40}$/;
const ADIST_RE_PHOTO_URL = /^https:\/\/[a-z0-9-]+\.vinted\.net\/[^\s"'<>\\]{4,500}$/i;
const ADIST_RE_UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
// Les gestes qui engagent l'argent ou ne se défont pas (§2.10 : la SEULE confirmation) :
// accepter vend la paire ; republier supprime l'ancienne annonce.
const ADIST_PILOTE = ['pause', 'reprendre', 'arreter', 'relire'];   // 5.560 : les gestes de `favorisPilote` ; `relire` (2 janv.) : l'envoi automatique vient d'être allumé ou éteint dans VRM
const ADIST_CONFIRMER = ['accepter', 'republier', 'favoris', 'supprimer', 'modifier', 'lot', 'remettre', 'confirmerAchat'];   // 5.828 : l'argent part au vendeur   // 5.783 : le lot écrit à une personne   // 5.770 : remettre en vente un retour (une publication)   // 5.450 : écrire à des personnes ; supprimer (sans retour) ; 5.569 : modifier une annonce
// Les raisons où RIEN n'est parti et où le geste redeviendra possible tout seul (le bon compte
// ouvert, une place dans l'heure, la fin d'une pause, la vérification faite) : il ATTEND.
const ADIST_ATTENDRE = ['absent', 'autre-compte', 'deux-comptes', 'onglet', 'pause', 'verification', 'plafond', 'plafond-jour', 'quota-jour',
  'discretion', 'prudence', 'frein-refus', 'stockage', 'en-cours', 'vinted-absent', 'vinted-autre', 'vinted-pause', 'onglet-vinted', 'lbc-absent', 'lbc-pause',
  'vc-absent', 'vc-pause', 'session', 'lecture', 'coffre-lecture', 'modele-lecture', 'filigrane-lecture', 'plafond-bordereaux',
  'tour'];   // 5.469 (« Mode ordinateur allumé ») : un AUTRE profil de l'ordinateur a le tour d'écriture — rien n'est parti, il attend
// (« Tout arrêter » n'est JAMAIS une attente : un arrêt est un arrêt, la commande est refusée et dite.)
function adistAttend(code) { const c = String(code || ''); return ADIST_ATTENDRE.includes(c) || /^secu-/.test(c); }
function adistCompteOk(site, c) {
  const x = String(c == null ? '' : c);
  if (site === 'vinted') return /^\d{1,20}$/.test(x);
  if (site === 'leboncoin') return /^[0-9a-z_-]{1,64}$/i.test(x);
  if (site === 'vestiaire') return /^[\w-]{1,40}$/.test(x);
  return false;
}
// Une forme stable (clés triées) : l'empreinte ne dépend pas de l'ordre d'écriture.
function adistStable(v) {
  if (Array.isArray(v)) return '[' + v.map(adistStable).join(',') + ']';
  if (v && typeof v === 'object') return '{' + Object.keys(v).sort().map((k) => JSON.stringify(k) + ':' + adistStable(v[k])).join(',') + '}';
  return JSON.stringify(v === undefined ? null : v);
}
// L'EMPREINTE de la commande (FNV-1a 64 bits en deux moitiés) : ce que SA session a déposé — le geste, le site, le
// compte, les arguments, le vendeur, l'heure. Une ligne modifiée après le dépôt (un argument changé, un autre compte)
// ne correspond plus : refusée. (La signature, c'est sa session : RLS n'accepte que SES lignes.)
function adistEmpreinte(d) {
  const s = adistStable([d && d.v, d && d.geste, d && d.site, d && d.compte, d && d.args, d && d.pour, d && d.demandeLe]);
  let h1 = 0x811c9dc5, h2 = 0x01000193;
  for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); h1 = Math.imul(h1 ^ c, 0x01000193) >>> 0; h2 = Math.imul(h2 ^ c, 0x0100019d) >>> 0; }
  return h1.toString(16).padStart(8, '0') + h2.toString(16).padStart(8, '0');
}
const adistNum = (x) => /^[1-9]\d{0,19}$/.test(String(x == null ? '' : x));
// (27 déc., audit) UNE conversation Vinted : son n°, ou son uuid (la nouvelle messagerie) — avant, un geste sur une conversation récente était refusé ici.
const adistConv = (x) => adistNum(x) || ADIST_RE_UUID.test(String(x == null ? '' : x).toLowerCase());
const adistConvDe = (x) => String(x == null ? '' : x).toLowerCase();
function adistCents(v) { const n = Number(v); return Number.isFinite(n) && Math.abs(n * 100 - Math.round(n * 100)) < 1e-6 ? Math.round(n * 100) : NaN; }
// 5.740 (`repubretouches`) : le plan des photos d'une republication, rangé (null = illisible : la commande est refusée).
const ADIST_RETOUCHE = { q: [0, 3], rot: [-45, 45], zoom: [1, 4], x: [-1, 1], y: [-1, 1], bright: [0.5, 1.5], contrast: [0.5, 1.5], sat: [0, 2] };
function adistPlanPhotos(p) {
  if (!p || typeof p !== 'object' || Array.isArray(p)) return null;
  const cle = (k) => typeof k === 'string' && k.length >= 3 && k.length <= 300 && !/[\s"'<>]/.test(k);
  const vues = Array.isArray(p.vues) ? p.vues : null, photos = Array.isArray(p.photos) ? p.photos : null;
  if (!vues || !photos || !vues.length || vues.length > 20 || !photos.length || photos.length > vues.length || !vues.every(cle) || new Set(vues).size !== vues.length) return null;
  const vus = new Set(vues), pris = new Set(), out = [];
  for (const x of photos) {
    if (!x || typeof x !== 'object' || !vus.has(x.k) || pris.has(x.k)) return null;
    pris.add(x.k);
    if (x.r == null) { out.push({ k: x.k }); continue; }
    if (typeof x.r !== 'object' || Array.isArray(x.r)) return null;
    const r = {};
    for (const k of Object.keys(x.r)) {
      if (k === 'cadre') { if (!['original', '4:5', '1:1', '3:4'].includes(x.r.cadre)) return null; r.cadre = x.r.cadre; continue; }
      const b = ADIST_RETOUCHE[k], n = Number(x.r[k]);
      if (!b || !Number.isFinite(n) || n < b[0] || n > b[1] || (k === 'q' && !Number.isInteger(n))) return null;
      r[k] = n;
    }
    out.push(Object.keys(r).length ? { k: x.k, r } : { k: x.k });
  }
  return { vues: vues.slice(), photos: out };
}
// 5.740 (`repubreglages`, 20 déc. — Julien : « le panneau complet, comme l'extension ») : SES réglages de la republication — le
//    titre (au début · à la fin · remplacer, 80 caractères), le prix (− / + N %, 50 au plus, jamais 0), le délai avant la mise en
//    ligne (1 à 240 min, la voie « brouillon puis en ligne » seule). Rangés ici (null = illisible : la commande est refusée) ;
//    les mêmes bornes que l'atelier de l'extension (`optionsAtelier`).
function adistOptionsRepub(o, mode) {
  if (!o || typeof o !== 'object' || Array.isArray(o)) return null;
  const out = {};
  for (const k of Object.keys(o)) if (k !== 'titre' && k !== 'prix' && k !== 'delai') return null;
  if (o.titre != null) {
    const t = o.titre;
    if (typeof t !== 'object' || Array.isArray(t) || !['prefixe', 'suffixe', 'remplacer'].includes(t.mode)) return null;
    const v = t.valeur == null ? '' : t.valeur, c = t.chercher == null ? '' : t.chercher;
    if (typeof v !== 'string' || typeof c !== 'string' || v.length > 80 || c.length > 80) return null;
    if (t.mode === 'remplacer' ? !c.trim() : !v.trim() || c) return null;
    out.titre = Object.assign({ mode: t.mode, valeur: v }, t.mode === 'remplacer' ? { chercher: c } : {});
  }
  if (o.prix != null) {
    const pc = o.prix && typeof o.prix === 'object' && !Array.isArray(o.prix) ? Number(o.prix.pct) : NaN;
    if (!Number.isFinite(pc) || pc === 0 || pc < -50 || pc > 50 || Math.abs(pc * 10 - Math.round(pc * 10)) > 1e-9) return null;
    out.prix = { pct: pc };
  }
  if (o.delai != null) {
    const d = Number(o.delai);
    if (mode || !Number.isInteger(d) || d < 1 || d > 240) return null;
    out.delai = d;
  }
  return Object.keys(out).length ? out : null;
}
// La commande, vérifiée de la MÊME façon des deux côtés. Rend { geste, site, compte, cle, args } ou { refus }.
function adistCommande(d) {
  if (!d || typeof d !== 'object' || d.v !== 1) return { refus: 'forme' };
  const geste = String(d.geste || ''), site = String(d.site || '');
  if (!Object.prototype.hasOwnProperty.call(ADIST_GESTES, geste) || !ADIST_GESTES[geste].includes(site)) return { refus: 'non-autorise' };
  const compte = String(d.compte == null ? '' : d.compte);
  if (!adistCompteOk(site, compte)) return { refus: 'compte' };
  if (!/^[0-9a-f-]{8,64}$/i.test(String(d.pour || ''))) return { refus: 'proprietaire' };
  if (String(d.empreinte || '') !== adistEmpreinte(d)) return { refus: 'empreinte' };
  if (ADIST_CONFIRMER.includes(geste) && d.confirme !== true) return { refus: 'confirmation' };
  const a = d.args && typeof d.args === 'object' && !Array.isArray(d.args) ? d.args : {};
  const out = (args, cle) => ({ geste, site, compte, args, cle: `${site}:${compte}:${geste}:${cle}` });
  if (geste === 'repondre') {
    const conv = site === 'vinted' ? adistConvDe(a.conv) : String(a.conv == null ? '' : a.conv);
    const okConv = site === 'vinted' ? adistConv(conv) : site === 'leboncoin' ? /^[\w-]{3,64}$/.test(conv) : /^[\w-]{3,40}$/.test(conv);
    const texte = typeof a.texte === 'string' ? a.texte.replace(/\r\n?/g, '\n').trim() : '';
    if (!okConv || !texte || texte.length > (site === 'vestiaire' ? 1000 : 2000)) return { refus: 'arguments' };
    return out({ conv, texte }, conv + ':' + adistEmpreinte({ v: 1, args: texte }).slice(0, 8));
  }
  // 5.784 (`photomessage`) : la conversation (n° ou uuid), SON texte (facultatif, 2 000 au plus), 1 à 4 photos — chacune une ligne
  //    `cmd_photo_*` avec son empreinte (`h`, SHA-256) et sa taille (`n`), ou une adresse vinted.net. Clé : CETTE conversation et CES photos.
  if (geste === 'photo') {
    const conv = String(a.conv == null ? '' : a.conv).toLowerCase();
    const texte = a.texte == null ? '' : typeof a.texte === 'string' ? a.texte.replace(/\r\n?/g, '\n').trim() : null;
    const ph = Array.isArray(a.photos) ? a.photos : [];
    if (!adistConv(conv) || texte === null || texte.length > 2000 || !ph.length || ph.length > ADIST_PHOTO_MAX) return { refus: 'arguments' };
    const photos = [];
    for (const x of ph) {
      if (!x || typeof x !== 'object' || Array.isArray(x)) return { refus: 'arguments' };
      if (x.ref != null) {
        const n = Number(x.n);
        if (!ADIST_RE_PHOTO.test(String(x.ref)) || !/^[0-9a-f]{64}$/.test(String(x.h || '')) || !Number.isInteger(n) || n < 1 || n > ADIST_PHOTO_OCTETS || x.url != null) return { refus: 'arguments' };
        photos.push({ ref: String(x.ref), h: String(x.h), n });
      } else if (typeof x.url === 'string' && ADIST_RE_PHOTO_URL.test(x.url)) photos.push({ url: x.url });
      else return { refus: 'arguments' };
    }
    const cles = photos.map((x) => x.ref || x.url);
    if (new Set(cles).size !== cles.length) return { refus: 'arguments' };
    return out(Object.assign({ conv, photos }, texte ? { texte } : {}), conv + ':ph:' + adistEmpreinte({ v: 1, args: cles }).slice(0, 8));
  }
  // 5.466 (`lbcaccepteroffre`, 30 nov., Julien : « fait pareil pour leboncoin ») — une offre LEBONCOIN : la conversation et
  //    le n° du message de l'offre (identités, jamais un titre), le prix VU à son toucher (centimes : une offre changée depuis
  //    ne part pas), `confirmeC` (SA confirmation du chiffre sous la garde du prix). Clé : CETTE offre de CETTE conversation.
  if ((geste === 'accepter' || geste === 'refuser') && site === 'leboncoin') {
    const conv = String(a.conv == null ? '' : a.conv), offre = String(a.offre == null ? '' : a.offre);
    const prixC = adistCents(a.prix);
    const cC = a.confirmeC == null ? null : Number(a.confirmeC);
    if (!/^[\w-]{3,64}$/.test(conv) || !/^[\w-]{1,64}$/.test(offre) || !Number.isInteger(prixC) || prixC < 100 || prixC >= 10000000) return { refus: 'arguments' };
    if (a.confirmeC != null && !(geste === 'accepter' && Number.isInteger(cC) && cC >= 100 && cC < 10000000)) return { refus: 'arguments' };
    return out(Object.assign({ conv, offre, prix: prixC / 100 }, geste === 'accepter' && Number.isInteger(cC) ? { confirmeC: cC } : {}), conv + ':' + offre);
  }
  if (geste === 'accepter' || geste === 'refuser') {
    if (!adistNum(a.tx) || !adistNum(a.oid) || (a.conv != null && !adistConv(a.conv))) return { refus: 'arguments' };
    const prixC = a.prix == null ? null : adistCents(a.prix);
    // 5.463 (`accepteroffre`) : `confirmeC` — le prix EXACT (centimes) qu'il a confirmé sous la garde du prix (sous son plancher…),
    //    `item` — l'annonce de l'offre (identité de la transaction). Rien d'autre ne voyage.
    const cC = a.confirmeC == null ? null : Number(a.confirmeC);
    if (a.confirmeC != null && !(Number.isInteger(cC) && cC >= 100 && cC < 10000000)) return { refus: 'arguments' };
    if (a.item != null && !/^\d{4,15}$/.test(String(a.item))) return { refus: 'arguments' };
    return out(Object.assign({ tx: String(a.tx), oid: String(a.oid) }, a.conv != null ? { conv: adistConvDe(a.conv) } : {}, Number.isInteger(prixC) ? { prix: prixC / 100 } : {},
      geste === 'accepter' && Number.isInteger(cC) ? { confirmeC: cC } : {}, geste === 'accepter' && a.item != null ? { item: String(a.item) } : {}), a.tx + ':' + a.oid);
  }
  // 5.472 (`contreoffrepage` / `lbccontreoffre`) — SA contre-offre (le chiffre est le SIEN) à UNE offre reçue : l'offre par son
  //    identité (`oid` Vinted, `offre` Leboncoin), le prix de l'offre VU à son toucher (`vuC`, centimes : changée ⇒ rien), SA
  //    confirmation du chiffre exact sous la garde du prix (`confirmeC`). Clé : CETTE offre reçue (deux touchers = une commande).
  if (geste === 'contreOffre' && site === 'leboncoin') {
    const conv = String(a.conv == null ? '' : a.conv), offre = String(a.offre == null ? '' : a.offre);
    const c = adistCents(a.prix), vuC = a.vuC == null ? null : Number(a.vuC), cC = a.confirmeC == null ? null : Number(a.confirmeC);
    if (!/^[\w-]{3,64}$/.test(conv) || !/^[\w-]{1,64}$/.test(offre) || !Number.isInteger(c) || c < 100 || c >= 10000000
      || !(Number.isInteger(vuC) && vuC >= 100 && vuC < 10000000) || (cC != null && !(Number.isInteger(cC) && cC >= 100 && cC < 10000000))) return { refus: 'arguments' };
    return out(Object.assign({ conv, offre, prix: c / 100, vuC }, cC != null ? { confirmeC: cC } : {}), conv + ':' + offre);
  }
  if (geste === 'contreOffre') {
    const c = adistCents(a.prix);
    if (!adistNum(a.tx) || !Number.isInteger(c) || c < 100 || c >= 10000000 || (a.conv != null && !adistConv(a.conv)) || (a.itemId != null && !/^\d{4,15}$/.test(String(a.itemId)))) return { refus: 'arguments' };
    const vuC = a.vuC == null ? null : Number(a.vuC), cC = a.confirmeC == null ? null : Number(a.confirmeC);
    if ((a.oid != null && !adistNum(a.oid)) || (vuC != null && !(Number.isInteger(vuC) && vuC >= 100 && vuC < 10000000)) || (cC != null && !(Number.isInteger(cC) && cC >= 100 && cC < 10000000))) return { refus: 'arguments' };
    // 5.474 (`offreacheteur`) : SON « Faire une offre » à l'acheteur — aucune offre reçue nommée, la conversation obligatoire ;
    //    clé : CETTE conversation à CE prix (deux touchers = une commande ; un autre prix = une autre offre).
    if (a.proactif != null && !(a.proactif === true && a.oid == null && a.conv != null && vuC == null)) return { refus: 'arguments' };
    return out(Object.assign({ tx: String(a.tx), prix: c / 100 }, a.conv != null ? { conv: adistConvDe(a.conv) } : {}, a.itemId != null ? { itemId: String(a.itemId) } : {},
      a.oid != null ? { oid: String(a.oid) } : {}, a.proactif === true ? { proactif: true } : {}, vuC != null ? { vuC } : {}, cC != null ? { confirmeC: cC } : {}), a.oid != null ? a.tx + ':' + a.oid : a.proactif === true ? a.tx + ':offre:' + c : a.tx);
  }
  if (geste === 'prix') {
    const id = String(a.id == null ? '' : a.id), c = adistCents(a.prix), av = adistCents(a.prixAvant);
    const okId = site === 'vinted' ? /^\d{4,15}$/.test(id) : site === 'leboncoin' ? /^\d{6,12}$/.test(id) : /^\d{3,15}$/.test(id);
    // Une BAISSE seulement (§3 : la hausse ne part jamais par une file), et le prix VU à la saisie voyage avec.
    if (!okId || !Number.isInteger(c) || !Number.isInteger(av) || c < 100 || av >= 10000000 || !(c < av)) return { refus: c >= av ? 'hausse' : 'arguments' };
    return out({ id, prix: c / 100, prixAvant: av / 100 }, id);
  }
  if (geste === 'masquer' || geste === 'afficher' || geste === 'republier') {
    const id = String(a.id == null ? '' : a.id);
    if (!/^\d{4,15}$/.test(id)) return { refus: 'arguments' };
    // 5.657 (15 déc., republier-modes — Julien : « soit de en ligne à brouillon, soit de en ligne à en ligne ») : `mode` de
    //    la republication — absent = en ligne → en ligne (la séquence entière) ; « brouillon » = coffre puis brouillon, RIEN
    //    supprimé, l'ancienne reste en ligne ; « valider » = SON clic sur ce brouillon : l'ancienne retirée PUIS le brouillon
    //    en ligne. Tout autre mode est refusé (jamais deviné). Clé = l'annonce ET le mode (valider ≠ créer le brouillon).
    if (geste === 'republier' && a.mode != null) {
      const mode = String(a.mode);
      // 5.705 (`repubchoix`, 18 déc. — Julien : « publier tout de suite, brouillon puis en ligne, ou laisser en brouillon ») :
      //    « vite » = la séquence entière, mise en ligne après un court délai AU HASARD (45–75 s, jamais fixe) ; « horsligne » =
      //    coffre → brouillon → suppression, AUCUNE mise en ligne (il publie lui-même le brouillon). L'ordre ne s'inverse jamais.
      if (mode !== 'brouillon' && mode !== 'valider' && mode !== 'vite' && mode !== 'horsligne' && mode !== 'remise') return { refus: 'arguments' };
      // (22 déc., cloud-annonces, `remiseenvente`) « remise » = REMETTRE EN VENTE depuis le cloud une annonce vendue (revenue ou non) :
      //    `recreerVinted` avec `dupliquer` (le chemin de « Stock auto », 5.410.4 : l'annonce vendue n'est JAMAIS supprimée), refusé
      //    si la lecture complète du compte la montre encore en ligne (`gardeRemiseEnVente`). Ni plan de photos ni réglages avec elle.
      if (mode === 'remise' && (a.photos != null || a.options != null)) return { refus: 'arguments' };
      // 5.740 (`repubretouches`, `repubreglages`) : SON plan des photos et SES réglages voyagent avec la commande ; jamais avec « valider ».
      if (geste === 'republier' && (a.photos != null || a.options != null)) {
        const ph = a.photos != null ? adistPlanPhotos(a.photos) : null, op = a.options != null ? adistOptionsRepub(a.options, mode) : null;
        if ((a.photos != null && !ph) || (a.options != null && !op) || mode === 'valider') return { refus: 'arguments' };
        return out(Object.assign({ id, mode }, ph ? { photos: ph } : {}, op ? { options: op } : {}), id + ':' + mode);
      }
      return out({ id, mode }, id + ':' + mode);
    }
    // 5.740 (`repubretouches`, 20 déc. — Julien : « retoucher moi-même ») : SON plan des photos de l'annonce (src/republier/
    //    retouchePhoto.js) — `vues` (les photos qu'il a VUES, 20 au plus), `photos` (celles qu'il garde, SON ordre, SA retouche
    //    bornée ou rien). Forme rangée ici ; l'extension la repose sur SA liste (une photo pas vue ⇒ rien ne part).
    if (geste === 'republier' && (a.photos != null || a.options != null)) {
      const ph = a.photos != null ? adistPlanPhotos(a.photos) : null, op = a.options != null ? adistOptionsRepub(a.options, '') : null;
      if ((a.photos != null && !ph) || (a.options != null && !op)) return { refus: 'arguments' };
      return out(Object.assign({ id }, ph ? { photos: ph } : {}, op ? { options: op } : {}), id);
    }
    return out({ id }, id);
  }
  // 5.569 : la modification d'UNE annonce (« Éditer les annonces » comme Vintex : titre, description, prix, taille ; couleurs)
  //    — le prix VU (`prixAvant`, obligatoire : changé chez Vinted ⇒ rien), et seulement ce qu'il change. Une hausse passe ici (SA confirmation exigée, la garde du prix de l'extension) ; clé = l'annonce ET le contenu.
  if (geste === 'modifier') {
    const id = String(a.id == null ? '' : a.id), av = adistCents(a.prixAvant), c = a.prix == null ? null : adistCents(a.prix);
    const titre = a.titre == null ? null : typeof a.titre === 'string' ? a.titre.replace(/\s+/g, ' ').trim() : '';
    const desc = a.description == null ? null : typeof a.description === 'string' ? a.description.replace(/\r\n?/g, '\n').trim() : '';
    const coul = a.couleurs == null ? null : Array.isArray(a.couleurs) ? a.couleurs.map(Number) : [];
    const cC = a.confirmeC == null ? null : Number(a.confirmeC), taille = a.taille == null ? null : Number(a.taille);
    // (22 déc., lot extension-etiquetage) `retirerPhoto` : l'identifiant Vinted de LA photo-étiquette à retirer (seule, l'ordre des
    // autres gardé ; l'extension refuse la première et la seule) ; `numeroVendeur` : SON N° lu, pour le journal du robot.
    const rph = a.retirerPhoto == null ? null : String(a.retirerPhoto), nv = a.numeroVendeur == null ? null : String(a.numeroVendeur);
    if (rph != null && !/^[1-9]\d{0,14}$/.test(rph)) return { refus: 'arguments' };
    if (nv != null && !/^[A-Za-z0-9][A-Za-z0-9_\-/.]{0,23}$/.test(nv)) return { refus: 'arguments' };
    if (taille != null && !(Number.isSafeInteger(taille) && taille > 0 && taille < 100000000)) return { refus: 'arguments' };
    if (!/^\d{4,15}$/.test(id) || !Number.isInteger(av) || av < 100 || av >= 10000000) return { refus: 'arguments' };
    if (c != null && !(Number.isInteger(c) && c >= 100 && c < 10000000)) return { refus: 'arguments' };
    if (titre === '' || (titre && titre.length > 100) || desc === '' || (desc && desc.length > 5000)) return { refus: 'arguments' };
    if (coul && (!coul.length || coul.length > 2 || coul.some((x) => !(Number.isSafeInteger(x) && x > 0 && x < 1000000)))) return { refus: 'arguments' };
    if (cC != null && !(Number.isInteger(cC) && cC >= 100 && cC < 10000000)) return { refus: 'arguments' };
    if (c == null && titre == null && desc == null && coul == null && taille == null && rph == null) return { refus: 'arguments' };
    const args = Object.assign({ id, prixAvant: av / 100 }, c != null ? { prix: c / 100 } : {}, titre != null ? { titre } : {}, desc != null ? { description: desc } : {}, coul ? { couleurs: coul } : {}, taille != null ? { taille } : {}, cC != null ? { confirmeC: cC } : {}, rph != null ? { retirerPhoto: rph } : {}, nv != null ? { numeroVendeur: nv } : {});
    return out(args, id + ':' + adistEmpreinte({ v: 1, args }).slice(0, 8));
  }
  if (geste === 'bordereau') {
    if (!adistNum(a.tx)) return { refus: 'arguments' };
    return out({ tx: String(a.tx) }, a.tx);
  }
  // ── 5.450 ──
  if (geste === 'favoris') {
    const ids = Array.isArray(a.ids) ? a.ids : [];
    if (ids.length > 50 || ids.some((x) => typeof x !== 'string' || !/^[\w:.-]{1,160}$/.test(x))) return { refus: 'arguments' };
    const texte = a.texte == null ? null : typeof a.texte === 'string' ? a.texte.replace(/\r\n?/g, '\n').trim() : '';
    if (texte === '' || (texte && texte.length > 2000)) return { refus: 'arguments' };
    const taux = a.taux == null ? null : Number(a.taux);
    if (taux != null && !(Number.isInteger(taux) && taux >= 1 && taux <= 90)) return { refus: 'arguments' };
    const args = Object.assign({ ids: [...new Set(ids)] }, texte ? { texte } : {}, taux != null ? { taux } : {});
    return out(args, ids.length ? adistEmpreinte({ v: 1, args: [...new Set(ids)].sort() }).slice(0, 8) : 'tous');
  }
  if (geste === 'vacances') {
    if (typeof a.vacances !== 'boolean') return { refus: 'arguments' };
    return out({ vacances: a.vacances }, a.vacances ? 'on' : 'off');
  }
  if (geste === 'creer') {
    const f = a.fiche && typeof a.fiche === 'object' && !Array.isArray(a.fiche) ? a.fiche : null;
    let taille = 0; try { taille = JSON.stringify(a).length; } catch (_) { taille = 1e9; }
    // Une fiche LÉGÈRE seulement (des adresses de photos, jamais des images en base64) : la file n'est pas un transport de fichiers.
    if (!f || !/^[\w-]{1,40}$/.test(String(f.id || '')) || taille > 30000 || !Array.isArray(f.photos) || !f.photos.length || f.photos.length > 20
      || f.photos.some((u) => typeof u !== 'string' || !/^https:\/\//.test(u) || u.length > 600)) return { refus: 'arguments' };
    return out({ fiche: f, ...(a.reponses && typeof a.reponses === 'object' && !Array.isArray(a.reponses) ? { reponses: a.reponses } : {}) }, String(f.id));
  }
  if (geste === 'pause' || geste === 'publier') {
    const id = String(a.id == null ? '' : a.id);
    if (!(geste === 'pause' ? /^\d{6,12}$/ : /^\d{1,20}$/).test(id)) return { refus: 'arguments' };
    return out({ id }, id);
  }
  if (geste === 'confirmerAchat') {   // 5.828 : UN achat, par SON n° de transaction (et SA conversation quand elle est lue)
    const tx = String(a.tx == null ? '' : a.tx), conv = String(a.conv == null ? '' : a.conv).toLowerCase();
    if (!/^[1-9]\d{3,19}$/.test(tx) || (conv && !adistConv(conv))) return { refus: 'arguments' };
    return out(Object.assign({ tx }, conv ? { conv } : {}), tx);
  }
  if (geste === 'remettre') {   // 5.770 (`remettreretour`)
    const id = String(a.id == null ? '' : a.id);
    if (!/^\d{4,15}$/.test(id)) return { refus: 'arguments' };
    return out({ id }, id);
  }
  if (geste === 'supprimer') {
    const id = String(a.id == null ? '' : a.id);
    if (!(site === 'vinted' ? /^\d{4,15}$/ : /^\d{6,12}$/).test(id)) return { refus: 'arguments' };
    // 5.748 (23 déc., Julien : « supprimer un brouillon ») : `brouillon: true` = supprimer CE brouillon Vinted (jamais une annonce
    //    en ligne : l'extension relit le dressing et refuse si ce n'est pas un brouillon). Une clé à part : un brouillon et une
    //    annonce du même identifiant ne se confondent jamais, et deux touchers = une commande.
    const br = site === 'vinted' && a.brouillon === true;
    return out(Object.assign({ id, numero: String(a.numero || '').slice(0, 12), titre: String(a.titre || '').slice(0, 120) }, br ? { brouillon: true } : {}), br ? 'b' + id : id);
  }
  if (geste === 'offre') {
    const nego = String(a.nego == null ? '' : a.nego), g2 = String(a.geste || '');
    const c = a.prix == null ? null : adistCents(a.prix);
    if (!/^\d{3,15}$/.test(nego) || !['accepter', 'refuser', 'contre'].includes(g2) || (g2 === 'contre' && !(Number.isInteger(c) && c >= 100 && c < 10000000))) return { refus: 'arguments' };
    // 5.467 (`vcaccepteroffre`) : accepter VEND l'article ⇒ SA confirmation ; le prix qu'il a VU (`vuC`, centimes : l'offre a
    //    changé ⇒ rien), le prix exact confirmé sous la garde du prix (`confirmeC`), son « j'ai vérifié mes autres sites » (`avisVu`).
    if (g2 === 'accepter' && d.confirme !== true) return { refus: 'confirmation' };
    const vuC = a.vuC == null ? null : Number(a.vuC), cC = a.confirmeC == null ? null : Number(a.confirmeC);
    if ((vuC != null && !(Number.isInteger(vuC) && vuC >= 100 && vuC < 10000000)) || (cC != null && !(Number.isInteger(cC) && cC >= 100 && cC < 10000000))) return { refus: 'arguments' };
    // 5.472 (`vccontreoffre`) : la contre-offre aussi porte le prix VU de l'offre (`vuC`) et SA confirmation du chiffre (`confirmeC`).
    return out(Object.assign({ nego, geste: g2 }, g2 === 'contre' ? { prix: c / 100 } : {}, vuC != null ? { vuC } : {}, (g2 === 'accepter' || g2 === 'contre') && cC != null ? { confirmeC: cC } : {},
      g2 === 'accepter' && a.avisVu === true ? { avisVu: true } : {}), nego + ':' + g2);
  }
  if (geste === 'aimes') {
    const produit = String(a.produit == null ? '' : a.produit), c = adistCents(a.prix), av = adistCents(a.prixAvant);
    if (!/^\d{3,15}$/.test(produit) || !Number.isInteger(c) || !Number.isInteger(av) || c < 100 || av >= 10000000 || !(c < av)) return { refus: c >= av ? 'hausse' : 'arguments' };
    return out({ produit, prix: c / 100, prixAvant: av / 100 }, produit);
  }
  // 5.560 (`favorispilote`) : un seul argument, le geste sur la file (aucun id, aucun texte). Clé : CE geste sur CE compte (deux
  //    touchers « Pause » = une commande tant que la première attend).
  // 5.783 (`lotgroupe`) : la personne (son n° de membre, jamais un pseudo), les articles VUS (2 à 10 identifiants) et le prix VU
  //    (centimes) — l'extension recalcule tout et refuse s'ils ont changé. Clé : CE lot pour CETTE personne.
  if (geste === 'lot') {
    const receiver = String(a.receiver == null ? '' : a.receiver), c = adistCents(a.prix);
    const items = Array.isArray(a.items) ? [...new Set(a.items.map(String))] : [];
    if (!/^[1-9]\d{0,19}$/.test(receiver) || !Number.isInteger(c) || c < 100 || c >= 10000000 || items.length < 2 || items.length > 10 || items.some((x) => !/^\d{4,15}$/.test(x))) return { refus: 'arguments' };
    return out({ receiver, prix: c / 100, items: items.sort() }, receiver + ':' + items.sort().join('.'));
  }
  if (geste === 'favorisPilote') {
    const quoi = String(a.quoi || '');
    if (!ADIST_PILOTE.includes(quoi)) return { refus: 'arguments' };
    return out({ quoi }, quoi);
  }
  // 23 déc. (`pausetout`) : un seul argument, `on` (true = pause, false = reprendre). Clé : CE sens sur CE compte.
  if (geste === 'pauseTout') {
    if (typeof a.on !== 'boolean') return { refus: 'arguments' };
    return out({ on: a.on }, a.on ? 'pause' : 'reprise');
  }
  return out({}, 'compte');                    // relire : le compte seulement
}
// La date après laquelle une commande ne part plus (jamais plus de 24 h après la demande).
function adistFin(d) {
  const dem = Number(d && d.demandeLe) || 0;
  return dem ? Math.min(Number(d.expire) || dem + ADIST_MS, dem + ADIST_MS) : 0;
}
// La présence lue d'un navigateur : `allume` seulement si son dernier signe de vie a moins de 3 min.
function adistPresence(row, maintenant) {
  if (!row || !ADIST_RE_PRESENCE.test(String(row.id || ''))) return null;
  const atMs = Number(row.atMs) || 0;
  const app = row.appareil && typeof row.appareil === 'object' ? row.appareil : {};
  const comptes = [];
  for (const c of Array.isArray(row.comptes) ? row.comptes.slice(0, 20) : []) {
    if (c && ADIST_SITES.includes(c.site) && adistCompteOk(c.site, c.id)) comptes.push({ site: c.site, id: String(c.id), nom: String(c.nom || '').slice(0, 60) });
  }
  const retenues = (Array.isArray(row.retenues) ? row.retenues : []).filter((x) => x && ADIST_RE_ID.test(String(x.id || ''))).slice(0, 20).map((x) => ({ id: String(x.id), code: String(x.code || '').slice(0, 30) }));
  return { id: String(row.id).slice(9), atMs, allume: atMs > 0 && maintenant - atMs < ADIST_ALLUME_MS && atMs <= maintenant + 120000, ver: String(row.ver || ''),
    nav: String(app.nav || ''), sys: String(app.systeme || ''), comptes, retenues, enCours: ADIST_RE_ID.test(String(row.enCours || '')) ? String(row.enCours) : '',
    rt: String(row.rt || ''),
    // 5.469 (« Mode ordinateur allumé ») : la veille de CE profil — allumée, sur quel compte, prête ou arrêtée (et pourquoi).
    serveur: row.serveur && typeof row.serveur === 'object' && row.serveur.on === true
      ? { on: true, uid: /^\d{1,20}$/.test(String(row.serveur.uid || '')) ? String(row.serveur.uid) : '', code: String(row.serveur.code || '').slice(0, 20), deconnecte: row.serveur.deconnecte === true } : null,
    // 5.560 (`favorispilote`) : l'envoi aux favoris que mène CE navigateur, tel qu'il l'a posé (aucune lecture Vinted).
    favoris: adistFavorisLu(row.favoris),
    // 15 déc. (`robotfavoris`) : la série de l'agent des favoris par compte, telle que l'extension l'a posée (l'app la relit par
    //   la règle src/robotFavoris.js — `rfLue` — avant de la dire ; une forme inconnue n'est jamais dite).
    agentFavoris: adistAgentLu(row.agentFavoris),
    // (20 déc., ext. 5.728 `relecturefond`) la relecture sans naviguer de chaque compte : des heures et des codes (la règle
    //   src/etatExtension/relecture.js les dit) ; absente ou de forme inconnue ⇒ null (rien n'est dit, jamais une raison inventée).
    relecture: adistRelectureLue(row.relecture) };
}
const ADIST_RE_CLE_RELECTURE = /^(vinted|vestiaire|leboncoin):[A-Za-z0-9_-]{1,64}$/;
const ADIST_CODE_RELECTURE = /^[a-z-]{0,20}$/;
function adistRelectureLue(r) {
  if (!r || typeof r !== 'object' || r.v !== 1 || !r.s || typeof r.s !== 'object' || Array.isArray(r.s)) return null;
  const num = (v) => (Number.isFinite(Number(v)) && Number(v) > 0 ? Number(v) : 0);
  const s = {}, g = {};
  for (const [k, v] of Object.entries(r.s).slice(0, 24)) {
    if (!ADIST_RE_CLE_RELECTURE.test(k) || !v || typeof v !== 'object') continue;
    s[k] = { lu: num(v.lu), prochain: num(v.prochain), code: ADIST_CODE_RELECTURE.test(String(v.code || '')) ? String(v.code || '') : 'muet', jusqua: num(v.jusqua), ...(Number.isInteger(v.n) && v.n >= 0 ? { n: v.n } : {}) };
  }
  for (const [site, v] of Object.entries(r.g && typeof r.g === 'object' ? r.g : {}).slice(0, 3)) {
    if (['vinted', 'vestiaire', 'leboncoin'].includes(site) && v && ADIST_CODE_RELECTURE.test(String(v.code || ''))) g[site] = { code: String(v.code || ''), at: num(v.at) };
  }
  return { v: 1, s, g };
}
function adistAgentLu(l) {
  if (!Array.isArray(l)) return [];
  return l.slice(0, 10).filter((x) => x && /^\d{1,20}$/.test(String(x.uid || '')) && [x.serie, x.avance].some((y) => y && typeof y === 'object' && !Array.isArray(y))).map((x) => ({ uid: String(x.uid), serie: x.serie || null, ...(x.avance && typeof x.avance === 'object' && !Array.isArray(x.avance) ? { avance: x.avance } : {}) }));   // 27 déc. : `avance`, la barre des favoris automatiques
}
// L'envoi aux favoris d'une présence (5.560) : `null` si rien n'est publié (une extension plus ancienne, ou aucun envoi ici).
//   uid      le compte Vinted de l'envoi · actif · fait / total (envoyés / choisis) · cours (n° de notification en cours)
//   pause    '' · 'oui' · 'apres' — SA pause (la fenêtre de vinted.fr ou VRM) · vintedJusqua : la pause posée par Vinted (429/403)
//   verification · attente (code court) · prochain (ms) · fin ('arret', 'fini', 'interrompu'…) · finAt · maj
function adistFavorisLu(f) {
  if (!f || typeof f !== 'object' || !/^\d{1,20}$/.test(String(f.uid || ''))) return null;
  const n = (v) => { const x = Number(v); return Number.isFinite(x) && x > 0 ? Math.round(x) : 0; };
  const code = (v) => String(v == null ? '' : v).replace(/[^a-z_-]/gi, '').slice(0, 24);
  return { uid: String(f.uid), actif: f.actif === true, fait: n(f.fait), total: n(f.total), cours: /^[\w:.-]{1,160}$/.test(String(f.cours || '')) ? String(f.cours) : '',
    pause: f.pause === 'oui' || f.pause === 'apres' ? f.pause : '', vintedJusqua: n(f.vintedJusqua), verification: f.verification === true,
    attente: code(f.attente), prochain: n(f.prochain), fin: code(f.fin), finAt: n(f.finAt), maj: n(f.maj) };
}
// </a-distance-regle>

export { ADIST_PHOTO_MAX, ADIST_PHOTO_OCTETS, ADIST_RE_PHOTO, ADIST_MS, ADIST_PRIS_MS, ADIST_ALLUME_MS, ADIST_REPORTS, ADIST_RE_ID, ADIST_RE_PRESENCE, ADIST_SITES, ADIST_GESTES, ADIST_CONFIRMER, ADIST_ATTENDRE, ADIST_PILOTE, adistFavorisLu,
  adistAttend, adistCompteOk, adistEmpreinte, adistCommande, adistFin, adistPresence };

// ── CÔTÉ APP : la ligne d'une commande neuve ─────────────────────────────────
// `null` ⇒ ce n'est pas une commande permise (rien n'est écrit). `alea` : 8 caractères [a-z0-9].
export function nouvelleCommandeDistance({ geste, site, compte, args = {}, owner, confirme = false, num = '', avant = null, lot = '', maintenant = Date.now(), alea = '' } = {}) {
  if (!owner) return null;
  const data = { v: 1, geste: String(geste || ''), site: String(site || ''), compte: String(compte == null ? '' : compte), args: { ...args }, pour: String(owner), demandeLe: maintenant,
    expire: maintenant + ADIST_MS, etat: 'attente', reports: 0, par: 'app', ...(confirme === true ? { confirme: true } : {}) };
  const c0 = adistCommande({ ...data, empreinte: adistEmpreinte(data) });
  if (c0.refus) return null;
  data.args = c0.args;                           // la forme RANGÉE (texte nettoyé, prix en euros justes)
  data.empreinte = adistEmpreinte(data);
  // À plat pour `meta` (une lecture ne décompresse jamais `data`, §4.4).
  Object.assign(data, { cle: c0.cle, num: String(num || '').slice(0, 12), ...(avant != null && Number.isFinite(Number(avant)) ? { avant: Number(avant) } : {}) });
  // (19 déc.) Le LOT d'une série (« Republier 8 ») : le serveur en fait UNE notification quand la dernière est finie
  // (api/_lib/distance-notif.js) ; hors de l'empreinte (l'extension ne le lit pas, elle le garde en réécrivant la ligne).
  if (/^[a-z0-9]{6,24}$/.test(String(lot || ''))) data.lot = String(lot);
  const suffixe = String(alea || '').toLowerCase().replace(/[^a-z0-9]/g, '').padEnd(8, '0').slice(0, 8);
  return { id: 'cmd_dist_' + maintenant.toString(36) + suffixe, data };
}

// Ce que l'écran dit d'une commande lue (projection scalaire). Une commande encore « en attente » après sa date
// limite est PÉRIMÉE même si aucun ordinateur ne l'a écrite ; prise sans issue depuis 15 min ⇒ « pas sûr ».
//   attente · pris · fait · refuse · incertain · perimee · annulee
export function vueCommandeDistance(l, maintenant = Date.now()) {
  if (!l || typeof l !== 'object' || !ADIST_RE_ID.test(String(l.id || ''))) return null;
  const n = (v) => { const x = Number(v); return v == null || v === '' || !Number.isFinite(x) ? null : x; };
  const brut = String(l.etat || '');
  const dem = n(l.demandeLe) || 0, fin = adistFin({ demandeLe: dem, expire: n(l.expire) });
  let etat = brut;
  if (brut === 'attente' && fin && maintenant > fin) etat = 'perimee';
  else if (brut === 'expiree') etat = 'perimee';
  else if (brut === 'pris' && maintenant - (n(l.prisLe) || dem) > ADIST_PRIS_MS) etat = 'incertain';
  else if (!['attente', 'pris', 'fait', 'refuse', 'incertain', 'annulee'].includes(brut)) etat = 'refuse';
  return { id: String(l.id), geste: String(l.geste || ''), site: String(l.site || ''), compte: String(l.compte || ''), etat, code: String(l.code || ''), raison: String(l.raison || ''),
    num: String(l.num || ''), avant: n(l.avant), apres: n(l.apres), demandeLe: dem, prisLe: n(l.prisLe), finiLe: n(l.finiLe), fin, par: String(l.appareil || ''),
    attend: String(l.attend || ''), pdf: l.pdf === true || l.pdf === 'true', cle: String(l.cle || ''), retour: retourDeCommande(l) };
}
// (11 déc., ext. 5.599 `retourrassurant`) Les champs à plat d'une commande (`retourIssue`, `retourPhrase`…) ⇒ le retour (null s'ils manquent : extension plus ancienne).
export function retourDeCommande(l) {
  if (!l || !l.retourIssue || !l.retourPhrase) return null;
  let vars = {}; try { vars = JSON.parse(l.retourVars || '{}') || {}; } catch (_) { vars = {}; }
  return { v: 1, issue: String(l.retourIssue), action: String(l.retourAction || ''), cause: String(l.retourCause || ''), etat: String(l.retourEtat || ''), phrase: String(l.retourPhrase), geste: String(l.retourGeste || 'aucun'), vars: vars && typeof vars === 'object' ? vars : {} };
}
export const SELECT_DISTANCE = 'id,etat:meta->>etat,geste:meta->>geste,site:meta->>site,compte:meta->>compte,num:meta->>num,avant:meta->>avant,apres:meta->>apres,'
  + 'demandeLe:meta->>demandeLe,expire:meta->>expire,prisLe:meta->>prisLe,finiLe:meta->>finiLe,code:meta->>code,raison:meta->>raison,appareil:meta->>appareil,attend:meta->>attend,pdf:meta->>pdf,cle:meta->>cle'
  // (11 déc., ext. 5.599 `retourrassurant`) le retour de l'action, écrit À PLAT par l'extension (son état RELU après l'échec).
  + ',retourIssue:meta->>retourIssue,retourAction:meta->>retourAction,retourCause:meta->>retourCause,retourEtat:meta->>retourEtat,retourPhrase:meta->>retourPhrase,retourGeste:meta->>retourGeste,retourVars:meta->>retourVars';
// (1er janv. 2027, v25-direct) `robotM`, `robotA` : LA phrase du robot (un code, la sorte, le N°) et son heure — jamais son journal. Elle dit
// « republication en cours » à droite du titre (src/activite/regle.js) ; illisible ou absente ⇒ null.
export function robotEnBref(r) {
  const m = r && r.robotM, at = Number(r && r.robotA) || 0;
  if (!m || typeof m !== 'object' || !/^m_[a-z_]{1,40}$/.test(String(m.cle || '')) || !(at > 0)) return null;
  const v = m.v && typeof m.v === 'object' ? m.v : {};
  return { at, cle: String(m.cle), s: /^[a-z]{1,20}$/.test(String(v.s || '')) ? String(v.s) : '', n: /^[A-Z]{0,2}\d{1,8}$/i.test(String(v.n || '')) ? String(v.n) : '' };
}
export const SELECT_PRESENCE = 'id,atMs:meta->>atMs,ver:meta->>ver,enCours:meta->>enCours,rt:meta->>rt,appareil:data->appareil,comptes:data->comptes,retenues:data->retenues,serveur:data->serveur,favoris:data->favoris,robotM:data->robot->g->m,robotA:data->robot->at,agentFavoris:data->agentFavoris,relecture:data->relecture,serie:data->serie';   // (20 déc., ext. 5.728) la relecture sans naviguer, par compte

// Les quatre groupes de la file (« En attente / En cours / Fait / Refusé »), du plus récent au plus ancien.
export function groupesFile(vues, maintenant = Date.now()) {
  const g = { attente: [], cours: [], fait: [], refuse: [] };
  for (const v of vues || []) {
    if (!v || v.etat === 'annulee') continue;
    if (v.etat === 'attente') g.attente.push(v);
    else if (v.etat === 'pris') g.cours.push(v);
    else if (v.etat === 'fait') { if (maintenant - (v.finiLe || v.demandeLe) < ADIST_MS) g.fait.push(v); }
    else if (maintenant - (v.finiLe || v.fin || v.demandeLe) < ADIST_MS) g.refuse.push(v);   // refusé · pas sûr · périmé
  }
  for (const k of Object.keys(g)) g[k].sort((a, b) => b.demandeLe - a.demandeLe);
  return g;
}

// L'ÉTAT DES ORDINATEURS, et D'OÙ partirait un geste pour un compte.
//   `presences` : undefined (on lit) · null (pas su) · liste de `adistPresence`.
// Rend { niveau, allumes, eteints, dernier } — niveau : lecture · passu · aucun · eteint · allume.
export function etatOrdinateurs(presences, maintenant = Date.now()) {
  if (presences === undefined) return { niveau: 'lecture', allumes: [], eteints: [], dernier: null };
  if (presences === null) return { niveau: 'passu', allumes: [], eteints: [], dernier: null };
  const l = presences.filter(Boolean).sort((a, b) => b.atMs - a.atMs);
  const allumes = l.filter((p) => p.allume), eteints = l.filter((p) => !p.allume);
  return { niveau: !l.length ? 'aucun' : allumes.length ? 'allume' : 'eteint', allumes, eteints, dernier: l[0] || null };
}
// L'ordinateur ALLUMÉ qui a CE compte ouvert, sinon un ordinateur allumé (il ouvrira l'onglet de travail Vinted s'il est
// connecté sur ce compte), sinon null. Rien n'est promis : c'est l'extension qui revérifie le compte au moment du geste.
export function ordinateurPour(presences, site, compte) {
  const l = (presences || []).filter((p) => p && p.allume).sort((a, b) => b.atMs - a.atMs);
  const avec = l.find((p) => p.comptes.some((c) => c.site === site && c.id === String(compte)));
  if (avec) return { p: avec, ouvert: true };
  return l[0] ? { p: l[0], ouvert: false } : null;
}

// ── ENTRÉES / SORTIES (la base du vendeur, RLS) — `dep` donné par l'app ──────
//   dep.base, dep.entetes(x), dep.ligne(l) (`withOwner`), dep.conflit, dep.fetch?
const enc = encodeURIComponent;
// Chaque lecture porte un `signal` (10 s au plus) : elle ne passe JAMAIS par la mémoire des lectures identiques de l'app
// (src/lecturesPartagees.js — une lecture annulable passe telle quelle). L'extension écrit ces lignes sans passer par
// l'app : une réponse gardée (2 s) pourrait montrer « en attente » juste après que l'ordinateur l'a prise. Précaution.
// (24 nov., main-vert) Par `signalDelai` (src/compatSafari.js) : sous Safari < 16 il n'y avait AUCUN signal (la lecture
// passait alors par la mémoire de 2 s) ; maintenant un AbortController + minuteur, partout.
const signalFrais = () => { try { return signalDelai(10000); } catch (_) { return undefined; } };
async function appel(dep, chemin, init) {
  const i = Object.assign({}, init || {});
  if (!i.signal) { const s = signalFrais(); if (s) i.signal = s; }
  try { const r = await (dep.fetch || fetch)(`${dep.base}/${chemin}`, i); return r && r.ok ? r : null; } catch (_) { return null; }
}
export { signalFrais };
// (23 déc., « À distance » à 9,99 €) La même requête, sa réponse rendue telle quelle (ok ou non) : le refus de la base (403, une
// offre sans écriture directe) se distingue d'une panne. `null` = pas de réponse.
async function appelBrut(dep, chemin, init) {
  const i = Object.assign({}, init || {});
  if (!i.signal) { const s = signalFrais(); if (s) i.signal = s; }
  try { return (await (dep.fetch || fetch)(`${dep.base}/${chemin}`, i)) || null; } catch (_) { return null; }
}
// La route du serveur (même origine que l'app ; `dep.route` dans un banc). Rend { status, j } ou null.
async function appelRoute(dep, mode, corps) {
  const url = (dep.route || '/api/compte') + '?mode=' + mode;
  const s = signalFrais();
  try {
    const r = await (dep.fetch || fetch)(url, Object.assign({ method: 'POST', headers: dep.entetes({ 'Content-Type': 'application/json' }), body: JSON.stringify(corps) }, s ? { signal: s } : {}));
    if (!r) return null;
    let j = null; try { j = await r.json(); } catch (_) { j = null; }
    return { status: r.status, j };
  } catch (_) { return null; }
}
async function json(r) { if (!r) return null; try { const x = await r.json(); return Array.isArray(x) ? x : null; } catch (_) { return null; } }
export async function lireCommandesDistance(dep, maintenant = Date.now()) {
  const rows = await json(await appel(dep, `app_data?id=like.cmd_dist_*&select=${SELECT_DISTANCE}&order=id.desc&limit=80`, { headers: dep.entetes(), cache: 'no-store' }));
  return rows ? rows.map((l) => vueCommandeDistance(l, maintenant)).filter(Boolean) : null;
}
export async function lireUneCommande(dep, id, maintenant = Date.now()) {
  if (!ADIST_RE_ID.test(String(id || ''))) return null;
  const rows = await json(await appel(dep, `app_data?id=eq.${enc(id)}&select=${SELECT_DISTANCE}`, { headers: dep.entetes(), cache: 'no-store' }));
  return rows ? (rows[0] ? vueCommandeDistance(rows[0], maintenant) : { absente: true }) : null;
}
// (25 nov., budget-vitesse) UNE lecture des présences partagée : la porte d'« agir » (App.jsx `SourceAgir`) et « À distance » la
// demandaient chacune au même moment (lecture en double). Une lecture en cours sert tous ceux qui la demandent ; une lecture
// RÉUSSIE sert 5 s ; une lecture ratée (null, « pas su ») n'est jamais gardée.
let presencesEnCours = null, presencesLues = null, presencesSignal = 0;
// (2 janv. 2027, en direct) Une présence vient de changer : la liste gardée 5 s ne vaut plus, ni celle dont la lecture était déjà partie.
if (typeof window !== 'undefined' && window.addEventListener) window.addEventListener('vrm:ligne', (e) => { const d = e && e.detail; if (d && /^presence/.test(String(d.id || ''))) { presencesLues = null; presencesSignal += 1; } }, true);
export const PRESENCES_ORDRE = 'meta->>atMs.desc.nullslast,id.asc';   // `atMs` : 13 chiffres ⇒ l'ordre du texte est celui du nombre
export const PRESENCES_MAX = 50;
export async function lirePresences(dep, maintenant = Date.now()) {
  let rows;
  if (presencesLues && Date.now() - presencesLues.at < 5000) rows = presencesLues.rows;
  else {
    if (!presencesEnCours) {
      // (30 nov., fiabilite-donnees) LES PLUS RÉCENTES D'ABORD. Une présence n'est jamais effacée (chaque navigateur, chaque
      // profil Chrome qui a porté l'extension garde SA ligne) : sans ordre, `limit` rendait N lignes AU HASARD de la table —
      // au-delà, l'ordinateur allumé pouvait manquer (« aucun ordinateur allumé », geste éteint) alors qu'il tournait.
      // Allumé = vu il y a moins de 3 min : les éteintes ferment la liste, jamais une allumée.
      const signal = presencesSignal;
      presencesEnCours = (async () => json(await appel(dep, `app_data?id=like.presence_*&select=${SELECT_PRESENCE}&order=${PRESENCES_ORDRE}&limit=${PRESENCES_MAX}`, { headers: dep.entetes(), cache: 'no-store' })))()
        .then((r) => { if (Array.isArray(r) && signal === presencesSignal) presencesLues = { at: Date.now(), rows: r }; return r; }, () => null)
        .finally(() => { presencesEnCours = null; });
    }
    rows = await presencesEnCours;
  }
  return rows ? rows.map((r) => { const p = adistPresence(r, maintenant); return p ? { ...p, robot: robotEnBref(r), serie: r.serie && typeof r.serie === 'object' ? r.serie : null } : p; }).filter(Boolean) : null;
}
// Dépose UNE commande. Une commande qui attend déjà pour le MÊME geste sur la MÊME chose (`cle`) n'est pas doublée :
// la plus ancienne reste (rien n'est écrit, elle est rendue). Rend { id, data } ou { deja } ou null (pas su ⇒ rien écrit).
export async function deposerCommandeDistance(dep, commande, maintenant = Date.now()) {
  if (!commande || !ADIST_RE_ID.test(String(commande.id || '')) || !commande.data) return null;
  const cle = String(commande.data.cle || '');
  const avant = await json(await appel(dep, `app_data?id=like.cmd_dist_*&meta->>cle=eq.${enc(cle)}&meta->>etat=in.(attente,pris)&select=id,etat:meta->>etat,demandeLe:meta->>demandeLe,expire:meta->>expire`, { headers: dep.entetes(), cache: 'no-store' }));
  if (avant === null) return null;
  const vivante = avant.find((l) => { const f = adistFin({ demandeLe: Number(l.demandeLe), expire: Number(l.expire) }); return f && maintenant <= f; });
  if (vivante) return { deja: String(vivante.id) };
  const r = await appelBrut(dep, `app_data?on_conflict=${dep.conflit}`, { method: 'POST',
    headers: dep.entetes({ 'Content-Type': 'application/json', Prefer: 'resolution=merge-duplicates,return=minimal' }),
    body: JSON.stringify([dep.ligne({ id: commande.id, data: commande.data })]) });
  if (r && r.ok) return commande;
  // (23 déc.) La base refuse (9,99 € et Gratuit n'écrivent pas eux-mêmes) ⇒ la route des lignes de geste, qui revérifie la
  // commande (règle commune, vendeur, offre). Gratuit : { refus: 'offre', phrase } — dit, jamais « envoyé ».
  if (!r || r.status !== 403) return null;
  const s = await appelRoute(dep, 'lignes-geste', { lignes: [{ id: commande.id, data: commande.data }] });
  if (s && s.status === 403 && s.j && s.j.raison === 'offre') return { refus: 'offre', phrase: String(s.j.phrase || '') };
  return s && s.status === 200 && s.j && s.j.ok === true && Array.isArray(s.j.acceptees) && s.j.acceptees.includes(commande.id) ? commande : null;
}
// Annule SOUS CONDITION (elle doit encore attendre). true · false (prise entre-temps) · null (pas su).
export async function annulerCommandeDistance(dep, id, maintenant = Date.now()) {
  if (!ADIST_RE_ID.test(String(id || ''))) return false;
  const lue = await json(await appel(dep, `app_data?id=eq.${enc(id)}&select=data`, { headers: dep.entetes(), cache: 'no-store' }));
  if (!lue) return null;
  const d = lue[0] && lue[0].data;
  if (!d || typeof d !== 'object' || d.etat !== 'attente') return false;
  const data = { ...d, etat: 'annulee', finiLe: maintenant };
  const brut = await appelBrut(dep, `app_data?id=eq.${enc(id)}&meta->>etat=eq.attente&select=id`, { method: 'PATCH',
    headers: dep.entetes({ 'Content-Type': 'application/json', Prefer: 'return=representation' }),
    body: JSON.stringify({ data, updated_at: new Date(maintenant).toISOString() }) });
  // (23 déc.) La base refuse (9,99 €) ⇒ le même passage demandé au serveur, en comparer-et-échanger (« attente » → « annulee »).
  if (brut && brut.status === 403) {
    const s = await appelRoute(dep, 'commande-etat', { id, de: 'attente', data });
    if (!s || !s.j) return null;
    if (s.status === 200 && s.j.ok === true) return s.j.ecrit === true;
    return s.status === 400 || s.status === 403 || s.status === 404 ? false : null;
  }
  const r = await json(brut && brut.ok ? brut : null);
  return r ? r.length > 0 : null;
}

// ── LE MIROIR D'UN COMPTE VINTED (lectures légères, aucune écriture) ─────────
// La boîte : les 20 premières conversations, projetées champ par champ (jamais `select=data` : la ligne pèse ~60 Ko).
export const MIROIR_CONV_N = 20;
export function selectBoite(n = MIROIR_CONV_N) {
  // Un INDEX de tableau (le 2e paramètre d'Array.from), jamais un identifiant : audit-chemin-json-guillemets.
  // Les alias (i0, u0, t0, d0, l0…) sont lus par `conversationsDe` : l'ordre des colonnes n'y change rien.
  return ['cap:data->>capturedAt',
    ...Array.from({ length: n }, (_, i) => `i${i}:data->payload->conversations->${i}->>id`),
    ...Array.from({ length: n }, (_, i) => `u${i}:data->payload->conversations->${i}->>unread`),
    ...Array.from({ length: n }, (_, i) => `t${i}:data->payload->conversations->${i}->>updated_at`),
    ...Array.from({ length: n }, (_, i) => `d${i}:data->payload->conversations->${i}->>description`),
    ...Array.from({ length: n }, (_, i) => `l${i}:data->payload->conversations->${i}->opposite_user->>login`)].join(',');
}
export function conversationsDe(row, n = MIROIR_CONV_N) {
  if (!row || typeof row !== 'object') return null;
  const out = [];
  for (let i = 0; i < n; i++) {
    const id = row['i' + i];
    if (!adistConv(id)) continue;
    out.push({ id: String(id), nonLu: row['u' + i] === true || row['u' + i] === 'true', at: Date.parse(String(row['t' + i] || '')) || null,
      texte: String(row['d' + i] || '').slice(0, 160), qui: String(row['l' + i] || '').slice(0, 60) });
  }
  return { capte: Date.parse(String(row.cap || '')) || null, conversations: out };
}
// Une offre « en attente » : `current` et le statut 10 (OFFRE_EN_ATTENTE de l'extension ; mesuré : 10 · 20 · 30 · 40).
// Le fil d'UNE conversation (`harvest_{uid}_conv_{id}`, ~3 Ko) : messages, offres (une offre en cours se tranche ICI).
export const SELECT_FIL = 'cap:data->>capturedAt,msgs:data->payload->conversation->messages,tx:data->payload->conversation->transaction->>id,'
  + 'item:data->payload->conversation->transaction->>item_id,qui:data->payload->conversation->opposite_user->>login,repondre:data->payload->conversation->>allow_reply';
export function filDe(row, uid) {
  if (!row || typeof row !== 'object') return null;
  const messages = [];
  for (const m of Array.isArray(row.msgs) ? row.msgs.slice(-60) : []) {
    const e = m && m.entity && typeof m.entity === 'object' ? m.entity : {};
    const at = Number(m && m.created_at_ts) ? Number(m.created_at_ts) * (Number(m.created_at_ts) < 1e12 ? 1000 : 1) : null;
    if (m && m.entity_type === 'message') messages.push({ sorte: 'message', id: String(e.id || ''), texte: String(e.body || '').slice(0, 2000), moi: String(e.user_id || '') === String(uid), at });
    else if (m && m.entity_type === 'offer_request_message') {
      const prix = Number(e.price && typeof e.price === 'object' ? e.price.amount : e.price);
      messages.push({ sorte: 'offre', id: String(e.offer_request_id || ''), tx: String(e.transaction_id || ''), prix: Number.isFinite(prix) ? prix : null,
        statut: String(e.status_title || e.status || ''), courante: e.current === true, enAttente: e.current === true && Number(e.status) === 10, moi: String(e.user_id || '') === String(uid), at });
    }
  }
  return { capte: Date.parse(String(row.cap || '')) || null, tx: adistNum(row.tx) ? String(row.tx) : '', item: /^\d{4,15}$/.test(String(row.item || '')) ? String(row.item) : '',
    qui: String(row.qui || ''), peutRepondre: row.repondre !== false && row.repondre !== 'false', messages };
}

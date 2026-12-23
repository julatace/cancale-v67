// ════════════════════════════════════════════════════════════════════════════
//  LES LECTURES DE L'OUVERTURE PARTENT AVEC LA PAGE, PAS APRÈS L'APP (19 déc., ventes-rapide)
// ════════════════════════════════════════════════════════════════════════════
//  Mesuré (banc ouverture.cjs scénario 11, Ventes, iPhone 390, processeur ×4, 4G lente) : à chaud, l'app (3,2 Mo de JS) met
//  3 à 4 s à s'analyser et s'exécuter ; ses ~70 lectures de la base ne partent QU'APRÈS, puis elles attendent chacune un
//  aller-retour — l'écran attendait ses comptes et son nuage jusqu'à 5,2 s, sa carte du mois jusqu'à 6,9 s.
//
//  ⇒ Ici, dans le fichier d'ENTRÉE (src/main.jsx, avant l'app) : les lectures GET de la base que CET écran a faites à la
//    dernière ouverture, pour CE vendeur sur CET appareil, partent tout de suite — avec SA session. Quand l'app demande la
//    MÊME lecture (même adresse, même jeton, mêmes en-têtes qui changent la réponse), elle reçoit cette réponse au lieu d'en
//    lancer une nouvelle. Rien d'autre ne change : mêmes adresses, mêmes réponses, mêmes règles (chaque couche de l'app —
//    lecturesPartagees, memoireLectures, porteHorsLigne… — enveloppe CE fetch et voit la réponse comme venue du réseau).
//
//  ⚠️ CE QUI NE DOIT JAMAIS ARRIVER, et ce qui l'empêche :
//   · « pas su » pris pour une réponse : une lecture d'avance RATÉE (réseau, statut ≠ 2xx) n'est jamais rendue — l'app
//     relance la sienne, et c'est elle qui décide (§4.1, « une lecture ratée n'écrit rien » reste la règle de l'app) ;
//   · une réponse d'avant une écriture : TOUTE écriture vers la base (POST, PATCH, DELETE…) et tout signal de l'extension
//     (`vrm:ext`) jettent les lectures d'avance pas encore prises ; au-delà de `AVANCE_MAX_MS`, elles sont jetées aussi ;
//   · un autre vendeur : la liste est rangée sous l'uid de la session, et la lecture d'avance porte le jeton de CETTE session ;
//     une demande de l'app avec un autre jeton (renouvelé, autre compte) ne la rejoint jamais (la clé porte l'en-tête) ;
//   · une lecture avant la double vérification ou sans session valide : rien ne part (jeton absent, qui expire dans la minute,
//     double vérification pas passée — la règle de `etatMfa` d'App.jsx, sans le cas « à vérifier ») ;
//   · une lecture annulable (`signal`), une lecture `no-store` (la ligne fraîche avant une écriture) ou un `Request` : passe
//     telle quelle, jamais servie d'avance (une `no-store` jette en plus la lecture d'avance de la même demande) ;
//   · une adresse qui change à chaque fois (une date, un horodatage) : jamais apprise ;
//   · une lecture servie deux fois : chaque lecture d'avance ne sert qu'UNE demande (les suivantes partent sur le réseau,
//     ou rejoignent la première par lecturesPartagees comme avant).
//  Rien n'est gardé d'autre que la LISTE des adresses (localStorage, préfixe `vrm_` : effacée à la déconnexion).
//  Garde : scripts/audit-lectures-avance.cjs.
// ════════════════════════════════════════════════════════════════════════════

export const AVANCE_MAX_MS = 15000;     // une lecture d'avance pas prise après ce délai est jetée
export const APPRENDRE_MS = 9000;       // les lectures apprises : celles parties dans les 9 s après la première
export const MAX_ADRESSES = 100;
export const CLE_AVANCE = 'vrm_avance:';
const ENTETES = ['apikey', 'range', 'range-unit', 'prefer', 'accept', 'accept-profile', 'x-vrm-equipe'];
// Une adresse qui porte une date ou un horodatage change d'une ouverture à l'autre : jamais apprise.
const CHANGEANTE = /\d{4}-\d{2}-\d{2}T\d{2}|=\d{13}(?:&|$)|[?&]_v=|%22\d{4}-\d{2}-\d{2}/i;

const lireEntete = (h, nom) => {
  if (!h) return '';
  try {
    if (typeof Headers !== 'undefined' && h instanceof Headers) return h.get(nom) || '';
    if (Array.isArray(h)) { const p = h.find((x) => x && String(x[0]).toLowerCase() === nom); return p ? String(p[1]) : ''; }
    for (const k of Object.keys(h)) if (k.toLowerCase() === nom) return String(h[k]);
  } catch (_) {}
  return '';
};
const cle = (url, auth, entetes) => [url, auth, ...ENTETES.map((n) => entetes[n] || '')].join('\n');

// La session de l'appareil, telle que l'app la lira (`vrm_session`) — seulement si une lecture peut partir maintenant.
function aalDuJeton(tok) {
  try {
    const p = String(tok || '').split('.')[1];
    if (!p) return null;
    const b = p.replace(/-/g, '+').replace(/_/g, '/');
    const j = JSON.parse(atob(b + '='.repeat((4 - (b.length % 4)) % 4)));
    return typeof j.aal === 'string' ? j.aal : null;
  } catch (_) { return null; }
}
export function sessionPourAvance(stock, maintenant = Date.now()) {
  try {
    const s = JSON.parse((stock && stock.getItem('vrm_session')) || 'null');
    const uid = s && s.user && typeof s.user.id === 'string' ? s.user.id : '';
    const tok = s && typeof s.access_token === 'string' ? s.access_token : '';
    if (!uid || !tok) return null;
    // Le jeton sera renouvelé par l'app dans la minute : l'en-tête ne serait pas le sien.
    if (!(Number(s.expires_at) > maintenant + 60000)) return null;
    // La double vérification (App.jsx `etatMfa`) : « ok » seulement — « code » et « à vérifier » ne lisent rien.
    const mfaOk = aalDuJeton(tok) === 'aal2' || (Array.isArray(s.totp) && s.totp.length === 0);
    if (!mfaOk) return null;
    // L'app s'est déjà ouverte en entier pour lui sur cet appareil (les mêmes traces que l'ouverture instantanée).
    if (!['vrm_porte_ok_', 'vrm_abo_dernier_'].every((p) => !!stock.getItem(p + uid))) return null;
    return { uid, auth: 'Bearer ' + tok };
  } catch (_) { return null; }
}
export const cleListe = (uid, ecran) => CLE_AVANCE + String(uid).replace(/[^\w-]/g, '').slice(0, 64) + ':' + (String(ecran || '').replace(/[^\w-]/g, '').slice(0, 24) || '-');
export const ecranDeAdresse = (search) => { try { const m = /[?&]tab=([^&]*)/.exec(String(search || '')); return m ? decodeURIComponent(m[1]) : ''; } catch (_) { return ''; } };

// La liste rangée : `{ a: [lectures de la dernière ouverture], b: [celles de l'ouverture d'avant] }`. Seules les lectures
// présentes dans LES DEUX repartent d'avance : une lecture qui ne revient pas d'une ouverture à l'autre (la première ouverture
// sur l'appareil télécharge toutes les commandes, les suivantes seulement leurs versions et les lignes changées — src/copieLignes.js ;
// une liste d'identifiants qui change) ne part jamais pour rien.
const cleAdresse = (x) => x.u + '\n' + ENTETES.map((n) => (x.h && x.h[n]) || '').join('\n');
const valide = (debut) => (x) => x && typeof x.u === 'string' && x.u.indexOf(debut) === 0 && !CHANGEANTE.test(x.u) && x.h && typeof x.h === 'object';
export function lireRangee(stock, uid, ecran) {
  try { const o = JSON.parse(stock.getItem(cleListe(uid, ecran)) || 'null'); return o && Array.isArray(o.a) ? { a: o.a, b: Array.isArray(o.b) ? o.b : [] } : null; } catch (_) { return null; }
}
export function listeApprise(stock, uid, ecran, base) {
  const o = lireRangee(stock, uid, ecran); if (!o) return [];
  const debut = String(base || '').replace(/\/+$/, '') + '/rest/v1/';
  const avant = new Set(o.b.filter(valide(debut)).map(cleAdresse));
  return o.a.filter(valide(debut)).filter((x) => avant.has(cleAdresse(x))).slice(0, MAX_ADRESSES);
}

// L'enveloppe de `fetch` : `fetchOrig` est le fetch du navigateur. `opts` : { base, stock, ecran, maintenant, planifier }.
export function creerLecturesAvance(fetchOrig, opts = {}) {
  const base = String(opts.base || '').replace(/\/+$/, '');
  const debut = base + '/rest/v1/';
  const stock = opts.stock || null;
  const maintenant = opts.maintenant || (() => Date.now());
  const planifier = opts.planifier || ((f, ms) => setTimeout(f, ms));
  const session = opts.session !== undefined ? opts.session : sessionPourAvance(stock, maintenant());
  const ecran = opts.ecran || '';
  const enAvance = new Map();   // clé → { p, at }
  const etat = { parties: 0, prises: 0, jetees: 0, apprises: 0 };
  const jeterTout = () => { etat.jetees += enAvance.size; enAvance.clear(); };

  // 1) Ce que l'écran a lu la dernière fois part maintenant.
  if (session && base) {
    for (const x of listeApprise(stock, session.uid, ecran, base)) {
      const h = {}; for (const n of ENTETES) if (x.h[n]) h[n] = String(x.h[n]);
      const k = cle(x.u, session.auth, h);
      if (enAvance.has(k)) continue;
      let p;
      try { p = Promise.resolve(fetchOrig(x.u, { headers: { ...h, Authorization: session.auth }, cache: 'no-store' })); } catch (_) { continue; }
      p.catch(() => {});
      enAvance.set(k, { p, at: maintenant() });
      etat.parties++;
    }
  }

  // 2) Ce que l'app lit à cette ouverture est appris pour la suivante.
  const appris = [];
  let premiere = null, rangee = false, ferme = false;
  const ranger = () => {
    if (rangee || !session || !stock) return;
    rangee = true;
    try {
      const vus = new Set(); const l = [];
      for (const a of appris) { if (!a.ok) continue; const k = a.u + '\n' + JSON.stringify(a.h); if (vus.has(k)) continue; vus.add(k); l.push({ u: a.u, h: a.h }); if (l.length >= MAX_ADRESSES) break; }
      etat.apprises = l.length;
      const avant = lireRangee(stock, session.uid, ecran);
      stock.setItem(cleListe(session.uid, ecran), JSON.stringify({ a: l, b: avant ? avant.a.slice(0, MAX_ADRESSES) : [] }));
    } catch (_) {}
  };

  const f = function (input, init) {
    let url = null, methode = 'GET';
    try {
      if (typeof Request !== 'undefined' && input instanceof Request) { methode = String(input.method || 'GET').toUpperCase(); if (methode !== 'GET' && methode !== 'HEAD' && String(input.url || '').indexOf(debut) === 0) jeterTout(); return fetchOrig(input, init); }
      url = typeof input === 'string' ? input : (typeof URL !== 'undefined' && input instanceof URL ? input.href : null);
      methode = String((init && init.method) || 'GET').toUpperCase();
    } catch (_) { return fetchOrig(input, init); }
    if (!url || !base || url.indexOf(debut) !== 0) return fetchOrig(input, init);
    if (methode !== 'GET') { if (methode !== 'HEAD') jeterTout(); return fetchOrig(input, init); }
    const hs = (init && init.headers) || null;
    const auth = lireEntete(hs, 'authorization');
    const h = {}; for (const n of ENTETES) { const v = lireEntete(hs, n); if (v) h[n] = v; }
    const annulable = !!(init && init.signal);
    // Une lecture `no-store` veut la ligne FRAÎCHE (la relecture avant une écriture, `lireNuageComplet`) : jamais servie
    // d'avance, jamais apprise ; la lecture d'avance de la même demande est jetée (une lecture plus tardive ne recevra
    // jamais une réponse plus ancienne que celle-ci).
    const fraiche = !!(init && init.cache === 'no-store');
    if (fraiche) { const k = cle(url, auth, h); if (enAvance.delete(k)) etat.jetees++; return fetchOrig(input, init); }
    const p = servir(url, auth, h, annulable, () => fetchOrig(input, init));
    // Apprendre (seulement les lectures du vendeur de la session, jamais une adresse qui change).
    if (session && !rangee && !ferme && auth === session.auth && !annulable && !CHANGEANTE.test(url)) {
      const t = maintenant();
      if (premiere == null) { premiere = t; planifier(ranger, APPRENDRE_MS + 1500); }
      if (t - premiere <= APPRENDRE_MS && appris.length < MAX_ADRESSES * 2) {
        const a = { u: url, h, ok: false }; appris.push(a);
        Promise.resolve(p).then((r) => { a.ok = !!(r && r.ok); }, () => {});
      }
    }
    return p;
  };
  // Une demande qui correspond à une lecture d'avance la prend (une fois) ; sinon, ou si elle a raté, `partir()`.
  function servir(url, auth, h, annulable, partir) {
    if (annulable || !enAvance.size) return partir();
    const k = cle(url, auth, h);
    const e = enAvance.get(k);
    if (!e) return partir();
    enAvance.delete(k);
    if (maintenant() - e.at > AVANCE_MAX_MS) { etat.jetees++; return partir(); }
    etat.prises++;
    let lance = null;
    const reseau = () => (lance || (lance = partir()));
    return e.p.then((r) => (r && r.ok ? r : reseau()), () => reseau());
  }
  // Le « partir » ci-dessus n'est appelé qu'une fois (un raté ⇒ UNE lecture de l'app, la sienne).
  // L'écran montré est PRÊT (src/lecturesEcran.js `noterEcranPret`) : ce qu'il a lu jusque-là est ce qui compte ; les lectures
  // parties après (celles des autres écrans, retenues jusqu'à ce moment) ne sont pas apprises. Rangé quand elles ont répondu.
  const ecranPret = () => { if (ferme || rangee) return; ferme = true; if (premiere != null) planifier(ranger, 2000); };
  return { fetch: f, jeterTout, etat, ranger, ecranPret, enAvance: () => enAvance.size };
}

export function installerLecturesAvance({ base } = {}) {
  try {
    if (typeof window === 'undefined' || typeof window.fetch !== 'function' || window.__vrmLecturesAvance) return null;
    const la = creerLecturesAvance(window.fetch.bind(window), { base, stock: window.localStorage, ecran: ecranDeAdresse(window.location.search) });
    window.__vrmLecturesAvance = la;
    window.fetch = la.fetch;
    window.addEventListener('vrm:ext', () => la.jeterTout());
    try { setTimeout(() => la.jeterTout(), AVANCE_MAX_MS + 100); } catch (_) {}
    return la;
  } catch (_) { return null; }
}

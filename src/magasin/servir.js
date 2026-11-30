// ════════════════════════════════════════════════════════════════════════════
//  LE MAGASIN SERT LES LECTURES DE SES FAMILLES (30 nov., lot S1a « magasin local »)
// ════════════════════════════════════════════════════════════════════════════
//  Posé sur `window.fetch` JUSTE AU-DESSUS du partage des lectures (src/lecturesPartagees.js) : une lecture GET d'une
//  ligne d'une famille (src/magasin/familles.js), sous N'IMPORTE QUELLE projection simple (src/magasin/projection.js),
//  est servie depuis UNE lecture large de la famille — une requête au lieu de 5 à 8. Les lecteurs d'aujourd'hui
//  (une vingtaine d'endroits du code) ne changent pas : même adresse, même réponse, au champ près.
//
//  ⚠️ CE QUI GARDE LES RÈGLES DU DOSSIER (§4, §5) :
//   · on ne sert QUE des valeurs relues du serveur (`source:'serveur'`) dans la fenêtre de fraîcheur du partage des
//     lignes des sites (`FENETRE_FOND_MS`, 15 s, la même qu'aujourd'hui pour ces lignes) ; une copie de l'appareil
//     n'est JAMAIS servie à une lecture : une écriture vers le serveur part toujours d'une valeur relue ;
//   · une ÉCRITURE de l'une de ces lignes (au départ et au retour), une route de l'app qui écrit, ou un signal de
//     l'extension (`vrm:ext`) périment la famille : la lecture suivante repart sur le réseau — ce sont les mêmes
//     évènements que ceux du partage, reçus par son `abonner` (une seule source de vérité pour « périmé ») ;
//   · une lecture large RATÉE (statut ≠ 2xx, réseau, forme inattendue) n'écrit RIEN dans le magasin ; ceux qui
//     l'attendaient reçoivent l'échec tel quel (comme le partage le fait pour une lecture identique en vol), et la
//     lecture suivante réessaie : « pas su » reste « pas su » ;
//   · une lecture partie AVANT une péremption ne sert plus personne après elle (génération), et sa réponse, plus
//     vieille, ne remplace pas une réponse partie après (`plusRiche`, ordre de départ) ;
//   · deux sessions ne se mélangent pas : le magasin est vidé quand l'en-tête d'autorisation change de compte
//     (l'identifiant `sub` du jeton ; à défaut l'en-tête entier) ; `Range`, `Prefer`, `x-vrm-equipe`, un `Accept`
//     particulier, un `signal` d'appelant, un corps, un `Request` ⇒ la lecture passe telle quelle.
// ════════════════════════════════════════════════════════════════════════════
import { analyser, projeter, cheminLarge, lignesDeLarge, groupesDe } from './projection.js';
import { FAMILLES } from './familles.js';
import { magasinApp } from './magasin.js';

export const FENETRE_MAGASIN_MS = 15000;   // = FENETRE_FOND_MS de src/lecturesPartagees.js (lignes des sites)

const lireEntete = (h, nom) => {
  if (!h) return '';
  try {
    if (typeof Headers !== 'undefined' && h instanceof Headers) return h.get(nom) || '';
    if (Array.isArray(h)) { const p = h.find((x) => x && String(x[0]).toLowerCase() === nom); return p ? String(p[1]) : ''; }
    for (const k of Object.keys(h)) if (k.toLowerCase() === nom) return String(h[k]);
  } catch (_) {}
  return '';
};

// Le compte d'une session : `sub` du jeton (stable quand le jeton se renouvelle), sinon l'en-tête entier.
export function compteDeSession(auth) {
  const a = String(auth || '');
  const m = /^Bearer\s+[^.]+\.([^.]+)\.[^.]*$/i.exec(a);
  if (m) {
    try {
      const b = m[1].replace(/-/g, '+').replace(/_/g, '/');
      const txt = typeof atob === 'function' ? atob(b + '==='.slice((b.length + 3) % 4)) : Buffer.from(b, 'base64').toString('utf8');
      const p = JSON.parse(txt);
      if (p && typeof p.sub === 'string' && p.sub) return 'sub:' + p.sub;
    } catch (_) {}
  }
  return 'h:' + a;
}

export function creerServeurMagasin(suivant, base, opts = {}) {
  const magasin = opts.magasin || magasinApp();
  const familles = opts.familles || FAMILLES;
  const fenetre = opts.fenetre != null ? opts.fenetre : FENETRE_MAGASIN_MS;
  const maintenant = opts.maintenant || (() => Date.now());
  const surRelu = typeof opts.surRelu === 'function' ? opts.surRelu : null;   // (uid, lignes) : la copie de l'appareil
  const prefixe = String(base).replace(/\/+$/, '') + '/rest/v1/';
  // groupe -> { gen, lu: { at, gen } | null, vol: { p, gen } | null, ordre }. Un groupe naît à sa première lecture et
  // s'abonne alors aux péremptions du partage pour SES lignes.
  const etat = new Map();
  const etatDe = (g) => {
    let e = etat.get(g.nom);
    if (!e) {
      e = { gen: 0, lu: null, vol: null, ordre: null };
      etat.set(g.nom, e);
      // Une écriture dont on SAIT les lignes (`info.ids`, la ligne `main` comprise) ne périme que les groupes qui les
      // portent : aucun déclencheur de la base n'écrit une autre ligne (src/lecturesPartagees.js). Sans `info` : périmé.
      if (typeof opts.abonner === 'function') opts.abonner(g.ids.length === 1 ? `app_data?id=eq.${g.ids[0]}` : `app_data?id=in.(${g.ids.join(',')})`, (info) => {
        if (info && Array.isArray(info.ids) && info.ids.length && !info.ids.some((x) => g.ids.includes(String(x)))) return;
        perimer(g.nom);
      });
    }
    return e;
  };
  let compte = null, seq = 0;
  const stats = { servies: 0, larges: 0, passees: 0 };
  const perimer = (nom) => { const e = etat.get(nom); if (e) { e.gen++; e.lu = null; } };
  const perimerTout = () => { for (const nom of etat.keys()) perimer(nom); };

  const lireLarge = (g, entetes) => {
    const e = etatDe(g), f = g;
    const monGen = e.gen, monSeq = ++seq;
    stats.larges++;
    const p = Promise.resolve(suivant(prefixe + cheminLarge(f), { headers: entetes })).then(async (r) => {
      if (!r || !r.ok) return { ok: false, r };
      let rows;
      try { rows = await r.clone().json(); } catch (_) { return { ok: false, r }; }
      const m = lignesDeLarge(rows, f);
      if (!m) return { ok: false, r };
      const lu = maintenant();
      // L'ordre des lignes rendu par la base (aucun `order=` : son ordre à elle) — servi tel quel.
      if (e.gen === monGen || !e.ordre) e.ordre = [...m.keys()];
      for (const id of f.ids) magasin.poser(id, m.has(id) ? m.get(id) : null, { source: 'serveur', lu, seq: monSeq });
      if (e.gen === monGen) e.lu = { at: lu, gen: monGen };
      if (surRelu) { try { surRelu(f.ids.map((id) => [id, m.has(id) ? m.get(id) : null]), lu, compte); } catch (_) {} }
      return { ok: true };
    }, (err) => ({ ok: false, err }));
    e.vol = { p, gen: monGen };
    p.then(() => { if (e.vol && e.vol.p === p) e.vol = null; });
    return p;
  };

  const f = function (input, init) {
    const requete = typeof Request !== 'undefined' && input instanceof Request;
    const url = requete ? null : typeof input === 'string' ? input : (typeof URL !== 'undefined' && input instanceof URL ? input.href : null);
    const methode = String((init && init.method) || 'GET').toUpperCase();
    if (url == null || methode !== 'GET' || url.indexOf(prefixe) !== 0) return suivant(input, init);
    if (init && ((init.signal && init.vrmBorne !== true) || init.body != null || (init.cache && init.cache !== 'default'))) { stats.passees++; return suivant(input, init); }
    const h = init && init.headers;
    // Une PREMIÈRE page (`Range: 0-N`, celle de `lireTout`) se sert : ces groupes ont quelques lignes, jamais une page
    // pleine. Toute autre page, une autre unité, `Prefer` (compte exact…) ⇒ telle quelle.
    const plage = lireEntete(h, 'range');
    const mPlage = plage ? /^0-(\d+)$/.exec(plage.trim()) : null;
    if ((plage && !mPlage) || (lireEntete(h, 'range-unit') && lireEntete(h, 'range-unit') !== 'items') || lireEntete(h, 'prefer') || lireEntete(h, 'x-vrm-equipe') || lireEntete(h, 'accept-profile')) { stats.passees++; return suivant(input, init); }
    const acc = lireEntete(h, 'accept');
    if (acc && !/^application\/json\b/i.test(acc) && acc !== '*/*') { stats.passees++; return suivant(input, init); }
    const auth = lireEntete(h, 'authorization');
    const dem = auth ? analyser(url.slice(prefixe.length), familles) : null;
    if (!dem) return suivant(input, init);
    const c = compteDeSession(auth);
    if (compte !== c) { if (compte !== null) magasin.oublier(); compte = c; perimerTout(); }
    const servir = () => {
      const lignes = [];
      for (const g of dem.groupes) {
        const ordre = etatDe(g).ordre || [];
        const ids = dem.ids.filter((id) => g.ids.includes(id)).sort((a, b) => (ordre.indexOf(a) + 1 || 1e9) - (ordre.indexOf(b) + 1 || 1e9));
        for (const id of ids) {
          const x = magasin.lire(id);
          if (x.source !== 'serveur' || x.etat === undefined) return null;
          if (x.etat) lignes.push(x.etat);
        }
      }
      const corps = projeter(lignes, dem);
      if (!corps) return null;
      if (mPlage && corps.length > Number(mPlage[1]) + 1) return null;
      stats.servies++;
      const entetes = { 'content-type': 'application/json; charset=utf-8' };
      if (mPlage) entetes['content-range'] = corps.length ? `0-${corps.length - 1}/*` : '*/*';
      return new Response(JSON.stringify(corps), { status: 200, headers: entetes });
    };
    const fraisDe = (g) => { const e = etatDe(g); return !!(e.lu && e.lu.gen === e.gen && maintenant() - e.lu.at < fenetre); };
    if (dem.groupes.every(fraisDe)) { const rep = servir(); if (rep) return Promise.resolve(rep); stats.passees++; return suivant(input, init); }
    // Une lecture de scalaires seuls ne DÉCLENCHE jamais une lecture large (plus lourde qu'elle) ; elle attend celle qui
    // est déjà EN VOL (mesuré : partie 1 s après, elle arrivait pendant que la réponse large attendait son tour sur le fil).
    const enVol = (g) => { const e = etatDe(g); return !!(e.vol && e.vol.gen === e.gen); };
    if (dem.scalaires && !dem.groupes.every((g) => fraisDe(g) || enVol(g))) { stats.passees++; return suivant(input, init); }
    const vols = dem.groupes.map((g) => { const e = etatDe(g); return fraisDe(g) ? Promise.resolve({ ok: true }) : (e.vol && e.vol.gen === e.gen ? e.vol.p : lireLarge(g, h)); });
    return Promise.all(vols).then((xs) => {
      const rate = xs.find((x) => !x.ok);
      if (!rate) { const rep = servir(); if (rep) return rep; stats.passees++; return suivant(input, init); }
      if (rate.err) throw rate.err;
      return rate.r.clone();
    });
  };
  return { fetch: f, stats, perimer, perimerTout, oublier: () => { magasin.oublier(); perimerTout(); compte = null; } };
}

// Installe la règle sur `window.fetch`, une fois — APRÈS le partage des lectures (il est en dessous : la lecture large
// est bornée et partagée comme toute lecture), AVANT le filtre des comptes supprimés et le jeton frais (au-dessus).
export function installerMagasin(base, opts = {}) {
  try {
    if (typeof window === 'undefined' || typeof window.fetch !== 'function') return null;
    if (window.__vrmMagasin) return window.__vrmMagasin;
    // Sans le partage des lectures, personne ne dirait « périmé » (écriture, signal de l'extension) : pas de magasin.
    const lp = window.__vrmLecturesPartagees;
    if (!lp || typeof lp.abonner !== 'function') return null;
    const s = creerServeurMagasin(window.fetch.bind(window), base, Object.assign({ abonner: lp.abonner }, opts));
    window.fetch = s.fetch;
    window.__vrmMagasin = s;
    return s;
  } catch (_) { return null; }
}

// ════════════════════════════════════════════════════════════════════════════
//  (30 nov., lot S3) LES LECTURES DE TÊTE PARTENT AVANT REACT
// ════════════════════════════════════════════════════════════════════════════
//  Mesuré (banc `iphone-rapide`, 390, ×4, au chaud) : la 1re lecture de ces lignes partait à ~3,3 s, après la coque —
//  alors que la session est connue dès le chargement du code. Ici, dès que le code de l'app est évalué (toutes les
//  couches de `fetch` posées), la lecture LARGE de chaque groupe de tête part par `window.fetch` — c'est-à-dire par
//  TOUTES les couches, comme n'importe quelle lecture : jeton frais, porte hors ligne (ouvert hors ligne ⇒ rien ne
//  part), filtre des comptes supprimés, partage. Sa réponse ne va QUE dans le magasin (en mémoire) : rien n'est
//  affiché ni écrit avant que la coque ait validé la session (la copie de l'appareil n'est gardée que pour un uid
//  connu de la coque) ; une session refusée vide le magasin (`writeSession(null)`) ; un jeton expiré ⇒ la lecture rate,
//  rien n'est posé, les lecteurs relisent comme avant.
export function prechargerMagasin(base, entetes, ids, familles = FAMILLES) {
  try {
    if (typeof window === 'undefined' || !window.__vrmMagasin || typeof window.fetch !== 'function') return 0;
    const g = groupesDe(ids, familles);
    if (!g) return 0;
    const prefixe = String(base).replace(/\/+$/, '') + '/rest/v1/';
    for (const x of g) Promise.resolve(window.fetch(prefixe + cheminLarge(x), { headers: entetes })).then((r) => (r && typeof r.text === 'function' ? r.text() : null)).catch(() => {});
    return g.length;
  } catch (_) { return 0; }
}

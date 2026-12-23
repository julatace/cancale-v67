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

// La forme de la réponse de `GET /api/compte?mode=demarrage` (api/_lib/demarrage.js, `FORME_DEMARRAGE`) : une autre ⇒ refusée.
export const FORME_DEMARRAGE = 'd1';

export const FENETRE_MAGASIN_MS = 15000;
// (4 déc., R8 erreurs de la prod) Après une lecture large RATÉE, pendant ce temps, un lecteur de la famille part avec SA
// lecture (telle quelle, comme avant le magasin) au lieu de relancer la lecture large : mesuré au banc `parcours-erreurs`
// (base en panne, 1512, menu), six à sept lecteurs relançaient chacun la lecture large Leboncoin en 1,5 s. Une
// péremption (écriture, signal de l'extension) ou un autre compte efface l'échec : la lecture large repart aussitôt.
export const ECHEC_LARGE_MS = 5000;
export const DELAI_DEMARRAGE_MS = 8000;   // au-delà, la lecture groupée est abandonnée : chaque groupe relu comme avant   // = FENETRE_FOND_MS de src/lecturesPartagees.js (lignes des sites)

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
      e = { gen: 0, lu: null, vol: null, ordre: null, echec: null };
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
  const stats = { servies: 0, larges: 0, passees: 0, groupees: 0, replis: 0 };
  const perimer = (nom) => { const e = etat.get(nom); if (e) { e.gen++; e.lu = null; } };
  const perimerTout = () => { for (const nom of etat.keys()) perimer(nom); };

  // Pose la réponse d'une lecture large (rangées telles que PostgREST les rend) ; false = forme inattendue, rien posé.
  const poserLarge = (f, rows, monGen, monSeq) => {
    const e = etatDe(f);
    const m = lignesDeLarge(rows, f);
    if (!m) return false;
    const lu = maintenant();
    // L'ordre des lignes rendu par la base (aucun `order=` : son ordre à elle) — servi tel quel.
    if (e.gen === monGen || !e.ordre) e.ordre = [...m.keys()];
    for (const id of f.ids) magasin.poser(id, m.has(id) ? m.get(id) : null, { source: 'serveur', lu, seq: monSeq });
    if (e.gen === monGen) e.lu = { at: lu, gen: monGen };
    if (surRelu) { try { surRelu(f.ids.map((id) => [id, m.has(id) ? m.get(id) : null]), lu, compte); } catch (_) {} }
    return true;
  };
  const lireLarge = (g, entetes) => {
    const e = etatDe(g), f = g;
    const monGen = e.gen, monSeq = ++seq;
    stats.larges++;
    const rate = (x) => { if (e.gen === monGen) e.echec = { at: maintenant(), gen: monGen }; return x; };
    const p = Promise.resolve(suivant(prefixe + cheminLarge(f), { headers: entetes })).then(async (r) => {
      if (!r || !r.ok) return rate({ ok: false, r });
      let rows;
      try { rows = await r.clone().json(); } catch (_) { return rate({ ok: false, r }); }
      if (!poserLarge(f, rows, monGen, monSeq)) return rate({ ok: false, r });
      if (e.gen === monGen) e.echec = null;
      return { ok: true };
    }, (err) => rate({ ok: false, err }));
    e.vol = { p, gen: monGen };
    p.then(() => { if (e.vol && e.vol.p === p) e.vol = null; });
    return p;
  };

  // (5 déc., échelle — banc charge-navigateur) Une écriture a PÉRIMÉ le groupe pendant que sa lecture large était en vol :
  // la réponse attendue peut précéder l'écriture, il faut relire — mais APRÈS elle, jamais en même temps (mesuré : deux
  // lectures larges identiques en vol à l'ouverture, `lbc_accounts`, `lbc_listings…`). Les lecteurs suivants de la même
  // génération attendent cette relecture (une seule).
  const ATTENTE_PERIMEE_MS = 1500;
  const volOuLire = (g, h) => {
    const e = etatDe(g);
    if (e.vol && e.vol.gen === e.gen) return e.vol.p;
    if (!e.vol) return lireLarge(g, h);
    const avant = e.vol.p, monGen = e.gen;
    // Au plus `ATTENTE_PERIMEE_MS` : une vieille lecture lente ne retient jamais la neuve (audit-magasin E).
    const attendre = new Promise((r) => { const t = setTimeout(r, ATTENTE_PERIMEE_MS); Promise.resolve(avant).then(() => { clearTimeout(t); r(); }, () => { clearTimeout(t); r(); }); });
    const p = attendre.then(() => (e.vol && e.vol.p !== p && e.vol.gen === e.gen ? e.vol.p : lireLarge(g, h)));
    e.vol = { p, gen: monGen };
    p.then(() => { if (e.vol && e.vol.p === p) e.vol = null; }, () => { if (e.vol && e.vol.p === p) e.vol = null; });
    return p;
  };
  const fraisDe = (g) => { const e = etatDe(g); return !!(e.lu && e.lu.gen === e.gen && maintenant() - e.lu.at < fenetre); };
  const enVol = (g) => { const e = etatDe(g); return !!(e.vol && e.vol.gen === e.gen); };
  const rateRecemment = (g) => { const e = etatDe(g); return !!(e.echec && e.echec.gen === e.gen && maintenant() - e.echec.at < ECHEC_LARGE_MS); };
  const changerDeCompte = (auth) => { const c = compteDeSession(auth); if (compte !== c) { if (compte !== null) magasin.oublier(); compte = c; perimerTout(); } };

  // (30 nov., lot S4) LA LECTURE GROUPÉE DU DÉMARRAGE : les lectures larges de plusieurs groupes en UNE requête
  // (`demander(ids)` ⇒ la réponse de `GET /api/compte?mode=demarrage`, ou null). Pendant qu'elle est en vol, chaque groupe
  // est « en vol » (un lecteur qui arrive l'attend, aucune lecture en double). Un groupe absent ou en erreur dans la
  // réponse, une réponse ratée, une péremption survenue pendant le vol ⇒ `relire(g)` : la lecture d'aujourd'hui, telle
  // quelle (rien n'est posé d'une réponse ratée). Rend le nombre de groupes demandés.
  const lireGroupes = (groupes, entetes, demander, relire) => {
    const auth = lireEntete(entetes, 'authorization');
    if (!auth || !Array.isArray(groupes) || !groupes.length) return 0;
    changerDeCompte(auth);
    const aLire = groupes.filter((g) => !fraisDe(g) && !enVol(g));
    if (!aLire.length) return 0;
    const reponse = Promise.resolve().then(() => demander(aLire.flatMap((g) => g.ids))).then((j) => (
      j && j.ok === true && j.forme === FORME_DEMARRAGE && j.groupes && typeof j.groupes === 'object' ? j.groupes : null), () => null);
    for (const g of aLire) {
      const e = etatDe(g);
      const monGen = e.gen, monSeq = ++seq;
      const p = reponse.then((gs) => {
        const x = gs && Object.prototype.hasOwnProperty.call(gs, g.nom) ? gs[g.nom] : null;
        if (x && Array.isArray(x.rows) && e.gen === monGen && poserLarge(g, x.rows, monGen, monSeq)) { stats.groupees++; return { ok: true }; }
        stats.replis++;
        if (e.vol && e.vol.p === p) e.vol = null;   // la relecture ne doit pas s'attendre elle-même
        return Promise.resolve().then(() => relire(g)).then((r) => r, (err) => ({ ok: false, err }));
      });
      e.vol = { p, gen: monGen };
      p.then(() => { if (e.vol && e.vol.p === p) e.vol = null; });
    }
    return aLire.length;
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
    changerDeCompte(auth);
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
      // (5 déc.) La même borne quand la page est dans l'adresse (`limit=N`, `offset` absent ou 0 : `analyser`).
      if (dem.limite != null && corps.length > dem.limite) return null;
      stats.servies++;
      const entetes = { 'content-type': 'application/json; charset=utf-8' };
      if (mPlage) entetes['content-range'] = corps.length ? `0-${corps.length - 1}/*` : '*/*';
      return new Response(JSON.stringify(corps), { status: 200, headers: entetes });
    };
    if (dem.groupes.every(fraisDe)) { const rep = servir(); if (rep) return Promise.resolve(rep); stats.passees++; return suivant(input, init); }
    // Une lecture de scalaires seuls ne DÉCLENCHE jamais une lecture large (plus lourde qu'elle) ; elle attend celle qui
    // est déjà EN VOL (mesuré : partie 1 s après, elle arrivait pendant que la réponse large attendait son tour sur le fil).
    if (dem.scalaires && !dem.groupes.every((g) => fraisDe(g) || enVol(g))) { stats.passees++; return suivant(input, init); }
    // Un groupe dont la lecture large vient de rater (et rien en vol) : la lecture part telle quelle, sans relancer la large.
    if (dem.groupes.some((g) => !fraisDe(g) && !enVol(g) && rateRecemment(g))) { stats.passees++; return suivant(input, init); }
    const vols = dem.groupes.map((g) => (fraisDe(g) ? Promise.resolve({ ok: true }) : volOuLire(g, h)));
    return Promise.all(vols).then((xs) => {
      const rate = xs.find((x) => !x.ok);
      if (!rate) { const rep = servir(); if (rep) return rep; stats.passees++; return suivant(input, init); }
      if (rate.err) throw rate.err;
      return rate.r.clone();
    });
  };
  return { fetch: f, stats, perimer, perimerTout, lireGroupes, oublier: () => { magasin.oublier(); perimerTout(); compte = null; } };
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
    // La lecture d'un groupe comme avant : par `window.fetch`, donc par toutes les couches.
    const relire = (x) => Promise.resolve(window.fetch(prefixe + cheminLarge(x), { headers: entetes })).then((r) => {
      if (r && typeof r.clone === 'function') { try { r.clone().text().catch(() => {}); } catch (_) {} }
      return r && r.ok ? { ok: true } : { ok: false, r };
    });
    // (30 nov., lot S4) D'abord UNE requête pour tous les groupes (`mode=demarrage`, au nom de la session : RLS),
    // bornée à 8 s ; ce qu'elle ne rend pas est relu groupe par groupe, comme avant.
    const auth = lireEntete(entetes, 'authorization');
    const demander = (ids) => {
      const ctl = typeof AbortController === 'function' ? new AbortController() : null;
      const t = ctl ? setTimeout(() => ctl.abort(), DELAI_DEMARRAGE_MS) : null;
      return Promise.resolve(window.fetch('/api/compte?mode=demarrage&ids=' + encodeURIComponent(ids.join(',')), { headers: { Authorization: auth }, ...(ctl ? { signal: ctl.signal } : {}) }))
        .then((r) => (r && r.ok ? r.json() : null)).finally(() => { if (t) clearTimeout(t); });
    };
    const n = typeof window.__vrmMagasin.lireGroupes === 'function' && auth ? window.__vrmMagasin.lireGroupes(g, entetes, demander, relire) : -1;
    if (n < 0) for (const x of g) relire(x).catch(() => {});
    return g.length;
  } catch (_) { return 0; }
}

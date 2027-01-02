// ════════════════════════════════════════════════════════════════════════════
//  BANC « PREMIER JOUR » — l'app rendue pour quelqu'un qui n'est PAS Julien.
//
//  L'app va accueillir d'autres vendeurs. Leur tout premier écran disait, le
//  16 septembre, mesuré au rendu :
//      « Bonjour Julien · Rien d'urgent — ta boutique tourne. 👌 »
//      « 🎉 Tout est à jour ! Rien à expédier, rien à retirer »
//  …à quelqu'un dont AUCUN compte n'est branché. Trois affirmations fausses
//  d'affilée : son prénom, l'état de sa boutique, l'état de ses données.
//  C'est « Tout est publié 🎉 » sur une file jamais lue, sur l'écran d'accueil.
//
//  ⚠️ CE BANC N'A BESOIN D'AUCUNE FIXTURE : une installation neuve, c'est une
//  base VIDE. Rien de réel ne transite — il peut donc vivre entièrement dans
//  le dépôt, contrairement aux bancs de `fx/`.
//
//  ⚠️ IL VÉRIFIE LES DEUX SENS. Ne jamais rien fêter est le moyen le plus
//  simple de ne jamais mentir : une boutique branchée et à jour DOIT encore
//  voir « Tout est à jour ». Et une base qui n'a pas répondu ne doit jamais
//  déclencher « installe l'extension » — ce serait le dire à quelqu'un qui a
//  neuf comptes (mensonge du 10 septembre, retourné).
// ════════════════════════════════════════════════════════════════════════════
const { chromium } = require('playwright');
const { metaVersData } = require('./_meta.cjs');
const { servir } = require('./_minipgrest.cjs');
const http = require('http'), fs = require('fs'), path = require('path');

const DIST = process.env.BANC_DIST || path.join(__dirname, '..', '..', 'dist');   // ⚠️ JAMAIS un chemin
// absolu : la méthode de preuve (§6.1) copie le banc dans /tmp/avN et le lance
// DEPUIS cet arbre. Un `/home/...` en dur relirait le dépôt courant et la
// preuve serait truquée — c'est arrivé aux quatorze bancs de rendu.
const PORT = Number(process.env.BANC_PORT) || 4501;
const MIME = { '.html':'text/html', '.js':'text/javascript', '.css':'text/css', '.json':'application/json', '.png':'image/png', '.svg':'image/svg+xml', '.zip':'application/zip', '.webmanifest':'application/manifest+json' };

const SESSION = {
  access_token: 'jeton-de-banc', refresh_token: 'r',
  expires_at: Date.now() + 3600e3,
  user: { id: '11111111-2222-3333-4444-555555555555', email: 'sophie@exemple.fr' },
};
// Un compte Vinted SYNTHÉTIQUE (aucune donnée réelle : ni login, ni jeton de
// quiconque). Il ne sert qu'à prouver le sens inverse.
const COMPTE_BANC = {
  vinted_user_id: '900000001', login: 'compte-de-banc',
  access_token: 'x', refresh_token: 'x', csrf_token: 'x',
  updated_at: new Date().toISOString(),
};

let ko = 0, ok = 0, nVue = 0;
const dit = (bon, quoi, detail) => {
  if (bon) { ok++; console.log(`  ✅ ${quoi}`); }
  else { ko++; console.log(`  ❌ ${quoi}${detail ? ' — ' + detail : ''}`); }
};

const srvBase = http.createServer((q, r) => {
  let f = q.url.split('?')[0];
  if (f === '/' || !path.extname(f)) f = '/index.html';
  const p = path.join(DIST, f);
  if (!fs.existsSync(p)) { r.writeHead(404); return r.end('nope'); }
  r.writeHead(200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream' });
  r.end(fs.readFileSync(p));
});

// ⚠️ UN BANC NE MEURT PAS, IL RAPPORTE (leçon répétée six fois dans ce dossier).
// Deux bancs lancés en même temps se disputent le port : sans ça, celui-ci
// sortait sur une pile d'appels Node et AUCUN contrôle n'était rendu — on
// croyait à un défaut de l'app.
const ecouter = () => new Promise((res, rej) => {
  srvBase.once('error', (e) => rej(e.code === 'EADDRINUSE'
    ? new Error(`le port ${PORT} est déjà pris — un autre banc tourne. Relance celui-ci seul.`)
    : e));
  srvBase.listen(PORT, () => res(srvBase));
});

// Rend Ma journée dans un état donné et renvoie ce qu'on voit.
//   comptes : [] (neuf) ou [COMPTE_BANC]
//   baseKO  : la base ne répond pas (522 + HTML, la VRAIE forme de la panne)
//   prenom  : ce que le réglage synchronisé contient
async function rendre(nav, { comptes = [], baseKO = false, prenom = '', lecturePublique = false, sansSession = false, pont = null, tab = 'journee', telephone = false, version = '5.63.0', clic = null, ua = null, orion = false, dateFixe = '', arrivee = false, lignes = null } = {}) {
  // ⚠️ Un téléphone n'est pas « un écran étroit » : ce qui compte est l'ENTRÉE.
  //    `isMobile + hasTouch` fait déclarer à Chromium `pointer: coarse` et
  //    `hover: none` — exactement ce que l'app mesure (vérifié : coarse true /
  //    nohover true en mobile, false/false en bureau).
  const ctx = await nav.newContext(telephone
    ? Object.assign({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 }, ua ? { userAgent: ua } : {})
    : Object.assign({ viewport: { width: 1512, height: 950 } }, ua ? { userAgent: ua } : {}));
  const pg = await ctx.newPage();
  // ⚠️ Une horloge pinée, uniquement là où on en a besoin : le rappel d'échéance
  //    URSSAF du calendrier (dans les 7 jours avant le 30/04·31/07·31/10·31/01,
  //    ou les 3 premiers jours d'un mois) est une VRAIE « chose à faire ». Rendu
  //    un 25 octobre, il faisait disparaître la fête « Tout est à jour » du
  //    scénario inverse — le banc devenait rouge une semaine par trimestre, pour
  //    la mauvaise raison. `setFixedTime` fige `new Date()` sans geler les
  //    minuteurs (même usage que ebay-programmer/vendu-recu).
  if (dateFixe) await pg.clock.setFixedTime(new Date(dateFixe));
  if(orion)await pg.addInitScript(()=>{window.KAGI={};});
  await pg.addInitScript(([s, pr, sans]) => {
    try {
      if (!sans) localStorage.setItem('vrm_session', JSON.stringify(s));
      if (pr) localStorage.setItem('vrm_prenom', JSON.stringify(pr));
    } catch (_) {}
  }, [SESSION, prenom, sansSession]);

  // ── UN FAUX PONT D'EXTENSION ──────────────────────────────────────────────
  // L'app ne peut pas lire le stockage de l'extension : elle le lui DEMANDE
  // par `window.postMessage`. On rejoue exactement ce dialogue, c'est la seule
  // façon de rendre les quatre états sans Chrome.
  //   pont = null              → aucune extension ici (téléphone, autre navigateur)
  //   pont = 'muette'          → elle est là mais ne répond pas (« pas su »)
  //   pont = {connecte, email} → elle répond
  // `version` : celle que le pont annonce. Avant la 5.171 l'extension n'entend
  // pas le canal adressé : l'app ne peut PAS la connecter elle-même (revue du
  // 11 octobre). `__posts` note ce que l'app poste dans la page ; une ancienne
  // extension comprend `session: null` (elle oublie sa session).
  if (pont) {
    await pg.addInitScript(([p, version]) => {
      window.__posts = [];
      window.addEventListener('message', (ev) => {
        if (ev.source !== window || !ev.data || typeof ev.data !== 'object') return;
        const d = ev.data;
        if (d.__vmr === 'session') { window.__posts.push(d.session === null ? 'null' : 'session'); if (d.session === null && p && typeof p === 'object') p.connecte = false; return; }
        if (d.__vmr === 'ping') { window.postMessage({ __vmr: 'ready', version }, '*'); return; }
        // `p.etat` : elle répond aussi à « état » (une 5.129+ dont le code tourne,
        // comme la VRAIE 5.164) — elle dit sous quel compte VRM elle écrit.
        if (d.__vmr === 'etat' && d.reqId && p && typeof p === 'object' && p.etat) {
          window.postMessage({ __vmr: 'etat:result', reqId: d.reqId, resp: { ok: true, version,
            vrm: { ok: true, connecte: !!p.connecte, email: p.connecte ? (p.email || '') : '', user_id: p.connecte ? (p.user_id || null) : null, cloisonne: true }, vinted: null, cmds: {} } }, '*');
          return;
        }
        if (d.__vmr === 'authEtat' && d.reqId && p !== 'muette') {
          window.postMessage({ __vmr: 'authEtat:result', reqId: d.reqId,
            etat: { ok: true, connecte: !!p.connecte, email: p.connecte ? (p.email || '') : '', cloisonne: true } }, '*');
        }
      });
      window.postMessage({ __vmr: 'ready', version }, '*');
      setTimeout(() => window.postMessage({ __vmr: 'ready', version }, '*'), 400);
    }, [pont, version]);
  }

  await pg.route('**/auth/v1/**', (r) => r.fulfill({ status: 200, contentType: 'application/json',
    body: JSON.stringify({ access_token: 'jeton-de-banc', refresh_token: 'r', expires_in: 3600, user: SESSION.user }) }));

  await pg.route('**/rest/v1/**', (r) => {
    const u = metaVersData(r.request().url());
    // La sonde de cloisonnement doit répondre 200 : base migrée.
    if (/select=owner/.test(u)) return r.fulfill({ status: 200, contentType: 'application/json', body: '[]' });
    // La sonde « la clé publique lit-elle encore ? » (§ porte d'entrée).
    if (/select=id&limit=1/.test(u)) {
      if (lecturePublique === 'muette') return r.fulfill({ status: 522, contentType: 'text/html', body: '<html>522</html>' });
      return r.fulfill({ status: 200, contentType: 'application/json',
        body: lecturePublique ? JSON.stringify([{ id: 'main' }]) : '[]' });
    }
    if (baseKO) return r.fulfill({ status: 522, contentType: 'text/html', body: '<html>error 522</html>' });
    // (2 janv. 2027) LA CARTE D'INSTALLATION vit aujourd'hui dans l'étape « extension » du parcours d'arrivée (App.jsx ParcoursArriveeApp,
    // `details.extension` = la MÊME carte `data-etape` de ecrans/Guide.jsx), ouvert par la position rangée `vrm_parcours`. `arrivee` : ouvert là.
    const ligne = { id: 'main', owner: SESSION.user.id, updated_at: new Date().toISOString(), data: { vrm_configuration: { etat: 'fait', at: new Date().toISOString(), statut: null, version: 1 }, vrm_bienvenue_vue: { at: new Date().toISOString() }, vrm_parcours: { v: 1, etape: 'extension', ouvert: true, fini: null, at: new Date().toISOString() } } };
    if (lignes && /app_data/.test(u) && r.request().method() === 'GET') { const x = servir(lignes.map((l) => ({ owner: SESSION.user.id, updated_at: new Date().toISOString(), ...l })), u, r.request().headers()); return r.fulfill({ status: 200, contentType: 'application/json', headers: { 'content-range': x.range || '0-0/0' }, body: JSON.stringify(x.body) }); }
    if (arrivee && /app_data/.test(u) && /id=eq\.main|id=in\.\([^)]*main/.test(u) && r.request().method() === 'GET') { const x = servir([ligne], u, r.request().headers()); return r.fulfill({ status: 200, contentType: 'application/json', headers: { 'content-range': x.range || '0-0/1' }, body: JSON.stringify(x.body) }); }
    if (/\/rest\/v1\/vinted_accounts/.test(u)) return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(comptes) });
    return r.fulfill({ status: 200, contentType: 'application/json', headers: { 'content-range': '0-0/0' }, body: '[]' });
  });
  await pg.route('**/api/**', (r) => (/mode=session-extension/.test(r.request().url())
    ? r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, session: { access_token: 'jeton-de-l-extension', refresh_token: 'renouvellement-propre-a-l-extension', expires_at: Date.now() + 3600e3, user_id: SESSION.user.id, email: SESSION.user.email } }) })
    : /mode=abonnement/.test(r.request().url())
    // (2 janv. 2027) l'offre se LIT : sans réponse, chaque écran autre qu'Aujourd'hui s'arrête sur « VRM n'a pas pu lire ton offre ».
    ? r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, configure: true, obligatoire: true, statut: 'active', plan: 'illimite', proprietaire: false, acces: true, essaiDispo: false, ouvertes: ['vinted', 'ebay'] }) })
    : r.fulfill({ status: 200, contentType: 'application/json', body: '{}' })));
  // Déterminisme : aucune image du CDN Vinted (un hoquet réseau a déjà tué un banc).
  await pg.route('**://*.vinted.net/**', (r) => r.abort());
  await pg.route('**://*.vinted.com/**', (r) => r.abort());

  const erreurs = [];
  pg.on('pageerror', (e) => erreurs.push(String(e).slice(0, 140)));
  await pg.goto(`http://localhost:${PORT}/${sansSession ? '?connexion' : '?tab=' + tab}`, { waitUntil: 'domcontentloaded' });
  // ⚠️ « Muette » se conclut au bout du délai de la question (4 s depuis le
  //    5 octobre : une extension qui se réveille met parfois 3 s à répondre,
  //    et l'app la déclarait muette à tort) : on laisse ce délai s'écouler.
  await pg.waitForTimeout(pont === 'muette' ? 8000 : 5000);
  let clique = null;
  if (clic) { const el = await pg.$(clic); clique = !!el; if (el) { await el.click().catch(() => {}); await pg.waitForTimeout(2500); } }
  const posts = await pg.evaluate(() => window.__posts || []);
  const voie = await pg.evaluate(() => { const el = document.querySelector('[data-etape]'); return el ? el.getAttribute('data-voie') : null; });
  const gestes = await pg.evaluate(() => Array.from(document.querySelectorAll('[data-premiers-geste]')).map((x) => x.getAttribute('data-premiers-geste')));
  const carte = await pg.evaluate(() => { const el = document.querySelector('[data-etape]'); return el ? el.innerText : ''; });

  const txt = await pg.evaluate(() => document.body.innerText);
  // Textes RENDUS mais repliés (« Les 3 étapes », « Pourquoi ? ») : lus dans le DOM, hors de ce qui est caché exprès aux yeux.
  const carteJour = await pg.evaluate(() => { const e = document.querySelector('[data-guide-demarrage]'); return e ? { courante: e.getAttribute('data-guide-courante'), rangs: [...e.querySelectorAll('[data-parcours-rang]')].map((x) => x.getAttribute('data-parcours-rang') + '=' + x.getAttribute('data-etat')), texte: e.textContent, gestes: [...e.querySelectorAll('[data-guide-geste]')].map((x) => x.getAttribute('href')) } : null; });
  const fete = await pg.evaluate(() => { const e = document.querySelector('[data-tout-a-jour]'); return e ? { pasLu: e.getAttribute('data-pas-lu') || '', texte: e.innerText } : null; });
  const etapesVide = await pg.evaluate(() => [...document.querySelectorAll('[data-va-etape]')].map((x) => x.getAttribute('data-va-etape')));
  const isolation = await pg.evaluate(() => { const e = document.querySelector('[data-cx-isolation]'); return e ? e.getAttribute('data-cx-isolation') : null; });
  const ajouter = await pg.evaluate(() => [...document.querySelectorAll('[data-ajouter-extension], [data-guide-geste="extension"]')].map((x) => x.getAttribute('href')));
  // Une étape FAITE se montre un instant (« c'est fait ») puis passe à la suite seule : on attend la suite, jamais un délai deviné.
  await pg.waitForFunction(() => !document.querySelector('[data-parcours-etape][data-parcours-etat="fait"]'), null, { timeout: 15000 }).catch(() => {});
  const pas = await pg.evaluate(() => { const e = document.querySelector('[data-parcours-etape]'); return e ? { etape: e.getAttribute('data-parcours-etape'), texte: e.innerText } : null; });
  if (process.env.SHOTS) { require('fs').mkdirSync(process.env.SHOTS, { recursive: true }); await pg.screenshot({ path: `${process.env.SHOTS}/pj-${++nVue}.png` }); }
  const mobile = await pg.evaluate(() => ({
    m: Array.from(document.querySelectorAll('[data-premiers-mobile]')).map((x) => x.getAttribute('data-premiers-mobile')),
    relais: !!document.querySelector('[data-premiers-relais]'),
    debord: document.documentElement.scrollWidth - document.documentElement.clientWidth,
  }));
  // ⚠️ On lit aussi les href : un geste qui se CLIQUE ne se voit pas dans
  //    innerText (récidive corrigée sur `panne.cjs`).
  const liens = await pg.evaluate(() => Array.from(document.querySelectorAll('a[href]')).map((a) => a.getAttribute('href')));
  // ⚠️ L'ÉTAT QUE L'APP A DÉCIDÉ, pas la phrase qu'elle en tire. Un contrôle
  //    posé sur le libellé passe au vert dès que quelqu'un reformule (§6.5) —
  //    c'est le piège le plus fréquent de ce projet.
  const etat = await pg.evaluate(() => {
    const el = document.querySelector('[data-etape]');
    return el ? el.getAttribute('data-etape') : null;
  });
  // Le bonjour est la ligne de titre, pas la page entière : un contrôle posé
  // sur toute la page attraperait n'importe quel prénom écrit ailleurs.
  const bonjour = (/^(?:Bonjour|Bon après-midi|Bonsoir).*$/m.exec(txt) || [''])[0].trim();
  // Mini-tuto illustré : la clé de l'illustration rendue (install|lien|vinted), ou null.
  const tuto = await pg.evaluate(() => { const el = document.querySelector('[data-tuto]'); return el ? el.getAttribute('data-tuto') : null; });
  await ctx.close();
  return { txt, liens, pas, carteJour, fete, etapesVide, isolation, ajouter, bonjour, erreurs, etat, voie, gestes, carte, posts, clique, mobile, tuto };
}

(async () => {
  const srv = await ecouter();
  const nav = await chromium.launch({ executablePath:process.env.CHROMIUM_PATH||(require('fs').existsSync('/usr/bin/chromium')?'/usr/bin/chromium':'/opt/pw-browsers/chromium'),
    args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
  if(process.env.ORION_ONLY){
    const r=await rendre(nav,{telephone:true,orion:true,ua:'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1'});
    dit(r.gestes.includes('orion-fichier'),'Orion iPhone : le téléchargement local est proposé sans inventer une boutique',JSON.stringify(r.gestes));
    dit(r.liens.some(h=>/VRM-Orion\.xpi/.test(h||'')),'Orion iPhone : lien vers le paquet adapté');
    dit(!r.liens.some(h=>/VRM-extension\.zip/.test(h||'')),'Orion iPhone : aucun ZIP Chrome proposé à la place');
    dit(!/ton appareil n’en accepte pas/.test(r.carte),'Orion iPhone : aucune affirmation contraire à la disponibilité du paquet');
    dit(r.liens.some(h=>/VRM-Orion-installation/.test(h||'')),'Orion iPhone : notice accessible');
    dit(r.mobile.debord<=1,'Orion iPhone : aucun débordement horizontal',String(r.mobile.debord));
    await nav.close();srvBase.close();console.log(`${ok} réussis, ${ko} échecs — rendu Orion simulé`);process.exit(ko?1:0);
  }


  // ── 1. LE PRÉNOM ──────────────────────────────────────────────────────────
  // La règle : le bonjour DÉPEND du réglage. On ne cherche pas le mot
  // « Julien » (ce serait un contrôle posé sur l'orthographe, vert le jour où
  // quelqu'un met un autre prénom en dur) : on rend DEUX fois avec deux
  // valeurs et on exige que le rendu suive la donnée.
  console.log('\n── Le bonjour suit le réglage, il n’est celui de personne d’autre');
  const sansNom = await rendre(nav, { prenom: '' });
  const avecNom = await rendre(nav, { prenom: 'Sophie' });
  dit(/Sophie/.test(avecNom.bonjour), 'le prénom réglé apparaît dans le bonjour', `bonjour = « ${avecNom.bonjour} »`);
  // (en-tête du 24 déc.) « Bonjour · samedi 2 janvier » : le salut puis le JOUR — rien d'autre ne peut s'y glisser.
  dit(/^(Bonjour|Bon après-midi|Bonsoir)( · (lundi|mardi|mercredi|jeudi|vendredi|samedi|dimanche) \d{1,2}(er)? \p{L}+)?$/u.test(sansNom.bonjour),
    'sans prénom réglé, le bonjour ne nomme PERSONNE', `bonjour = « ${sansNom.bonjour} »`);
  dit(!/Sophie/.test(sansNom.txt), 'aucun prénom ne traîne ailleurs sur l’écran');

  // ── 2. UNE BOUTIQUE JAMAIS BRANCHÉE NE SE FÊTE PAS ────────────────────────
  console.log('\n── Aucun compte lié : on dit la cause et le geste, on ne fête rien');
  const neuf = await rendre(nav, { comptes: [] });
  const neufCarte = await rendre(nav, { comptes: [], arrivee: true });
  dit(!/Tout est à jour/i.test(neuf.txt), 'pas de « Tout est à jour »', neuf.txt.slice(0, 120).replace(/\n/g, ' · '));
  dit(!/🎉/.test(neuf.txt), 'pas de 🎉');
  dit(!/ta boutique tourne/i.test(neuf.txt), 'pas de « ta boutique tourne »');
  // (2 janv. 2027) La carte d'Aujourd'hui est « Démarrer avec VRM » (src/ParcoursArrivee.jsx) : on juge ses ATTRIBUTS, plus l'ancienne phrase.
  const cj = neuf.carteJour || { courante: null, rangs: [], texte: '', gestes: [] };
  dit(cj.courante === 'extension' && cj.rangs.includes('extension=afaire') , 'la CAUSE de la liste vide est écrite : l’étape qui manque (l’extension) est nommée et dite à faire', JSON.stringify(cj.rangs) + ' · ' + cj.courante);
  dit(cj.rangs.some((x) => /^vinted=/.test(x) && !/=fait$/.test(x)) && /Vinted/.test(cj.texte), 'le geste final (ouvrir Vinted) est nommé parmi les étapes', JSON.stringify(cj.rangs));
  // (12 déc., Julien : « ne fais pas ces tutos pour installer l'extension ») plus aucun pas à pas chrome://extensions : UN bouton, qui fait la chose.
  dit(!/chrome:\/\/extensions/i.test(neuf.txt + neufCarte.txt) && neuf.ajouter.length === 1 && neufCarte.gestes.includes('ajouter'), 'l’installation est UN bouton « Ajouter », sans pas à pas, sur la carte ET à l’étape', JSON.stringify({ jour: neuf.ajouter, etape: neufCarte.gestes }));
  // « Même e-mail » ne se demande plus : VRM relie l'extension à SON compte tout seul (canal adressé, 5.171). Ce qui sépare les vendeurs se
  // contrôle donc là où ça peut rater : « connectée sous une autre adresse » (les DEUX adresses nommées, plus bas) et « pas connectée ».
  dit(!/même e-?mail/i.test(neuf.txt + neufCarte.txt), 'et on ne lui fait pas porter une consigne que VRM fait seul (« même e-mail »)');
  const zip = neuf.liens.find((h) => /VRM-extension\.zip/.test(h || ''));
  dit(!!zip, 'un lien de téléchargement de l’extension est offert');
  // Mini-tuto illustré (26 oct.) : aucune extension ici ⇒ étape 1, l'illustration
  // « install » est rendue (et décorative — elle n'ajoute aucun texte à la carte).
  dit(neufCarte.tuto === 'install', 'un mini-tuto illustré de l’étape courante (installer) est rendu', String(neufCarte.tuto));
  // ⚠️ Un bouton qui mène à un 404 est le défaut du pipeline Factures : on
  //    vérifie que le fichier EXISTE vraiment là où le lien pointe.
  dit(!!zip && fs.existsSync(path.join(DIST, zip.replace(/^\//, ''))),
    'et le fichier qu’il pointe existe bel et bien', String(zip));
  // §7 : une cause, une phrase. La ligne grise disait la même chose en petit.
  dit(!/Lie un compte Vinted/i.test(neuf.txt),
    'la consigne n’est pas écrite DEUX fois sur le même écran (§7)');
  dit(!neuf.erreurs.length, 'aucune erreur de page', neuf.erreurs[0]);

  // ── 3. L'AUTRE SENS : une boutique branchée et à jour se fête encore ──────
  // Sans ça, « ne rien fêter du tout » passerait tous les contrôles ci-dessus.
  console.log('\n── Un compte lié et rien à faire : la fête revient');
  // Un 15 novembre : hors fenêtre d'échéance URSSAF (prochaine le 31/01) et
  // après le 3 du mois → aucune « chose à faire » de calendrier. Avec zéro
  // donnée, la seule chose qui puisse rester est la fête : si une fausse
  // consigne opérationnelle (colis, messages) apparaissait, elle ajouterait un
  // job et ferait tomber ce contrôle — le garde-fou reste entier.
  const LU = '2026-11-15T10:40:00.000Z', uidC = String(COMPTE_BANC.user_id || COMPTE_BANC.vinted_user_id || COMPTE_BANC.id);
  const lue = (suffixe, payload, plus) => ({ id: `harvest_${uidC}_${suffixe}`, data: { uid: uidC, capturedAt: LU, nItems: 0, complet: true, payload, ...plus } });
  // Tout est LU : une annonce en ligne depuis hier, complète (N°, prix d'achat, prix mini ; un dressing vide ne prouve rien, §4.1), ni vente, ni achat, ni message ⇒ la fête est vraie.
  const ANN = { id: 7700000001, title: 'Article de banc', price: { amount: '40.0', currency_code: 'EUR' }, url: 'https://www.vinted.fr/items/7700000001', created_at_ts: '2026-11-14T10:00:00+01:00', is_closed: false, is_hidden: false, is_draft: false, view_count: 3, favourite_count: 0, photos: [] };
  const calme = await rendre(nav, { comptes: [COMPTE_BANC], dateFixe: '2026-11-15T12:00:00', lignes: [{ id: 'main', data: { vinted_used_numeros: ['1'], vinted_annonce_numeros: { [ANN.id]: { numero: '1', min: '30', buyPrice: '12', buyFromId: '55000001' } }, vrm_configuration: { etat: 'fait', at: LU, statut: null, version: 1 } } }, lue('listings', { items: [ANN] }, { nItems: 1 }), lue('enligne', {}, { n: 1, ids: [ANN.id], items: [{ id: ANN.id, title: ANN.title }] }), lue('orders_sold', { my_orders: [] }), lue('orders_purchased', { my_orders: [] }), lue('inbox', { conversations: [] })] });
  dit(!!calme.fete && !calme.fete.pasLu, 'la fête est rendue quand elle est vraie', JSON.stringify(calme.fete) + ' ' + calme.txt.slice(-500).replace(/\n+/g, ' · '));
  // « Rien lu » ne vaut pas « rien » (§5) : le même compte, aucune lecture ⇒ pas de fête, et ce qui n'est pas lu est NOMMÉ.
  const pasLu = await rendre(nav, { comptes: [COMPTE_BANC], dateFixe: '2026-11-15T12:00:00' });
  dit(!!pasLu.fete && /envoyer/i.test(pasLu.fete.pasLu) && /retirer/i.test(pasLu.fete.pasLu), 'compte relié mais rien de lu : pas de fête, ce qui n’est pas lu est nommé', JSON.stringify(pasLu.fete));
  dit(!/aucun compte Vinted n['’]est encore relié/i.test(calme.txt),
    'et la carte des premiers pas a disparu');

  // ── 4. BASE INJOIGNABLE : ni fête, ni fausse consigne ─────────────────────
  // « rien lu » ne vaut pas « rien » : la liste des comptes est vide parce que
  // la lecture a échoué. Dire « installe l'extension » à quelqu'un qui a neuf
  // comptes est exactement le mensonge du 10 septembre.
  console.log('\n── Base injoignable : aucune des deux affirmations');
  const panne = await rendre(nav, { comptes: [], baseKO: true });
  dit(!/Tout est à jour/i.test(panne.txt), 'pas de fête pendant la panne');
  dit(!/aucun compte Vinted n['’]est encore relié/i.test(panne.txt),
    'pas de « installe l’extension » sur une lecture ratée',
    panne.txt.slice(0, 160).replace(/\n/g, ' · '));
  dit(!/ta boutique tourne/i.test(panne.txt), 'pas de « ta boutique tourne » pendant la panne');
  dit(/pas pu lire|ne répond pas|rien n['’]est perdu/i.test(panne.txt),
    'la panne, elle, est dite', panne.txt.slice(0, 160).replace(/\n/g, ' · '));

  // ── 4 bis. LA CARTE SUIT CE QUI EST VRAI, ELLE NE RÉCITE PAS ──────────────
  // Une liste de quatre gestes dont trois sont déjà faits fait chercher au
  // mauvais endroit. L'app SAIT : le pont dit si l'extension tourne ici, et
  // `authEtat` sous quel compte elle écrit.
  console.log('\n── La carte nomme l’étape qui bloque, mesurée');
  const pasConnectee = await rendre(nav, { comptes: [], arrivee: true, pont: { connecte: false } });
  dit(pasConnectee.etat === 'pasconnectee',
    'extension installée mais pas connectée : c’est CE blocage que l’app retient',
    `état rendu = ${pasConnectee.etat}`);
  dit(!/Télécharger l['’]extension/i.test(pasConnectee.txt),
    'et on ne lui propose plus de télécharger ce qui tourne déjà (§7)');
  // ⚠️⚠️ VU AU RENDU : le bouton principal proposait « Ouvrir vinted.fr »
  //    alors que l'étape qui bloque est la connexion. Le geste proposé doit
  //    être celui qui DÉBLOQUE — sinon on envoie capter dans le vide.
  dit(!/Ouvrir vinted\.fr/i.test(pasConnectee.txt),
    'et on ne l’envoie pas sur Vinted alors que rien ne pourra être rangé');

  // ⚠️⚠️ LE CAS QUI SÉPARE LES VENDEURS. Connectée sous une AUTRE adresse, elle
  //    range ses captures dans la boutique de quelqu'un d'autre — et cette
  //    boutique-ci reste vide pour toujours, sans un mot.
  const autreCompte = await rendre(nav, { comptes: [], arrivee: true, pont: { connecte: true, email: 'quelqu-un-dautre@exemple.fr' } });
  dit(autreCompte.etat === 'autrecompte', 'connectée sous une autre adresse : l’app le retient',
    `état rendu = ${autreCompte.etat}`);
  dit(/quelqu-un-dautre@exemple\.fr/.test(autreCompte.txt) && /sophie@exemple\.fr/.test(autreCompte.txt),
    'et les DEUX adresses sont nommées — sinon on ne sait pas laquelle changer');

  const branchee = await rendre(nav, { comptes: [], arrivee: true, pont: { connecte: true, email: 'sophie@exemple.fr' } });
  dit(!!branchee.pas && branchee.pas.etape === 'vinted' && branchee.etat === null,
    'tout branché : il ne reste que le dernier geste — l’étape passe seule à « Ouvre Vinted une fois »', `étape ${branchee.pas && branchee.pas.etape} · état ${branchee.etat}`);
  dit(branchee.etat !== 'autrecompte', 'et la même adresse ne déclenche AUCUNE alerte');
  dit(/Ouvrir vinted\.fr/i.test(branchee.txt), 'là, et là seulement, le bouton mène à Vinted');
  // ⚠️ Le pire des deux : y aller capterait dans la boutique de quelqu'un d'autre.
  dit(!/Ouvrir vinted\.fr/i.test(autreCompte.txt),
    'connectée ailleurs : surtout pas de bouton vers Vinted');

  // « Pas su » ne vaut ni oui ni non : une extension qui ne répond pas ne
  // s'accuse pas d'être mal connectée.
  const muette = await rendre(nav, { comptes: [], arrivee: true, pont: 'muette' });
  dit(muette.etat === 'muette', 'extension muette : l’app ne l’accuse de rien',
    `état rendu = ${muette.etat}`);
  // Se taire serait le défaut d'origine : on DIT qu'on n'a pas pu demander, et
  // on propose de réessayer. C'est le geste qui est exigé, pas sa formulation.
  dit(/recharge/i.test(muette.txt), 'mais on dit quoi faire (recharger) plutôt que de se taire',
    muette.txt.split('\n').slice(-2).join(' · '));

  // ── 4 bis (b). UNE EXTENSION QUI NE SAIT PAS RECEVOIR LA CONNEXION DE VRM ──
  // ⚠️⚠️ Revue du 11 octobre : à une 5.164 (celle qu'il a installée), la carte
  //    promettait « je la connecte d'ici, sans rien à taper » et « je la
  //    reconnecte… rien à taper » — l'app ne lui envoie plus RIEN (canal
  //    adressé : 5.171), et « Se connecter avec VRM » nommait un bouton que sa
  //    fenêtre n'a pas. On juge l'état décidé (`data-voie`) et ses gestes.
  console.log('\n── Extension 5.164 qui ne dit PAS sous quel compte elle écrit (pas d’« état ») : aucune promesse, le vrai geste');
  const vieillePas = await rendre(nav, { comptes: [], arrivee: true, pont: { connecte: false }, version: '5.164.0' });
  dit(vieillePas.etat === 'pasconnectee' && vieillePas.voie === 'retard', 'pas connectée, 5.164 : l’app sait qu’elle ne peut PAS la connecter', `${vieillePas.etat} · voie ${vieillePas.voie}`);
  dit(!/rien à taper|Je la connecte|je la reconnecte/i.test(vieillePas.carte), 'aucune promesse « je la connecte… rien à taper »', vieillePas.carte.slice(0, 300).replace(/\n/g, ' · '));
  dit(!/Se connecter avec VRM/.test(vieillePas.carte), 'aucun bouton que sa fenêtre n’a pas (« Se connecter avec VRM »)');
  dit(vieillePas.gestes.includes('maj') && /mot de passe/i.test(vieillePas.carte), 'les deux vrais gestes : la mise à jour (le zip) ou le mot de passe VRM', JSON.stringify(vieillePas.gestes));
  {
    const vieilleAutre = await rendre(nav, { comptes: [], arrivee: true, pont: { connecte: true, email: 'quelqu-un-dautre@exemple.fr' }, version: '5.164.0' });
    dit(vieilleAutre.etat === 'autrecompte' && vieilleAutre.voie === 'retard', 'autre compte, 5.164 : l’app sait qu’elle ne peut pas la reconnecter', `${vieilleAutre.etat} · voie ${vieilleAutre.voie}`);
    dit(!/rien à taper|je la reconnecte à/i.test(vieilleAutre.carte), 'aucune promesse « je la reconnecte… rien à taper »', vieilleAutre.carte.slice(0, 400).replace(/\n/g, ' · '));
    dit(vieilleAutre.gestes.includes('maj') && vieilleAutre.gestes.includes('deconnecter'), 'gestes : la mise à jour, ou la déconnecter d’ici', JSON.stringify(vieilleAutre.gestes));
    dit(vieilleAutre.posts.length === 0, 'et RIEN n’est posté dans la page tant qu’il n’a pas cliqué', JSON.stringify(vieilleAutre.posts));
  }
  const deco = await rendre(nav, { comptes: [], arrivee: true, pont: { connecte: true, email: 'quelqu-un-dautre@exemple.fr' }, version: '5.164.0', clic: '[data-premiers-geste="deconnecter"]' });
  dit(deco.clique && deco.posts.length === 1 && deco.posts[0] === 'null', 'son clic « Déconnecter l’extension de ce Chrome » lui fait oublier sa session (l’ancien message, session: null) — une fois', JSON.stringify({ clique: deco.clique, posts: deco.posts }));
  dit(deco.etat === 'pasconnectee', 'et la carte passe à l’étape suivante (la connecter au mot de passe VRM)', `état rendu = ${deco.etat}`);
  // ⚠️⚠️ Collision de numéros (11 octobre) : `main` a publié une 5.170 SANS le
  //    canal adressé. Avec une frontière à 5.169, la carte lui promettait « je la
  //    connecte d'ici, sans rien à taper » — l'app ne pouvait rien lui envoyer.
  const prod = await rendre(nav, { comptes: [], arrivee: true, pont: { connecte: false }, version: '5.170.0' });
  dit(prod.etat === 'pasconnectee' && prod.voie === 'retard', 'pas connectée, 5.170 de production : l’app sait qu’elle ne peut PAS la connecter', `${prod.etat} · voie ${prod.voie}`);
  dit(!/rien à taper|Je la connecte|je la reconnecte/i.test(prod.carte), '5.170 : aucune promesse « je la connecte… rien à taper »', prod.carte.slice(0, 300).replace(/\n/g, ' · '));
  // ⚠️⚠️ La VRAIE 5.164 (et la 5.170 de production) répondent à « état ». Jusqu'au 29 déc. l'app les connectait par un message de la page ;
  //    ce chemin est FERMÉ (revue sécurité : `SESSION_PAR_LA_PAGE = false`, toute extension présente entendait la session). La promesse suit
  //    l'envoi : rien n'est posté, donc rien n'est promis — la mise à jour, ou le mot de passe que SA fenêtre demande (2 janv. 2027 : la
  //    carte promettait encore « sans rien à taper »).
  for (const ver of ['5.164.0', '5.170.0']) {
    const r = await rendre(nav, { comptes: [], arrivee: true, pont: { connecte: false, etat: true }, version: ver });
    dit(r.etat === 'pasconnectee' && r.voie === 'retard', `pas connectée, ${ver} qui répond à « état » : l’app sait qu’elle ne peut PLUS la connecter`, `${r.etat} · voie ${r.voie}`);
    dit(r.posts.length === 0, `${ver} : aucune session n’est postée dans la page`, JSON.stringify(r.posts));
    dit(!/rien à taper|Je la connecte/i.test(r.carte) && r.gestes.includes('maj'), `${ver} : aucune promesse, le geste est la mise à jour`, r.carte.slice(0, 300).replace(/\n/g, ' · ') + JSON.stringify(r.gestes));
    dit(!/Se connecter avec VRM/.test(r.carte) && /mot de passe/i.test(r.carte), `${ver} : le secours nomme ce que SA fenêtre a (e-mail + mot de passe VRM), pas « Se connecter avec VRM »`, r.carte.slice(0, 400).replace(/\n/g, ' · '));
  }
  // L'autre sens : une 5.171 (canal adressé) garde la promesse — l'app LA tient.
  const neuve = await rendre(nav, { comptes: [], arrivee: true, pont: { connecte: false }, version: '5.171.0' });
  dit(neuve.etat === 'pasconnectee' && neuve.voie === 'app' && /sans rien à taper/i.test(neuve.carte), 'autre sens : une 5.171 garde « je la connecte d’ici, sans rien à taper »', `${neuve.etat} · voie ${neuve.voie}`);

  // ── 4 ter. LES DEUX ÉCRANS D'ACCUEIL DISENT LA MÊME CHOSE (§11) ───────────
  // Il y avait DEUX onboardings : le tableau de bord récitait « 3 étapes »
  // sans lien de téléchargement et SANS l'étape qui sépare les vendeurs (se
  // connecter à l'extension avec le même email), Ma journée en disait quatre.
  // Deux écrans, deux consignes, sur les deux premières pages que voit une
  // nouvelle personne.
  console.log('\n── Tableau de bord et Ma journée : les mêmes étapes, pas deux consignes');
  const bord = await rendre(nav, { comptes: [], tab: 'dashboard' });
  const jour = await rendre(nav, { comptes: [] });
  // (2 janv. 2027) Le tableau de bord (Argent · Statistiques) n'a plus SA copie des étapes : une seule explication, le parcours d'arrivée.
  // La règle reste « deux écrans, une consigne » : le même geste (le même lien), et aucune marche à suivre recopiée.
  console.log('   tableau de bord :', bord.txt.replace(/\n+/g, ' · ').slice(-500));
  const rangsJour = ((jour.carteJour || {}).rangs || []).map((x) => x.split('=')[0]).filter((x) => x !== 'compte');
  dit(JSON.stringify(bord.etapesVide.slice(0, 2)) === JSON.stringify(['extension', 'ouvrir']) && JSON.stringify(rangsJour) === JSON.stringify(['extension', 'vinted']),
    'les DEUX écrans disent les mêmes étapes, dans le même ordre : l’extension, puis Vinted', JSON.stringify({ bord: bord.etapesVide, jour: rangsJour }));
  dit(!/chrome:\/\/extensions|même e-?mail|mode développeur/i.test(bord.txt + jour.txt), 'et aucun des deux ne récite une autre marche à suivre');
  // ⚠️ Un écran ne nomme pas la boutique de QUELQU'UN D'AUTRE à un nouveau venu.
  dit(!/Boutique Exemple/i.test(bord.txt) && !/Boutique Exemple/i.test(jour.txt),
    'aucun des deux ne nomme la boutique d’un autre vendeur');
  // ⚠️⚠️ VU AU RENDU : le tableau de bord affichait « ✅ Tout est à jour — rien
  //    qui presse » JUSTE SOUS la carte qui venait d'expliquer que rien n'était
  //    branché. Un écran qui se contredit à deux centimètres d'écart.
  dit(!/Tout est à jour/i.test(bord.txt),
    'le tableau de bord ne fête rien sous la carte des premiers pas',
    bord.txt.replace(/\n/g, ' · ').slice(0, 200));
  // ⚠️ Un taux de marge sans aucune vente, c'est 0 ÷ 0 : un chiffre fabriqué
  //    présenté comme un fait, sur le premier écran d'une nouvelle personne.
  // ⚠️ VINGT-QUATRIÈME cri au loup, attrapé avant de partir : mon premier jet
  //    interdisait « 0% » sur TOUTE la page — et il attrapait « Remplissage
  //    garage 0% », qui est une vraie mesure (rien n'est rangé). On juge la
  //    carte concernée, pas la page.
  const carteMarge = (/Taux marge[\s\S]{0,40}/i.exec(bord.txt) || ['?'])[0];
  dit(!/\d\s*%/.test(carteMarge),
    'aucun taux de marge inventé tant qu’il n’y a pas de vente',
    carteMarge.replace(/\n/g, ' · '));

  // ── 4 quater. SUR UN APPAREIL SANS SOURIS, ON NE DEMANDE PAS L'IMPOSSIBLE ─
  // Mesuré au rendu sur iPhone : la carte déroulait « va sur
  // chrome://extensions », « Mode développeur », « Charger l'extension non
  // empaquetée » — et proposait de TÉLÉCHARGER un zip sur un téléphone, où il
  // ne sert à rien. La seule ligne vraie était en tout petit, tout en bas.
  console.log('\n── Sur un appareil qui ne peut pas installer d’extension');
  const tel = await rendre(nav, { comptes: [], arrivee: true, telephone: true });
  dit(!/chrome:\/\/extensions/i.test(tel.txt),
    'aucune marche à suivre Chrome sur un appareil qui ne peut pas la suivre',
    tel.txt.replace(/\n/g, ' · ').slice(0, 200));
  dit(!tel.liens.some((h) => /VRM-extension\.zip/.test(h || '')),
    'et aucun zip à télécharger là où il ne servirait à rien');
  dit(/ordinateur/i.test(tel.txt), 'mais on dit OÙ ça se passe');
  // ⚠️ L'AUTRE SENS : tout retirer partout passerait le contrôle ci-dessus.
  //    Sur un ordinateur, la marche à suivre et le zip DOIVENT rester.
  const bureau = await rendre(nav, { comptes: [], arrivee: true });
  // (12 déc., Julien) la marche à suivre, c'est le bouton : un toucher.
  dit(bureau.gestes.includes('ajouter') && /Ajouter l['’]extension/i.test(bureau.carte),
    'sur ordinateur, le geste « Ajouter l’extension » est bien là', JSON.stringify(bureau.gestes));
  dit(bureau.liens.some((h) => /VRM-extension\.zip/.test(h || '')),
    'et le zip aussi');

  // ── 4 quinquies. FIREFOX ET SAFARI (5.188) : LE ZIP EST UN PAQUET CHROMIUM ─
  // Firefox ne l'installe pas (il lui faut la fiche signée d'addons.mozilla.org,
  // pas encore en ligne) ; Safari pas du tout. Leur dérouler « chrome://extensions
  // + Mode développeur + le zip », c'est du travail impossible.
  console.log('\n── Firefox et Safari sur ordinateur : pas de marche à suivre Chrome');
  for (const [nom, ua] of [
    ['Firefox', 'Mozilla/5.0 (Macintosh; Intel Mac OS X 14.6; rv:143.0) Gecko/20100101 Firefox/143.0'],
    ['Safari', 'Mozilla/5.0 (Macintosh; Intel Mac OS X 14_6) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.6 Safari/605.1.15'],
  ]) {
    const r = await rendre(nav, { comptes: [], arrivee: true, ua });
    dit(!/chrome:\/\/extensions/i.test(r.txt) && !r.liens.some((h) => /VRM-extension\.zip/.test(h || '')),
      `${nom} : ni marche à suivre Chrome, ni zip`, r.txt.replace(/\n/g, ' · ').slice(0, 200));
    dit(/Chrome, Edge, Brave ou Opera/.test(r.txt), `${nom} : on dit dans quel navigateur l'ouvrir aujourd'hui`);
  }
  const edge = await rendre(nav, { comptes: [], arrivee: true, ua: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/141.0.0.0 Safari/537.36 Edg/141.0.0.0' });
  dit(edge.liens.some((h) => /VRM-extension\.zip/.test(h || '')), 'Edge (Chromium) : le zip reste proposé tant que sa boutique n’est pas en ligne');

  // ── 4 bis. LE TÉLÉPHONE, SELON SON NAVIGATEUR (19 octobre) ──────────────
  // Julien : « l'extension pour iPhone et Samsung ». Mesuré
  // (docs/boutiques-extension.md) : Samsung Internet ne l'accepte pas (programme
  // fermé), Chrome Android non plus, Firefox Android oui (fiche pas encore
  // publiée), iPhone ⇒ le relais de l'ordinateur. On juge les ATTRIBUTS.
  console.log('\n── Le téléphone : le bon geste selon le navigateur');
  const UA = {
    samsung: 'Mozilla/5.0 (Linux; Android 14; SM-S921B) AppleWebKit/537.36 (KHTML, like Gecko) SamsungBrowser/26.0 Chrome/122.0.0.0 Mobile Safari/537.36',
    chromeAndroid: 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Mobile Safari/537.36',
    firefoxAndroid: 'Mozilla/5.0 (Android 14; Mobile; rv:131.0) Gecko/131.0 Firefox/131.0',
    iphone: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1',
  };
  for (const [nom, attendu] of [['samsung', 'samsung'], ['chromeAndroid', 'android'], ['firefoxAndroid', 'firefox-android-pas-encore']]) {
    const r = await rendre(nav, { comptes: [], arrivee: true, telephone: true, ua: UA[nom] });
    dit(r.mobile.m.includes(attendu), `${nom} : la carte dit ce que CE navigateur accepte (data-premiers-mobile=${attendu})`, JSON.stringify(r.mobile.m));
    dit(!r.liens.some((h) => /VRM-extension\.zip/.test(h || '')) && !/chrome:\/\/extensions/.test(r.carte), `${nom} : ni zip ni marche à suivre Chrome sur un téléphone`);
    dit(!r.gestes.includes('firefox-android'), `${nom} : aucun « Installer Firefox » tant que la fiche Firefox n'est pas publiée (aucune boutique devinée)`, JSON.stringify(r.gestes));
    dit(r.mobile.debord <= 1, `${nom} : aucun débordement horizontal à 390 px`, String(r.mobile.debord));
  }
  { const r = await rendre(nav, { comptes: [], arrivee: true, telephone: true, ua: UA.iphone });
    dit(r.mobile.relais && !r.mobile.m.length, 'iPhone : la carte dit que l’iPhone agira par l’ordinateur allumé (le relais), rien sur Android', JSON.stringify(r.mobile));
    dit(!r.gestes.includes('orion'), 'iPhone : aucun « Installer dans Orion » sans fiche publiée', JSON.stringify(r.gestes)); }

  // ── 5. LA PORTE D'ENTRÉE N'AFFIRME QUE CE QU'ELLE A MESURÉ ────────────────
  // Elle promettait « l'isolation est appliquée par la base » dès que la
  // COLONNE existait — or la migration autorise de s'arrêter là, RLS éteint.
  // C'est la dernière phrase que lit quelqu'un avant de confier ses jetons.
  // (12 déc., premier-contact) Les phrases sont dites en mots simples (« le serveur qui sépare les comptes »,
  // « pas encore séparés ») : plus de « clé publique » ni de « verrou (RLS) » devant un inconnu.
  console.log('\n── La porte d’entrée : elle mesure, elle ne promet pas');
  const PROMESSE = /l['’]isolation est appliquée par la base|le serveur qui sépare les comptes|ne voit que ses propres données|ne sont visibles que par toi/i;
  const porteOuverte = await rendre(nav, { sansSession: true, lecturePublique: true });
  dit(!PROMESSE.test(porteOuverte.txt),
    'base encore lisible sans compte : aucune promesse d’isolation',
    porteOuverte.txt.replace(/\n/g, ' · ').slice(0, 200));
  dit(/pas encore verrouillée|pas encore activée|pas encore (bien )?séparés/i.test(porteOuverte.txt),
    'et elle le DIT, avec la conséquence (« n’invite personne »)');

  const porteFermee = await rendre(nav, { sansSession: true, lecturePublique: false });
  // La phrase courte, le « comment » sous « Pourquoi ? » (23 nov.) : la promesse affichée ET l'état mesuré.
  dit(porteFermee.isolation === 'fermee' && PROMESSE.test(porteFermee.txt),
    'base fermée : la phrase revient — sinon « ne jamais rien affirmer » passerait tout',
    porteFermee.txt.replace(/\n/g, ' · ').slice(0, 200));

  // ⚠️ « Pas su » ne vaut pas « oui », et ne vaut pas « non » non plus.
  const porteMuette = await rendre(nav, { sansSession: true, lecturePublique: 'muette' });
  dit(!PROMESSE.test(porteMuette.txt),
    'sonde muette : aucune promesse');
  dit(!/pas encore verrouillée|pas encore (bien )?séparés/i.test(porteMuette.txt),
    'sonde muette : aucune accusation non plus',
    porteMuette.txt.replace(/\n/g, ' · ').slice(0, 200));

  await nav.close(); srv.close();
  console.log(`\n${ko ? '❌' : '✅'} premier jour : ${ok} vert${ok > 1 ? 's' : ''}, ${ko} rouge${ko > 1 ? 's' : ''}`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.error('❌ le banc est tombé :', e && e.message); process.exit(1); });

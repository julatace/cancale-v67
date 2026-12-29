// ════════════════════════════════════════════════════════════════════════════
//  AUDIT « EXTENSION COHÉRENTE » (17 déc., ext. 5.691, `etatunique`)
//  Julien : « sur Vinted ça me dit de me connecter. Et après ça me dit de relier l'extension à Orion alors que je suis
//  sur ordinateur. Pareil, quand je clique sur le robot, ça met me connecter. Et quand je clique sur l'onglet VRM, ça
//  m'ouvre bien le bon compte […] il n'y a rien qui est cohérent. » Puis : « ça me met nouvelle version disponible et
//  quand je télécharge, ça me met le téléchargement pour Orion. Je suis sur ordinateur. »
//
//  Le VRAI background.js dans un vm (scripts/_fond-vm.cjs). Quatre états — relié à l'ordinateur (Chrome, qui expose
//  aussi l'espace `browser`), relié sur Orion (paquet Orion : `__vrmOrionCompat`), pas relié (aucune session), pas su
//  (jeton à renouveler, renouvellement qui ne répond pas). Pour chacun, CHAQUE surface est interrogée par SON message :
//    robot (`capteLien`, `capteIci`, `robotEtat`), carte du logo / panneau (`etat` → `vrm`), fenêtre de l'icône
//    (`etatConnexion`), Accueil (`accueilEtat` → `lien`), mise à jour (`miseAJour`), et l'état unique (`etatExtension`).
//  On juge qu'elles disent TOUTES la même chose (relié · pas relié · pas su), que « pas su » n'est jamais « connecte-toi »,
//  qu'un ordinateur ne reçoit JAMAIS le paquet ni le pas à pas d'Orion, que le pont réinjecté sur Chrome est le sien,
//  et que « Se connecter avec VRM » du robot est le même geste que celui du panneau (la demande de liaison posée).
//  `--src <arbre d'avant>/vinted-sync-extension/background.js` : la preuve sur le code d'avant (rouge attendu).
//  Tout est inventé (dépôt public).
// ════════════════════════════════════════════════════════════════════════════
const fs = require('fs'), path = require('path'), vm = require('vm');
const { faireFond, cheminSource } = require('./_fond-vm.cjs');

let ok = 0, ko = 0;
const dit = (bon, quoi, detail) => { if (bon) { ok++; console.log(`  ✅ ${quoi}`); } else { ko++; console.log(`  ❌ ${quoi}${detail ? ' — ' + String(detail).slice(0, 400) : ''}`); } };
const SRC = cheminSource();
const EXT = path.dirname(SRC);
const ZIP = 'https://vrm.center/VRM-extension.zip';
const ORION = 'https://vrm.center/VRM-Orion-dossier.zip';
const VINTED = { tab: { id: 7, url: 'https://www.vinted.fr/catalog', windowId: 1 }, origin: 'https://www.vinted.fr', url: 'https://www.vinted.fr/catalog' };
const avec = (p, ms) => Promise.race([p, new Promise((r) => setTimeout(() => r('__delai'), ms))]);

const ETATS = {
  'relie-ordinateur': { attendu: true, globales: { browser: { runtime: { id: 'x' } } }, store: {} },
  'relie-orion': { attendu: true, globales: { __vrmOrionCompat: true, browser: { runtime: { id: 'x' } } }, store: {} },
  'pas-relie': { attendu: false, globales: { browser: { runtime: { id: 'x' } } }, store: { __sansSession: true } },
  // Un renouvellement de jeton qui répond en 2 s (réseau lent, fond réveillé à froid) : AVANT, le robot attendait 3 s (« relié »),
  //   le panneau et la fenêtre 1,5 s (« pas su ») — deux réponses à la même question. Chaque surface sur un fond NEUF.
  'renouvellement-lent': { attendu: true, globales: { browser: { runtime: { id: 'x' } } }, store: { vrmSession: { access_token: 'jeton.perime', refresh_token: 'r-vivant', user_id: 'owner-banc', email: 'banc@vrm.test', expires_at: Date.now() - 60000 } }, renouvellementLent: 2000, fraisParSurface: true, accord: true },
  'pas-su': { attendu: null, globales: { browser: { runtime: { id: 'x' } } }, store: { vrmSession: { access_token: 'jeton.perime', refresh_token: 'r-vivant', user_id: 'owner-banc', email: 'banc@vrm.test', expires_at: Date.now() - 60000 } }, renouvellementMuet: true },
};

function fond(cas) {
  const f = faireFond({ src: SRC, store: Object.assign({}, cas.store), globales: cas.globales, onglets: [{ id: 7, url: 'https://www.vinted.fr/catalog', status: 'complete', windowId: 1 }] });
  // 5.818 : le panneau répond avec ce que l'appareil a gardé au bout de 8 s. Le banc raccourcit toutes les minuteries à 2 ms : celle-là
  // passait alors AVANT la réponse. Elle garde sa place, après les attentes de session.
  { const st0 = f.ctx.setTimeout; f.ctx.setTimeout = (fn, ms, ...a) => (Number(ms) >= 8000 && Number(ms) < 9000 ? setTimeout(fn, 4000, ...a) : st0(fn, ms, ...a)); }
  if (cas.renouvellementMuet) {
    const fetch0 = f.ctx.fetch;
    f.ctx.fetch = (u, o) => (/\/auth\/v1\/token/.test(String(u)) ? new Promise(() => {}) : fetch0(u, o));
  }
  if (cas.renouvellementLent) {
    const fetch0 = f.ctx.fetch;
    const corps = JSON.stringify({ access_token: 'jeton.neuf', refresh_token: 'r-neuf', token_type: 'bearer', expires_in: 3600, expires_at: Math.floor(Date.now() / 1000) + 3600, user: { id: 'owner-banc', email: 'banc@vrm.test' } });
    f.ctx.fetch = (u, o) => (/\/auth\/v1\/token/.test(String(u))
      ? new Promise((ok) => setTimeout(() => ok({ ok: true, status: 200, headers: { get: () => 'application/json' }, text: async () => corps, json: async () => JSON.parse(corps) }), cas.renouvellementLent))
      : fetch0(u, o));
  }
  return f;
}
async function surfaces(nom, cas) {
  let f = fond(cas);
  const env = (msg, sender) => { if (cas.fraisParSurface) f = fond(cas); return avec(f.envoyer(msg, sender), 9000); };
  const s = {};
  s.unique = await env({ from: 'vrm-badge', action: 'etatExtension' }, VINTED);
  s.robotLien = await env({ from: 'vrm-capte', action: 'capteLien' }, VINTED);
  s.panneau = await env({ from: 'vrm-badge', action: 'etat' }, VINTED);
  s.fenetre = await env({ from: 'cancale-popup', action: 'etatConnexion' }, { url: 'chrome-extension://x/popup.html' });
  s.accueil = await env({ from: 'vrm-badge', action: 'accueilEtat' }, VINTED);
  s.maj = await env({ from: 'cancale-popup', action: 'miseAJour' }, { url: 'chrome-extension://x/popup.html' });
  s.robotEtat = await env({ from: 'vrm-capte', action: 'robotEtat', langue: 'fr' }, VINTED);
  let pont = null; try { pont = vm.runInContext('typeof FICHIERS_PONT === "undefined" ? null : FICHIERS_PONT', f.ctx); } catch (_) { pont = null; }
  s.pont = pont ? Array.from(pont) : null;
  return { s, f };
}

const triEtat = (x) => (x === true ? 'relie' : x === false ? 'non' : 'pas-su');
const deFenetre = (e) => (!e || typeof e !== 'object' ? 'muet' : e.etat === 'connecte' ? 'relie' : ['renouvellement', 'pause'].includes(e.etat) ? 'pas-su' : ['deconnecte', 'expiree', 'attente'].includes(e.etat) ? 'non' : 'muet');
const dePanneau = (e) => (!e || !e.ok ? 'muet' : !e.vrm ? 'pas-su' : e.vrm.connecte === true ? 'relie' : e.vrm.connecte === false ? 'non' : 'muet');
const deAccueil = (e) => (!e || !e.ok ? 'muet' : !e.lien ? 'pas-su' : deFenetre(e.lien));

(async () => {
  for (const [nom, cas] of Object.entries(ETATS)) {
    console.log('\n' + nom);
    const { s, f } = await surfaces(nom, cas);
    // `accord` (renouvellement lent) : sur une machine chargée le jeton peut arriver avant OU après l'attente — la règle est
    //   que TOUTES les surfaces disent la même chose (relié, ou pas su), jamais « pas relié ».
    let voulu = triEtat(cas.attendu);
    const vus = {
      unique: s.unique && s.unique.lien ? s.unique.lien.etat : 'absent',
      robot: s.robotLien && s.robotLien.ok ? triEtat(s.robotLien.relie) : 'muet',
      panneau: dePanneau(s.panneau),
      fenetre: deFenetre(s.fenetre),
      accueil: deAccueil(s.accueil),
    };
    if (cas.accord && vus.unique === 'pas-su') voulu = 'pas-su';
    dit(Object.values(vus).every((v) => v === voulu), `${nom} : robot, panneau, fenêtre, Accueil et l'état unique disent tous « ${voulu} »`, JSON.stringify(vus));
    // Le geste : « Se connecter avec VRM » seulement quand c'est PROUVÉ ; « pas su » ⇒ attendre (« — » et la raison).
    const geste = s.unique && s.unique.lien ? s.unique.lien.geste : null;
    dit(geste === (voulu === 'relie' ? 'aucun' : voulu === 'non' ? 'lier' : 'attendre') && !!(s.unique && s.unique.lien && s.unique.lien.raison), `${nom} : le geste de l'état unique (« ${geste} ») suit l'état, avec sa raison`, JSON.stringify(s.unique && s.unique.lien));
    const mc = s.robotEtat && s.robotEtat.maintenant ? s.robotEtat.maintenant.cle : null;
    dit(voulu === 'non' ? mc === 'm_pas_relie' : mc !== 'm_pas_relie', `${nom} : « Maintenant » du robot ${voulu === 'non' ? 'dit « Pas relié »' : 'ne dit jamais « Pas relié »'}`, mc);
    if (voulu === 'relie') dit(!!(s.unique && s.unique.lien && s.unique.lien.email === 'banc@vrm.test') && (s.fenetre && s.fenetre.email) === 'banc@vrm.test', `${nom} : le compte VRM nommé, le même partout`, JSON.stringify({ u: s.unique && s.unique.lien, f: s.fenetre && s.fenetre.email }));
    // L'appareil : un ordinateur n'est JAMAIS Orion.
    const orion = nom === 'relie-orion';
    const ap = s.unique && s.unique.appareil;
    dit(!!ap && ap.paquet === (orion ? 'orion' : 'chromium') && ap.telephone === orion && ap.lienMaj === (orion ? ORION : ZIP), `${nom} : l'appareil de l'état unique (${orion ? 'Orion, iPhone' : 'ordinateur, paquet Chrome'})`, JSON.stringify(ap));
    dit(!!s.maj && s.maj.lien === (orion ? ORION : ZIP) && s.maj.paquet === (orion ? 'orion' : 'chromium'), `${nom} : « Nouvelle version » télécharge ${orion ? 'le dossier Orion' : 'le zip Chrome, jamais Orion'}`, JSON.stringify(s.maj && { lien: s.maj.lien, moteur: s.maj.moteur, paquet: s.maj.paquet }));
    for (const k of ['panneau', 'accueil', 'fenetre']) dit(!!(s[k] && s[k].appareil && s[k].appareil.paquet === (orion ? 'orion' : 'chromium')), `${nom} : ${k} porte le même appareil`, JSON.stringify(s[k] && s[k].appareil));
    if (!orion) {
      dit(!/Orion/i.test(JSON.stringify([s.maj, s.unique, s.panneau && s.panneau.appareil])), `${nom} : rien ne parle d'Orion à un ordinateur`, JSON.stringify(s.maj));
      dit(JSON.stringify(s.pont) === '["bridge.js"]', `${nom} : le pont réinjecté sur Chrome est le sien (aucun compat-firefox.js absent du paquet)`, JSON.stringify(s.pont));
    }
    // Le geste du robot : « Se connecter avec VRM » pose la demande de liaison (comme le panneau) et ouvre VRM avec elle.
    if (nom === 'pas-relie') {
      const avant = JSON.stringify(f.store.vrmLiaison || null);
      const r = await avec(f.envoyer({ from: 'vrm-capte', action: 'lierAvecVRM' }, VINTED), 5000);
      await new Promise((x) => setTimeout(x, 50));
      const l = f.store.vrmLiaison || {};
      dit(!!(r && r.ok) && Number(l.demandeAt) > 0 && l.retour && l.retour.tab === 7, `pas-relie : « Se connecter avec VRM » du robot = la liaison du panneau (demande posée, retour sur l'onglet Vinted)`, JSON.stringify({ r, avant, apres: l }));
    }
    try { f.ctx.setInterval = () => 0; } catch (_) {}
  }
  // Les pages : le pas à pas d'Orion ne se choisit QUE sur le paquet dit par le fond ; jamais `typeof browser`, jamais
  // « moteur firefox » ; le robot appelle la liaison du fond (pas une adresse nue).
  console.log('\npages');
  const lirePage = (n) => fs.readFileSync(path.join(EXT, n), 'utf8').replace(/\/\/[^\n]*|\/\*[\s\S]*?\*\//g, '');
  for (const n of ['vrm-badge.js', 'popup.js', 'vrm-capte.js', 'background.js']) {
    const t = lirePage(n);
    dit(!/typeof browser !== 'undefined'/.test(t) && !/moteur === 'firefox'/.test(t), `${n} : ni « typeof browser » ni « moteur firefox » pour choisir un paquet`);
  }
  for (const n of ['vrm-badge.js', 'popup.js', 'vrm-capte.js']) dit(/paquet === 'orion'/.test(lirePage(n)), `${n} : le pas à pas d'Orion seulement pour le paquet Orion`);
  const capte = lirePage('vrm-capte.js');
  const ouvrir = (capte.match(/const ouvrirVrm = [^\n]*/) || [''])[0];
  dit(/lierAvecVRM/.test(ouvrir), 'vrm-capte.js : « Se connecter avec VRM » du robot envoie la liaison au fond', ouvrir);
  console.log(ko ? `\n❌ audit-extension-coherente : ${ko} rouge(s) sur ${ok + ko}` : `\n✅ audit-extension-coherente : ${ok} contrôles`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });

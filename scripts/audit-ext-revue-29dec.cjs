#!/usr/bin/env node
// audit-ext-revue-29dec (29 déc. 2026) — LES CONSTATS DE LA REVUE « BOUTIQUE » DE L'EXTENSION, TENUS.
// Exécute ce qui s'exécute (vrai background.js dans un vm, morceaux de popup.js et des scripts de page), lit le reste :
//  E1. host_permissions : plus de `*.amazonaws.com` obligatoire ; les seaux exacts des bordereaux Vinted ; l'accès large part
//      AVEC Vestiaire (facultatif, mêmes origines demandées et vérifiées) ; un PDF Vestiaire n'est demandé que sur un seau S3 ;
//  E2. popup.html encadrée sans `?mode=carte|reparer` : la page est vidée (rien de cliquable sous un faux bouton) ; la carte
//      accepte eBay .de/.it/.es ; la langue du document est posée ; Souk (t4) a son nom ; l'autorisation des transporteurs
//      parle la langue du navigateur ;
//  E3. textes en dur retirés : « Sécurité du compte », « Mot de passe VRM » (carte du logo) ; un échec du fond après un droit
//      ACCORDÉ n'est plus dit « refusé » (tiers.js) ;
//  E4. l'éveil de l'ordinateur : relâché sans session VRM ; « Masquer ailleurs » ne le garde que s'il l'a ALLUMÉ ;
//  E5. le bilan de santé : l'heure de démarrage survit au service worker (storage.session), le rattrapage est une alarme ;
//  E6. Leboncoin : aucun morceau du corps d'une réponse n'est rangé (la forme seule, l'adresse sans requête) ;
//  E7. relevé des adresses vues : un lot sans rien de neuf ne fait AUCUNE requête (signature locale) ;
//  E8. les scripts de page espacent leurs essais après un refus du fond (5 s, 30 s, 2 min) ;
//  E9. `cheminNormalise` : le titre qui suit un identifiant part avec lui ;
//  E10. outils d'achat (Kops, V-Tools, Souk) : tiers-forme.js -> tiers-relais.js par un canal PRIVÉ (vrai MessageChannel de Node) ;
//      un message posé sur `window` par la page, avec l'étiquette publique, n'atteint plus le fond ; un second canal est ignoré ;
//  E11. le bandeau de remplissage eBay : chaque texte par une clé `eb29_*` (5 langues dans vrm-ui.js), ni orange ni couleur fixe ;
//  E12. le cache des lignes de travail : une clé par entrée, un succès du cache ne relit que SON entrée et n'écrit rien ;
//  E13. vrm-action.js : le minuteur de route (250 ms) ne regarde pas un onglet masqué.
// `--ext dossier` : un autre dossier d'extension (preuve sur le code d'avant, §6.1). Données inventées (dépôt public).
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const R = path.join(__dirname, '..');
const iE = process.argv.indexOf('--ext');
const EXT = iE > 0 ? path.resolve(process.argv[iE + 1]) : path.join(R, 'vinted-sync-extension');
const lire = (f) => { try { return fs.readFileSync(path.join(EXT, f), 'utf8'); } catch (_) { return ''; } };
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '  ✅ ' : '  ❌ ') + m + (!c && d != null ? ' — ' + (typeof d === 'string' ? d : JSON.stringify(d)) : '')); };
const sansCom = (t) => t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`\\])\/\/[^\n]*/g, '$1');

(async () => {
  const BG = lire('background.js');
  const { faireFond } = require('./_fond-vm.cjs');
  const fond = (o = {}) => faireFond(Object.assign({ src: path.join(EXT, 'background.js') }, o));
  // ── E1
  {
    let man = {}; try { man = JSON.parse(lire('manifest.json')); } catch (_) {}
    const hp = man.host_permissions || [], op = man.optional_host_permissions || [];
    dit(!hp.includes('https://*.amazonaws.com/*') && hp.includes('https://svc-shipping-labels.s3.eu-central-1.amazonaws.com/*') && hp.filter((h) => /amazonaws/.test(h)).every((h) => /^https:\/\/svc-shipping-labels\.s3[.-]/.test(h)), 'E1 les hôtes AWS obligatoires sont les seaux exacts des bordereaux Vinted', hp.filter((h) => /amazonaws/.test(h)));
    dit(op.includes('https://*.amazonaws.com/*'), 'E1 l’accès S3 large est facultatif (demandé avec Vestiaire)', op);
    const f = fond(); const C = f.ctx;
    let orig = null; try { orig = vm.runInContext('SITES_FACULTATIFS.vestiaire.origines', C); } catch (_) {}
    const aut = lire('autoriser.js');
    dit(Array.isArray(orig) && orig.includes('https://*.amazonaws.com/*') && /vestiaire: \{ origines: \[VC, S3\]/.test(aut) && /sites: \{ origines: \[LBC, VC, S3\]/.test(aut), 'E1 la demande (autoriser.js) et la vérification (SITES_FACULTATIFS) disent les mêmes origines', orig);
    const okPdf = typeof C.HOTE_PDF_VC_OK === 'function';
    dit(okPdf && C.HOTE_PDF_VC_OK('https://vc-labels.s3.eu-west-1.amazonaws.com/x/1.pdf') && !C.HOTE_PDF_VC_OK('https://ec2-1-2-3-4.compute.amazonaws.com/x.pdf') && !C.HOTE_PDF_VC_OK('https://execute-api.eu-west-1.amazonaws.com/x.pdf') && !C.HOTE_PDF_VC_OK('http://b.s3.amazonaws.com/x.pdf') && !C.HOTE_PDF_VC_OK('https://b.s3.amazonaws.com/x.html'), 'E1 un bordereau Vestiaire n’est demandé que sur un seau S3, en https, en .pdf');
    const vi = lire('vc-inject.js'), vc = lire('vc.js');
    dit(!/\(\^\|\\\.\)amazonaws\\\.com\$\/i/.test(vi) && /\\\.s3\(\?:\[\.-\]\[a-z0-9-\]\+\)\*\\\.amazonaws\\\.com/.test(vi) && /\\\.s3\(\?:\[\.-\]\[a-z0-9-\]\+\)\*\\\.amazonaws\\\.com/.test(vc), 'E1 vc-inject.js et vc.js : seulement un seau S3');
  }
  // ── E2
  {
    const P = lire('popup.js');
    const i0 = P.indexOf('const ENCADREE'), i1 = P.indexOf("\nelse { charger();", i0);
    let vide = null, fenetre = null;
    if (i0 > 0 && i1 > i0) {
      const bout = P.slice(i0, P.indexOf('\n', i1 + 2));
      const jouer = (q, encadre) => {
        const appels = []; const body = { replaceChildren: () => appels.push('vide'), setAttribute: () => {} };
        const w = {}; w.top = encadre ? {} : w;
        const c = { window: w, document: { body }, CARTE: /mode=carte/.test(q), REPARER: /mode=reparer/.test(q), ONGLET: /mode=onglet/.test(q), VUE_ETAT: false, globalThis: {}, cadreAutorise: () => true,
          reparerSiPerime: () => ({ then: () => {} }), lancerCadre: () => appels.push('carte'), versLePanneauOuCharger: () => appels.push('onglet'), charger: () => appels.push('fenetre'), montrerMiseAJour: () => {}, montrerAccordJetons: () => appels.push('accord'), lancerListes: () => {} };
        vm.createContext(c); vm.runInContext(bout.replace('const ENCADREE', 'var ENCADREE'), c); return appels;
      };
      vide = jouer('', true); fenetre = jouer('', false);
      const onglet = jouer('?mode=onglet', true), carte = jouer('?mode=carte', true);
      dit(vide.includes('vide') && !vide.includes('accord') && onglet.includes('vide') && !onglet.includes('onglet') && carte.includes('carte') && fenetre.includes('fenetre'), 'E2 popup.html encadrée sans carte ni réparation : vidée (l’accord des jetons n’est jamais posé dans un cadre)', { vide, onglet, carte, fenetre });
    } else dit(false, 'E2 popup.js refuse d’être encadrée sans carte ni réparation', 'garde absente');
    const hc = /const HOTES_CADRE = (\/.*\/);/.exec(P);
    let re = null; try { re = hc ? vm.runInNewContext(hc[1]) : null; } catch (_) {}
    dit(re && re.test('https://www.ebay.de') && re.test('https://www.ebay.es') && re.test('https://www.ebay.it') && !re.test('https://www.ebay.co.uk.exemple.test'), 'E2 la carte s’affiche sur eBay .de / .it / .es (le manifeste leur ouvre popup.html)');
    dit(/document\.documentElement\.lang = LANGUE/.test(P), 'E2 popup.js pose la langue du document');
    dit(/const NOMS_BILAN = \{[^}]*t4: 'Souk'/.test(P) && !/'V-tools'/.test(P), 'E2 Souk a son nom dans le bilan (plus « t4 »), « V-Tools » partout');
    const corpsTp = (P.slice(P.indexOf('function rendreTranspPermis'), P.indexOf('\n}\n', P.indexOf('function rendreTranspPermis'))));
    const mots = ['tp_texte', 'tp_bouton', 'tp_ok', 'tp_refus'].every((k) => new RegExp(k + ": \\{ fr: '[^']+', en: '[^']+', es: '[^']+', it: '[^']+', de: '[^']+' \\}").test(P));
    dit(mots && !/Autoriser VRM à lire|C’est autorisé|Ce n’est pas autorisé|Pour lire le suivi/.test(corpsTp), 'E2 l’autorisation des transporteurs : 5 langues, aucun texte en dur');
  }
  // ── E3
  {
    const B = lire('vrm-badge.js'), U = lire('vrm-ui.js'), T = lire('tiers.js');
    dit(!/>Sécurité du compte</.test(B) && /TU\('secu_lib'\)/.test(B) && /secu_lib: \{ fr: "[^"]+", en: "[^"]+", es: "[^"]+", it: "[^"]+", de: "[^"]+" \}/.test(U), 'E3 « Sécurité du compte » passe par la traduction (5 langues)');
    dit(!/placeholder="Mot de passe VRM"/.test(B), 'E3 le champ du mot de passe n’a plus de texte en dur');
    dit(/code === 'refuse' \? 'tt_p_refus' : 'tt_p_echec'/.test(T) && /tt_p_echec: \{ fr: "[^"]+", en: "[^"]+", es: "[^"]+", it: "[^"]+", de: "[^"]+" \}/.test(U) && !/\(r && r\.code\) \|\| 'refuse'/.test(T), 'E3 accordé puis raté côté fond : le geste est dit, pas « refusé »');
  }
  // ── E4
  {
    const jouer = async (lignes, sansSession) => {
      const f = fond({ lignes });
      const ap = []; f.ctx.chrome.power = { requestKeepAwake: (n) => ap.push('garde'), releaseKeepAwake: () => ap.push('relache') };
      if (sansSession) { await f.ctx.chrome.storage.local.set({ vrmEveil: { liste: ['offres'], lu: Date.now(), garde: true } }); f.ctx.loadSession = async () => null; try { vm.runInContext('loadSession = async () => null', f.ctx); } catch (_) {} }
      const r = await f.ctx.eveilTick();
      return { r, ap };
    };
    const a = await jouer({ main: { vinted_offres_auto: true } }, true);
    dit(a.r && a.r.garde === false && a.ap.includes('relache') && !a.ap.includes('garde'), 'E4 sans session VRM, l’éveil est relâché (la liste d’avant n’est pas gardée)', a);
    const b = await jouer({ main: { vinted_masquer_ailleurs: { actif: false, items: [{ id: '123456', uid: '111' }] } } }, false);
    dit(b.r && b.r.garde === false && !b.ap.includes('garde'), 'E4 « Masquer ailleurs » pas allumé : l’ordinateur n’est pas gardé éveillé', b);
    const c = await jouer({ main: { vinted_masquer_ailleurs: { actif: true, items: [] } } }, false);
    dit(c.r && c.r.garde === true, 'E4 « Masquer ailleurs » allumé par lui : gardé éveillé', c);
  }
  // ── E5
  {
    const f = fond();
    const sess = {}; f.ctx.chrome.storage.session = { get: async (k) => ({ [k]: sess[k] }), set: async (o) => { Object.assign(sess, o); } };
    const crees = []; const al = f.ctx.chrome.alarms || (f.ctx.chrome.alarms = {}); const avant = al.create; al.create = (n, o) => { crees.push([n, o]); if (typeof avant === 'function') try { avant.call(al, n, o); } catch (_) {} };
    let dem = null; try { dem = vm.runInContext('typeof santeDemarreA === "function" ? santeDemarreA : null', f.ctx); } catch (_) {}
    if (dem) {
      sess.vrmSanteDemarre = Date.now() - 3600000;   // le navigateur a démarré il y a 1 h ; CE worker vient de naître
      const r = await f.ctx.santeTick('alarme');
      dit(!(r && r.saute === 'demarrage'), 'E5 un worker neuf réveillé par l’alarme du bilan ne saute plus « démarrage » (heure gardée dans storage.session)', r);
    } else dit(false, 'E5 l’heure de démarrage du bilan survit au service worker', 'santeDemarreA absente');
    let arm = null; try { arm = vm.runInContext('typeof santeDemarrageArmer === "function" ? santeDemarrageArmer : null', f.ctx); } catch (_) {}
    if (arm) arm();
    dit(!!arm && crees.some(([n, o]) => n === 'vrm-sante-demarrage' && o && o.delayInMinutes === 1.5) && !/onStartup[^\n]*setTimeout\(\(\) => \{ sansRejet\(santeTick\('demarrage'\)/.test(BG), 'E5 le rattrapage du démarrage est une alarme (1,5 min), plus un minuteur de 90 s', crees);
  }
  // ── E6
  {
    const i = BG.indexOf('async function handleLbcRaw(');
    const corps = sansCom(BG.slice(i, BG.indexOf('\nasync function ', i + 10)));
    const s = /storeLbcRecon\(\{[^\n]*sample: \{([^\n]*)\}/.exec(corps);
    dit(!!s && !/\bbody\s*:/.test(s[1]) && /forme: formeEchantillon\(body\)/.test(s[1]) && /urlSans/.test(s[1]), 'E6 Leboncoin : la forme de la réponse, jamais un morceau du corps ; l’adresse sans sa requête', s && s[1]);
  }
  // ── E7
  {
    const f = fond({ connecte: '111' });
    let n = 0; const f0 = f.ctx.fetch; f.ctx.fetch = async (u, o) => { if (/seen_urls/.test(String(u))) n++; return f0(u, o); };
    try { vm.runInContext('fetchBase = undefined', f.ctx); } catch (_) {}
    const lot = ['GET /api/v2/users/{id} 200'];
    try { await f.ctx.storeSeenUrls('www.vinted.fr', lot, {}, null); } catch (_) {}
    const n1 = n;
    try { await f.ctx.storeSeenUrls('www.vinted.fr', lot, {}, null); await f.ctx.storeSeenUrls('www.vinted.fr', lot, {}, null); } catch (_) {}
    const ligne = f.lignes && f.lignes.harvest_111_seen_urls;
    dit(n1 >= 1 && n === n1 && !!ligne, 'E7 relevé des adresses : un lot déjà vu ne refait aucune requête (avant : la ligne entière relue toutes les 20 s)', { premier: n1, total: n, ecrit: !!ligne });
    try { await f.ctx.storeSeenUrls('www.vinted.fr', ['GET /api/v2/items/{id} 200'], {}, null); } catch (_) {}
    dit(n > n1, 'E7 un chemin neuf part tout de suite', { total: n });
  }
  // ── E8
  {
    const I = sansCom(lire('vinted-infos.js')), Cp = sansCom(lire('vinted-capture.js'));
    dit(/if \(Date\.now\(\) < pasAvant\) return;/.test(I) && /pasAvant = Date\.now\(\) \+ ATTENTES_ECHEC\[/.test(I) && /ATTENTES_ECHEC = \[5000, 30000, 120000\]/.test(I), 'E8 vinted-infos.js : 5 s, 30 s, 2 min après un refus du fond');
    dit(/if \(Date\.now\(\) < pasAvantN\) return;/.test(Cp) && /pasAvantN = Date\.now\(\) \+ ATTENTES_ECHEC_N\[/.test(Cp), 'E8 vinted-capture.js (numéros) : même espacement');
  }
  // ── E9
  {
    const f = fond();
    let cn = null; try { cn = vm.runInContext('(() => { const m = ' + JSON.stringify(lire('inject.js')) + '.match(/function cheminNormalise\\(p\\) \\{[\\s\\S]*?\\n  \\}/); return m ? (0, eval)("(" + m[0] + ")") : null; })()', vm.createContext({})); } catch (_) { cn = null; }
    dit(typeof cn === 'function' && cn('/items/1234567-nike-air-max-90') === '/items/{id}' && cn('/api/v2/users/123456/items') === '/api/v2/users/{id}/items', 'E9 inject.js : « /1234567-nike-air-max » devient « /{id} » (le titre ne part pas)', cn ? cn('/items/1234567-nike-air-max-90') : null);
    void f;
  }
  // ── E10
  {
    const SF = lire('tiers-forme.js'), SR = lire('tiers-relais.js');
    const ecoutes = []; const envois = [];
    const win = { location: new URL('https://kops.gg/purchases'), fetch: async (u) => { const corps = JSON.stringify({ items: [{ id: 1, status: 'x' }], total: 1 }); const r = { ok: true, status: 200, url: String(u), headers: { get: (k) => (/type/i.test(k) ? 'application/json' : /length/i.test(k) ? String(corps.length) : null) }, clone() { return r; }, text: async () => corps, json: async () => JSON.parse(corps) }; return r; }, XMLHttpRequest: function () {},
      addEventListener: (t, f) => { if (t === 'message') ecoutes.push(f); } };
    win.postMessage = (d, origine, ports) => { const ev = { source: win, origin: 'https://kops.gg', data: d, ports: ports || [] }; for (const f of ecoutes.slice()) { try { f(ev); } catch (_) {} } };
    win.window = win; win.self = win;
    const base = { URL, JSON, Object, Array, Set, Map, Math, Number, String, Promise, RegExp, Date, setTimeout, clearTimeout, console: { log() {} }, MessageChannel, MessagePort, MessageEvent: typeof MessageEvent === 'function' ? MessageEvent : function () {}, Reflect };
    const iso = Object.assign({}, base, { window: win, location: win.location, chrome: { runtime: { id: 'x', lastError: null, sendMessage: (m, cb) => { envois.push(m); if (cb) cb({ ok: true }); } } } });
    let erreur = null;
    try {
      vm.runInContext(SR, vm.createContext(iso), { filename: 'tiers-relais.js' });
      vm.runInContext(SF, vm.createContext(Object.assign(win, base)), { filename: 'tiers-forme.js' });
    } catch (e) { erreur = String(e && e.message || e); }
    const faux = { __vrmTiersAchats1: 1, achats: [{ cle: 'tx:123456789', tx: '123456789', items: ['4455667788'], compte: 'faux', prixC: 100, totalC: 100, devise: 'EUR', source: 'banc' }] };
    win.postMessage(faux, 'https://kops.gg');
    win.postMessage({ __vrmTiersForme1: 1, hote: 'api.kops.gg', chemin: '/v1/purchases', methode: 'GET', statut: 200, forme: ['items:liste[1]'] }, 'https://kops.gg');
    const mc2 = new MessageChannel(); win.postMessage({ __vrmTiersCanal1: 1 }, 'https://kops.gg', [mc2.port2]); mc2.port1.postMessage(faux);
    await new Promise((r) => setTimeout(r, 80));
    const relayes = envois.filter((m) => m && (m.action === 'achats' || m.action === 'forme'));
    // Le vrai chemin : la page charge une réponse, tiers-forme.js la relève et la passe par le port privé.
    const avantVrai = envois.length;
    try { await win.fetch('https://api.kops.gg/v1/purchases?page=1'); } catch (_) {}
    await new Promise((r) => setTimeout(r, 120));
    const vrais = envois.slice(avantVrai).filter((m) => m && m.action === 'forme');
    dit(!erreur && relayes.length === 0, 'E10 un faux achat posé sur window par la page (étiquette publique), ou par un second canal, n’atteint pas le fond', { erreur, relayes: relayes.map((m) => m.action) });
    // Le vrai canal, lui, marche : une forme relevée par tiers-forme.js arrive au fond.
    let okVrai = false;
    try { const cnl = vm.runInContext('typeof versRelais', vm.createContext({})); void cnl; } catch (_) {}
    const iP = SF.indexOf('const versRelais'); okVrai = iP > 0 && /RA\(PM, canal, \[m\]\)/.test(SF) && /__vrmTiersCanal1: 1 \}, location\.origin, \[mc\.port2\]/.test(SF);
    dit(vrais.length >= 1, 'E10 une forme relevée par tiers-forme.js arrive bien au fond par le port privé', { envois: envois.map((m) => m && m.action) });
    dit(okVrai && !/window\.postMessage\(\{ \[ETIQ/.test(SF), 'E10 tiers-forme.js n’envoie plus rien par window.postMessage : le port privé, méthode figée au chargement');
    const bgI = BG.indexOf('async function tiersInjecterOuverts');
    const corpsI = BG.slice(bgI, BG.indexOf('\n}\n', bgI));
    dit(corpsI.indexOf("'tiers-relais.js'") > 0 && corpsI.indexOf("'tiers-relais.js'") < corpsI.indexOf("files: ['tiers-forme.js']"), 'E10 onglet déjà ouvert : le relais est posé avant tiers-forme.js (il écoute la remise du canal)');
  }
  // ── E11
  {
    const E = lire('ebay.js'), U = lire('vrm-ui.js');
    const i = E.indexOf('function bandeau('), corps = E.slice(i, E.indexOf("el.querySelector('#vrm-eb-refill').onclick", i));
    const cles = [...new Set((corps.match(/TE\(['"](eb29_[a-z0-9_]+)['"]/g) || []).map((x) => x.slice(4, -1)))].concat(['eb29_ph_n', 'eb29_ph_1', 'eb29_champ_n', 'eb29_champ_1', 'eb29_relis', 'eb29_colle']);
    const manque = [...new Set(cles)].filter((k) => !new RegExp(k + ": \\{ fr: (['\"]).+?\\1, en: (['\"]).+?\\2, es: (['\"]).+?\\3, it: (['\"]).+?\\4, de: (['\"]).+?\\5 \\}").test(U));
    const enDur = ['>Re-remplir<', '>Copier la description<', 'title="Fermer"', '>Pourquoi ?<', '`aucune photo attachée`', "const pourquoi = (n > 0 ? 'Relis"].filter((x) => corps.includes(x));
    dit(cles.length >= 15 && manque.length === 0 && enDur.length === 0, 'E11 bandeau eBay : chaque texte a sa clé en 5 langues, aucun texte en dur', { cles: cles.length, manque, enDur });
    const rendus = corps.slice(corps.indexOf('const photos ='));
    dit(!/#F5A524/i.test(corps) && !/#E8ECF2|#8A93A3|#303036/i.test(rendus), 'E11 bandeau eBay : ni orange (#F5A524), ni couleur sombre fixe');
    // Le rendu en anglais : la vraie fonction TE avec la vraie table de vrm-ui.js.
    let rendu = '';
    try {
      const html = { v: '' };
      const el = { id: '', setAttribute() {}, querySelector: () => ({}), style: {}, remove() {} };
      const doc = { getElementById: () => el, createElement: () => el, documentElement: { appendChild() {} } };
      const ctx = vm.createContext({ globalThis: null, document: doc, String, Object, Number, JSON });
      ctx.globalThis = ctx;
      vm.runInContext(U.slice(0, 0), ctx);
      const mUI = /const MOTS = \{[\s\S]*?\n  \};/.exec(U);
      if (mUI) vm.runInContext('var MOTS_UI = (() => { ' + mUI[0] + ' return MOTS; })();', ctx);
      ctx.VRM_UI = { langue: () => 'en', MOTS: ctx.MOTS_UI, T: (k, v) => { let t = (ctx.MOTS_UI[k] || {}).en || k; for (const x of Object.keys(v || {})) t = t.split('{' + x + '}').join(String(v[x])); return t; }, habiller() {} };
      const fn = 'var esc = (s) => String(s == null ? "" : s); var photosEtat = { n: 3, rates: 0 }; var arrete = true; var poserHtml = (e, h) => { RENDU = h; }; var RENDU = "";\n' + corps + "}";
      vm.runInContext(fn + '\nbandeau(5, { numero: "12" });', ctx);
      rendu = ctx.RENDU || '';
    } catch (e) { rendu = 'ERREUR ' + (e && e.message); }
    dit(/5 fields filled/.test(rendu) && /3 photos attached/.test(rendu) && /Fill again/.test(rendu) && !/Re-remplir|Pourquoi/.test(rendu), 'E11 bandeau eBay rendu en anglais quand l’écran est en anglais', rendu.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').slice(0, 200));
  }
  // ── E12
  {
    const ligneR = { v: 1, at: 1700000000000, rev: 3, par: 'app', cles: { vinted_cadence: { actionsH: 50 }, vrm_prix_mini: {} } };
    const f = fond({ lignes: { main: { rev: 7, vinted_cadence: { actionsH: 1 }, vinted_annonce_numeros: { a: 'x'.repeat(2000) } }, vrm_reglages_auto: ligneR } });
    vm.runInContext('(function(){ var r = Date.now; Date.now = function(){ return r() + (globalThis.__decalage || 0); }; })();', f.ctx);
    const ecrits = [], lus = []; const loc = f.ctx.chrome.storage.local; const set0 = loc.set.bind(loc), get0 = loc.get.bind(loc);
    loc.set = (o, cb) => { for (const k of Object.keys(o || {})) ecrits.push(k); return set0(o, cb); };
    loc.get = (k, cb) => { for (const x of [].concat(k == null ? ['*'] : typeof k === 'object' && !Array.isArray(k) ? Object.keys(k) : k)) lus.push(String(x)); return get0(k, cb); };
    const lire = async () => { f.ctx.__decalage = (f.ctx.__decalage || 0) + 4000; return f.ctx.lireMain(['vinted_cadence', 'vinted_annonce_numeros']); };
    await lire();
    const premiers = ecrits.filter((k) => /^vrmCacheLignes/.test(k));
    ecrits.length = 0; lus.length = 0;
    const r2 = await lire();
    const lusCache = lus.filter((k) => /^vrmCacheLignes/.test(k));
    dit(premiers.some((k) => /^vrmCacheLignesTravail:main\|/.test(k)) && !premiers.includes('vrmCacheLignesTravail'), 'E12 la projection de main est rangée sous SA clé (plus une clé unique de toutes les projections)', premiers);
    dit(r2 && r2.vinted_cadence && lusCache.length >= 1 && lusCache.every((k) => k !== 'vrmCacheLignesTravail') && !ecrits.some((k) => /^vrmCacheLignes/.test(k)), 'E12 servi par le cache : seule SON entrée est relue, rien n’est réécrit (avant : toutes les projections relues à chaque appel)', { lusCache, ecrits });
  }
  // ── E13
  {
    const A = sansCom(lire('vrm-action.js'));
    const m = /setInterval\(\(\) => \{([^\n]*?)\}, 250\)/.exec(A);
    dit(!!m && /^\s*if \(document\.hidden\) return;/.test(m[1]) && /visibilitychange/.test(A), 'E13 vrm-action.js : le minuteur de 250 ms se tait dans un onglet masqué (repris au retour)', m && m[1]);
  }
  console.log((ko ? '❌' : '✅') + ` audit-ext-revue-29dec : ${ok} verts, ${ko} rouges`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.log('  ❌ banc en erreur — ' + (e && e.stack || e)); process.exit(1); });

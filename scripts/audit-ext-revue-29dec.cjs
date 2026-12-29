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
//  E9. `cheminNormalise` : le titre qui suit un identifiant part avec lui.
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
  console.log((ko ? '❌' : '✅') + ` audit-ext-revue-29dec : ${ok} verts, ${ko} rouges`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.log('  ❌ banc en erreur — ' + (e && e.stack || e)); process.exit(1); });

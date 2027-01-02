#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  audit-v18-legal — LE RISQUE ACCEPTÉ, ET DES TEXTES VRAIS (27 déc. 2026)   ·   node scripts/audit-v18-legal.cjs [--prouve]
//  R1 le serveur REFUSE un paiement sans la case du risque (api/compte.js EXÉCUTÉ : 400, rien chez Stripe), même avec les CGV ;
//  R2 avec elle : version, date et langue partent dans les métadonnées de la session ET de l'abonnement ; la preuve les relit ;
//  R3 la route `mode=risques` : pas accepté ⇒ false ; case non cochée ⇒ 400 ; vieux texte ⇒ 409 ; base en panne ⇒ 503, rien écrit ;
//     accepté ⇒ UNE ligne (version, date du serveur, langue, texte exact, où), jamais réécrite ; un accord du paiement suffit ;
//  R4 un seul texte : l'extension porte la copie mot pour mot, la même version ; la case n'est jamais précochée ; chaque « Oui,
//     allumer » du panneau et chaque allumage de l'app passe par l'accord ;
//  R5 l'article 9 des CGV existe dans les 5 langues (#risques), nomme l'interdiction de Vinted, et GARDE les droits (faute de VRM,
//     14 jours, conformité) — aucune exclusion totale de responsabilité ; les CGU non plus ;
//  W1 public/legal/extension.html et le manifeste disent les MÊMES sites, dans les deux sens ;
//  W2 la page et les 5 fiches disent l'IA en ligne (Google, Gemini), le journal, la liste d'adresses non signée ; plus de « rien
//     d'envoyé ailleurs » ; le menu du clic droit = MENU_ICONE ;
//  J1 l'IA de l'appareil ne dépose jamais ce qu'elle a lu : ni l'extension, ni l'app, et le serveur l'écarte (EXÉCUTÉ).
//  F1 la marque invisible : découverte une fois par moment, trois étapes ≤ 8 mots, 5 langues, l'offre respectée.
//  Aucune donnée réelle, aucun réseau. `--prouve` : chaque mutation doit rendre l'audit rouge.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
process.env.VRM_PAIEMENTS_OUVERTS = '1';   // (1er janv. 2027) ce contrôle juge la caisse OUVERTE ; fermée : audit-interrupteur-paiements.cjs
const fs = require('fs'), path = require('path'), os = require('os'), { spawnSync } = require('child_process');
const R = process.env.VRM_RACINE || path.join(__dirname, '..');
// (28 déc., decoupe) App.jsx découpé (src/ecrans/*.jsx) : « src/App.jsx » se lit en entier, chaque morceau recollé à sa place (tel qu'écrit).
const lire = (f) => { try { return f === 'src/App.jsx' ? require('./_source-app.cjs').sourceAppCode(R) : fs.readFileSync(path.join(R, f), 'utf8'); } catch (_) { return ''; } };
const L5 = ['fr', 'en', 'es', 'it', 'de'];
let ko = 0; const dit = (c, m, d) => { if (!c) ko++; console.log((c ? '✅ ' : '❌ ') + m + (!c && d ? ' — ' + String(d).slice(0, 240) : '')); };
const U = '11111111-1111-4111-8111-111111111111';

async function controles() {
  const stripe = [], ecrits = []; const M = { ligne: null, paiement: null, panne: false };
  const rep = (o, s = 200) => ({ ok: s < 300, status: s, headers: { get: () => null }, json: async () => o, text: async () => JSON.stringify(o) });
  global.fetch = async (url, o = {}) => {
    const u = String(url), m = o.method || 'GET';
    if (u.includes('/auth/v1/user')) return rep({ id: U, email: 'banc@vrm.test' });
    if (u.includes('/rpc/vrm_acces')) return rep({ proprietaire: false, obligatoire: true, acces: false });
    if (u.includes('/rest/v1/app_data') && u.includes('vrm_risques_acceptes')) return M.panne ? rep({}, 503) : rep(M.ligne ? [{ data: M.ligne }] : []);
    if (u.includes('/rest/v1/app_data') && m === 'POST') { const b = JSON.parse(o.body || '[]'); const x = (Array.isArray(b) ? b : [b])[0]; if (x && x.id === 'vrm_risques_acceptes') { ecrits.push(x); M.ligne = x.data; } return rep([], 201); }
    if (u.includes('/rest/v1/abonnements') && u.includes('consentement_paiement')) return rep(M.paiement ? [{ consentement_paiement: M.paiement }] : []);
    if (u.includes('/rest/v1/')) return m === 'GET' ? rep([]) : rep([{}], 201);
    if (u.startsWith('https://api.stripe.com/v1/')) {
      const c = u.slice(26).split('?')[0], corps = decodeURIComponent(String(o.body || '')).replace(/\+/g, ' '); stripe.push({ c, m, corps });
      if (c === 'prices') return rep({ data: [{ id: 'price_banc', unit_amount: 1999, currency: 'eur', recurring: { interval: 'month' }, lookup_key: decodeURIComponent((/lookup_keys(?:%5B%5D|\[\])=([^&]+)/.exec(u) || [])[1] || '') }] });
      if (c === 'checkout/sessions' && m === 'POST') return rep({ id: 'cs_banc', url: 'https://checkout.stripe.com/c/pay/cs_banc' });
      return rep(m === 'GET' ? { object: 'list', data: [] } : {});
    }
    return rep({}, 404);
  };
  Object.assign(process.env, { STRIPE_SECRET_KEY: 'sk_test_banc', SUPABASE_SERVICE_KEY: 'service-banc' });
  const mod = await import('file://' + path.join(R, 'api/compte.js'));
  const DEB = await import('file://' + path.join(R, 'api/_lib/debit-vendeur.js')).catch(() => ({}));
  try { await import('file://' + path.join(R, 'public/legal/editeur.js')); } catch (_) {}
  if (globalThis.VRM_EDITEUR) for (const k of Object.keys(globalThis.VRM_EDITEUR)) globalThis.VRM_EDITEUR[k] = 'essai ' + k;
  const appel = async (mode, body, method = 'POST', headers = {}) => { if (DEB._viderDebits) DEB._viderDebits(); const r = { code: null, corps: null, setHeader() {}, end() { return r; } }; r.status = (n) => { r.code = n; return r; }; r.json = r.send = (x) => { r.corps = x; return r; };
    const q = { method, query: { mode }, headers: { authorization: 'Bearer a.b.c', ...headers }, body, async *[Symbol.asyncIterator]() {} }; await mod.default(q, r); return r; };
  const ok = { cgv: true, accesImmediat: true, plan: 'pro', plateforme: 'vinted', langue: 'es' }, sess = () => stripe.filter((x) => x.c === 'checkout/sessions' && x.m === 'POST');
  // R1
  for (const [nom, x] of [['absente', {}], ['non cochée', { risques: false }], ['en texte', { risques: 'true' }]]) { stripe.length = 0; const r = await appel('checkout', { ...ok, ...x }); dit(r.code === 400 && r.corps && r.corps.erreur === 'risques' && !sess().length, `R1 case du risque ${nom} ⇒ 400, rien chez Stripe`, `HTTP ${r.code} ${JSON.stringify(r.corps)}`); }
  { const r = await appel('checkout', { ...ok }, 'POST', { origin: 'chrome-extension://abcdefghijklmnopabcdefghijklmnop' }); dit(/extension/i.test((r.corps || {}).message || ''), 'R1 une extension d’avant cette case : on lui dit le geste (la mettre à jour)'); }
  // R2
  stripe.length = 0; const p = await appel('checkout', { ...ok, risques: true }); const c = (sess()[0] || {}).corps || '';
  const ch = (n) => { const m = new RegExp('(?:^|&)' + n.replace(/[[\]]/g, '\\$&') + '=([^&]*)').exec(c); return m ? m[1] : ''; };
  const RI = await import('file://' + path.join(R, 'api/_lib/risques.js')).catch(() => null);
  dit(p.code === 200 && !!RI && ['metadata', 'subscription_data[metadata]'].every((k) => ch(k + '[risques_version]') === RI.RISQUES_VERSION && /^\d{4}-\d\d-\d\dT/.test(ch(k + '[risques_acceptes_le]')) && ch(k + '[risques_langue]') === 'es'), 'R2 version, date, langue dans la session ET l’abonnement Stripe', `HTTP ${p.code} ${JSON.stringify(p.corps)}`);
  if (!RI) { dit(false, 'R3 api/_lib/risques.js existe'); return; }
  const meta = { risques_version: RI.RISQUES_VERSION, risques_acceptes_le: '2026-12-27T10:00:00.000Z', risques_langue: 'es' }, P = mod.preuveConsentement;
  const pr = P({ id: 'cs', created: 1798000000, metadata: meta, consent: { terms_of_service: 'accepted' } });
  dit(pr.risques && pr.risques.texte === RI.RISQUES_TEXTES.es && pr.risques.le === meta.risques_acceptes_le && P({ id: 'cs', metadata: {} }).risques === null, 'R2 la preuve rangée porte le texte exact ; sans métadonnée ⇒ null, jamais devinée');
  // R3
  const V = RI.RISQUES_VERSION, post = (x) => appel('risques', { accepte: true, version: V, langue: 'de', ou: 'automatisme-extension', ...x });
  let r = await appel('risques', null, 'GET'); dit(r.code === 200 && r.corps.accepte === false, 'R3 rien accepté ⇒ false');
  r = await post({ accepte: false }); dit(r.code === 400 && !ecrits.length, 'R3 case non cochée ⇒ 400, rien rangé');
  r = await post({ version: 'vieille' }); dit(r.code === 409 && !ecrits.length, 'R3 un texte périmé ⇒ 409, rien rangé');
  M.panne = true; r = await post(); dit(r.code === 503 && !ecrits.length, 'R3 lecture ratée ⇒ 503, rien n’est écrit par-dessus'); M.panne = false;
  r = await post(); const e = ecrits[0] && ecrits[0].data.acceptations[0]; dit(r.code === 200 && r.corps.accepte === true && !!e && ecrits[0].owner === U && e.texte === RI.RISQUES_TEXTES.de && e.langue === 'de' && e.ou === 'automatisme-extension' && e.version === V && Date.now() - Date.parse(e.le) < 60000, 'R3 accepté ⇒ la preuve : version, date du serveur, langue, texte, où', JSON.stringify(e));
  await post(); r = await appel('risques', null, 'GET'); dit(ecrits.length === 1 && r.corps.accepte === true, 'R3 déjà accepté ⇒ jamais redemandé ni réécrit');
  M.ligne = null; M.paiement = { risques: pr.risques }; r = await appel('risques', null, 'GET'); dit(r.corps && r.corps.accepte === true, 'R3 accepté au paiement ⇒ pas redemandé à l’automatisme');
  // R4
  const ui = lire('vinted-sync-extension/vrm-ui.js'), bg = lire('vinted-sync-extension/background.js'), badge = lire('vinted-sync-extension/vrm-badge.js'), app = lire('src/App.jsx'), reg = lire('src/ecrans/Reglages.jsx');
  dit(L5.every((l) => ui.includes(`${l}: ${JSON.stringify(RI.RISQUES_TEXTES[l])}`)) && bg.includes(`RISQUES_VERSION_EXT = '${V}'`), 'R4 l’extension porte le même texte (5 langues) et la même version');
  // (28 déc., decoupe) `app` = le texte entier de l'app (App.jsx + src/ecrans/*.jsx, Réglages compris) : chaque écran de paiement compté une fois.
  dit(app.split('risques: true, plan').length - 1 === 3 && !/risques: true \}\)|useState\(\{[^}]*risques: true/.test(app + reg) && /casesPaiementCochees = \(c\) => casesCgvCochees\(c\) && c\.risques === true/.test(app) && /of8Cases = \{ cgv: false, acces: false, risques: false \}/.test(badge), 'R4 jamais précochée, exigée sur chaque écran de paiement');
  const oui = [...new Set([...(badge + lire('vinted-sync-extension/vrm-offres.js')).matchAll(/data-(ra|bm|ag|of9|ir9)-oui/g)].map((m) => m[0]))];
  const garde = (/const RI_OUI17 = '([^']*)'/.exec(badge) || [])[1] || '';
  // (2 janv. 2027) l'envoi automatique aux favoris n'a plus de « Oui, allumer » : ses deux interrupteurs éteints passent par l'accord.
  dit(oui.length >= 4 && ['[data-ag-switch="off"]', '[data-rf-auto][aria-pressed="false"]'].every((k) => garde.includes(k)) && oui.every((k) => garde.includes(`[${k}]`)) && /ombre\.addEventListener\('click', \(ev\) => \{\s*const b = [^\n]*RI_OUI17/.test(badge), 'R4 panneau : chaque « Oui, allumer » passe d’abord par l’accord', oui.join(' ') + ' | ' + garde);
  const portes = ['src/automatisations/FeuilleGuide.jsx', 'src/ebay/AutomatismesEbay.jsx', 'src/ebay/MessageApresVente.jsx', 'src/offres/OffresAutoUnEcran.jsx', 'src/publier/ReglagesPublier.jsx', 'src/App.jsx'];
  dit(portes.every((f) => /await avecRisques\(/.test(lire(f))), 'R4 app : chaque allumage passe par l’accord', portes.filter((f) => !/await avecRisques\(/.test(lire(f))).join(', '));
  // R5
  const DROITS = { fr: [/interdisent les outils/, /propres fautes/, /14 jours/, /conformité/], en: [/prohibit external/, /its own faults/, /14-day/, /conformity/], es: [/prohíben las herramientas/, /propias faltas/, /14 días/, /conformidad/], it: [/vietano gli strumenti/, /proprie colpe/, /14 giorni/, /conformità/], de: [/verbieten externe/, /eigene Fehler/, /14-tägiger/, /Gewährleistung/] };
  for (const l of L5) { const s = lire(l === 'fr' ? 'public/legal/cgv.html' : `public/legal/${l}/cgv.html`), i = s.indexOf('id="risques"'), a = i < 0 ? '' : s.slice(i, s.indexOf('</ul>', i)); dit(a.length > 800 && DROITS[l].every((x) => x.test(a)), `R5 ${l} : article 9, le risque dit et les droits gardés`); }
  const cgu = lire('public/legal/cgu.html'); dit(!/ne peut en être tenu responsable|qu’en cas de faute prouvée/.test(cgu) && /Si tu es consommateur<\/b>, cette limite ne s’applique pas/.test(cgu) && cgu.includes('/legal/cgv.html#risques'), 'R5 CGU : aucune exclusion opposée à un consommateur, renvoi à l’article 9');
  // W1
  const man = JSON.parse(lire('vinted-sync-extension/manifest.json')), page = lire('public/legal/extension.html');
  const table = page.slice(page.indexOf('<h2>2.'), page.indexOf('<h2>3.')), dits = new Set([...table.matchAll(/<tr><td>([\s\S]*?)<\/td>/g)].flatMap((m) => m[1].match(/[a-z0-9-]+(?:\.[a-z0-9-]+)+/g) || []));
  const hotes = new Set([...(man.host_permissions || []), ...(man.optional_host_permissions || []), ...man.content_scripts.flatMap((x) => x.matches)].map((h) => (/^https:\/\/(?:\*\.|www\.)?([^/]+)/.exec(h) || [])[1]).filter(Boolean));
  const manque = [...hotes].filter((h) => !dits.has(h)), trop = [...dits].filter((h) => !hotes.has(h));
  dit(!manque.length && !trop.length, `W1 page de confidentialité = manifeste (${hotes.size} sites)`, `pas dits : ${manque.join(', ')} · dits en trop : ${trop.join(', ')}`);
  // W2
  const s4 = page.slice(page.indexOf('<h2>4.'), page.indexOf('<h2>5.'));
  dit(/Google LLC/.test(s4) && /Gemini/.test(s4) && /journal de l’IA/.test(s4) && /non signée/.test(s4) && !/Personne d’autre ne reçoit/.test(page), 'W2 la page dit l’IA en ligne, le journal et la liste d’adresses non signée');
  // (31 déc.) une entrée traduite : [id, MENU_ICONE_T[langue] || …] — le titre de CHAQUE langue est lu dans la table du fond et doit être celui de la fiche.
  const blocMenu = (/const MENU_ICONE = (\[\[[^\n]*\]\]);/.exec(bg) || [])[1] || '', menu = [...blocMenu.matchAll(/\['(vrm-[a-z-]+)',/g)].map((m) => m[1]);
  const titreMenu = (l) => ((new RegExp(`MENU_ICONE_T = \\{[^}\\n]*\\b${l}: '([^']+)'`)).exec(bg) || [])[1] || '', plat = (x) => String(x).replace(/’/g, "'");
  for (const l of L5) { const f = lire(`docs/web-store/fiche-${l}.md`), D = f.slice(f.indexOf('<!-- description -->'), f.indexOf('<!-- /description -->')), off = f.split('\n').find((x) => x.startsWith('| `offscreen`')) || '', mn = f.split('\n').find((x) => x.startsWith('| `contextMenus`')) || '';
    dit(/(?:IA en ligne|online AI|IA en línea|IA online|Online-KI|KI online)[^.]*(?:Google|Gemini)/i.test(D) && !/rien d'envoyé ailleurs|nothing is sent elsewhere|no se envía nada a otro|nulla inviato altrove|nichts anderswohin/.test(off) && /30/.test(off) && ((mn.match(/[«"„]/g) || []).length) === menu.length * (l === 'en' ? 2 : 1) && menu.length === 1 && !!titreMenu(l) && plat(mn).includes(plat(titreMenu(l))) && /non signée|not signed|sin firmar|non firmato|nicht signiert/.test(f), `W2 fiche ${l} : IA en ligne, journal, menu réel (${menu.length} entrée), liste non signée`, mn); }
  // J1
  const J = await import('file://' + path.join(R, 'api/_lib/ia-journal.js')), dep = J.depotJournal({ sorte: 'reponse', article: 'conv:123', donnees: 'Titre : Veste\nBuyer: SECRET-ACHETEUR, elle taille comment ?', sortie: '{"message":"Bonjour"}' });
  dit(!!dep && !JSON.stringify(dep).includes('SECRET-ACHETEUR') && dep.entree.t === 'Veste' && dep.entree.e.length === 1, 'J1 serveur : ce que l’IA de l’appareil a lu n’est jamais gardé, le titre et ce qu’elle a écrit oui', JSON.stringify(dep));
  dit(!/iaDeposer\(\{[^\n]*donnees:/.test(bg) && !/deposerJournalIa\(\{[^\n]*donnees:/.test(lire('src/ia/temoin.js')), 'J1 ni l’extension ni l’app ne l’envoient');
  // F1
  const D = {}; for (const l of L5) D[l] = (await import('file://' + path.join(R, `src/i18n/langues/${l}/risquesFiligrane.js`)).catch(() => ({ default: {} }))).default;
  const mots = (t) => String(t || '').split(/\s+/).filter((x) => /[\p{L}\p{N}]/u.test(x)).length, long = L5.flatMap((l) => [1, 2, 3].map((n) => [l, n, mots(D[l]['fild.e' + n])])).filter(([, , n]) => n < 2 || n > 8);
  dit(!long.length, 'F1 trois étapes de 8 mots au plus, 5 langues', JSON.stringify(long));
  const dc = lire('src/reconnu/Decouverte.jsx'); dit(/!x\.ouverte && !x\[moment\]/.test(dc) && /if \(!M \|\| !filigraneIci\(\)\.ok\) return false/.test(dc) && /offre\.ok \? <Bouton variante="plein"/.test(dc) && ['src/enAttente/EnAttente.jsx', 'src/scanner/ScannerFiligrane.jsx'].every((f) => /<InviteFiligrane/.test(lire(f))) && /<ReglageMarquer\/>/.test(lire('src/publier/ReglagesPublier.jsx')) && app.includes("'vrm_filigrane_decouverte'"), 'F1 une fois par moment, dans l’offre, retrouvable dans les réglages');
}

const MUTS = [
  ['le serveur ne demande plus la case', 'api/compte.js', 'if (corps.risques !== true) return', 'if (false) return'],
  ['la preuve ne lit plus le risque', 'api/compte.js', 'risques: preuveRisques(m),', ''],
  ['une base en panne vaut « rien accepté »', 'api/_lib/risques.js', "if (!Array.isArray(l)) return", 'if (false) return'],
  ['la case acceptée sans être cochée', 'api/_lib/risques.js', 'if (!corps || corps.accepte !== true) return', 'if (false) return'],
  ['un texte différent dans l’extension', 'vinted-sync-extension/vrm-ui.js', 'Je les allume moi-même et j’accepte ce risque', 'J’accepte'],
  ['la case précochée', 'src/App.jsx', 'acces: false, risques: false });', 'acces: false, risques: true });'],
  ['un « Oui, allumer » hors de la garde', 'vinted-sync-extension/vrm-badge.js', "[data-ag-oui], [data-of9-oui]", '[data-of9-oui]'],
  ['les droits retirés de l’article 9', 'public/legal/cgv.html', 'VRM reste responsable de ses propres fautes', 'VRM n’est responsable de rien'],
  ['un site du manifeste non dit', 'public/legal/extension.html', ', souk.to</td>', '</td>'],
  ['un site dit en trop', 'public/legal/extension.html', 'vinted.gr, vinted.hr', 'vinted.gr, vinted.hr, vinted.ee'],
  ['Gemini retiré de la page', 'public/legal/extension.html', '(API Gemini, niveau payant), par', ', par'],
  ['le journal garde ce que l’IA a lu', 'api/_lib/ia-journal.js', 'cle: c.generation, sortie: texte', 'cle: c.generation, donnees: c.donnees, sortie: texte'],
  ['l’invitation revient à chaque fois', 'src/reconnu/Decouverte.jsx', 'return !x.ouverte && !x[moment];', 'return true;'],
];
(async () => {
  if (!process.argv.includes('--prouve')) { await controles(); console.log(ko ? `❌ audit-v18-legal : ${ko} rouge(s)` : '✅ audit-v18-legal : vert'); process.exit(ko ? 1 : 0); }
  let bons = 0; const t = fs.mkdtempSync(path.join(os.tmpdir(), 'v18-legal-'));
  try {
    for (const d of ['api', 'src', 'public/legal', 'vinted-sync-extension', 'docs/web-store']) fs.cpSync(path.join(R, d), path.join(t, d), { recursive: true });
    fs.copyFileSync(path.join(R, 'package.json'), path.join(t, 'package.json')); fs.symlinkSync(fs.realpathSync(path.join(R, 'node_modules')), path.join(t, 'node_modules'));
    for (const [nom, f0, a, b] of MUTS) {
      // (28 déc., decoupe) un morceau sorti d'App.jsx (src/ecrans/*.jsx) se mute là où il vit ; absent partout ⇒ « n’existe plus », comme avant.
      let f = f0; if (f0 === 'src/App.jsx' && !fs.readFileSync(path.join(t, f0), 'utf8').includes(a)) { const q = require('./_source-app.cjs').fichierQuiPorte(a, t); if (q) f = path.relative(t, q); }
      const p = path.join(t, f), s = fs.readFileSync(p, 'utf8'); if (!s.includes(a)) { console.log(`❌ mutation « ${nom} » : le texte à changer n’existe plus`); continue; }
      fs.writeFileSync(p, s.replace(a, () => b)); const r = spawnSync(process.execPath, [__filename], { env: { ...process.env, VRM_RACINE: t }, encoding: 'utf8', timeout: 90000 }); fs.writeFileSync(p, s);
      const vu = r.status === 1; if (vu) bons++; console.log(`${vu ? '✅' : '❌'} mutation « ${nom} » ${vu ? 'attrapée : ' + ((r.stdout.match(/❌ (\w\d)/) || [])[1] || '?') : 'PAS attrapée'}`);
    }
  } finally { fs.rmSync(t, { recursive: true, force: true }); }
  console.log(`--prouve : ${bons}/${MUTS.length}`); process.exit(bons === MUTS.length ? 0 : 1);
})().catch((e) => { console.log('❌ ' + (e && e.stack || e)); process.exit(1); });

#!/usr/bin/env node
// audit-confirmer-achat — Julien, 1er janv. 2027 : « je veux que confirmer sur Vinted, ça confirme vraiment au lieu d'envoyer sur la confirmation ».
// L'argent part au vendeur : irréversible. On EXÉCUTE le vrai background.js (la page remplacée par un compteur de touchers, la transaction servie
// avant / après), puis l'étape de page de vrm-formulaire.js dans un vrai Chromium (fausse page, boutons inventés), et la porte de l'app.
// `AUDIT_BG=` `AUDIT_FORM=` (autre copie) ; `--mutation`.
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), cp = require('child_process'), { pathToFileURL } = require('url');
const { faireFond } = require('./_fond-vm.cjs');
const R = process.env.AUDIT_RACINE || path.join(__dirname, '..'), EXT = path.join(R, 'vinted-sync-extension'), SRC = process.env.AUDIT_BG || path.join(EXT, 'background.js'), FORM = process.env.AUDIT_FORM || path.join(EXT, 'vrm-formulaire.js');
const UID = '111', TX = '700001', CONV = '900001', ACC = { vinted_user_id: UID, domain: 'www.vinted.fr', login: 'banc' }, S = { tab: { id: 7, url: 'https://www.vinted.fr/' }, frameId: 0 };
let ko = 0; const dit = (c, m, d) => { if (!c) ko++; console.log((c ? '  ✅ ' : '  ❌ ') + m + (c || d === undefined ? '' : ' → ' + JSON.stringify(d).slice(0, 400))); };
const T = (p = {}) => ({ id: Number(TX), user_side: 'buyer', status: 230, status_title: 'Payé', user_msg_thread_id: Number(CONV), item_title: 'Manteau banc 42', shipment: { status: 400, status_title: 'Commande livrée !' }, ...p });
const FINI = { status: 450, status_title: 'Commande finalisée' };
const O = (tx, status) => ({ transaction_id: tx, conversation_id: Number(CONV), item_id: 5001, title: 'Manteau banc 42', price: { amount: '20.0' }, status, transaction_user_status: 'needs_action', date: new Date(Date.now() - 6 * 864e5).toISOString() });
// `avant` / `apres` : la transaction avant et après le toucher ; `page` : ce que rend l'étape de page.
function monter({ avant = T(), apres = T(FINI), page = null, connecte = UID, store = {}, lectureTx = null, fixe = {} } = {}) {
  const etat = { touchers: [], lus: 0 };
  const f = faireFond({ src: SRC, connecte, comptes: [ACC], store, onglets: [{ id: 7, url: 'https://www.vinted.fr/', status: 'complete' }],
    lignes: { main: { capturedAt: new Date().toISOString() }, [`harvest_${UID}_profile`]: { capturedAt: new Date().toISOString(), payload: { user: { id: 111, login: 'banc' } } },
      [`harvest_${UID}_orders_purchased`]: { capturedAt: new Date().toISOString(), nItems: 2, payload: { my_orders: [O(Number(TX), 'Commande livrée !'), O(700002, 'Commande livrée !')] } } },
    vinted: (r) => { if (/\/api\/v2\/transactions\/700001$/.test(String(r.chemin || r.url || r.path || '').split('?')[0])) { etat.lus++; if (lectureTx) { const x = lectureTx(etat); if (x) return x; } return { status: 200, body: { transaction: etat.touchers.length ? apres : avant } }; } return { status: 404, body: {} }; } });
  const c = f.ctx; c.wait = async () => {};
  c.interfaceVinted = async (acc, geste, d) => { etat.touchers.push({ geste, d }); return page ? page(etat) : { ok: true, status: 200, vu: false, json: {}, methode: 'PUT', chemin: '/x/700001/y' }; };
  c.avecActionPlein = async (s, m, fn) => fn(); c.avecVinted = async (fn) => fn();
  c.gardeStricte = async (u, a, o) => { if (fixe.garde) { const g = fixe.garde(o || {}); if (g) return g; } if (o && o.recu) o.recu.at = 1; return null; };
  c.rendreActions = async () => { etat.rendu = true; };
  return { f, c, etat, go: (a = { tx: TX, conv: CONV }, o = { confirme: true, attentes: [1, 1] }) => (typeof c.confirmerAchatVinted === 'function' ? c.confirmerAchatVinted(UID, a, o).catch((e) => ({ err: String(e && e.stack) })) : Promise.resolve({ absent: true })) };
}
async function fond() {
  { const m = monter(), r = await m.go(); dit(r.accepte === true && r.code === 'fait' && m.etat.touchers.length === 1 && m.etat.touchers[0].geste === 'confirmerAchat' && m.etat.touchers[0].d.tx === TX && m.etat.touchers[0].d.conv === CONV, 'F1 SON toucher ⇒ le vrai bouton touché UNE fois, pour CETTE transaction, puis relu finalisé ⇒ « fait »', [r, m.etat]);
    const l = m.f.lignes[`harvest_${UID}_orders_purchased`].payload.my_orders; const moi = l.find((o) => String(o.transaction_id) === TX), autre = l.find((o) => String(o.transaction_id) === '700002');
    dit(/finalis/i.test(moi.status) && /livr/.test(autre.status), 'F2 la preuve est rangée : CET achat « finalisé », l’autre (même titre) intact', l.map((o) => [o.transaction_id, o.status]));
    dit(!m.f.j.vinted.some((v) => v.methode !== 'GET'), 'F3 le fond n’envoie aucune écriture lui-même (aucune adresse inventée)', m.f.j.vinted);
    const r2 = await m.go(); dit(r2.accepte === true && r2.code === 'deja' && m.etat.touchers.length === 1, 'F4 redemandé ⇒ « déjà fait », rien retouché', r2); }
  { const m = monter({ apres: T() }), r = await m.go(); dit(r.accepte === false && r.incertain === true && m.etat.touchers.length === 1, 'F5 touché, mais pas relu finalisé ⇒ « pas sûr », jamais « confirmé »', r);
    const r2 = await m.go(); dit(r2.incertain === true && m.etat.touchers.length === 1, 'F6 … et jamais retouché ensuite (registre)', [r2, m.etat.touchers.length]);
    const m2 = monter({ apres: T(), store: { ...m.f.store } }); if (m.f.store && m.f.store.vrmConfirmes) { const r3 = await m2.go(); dit(r3.incertain === true && !m2.etat.touchers.length, 'F7 le registre survit au redémarrage de l’extension', r3); } else dit(false, 'F7 le registre survit au redémarrage de l’extension', Object.keys(m.f)); }
  { const m = monter(); dit((await m.go({ tx: TX }, {})).code === 'confirmation' && !m.etat.touchers.length, 'F8 sans SA confirmation ⇒ rien'); }
  for (const [nom, p, code] of [['finalisé', FINI, 'deja'], ['en retour', { status: 440, status_title: 'Retour initié' }, 'retour'], ['en litige', { status: 430, status_title: 'Transaction suspendue' }, 'litige'], ['annulé', { status: 510, status_title: 'Commande annulée' }, 'annule'], ['au point relais', { shipment: { status: 310, status_title: 'au point relais' } }, 'pas-arrive'], ['une VENTE', { user_side: 'seller' }, 'pas-achat'], ['un autre n°', { id: 700009 }, 'lecture'], ['une autre conversation', { user_msg_thread_id: 900002 }, 'conversation']]) {
    const m = monter({ avant: T(p) }), r = await m.go(); dit(r.code === code && !m.etat.touchers.length, `F9 ${nom} ⇒ « ${code} », rien touché`, r); }
  { const m = monter({ lectureTx: () => ({ status: 500, body: {} }) }), r = await m.go(); dit(r.code === 'lecture' && !m.etat.touchers.length, 'F10 transaction pas lue ⇒ rien touché', r); }
  { const m = monter({ connecte: '222' }), r = await m.go(); dit(r.code === 'vinted-autre' && !m.etat.touchers.length && !m.etat.lus, 'F11 un autre compte dans l’onglet ⇒ rien', r); }
  { const m = monter({ apres: T(), page: () => ({ ok: false, status: 0, rienParti: true, sansPage: 'element', manque: 'achat-conforme' }) }), r = await m.go(); dit(r.code === 'bouton' && r.rienParti === true && m.etat.rendu === true, 'F12 bouton pas reconnu ⇒ rien touché, dit, l’action rendue au plafond', r);
    const r2 = await m.go(); dit(m.etat.touchers.length === 2 && r2.code === 'bouton', 'F13 … et il peut réessayer (rien n’était parti)', r2); }
  { const m = monter({ fixe: { garde: (o) => (o.recu ? { code: 'plafond', error: 'plafond atteint' } : null) } }), r = await m.go(); dit(r.code === 'plafond' && !m.etat.touchers.length, 'F14 plafond, pause, « Tout arrêter » : la garde passe avant', r); }
  { const m = monter(), [a, b] = await Promise.all([m.go(), m.go()]); dit(m.etat.touchers.length === 1 && [a, b].some((r) => r.code === 'en-cours'), 'F15 deux touchers en même temps ⇒ un seul', [a, b]); }
  { const m = monter({ page: () => ({ ok: false, status: 0, incertain: true, code: 'sans-reponse' }) }), r = await m.go(); dit(r.accepte === true, 'F16 la page n’a pas répondu mais Vinted relu le montre finalisé ⇒ « fait »', r); }
  { const m = monter(), g = m.c.adistCommande, d = { v: 1, geste: 'confirmerAchat', site: 'vinted', compte: UID, args: { tx: TX, conv: CONV }, pour: 'b6e1f0aa-0000-4000-8000-000000000001', demandeLe: 1 };
    const ok = g({ ...d, confirme: true, empreinte: m.c.adistEmpreinte(d) }), non = g({ ...d, empreinte: m.c.adistEmpreinte(d) });
    dit(ok && !ok.refus && ok.args.tx === TX && non.refus === 'confirmation', 'F17 la commande de l’app exige SA confirmation, par le n° de transaction', [ok, non]);
    if (ok && !ok.refus && m.c.distanceExecuter) { const w = m.c.confirmerAchatVinted; m.c.confirmerAchatVinted = async () => ({ accepte: false, rienParti: true, code: 'plafond', raison: 'plafond' }); const x = await m.c.distanceExecuter(ok, { ...d, confirme: true }); m.c.confirmerAchatVinted = w; dit(x.etat === 'refuse', 'F18 jamais gardée pour plus tard : pas possible maintenant ⇒ refusée, dite', x); } }
}
// ── l'étape de page, dans un vrai Chromium ──
async function page() {
  let pw; try { pw = require('playwright'); } catch (_) { try { pw = require('/opt/node22/lib/node_modules/playwright'); } catch (e) { dit(false, 'P0 playwright introuvable'); return; } }
  const nav = await pw.chromium.launch({ executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium' }), code = fs.readFileSync(FORM, 'utf8'); if (!/confirmerAchat\(d\)/.test(code)) { dit(false, 'P1 l’étape de page existe'); await nav.close(); return; }
  const jouer = async (corps, { chemin = `/inbox/${CONV}`, d = {} } = {}) => {
    const ctx = await nav.newContext(), p = await ctx.newPage(), ecrits = [];
    await p.route('**/*', (r) => { const q = r.request(); if (q.method() !== 'GET') { ecrits.push(q.method() + ' ' + new URL(q.url()).pathname); return r.fulfill({ status: 200, contentType: 'application/json', body: '{"code":0}' }); } return r.fulfill({ status: 200, contentType: 'text/html; charset=utf-8', body: `<!doctype html><body>${corps}<script>window.touches=[];document.addEventListener('click',e=>{const b=e.target.closest('button');if(b)touches.push(b.textContent.trim())},true);window.ecrire=()=>fetch('/banc/transactions/${TX}/inventee',{method:'PUT'})</script></body>` }); });
    await p.goto('https://www.vinted.fr' + chemin);
    for (const s of ['vrm-trouver.js', 'vrm-appris.js']) if (fs.existsSync(path.join(EXT, s))) await p.addScriptTag({ content: fs.readFileSync(path.join(EXT, s), 'utf8') }).catch(() => {});
    await p.addScriptTag({ content: code });
    const r = await p.evaluate((x) => globalThis.__vrmFormulaire.etape ? globalThis.__vrmFormulaire.etape('confirmerAchat', x) : globalThis.__vrmFormulaire('confirmerAchat', x), { conv: CONV, tx: TX, cle: 'banc', ...d }).catch((e) => ({ err: String(e).slice(0, 300) }));
    const touches = await p.evaluate(() => window.touches); await ctx.close(); return { r, touches, ecrits };
  };
  const B = (t, a = '') => `<button ${a}>${t}</button>`;
  const noms = ['Tout est OK', 'Everything is OK', 'Tutto OK', 'Todo está bien', 'Alles in Ordnung'];
  const l = await Promise.all(noms.map((n) => jouer(B(n, 'onclick="ecrire()"') + B("J'ai un problème"))));
  dit(l.every((x, i) => x.r.ok === true && x.touches.join() === noms[i] && x.ecrits.length === 1 && /inventee/.test(x.r.rep.chemin)), 'P1 le bouton par son nom exact (5 langues) ; la réponse est celle que la PAGE a reçue, son adresse écoutée', l.map((x) => [x.r, x.touches]));
  const [fen, deux, aucun, choix, autre, tid] = await Promise.all([
    jouer(B('Tout est OK', `onclick="document.getElementById('f').hidden=false"`) + `<div id="f" role="dialog" hidden><p>Confirmer ?</p>${B('Confirmer', 'onclick="ecrire()"')}${B('Annuler')}</div>`),
    jouer(B('Tout est OK', 'onclick="ecrire()"') + B('Tout est OK', 'onclick="ecrire()"')),
    jouer(B("J'ai un problème") + B('Tout est OK avec ça')),
    jouer(B('Tout est OK', `onclick="document.getElementById('f').hidden=false"`) + `<div id="f" role="dialog" hidden><input type="radio" name="a"> Note<textarea></textarea>${B('Confirmer', 'onclick="ecrire()"')}</div>`),
    jouer(B('Tout est OK', 'onclick="ecrire()"'), { chemin: '/inbox/900002' }),
    jouer(B('Valider', 'data-testid="action-all_is_good" onclick="ecrire()"') + B('Aide', 'data-testid="all_is_good-issue"'))]);
  dit(fen.r.ok === true && fen.touches.join('|') === 'Tout est OK|Confirmer' && fen.ecrits.length === 1, 'P2 la fenêtre de Vinted : « Confirmer », jamais « Annuler »', fen);
  dit(deux.r.ok === false && /ambigu/.test(deux.r.manque) && !deux.touches.length, 'P3 deux boutons pareils ⇒ aucun touché', deux);
  dit(aucun.r.ok === false && aucun.r.code === 'selecteur' && !aucun.r.parti && !aucun.touches.length, 'P4 bouton absent (un nom presque pareil ne compte pas) ⇒ rien touché', aucun);
  dit(choix.r.ok === false && choix.r.manque === 'achat-conforme-fenetre' && !choix.r.parti && !choix.ecrits.length && choix.touches.length === 1, 'P5 la fenêtre demande un choix ⇒ rien confirmé à sa place', choix);
  dit(autre.r.ok === false && autre.r.code === 'identite' && !autre.touches.length, 'P6 une autre conversation ⇒ rien touché', autre);
  dit(tid.r.ok === true && tid.touches.join() === 'Valider', 'P7 l’action de Vinted (`all_is_good`) reconnue, jamais le bouton du problème', tid);
  await nav.close();
}
async function app() {
  const { peutAgir } = await import(pathToFileURL(path.join(R, 'src/agir/peutAgir.js')));
  const f = (caps) => ({ maintenant: Date.now(), capacites: { adistance: '5.400.0', ...caps }, attendue: '5.828.0', navigateur: true, ext: {}, presences: [] });
  const v0 = peutAgir(f({}), { site: 'vinted', compte: UID, geste: 'confirmerAchat', par: 'file' });
  dit(v0.ok === false && v0.raison && v0.raison !== 'geste', 'A1 extension absente ⇒ bouton éteint, avec sa raison', v0);
  const lu = (p) => { try { return fs.readFileSync(path.join(R, p), 'utf8'); } catch (_) { return ''; } }, comp = lu('src/agir/ConfirmerAchat.jsx');
  dit(/<Feuille[\s\S]*data-confirmer-achat-oui/.test(comp) && /confirme: true/.test(comp) && /achatAConfirmerIci/.test(lu('src/natif/ArriveAFiche.jsx')) && /achatAConfirmerIci/.test(lu('src/natif/ecrans/AchatsSuivi.jsx')), 'A2 la fiche de l’achat : le bouton, UNE confirmation, la commande');
  const ui = lu('vinted-sync-extension/vrm-badge.js'); dit(/data-achat-conf-q/.test(ui) && /action: 'confirmerAchat', tx[^}]*confirme: true/.test(ui), 'A3 le panneau : « Tout est conforme », puis UNE confirmation');
}
(async () => {
  await fond(); await page(); await app();
  console.log(ko ? `\n❌ ${ko} rouge(s)` : '\n✅ audit-confirmer-achat : tout est vert');
  if (process.argv.includes('--mutation') && !ko) {
    const d = fs.mkdtempSync(path.join(process.env.TMPDIR || os.tmpdir(), 'ca-')); let mal = 0; const bg = fs.readFileSync(SRC, 'utf8'), fm = fs.readFileSync(FORM, 'utf8');
    for (const [n, ou, a, b] of [['« fait » sans relire', 'bg', "if (achatAConfirmer(j.transaction, tx) === 'fait') { logActivity", 'if (true) { logActivity'], ['registre ignoré', 'bg', "if (avant) return { accepte: false, incertain: true", "if (false) return { accepte: false, incertain: true"], ['côté ignoré', 'bg', "if (t.user_side !== 'buyer') return 'pas-achat';", ''],
      ['n° ignoré', 'bg', "|| String(t.id) !== String(tx)) return null;", ') return null;'], ['deux à la fois', 'bg', "if (_confirmeEnVol.has(tx)) return rien('en-cours');", ''], ['confirmation ignorée', 'bg', "if (o.confirme !== true) return rien('confirmation');", ''], ['relais confirmé', 'bg', "return e.ss === 400 ? 'possible' : 'pas-arrive';", "return 'possible';"],
      ['ambigu touché', 'form', "return manque('achat-conforme-ambigu');", "b.el = document.querySelector('button');"], ['fenêtre à choix validée', 'form', `if (dl.querySelector('textarea, input[type="radio"], input[type="text"], select')) { inconnue = true; return null; }`, '']]) {
      const src = ou === 'bg' ? bg : fm; if (!src.includes(a)) { console.log('  ❌ mutation introuvable : ' + n); mal++; continue; }
      const p = path.join(d, ou === 'bg' ? 'background.js' : 'vrm-formulaire.js'); fs.writeFileSync(p, src.split(a).join(b));
      const x = cp.spawnSync(process.execPath, [__filename], { env: { ...process.env, [ou === 'bg' ? 'AUDIT_BG' : 'AUDIT_FORM']: p }, encoding: 'utf8' }), rouge = x.status !== 0 && /❌/.test(x.stdout); if (!rouge) mal++; console.log(`  ${rouge ? '✅' : '❌'} mutation « ${n} » : ${rouge ? 'rouge' : 'PASSE ENCORE'}`);
    }
    fs.rmSync(d, { recursive: true, force: true }); process.exit(mal ? 1 : 0);
  }
  process.exit(ko ? 1 : 0);
})();

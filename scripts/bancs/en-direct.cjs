#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  BANC « EN DIRECT » À DROITE DU TITRE + « L'EXTENSION REVIENT EN LIGNE » (1er janv. 2027, v25-direct)
//  La vraie app (dist/), le faux Supabase à état de voyant-comptes.cjs, onze comptes INVENTÉS, 390 px tactile et 1512 px.
//    D1 rien ne tourne ⇒ aucune pastille ; D2 une action ⇒ une pastille, dans la ligne de titre, 44 px, sans recouvrir ni couper le titre,
//    sans déplacer la page ; D3 le détail s'ouvre (en cours, avancement, « Tout arrêter ») ; D4 l'action finie ⇒ plus de pastille ;
//    N1 hors ligne puis en ligne ⇒ UN message et UNE entrée non lue dans le centre ; N2 recharger ⇒ rien de plus ;
//    N3 type coupé dans ses réglages ⇒ rien ; V1 la feuille : en ligne / hors ligne depuis, ses comptes.
//    S1–S7 (2 janv. 2027) la série de republications, dite par l'extension d'ici (le pont doublé) ou par un autre ordinateur : en cours
//    (« Republie 3/11 », ≈ 40 min, l'étape), en pause (pourquoi, à quelle heure), arrêtée (« Arrêté 0/11 », la raison, UN « Reprendre » qui
//    marche), pas la bonne page ⇒ « Ouvrir Vinted », hors ligne, une extension plus ancienne (rien de faux), jamais deux voix.
//    BANC_DIST=… BANC_CAPTURE=/dossier CLAIR=1 SEUL=direct,serie,notif,voyant FORMES=390,1512 BANC_PORT=7150 node scripts/bancs/en-direct.cjs
// ════════════════════════════════════════════════════════════════════════════
const B = require('./voyant-comptes.cjs');
const { ACTIF, APP, attendre } = B;
const FORMES = (process.env.FORMES || '390,1512').split(','), SEUL = (process.env.SEUL || 'direct,serie,notif,voyant').split(','), TON = process.env.CLAIR === '1' ? 'clair' : 'sombre';
const ECRANS = (process.env.ECRANS || 'annonces,ventes,favoris,settings,journee').split(',');
let ok = 0, ko = 0;
const dit = (v, quoi, det) => { if (v) { ok++; console.log('  ✅ ' + quoi); } else { ko++; console.log(`  ❌ ${quoi} — ${JSON.stringify(det === undefined ? null : det).slice(0, 500)}`); } };
const lire = (pg) => pg.evaluate(() => {
  const vis = (x) => x && x.getClientRects().length > 0, R = (x) => { const r = x.getBoundingClientRect(); return { x: Math.round(r.left), y: Math.round(r.top), w: Math.round(r.width), h: Math.round(r.height), r: Math.round(r.right), b: Math.round(r.bottom) }; };
  const l = [...document.querySelectorAll('[data-activite]')].filter(vis), a = l[0], m = document.querySelector('.vrm-main');
  const h = [...document.querySelectorAll('.n-v3-tete h1, .n-v3-titre-dessous, .n-tb-tete h1')].filter(vis)[0];
  const range = (x) => { const g = document.createRange(); g.selectNodeContents(x); const r = g.getBoundingClientRect(); return { x: Math.round(r.left), r: Math.round(r.right), y: Math.round(r.top), b: Math.round(r.bottom) }; };
  const coin = (x) => { const r = x.getBoundingClientRect(), e = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return !!e && x.contains(e); };
  const autres = a ? [...document.querySelectorAll('.n-v3-tete button, .vrm-barre-haut-ronds button, .n-tb-tete button')].filter((x) => vis(x) && !a.contains(x) && x !== a).map(R) : [];
  const ra = a && R(a), chev = (p, q) => p.x < q.r - 1 && q.x < p.r - 1 && p.y < q.b - 1 && q.y < p.b - 1;
  return { n: l.length, quoi: a && a.getAttribute('data-activite'), av: a && a.getAttribute('data-act-av'), forme: a && a.getAttribute('data-act-forme'), r: ra, touche: a ? coin(a) : null, titre: h && { ...range(h), coupe: h.scrollWidth > h.clientWidth + 1, t: h.textContent, serre: h.getAttribute('data-v3-serre') },
    surTitre: !!(a && h && chev(ra, range(h))), sur: autres.filter((q) => chev(ra, q)).length, large: document.documentElement.scrollWidth - innerWidth, bas: m ? m.scrollHeight : 0 };
});
(async () => {
  const { M, nav, fermer } = await B.ouvrirMonde();
  const lignes = () => M.st.tables.app_data, pres = () => lignes().find((r) => r.id === 'presence_' + APP);
  const favoris = (fait, o) => ({ uid: ACTIF, actif: true, fait, total: 12, cours: 'notif-1', pause: '', vintedJusqua: 0, verification: false, attente: '', prochain: 0, fin: '', finAt: 0, maj: Date.now(), ...o });
  const poser = (f) => { const p = pres(); p.data.atMs = Date.now(); p.data.at = new Date().toISOString(); p.data.favoris = f; };
  const ouvrir = async (forme) => {
    const mobile = forme === '390', ctx = await B.contexte(nav, 'marche', { mobile }); const pg = await ctx.newPage(); if (!mobile) await pg.setViewportSize({ width: Number(forme), height: 900 });
    const err = []; pg.on('pageerror', (e) => err.push(String(e).slice(0, 200))); pg.on('crash', () => { console.log('💥 page tuée (mémoire) : à rejouer'); process.exit(3); });
    return { ctx, pg, err };
  };
  const signal = (pg) => pg.evaluate((id) => { try { window.dispatchEvent(new CustomEvent('vrm:agir-envoye', { detail: {} })); window.dispatchEvent(new CustomEvent('vrm:ligne', { detail: { id } })); } catch (_) {} }, 'presence_' + APP);
  const attendreQue = async (pg, f, a, ms = 30000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { const v = await pg.evaluate(f, a).catch(() => null); if (v) return v; await attendre(300); } return null; };
  try {
    for (const forme of FORMES) {
      if (SEUL.includes('direct')) {
        B.semer('navigateurs'); poser(null);
        const { ctx, pg, err } = await ouvrir(forme);
        for (const ec of ECRANS) {
          console.log(`\n── ${ec} · ${forme} · ${TON}`);
          poser(null);
          await pg.goto('https://vrm.center/?tab=' + ec, { waitUntil: 'domcontentloaded' });
          await attendreQue(pg, () => [...document.querySelectorAll('.n-v3-tete h1, .n-v3-titre-dessous, .vrm-barre-haut-ronds, .n-tb-tete h1')].some((x) => x.getClientRects().length));
          await attendre(3500);
          const avant = await lire(pg);
          dit(avant.n === 0, 'D1 rien ne tourne : aucune pastille', avant);
          poser(favoris(2)); await signal(pg);
          const vu = await attendreQue(pg, () => [...document.querySelectorAll('[data-activite]')].some((x) => x.getClientRects().length));
          await attendre(700);
          const l = await lire(pg);
          dit(vu && l.n === 1 && l.quoi === 'favoris' && l.av === '3/12', 'D2 une seule pastille : messages aux favoris, 3/12', l);
          dit(l.r && l.r.h >= 44 && l.r.w >= 44 && l.touche, 'D2b 44 px au moins, et c’est bien elle qu’on touche', l.r);
          dit(!l.surTitre && !l.sur && l.large <= 0, 'D2c elle ne recouvre ni le titre ni un bouton', { r: l.r, t: l.titre, sur: l.sur });
          dit(!l.titre || (!l.titre.coupe && (!avant.titre || (l.titre.serre === avant.titre.serre && Math.abs(l.titre.x - avant.titre.x) <= 1 && Math.abs(l.titre.y - avant.titre.y) <= 1))), 'D2d le titre n’est ni coupé, ni resserré, ni déplacé', [avant.titre, l.titre]);
          await B.photo(pg, `direct-${ec}-${forme}-${TON}`);
          if (ec === ECRANS[0] || ec === 'favoris') {
            await pg.locator('[data-activite]').filter({ visible: true }).first().click();
            const f = await attendreQue(pg, () => { const x = document.querySelector('[data-activite-feuille]'); const c = x && x.querySelector('[data-act-ligne="favoris"]'); return c ? { t: c.innerText.replace(/\s+/g, ' '), arret: !!x.querySelector('[data-act-arreter]'), barre: x.querySelector('[role="progressbar"]') && x.querySelector('[role="progressbar"]').getAttribute('aria-valuenow'), plein: x.querySelectorAll('.n-bouton[data-n-variante="plein"]').length } : null; });
            dit(f && /3 sur 12/.test(f.t) && /atelier_nord/.test(f.t) && f.arret && f.barre === '2' && f.plein <= 1, 'D3 le détail : 3 sur 12, le compte, « Tout arrêter »', f);
            await attendre(1200); await B.photo(pg, `feuille-direct-${ec}-${forme}-${TON}`);
            await pg.keyboard.press('Escape'); await attendre(600);
          }
          poser(favoris(12, { actif: false, cours: '', fin: 'fini', finAt: Date.now() })); await signal(pg);
          const parti = await attendreQue(pg, () => ![...document.querySelectorAll('[data-activite]')].some((x) => x.getClientRects().length), undefined, 12000);
          dit(!!parti, 'D4 l’envoi fini : plus de pastille');
        }
        dit(!err.length, 'aucune erreur', err); await ctx.close();
      }
      if (SEUL.includes('serie')) {
        const MIN = 60000, tel = forme === '390';
        const sr = (o) => ({ v: 1, serie: Date.now() - 20 * MIN, uid: ACTIF, k: 'cours', n: 11, f: 2, rang: 3, m: '', du: 0, pas: 1, num: '128', par: '', fin: 0, cause: '', code: '', raison: '', finLe: Date.now() + 41 * MIN, demain: 0, ...o });
        const direct = (serie, o) => ({ v: 1, at: Date.now(), action: null, tout: 0, arret: false, ...(serie === undefined ? {} : { serie }), ...o });
        // Une tâche de la série et une baisse de prix : « Tâches » ne garde que la baisse quand la pastille dit la série.
        const tache = (id, src, type) => ({ id, src, type, statut: 'cours', ronds: ['cours'], titre: 'Article inventé', site: 'vinted', itemId: '60000001', etape: { c: 'cours' } });
        const CAS = {
          cours: { s: sr({}), av: '3/11', etat: 'cours', mots: /Republie.*≈ 40 min/ }, pause: { s: sr({ k: 'entre', rang: 0, pas: -1, m: 'c.pause', du: Date.now() + 9 * MIN }), av: '2/11', etat: 'pause', mots: /En pause.*reprend à \d\d:\d\d · Vinted fait ralentir/ },
          arret: { s: sr({ k: 'arret', f: 0, rang: 0, pas: -1, cause: 'onglet', finLe: 0 }), av: '0/11', etat: 'arret', mots: /Arrêté.*la page Vinted a été fermée/, geste: 'reprendre' },
          autre: { s: sr({ k: 'arret', f: 4, rang: 0, pas: -1, cause: 'compte', finLe: 0 }), av: '4/11', etat: 'arret', mots: /Arrêté.*un autre compte/, geste: 'vinted', onglet: '' },
          ancienne: { s: undefined, rien: true }, loin: { s: null, pres: sr({}), av: '3/11', etat: 'cours', mots: /Republi.*≈ 40 min/ }, hors: { s: null, pres: sr({}), age: 12 * MIN, av: '2/11', etat: 'hors', mots: /Hors ligne.*retour/ } };
        for (const q of (process.env.CAS || (tel ? 'loin,hors' : Object.keys(CAS).join(','))).split(',')) for (const ec of q === 'arret' ? ['annonces', 'journee'] : ['annonces']) {
          const c = CAS[q]; console.log(`\n── série ${q} · ${ec} · ${forme} · ${TON}`);
          B.semer('navigateurs'); poser(null); const pr = pres(); if (c.onglet === '') pr.data.comptes = [{ site: 'vinted', id: '51009999', nom: 'boutique_sud' }];
          if (c.pres) { pr.data.serie = c.pres; if (c.age) { pr.data.atMs = Date.now() - c.age; pr.data.at = new Date(pr.data.atMs).toISOString(); } }
          const { ctx, pg, err } = await ouvrir(forme);
          if (!c.pres) await pg.addInitScript(({ etat, taches }) => { if (location.origin !== 'https://vrm.center') return; window.__etat = etat; window.__cmds = [];
            window.addEventListener('message', (e) => { const d = e && e.data; if (e.source !== window || !d || typeof d !== 'object') return; const dire = (o) => window.postMessage(o, '*');
              if (d.__vmr === 'ping') dire({ __vmr: 'ready', version: etat.version, id: etat.ext });
              else if (d.__vmr === 'etat' && d.reqId) dire({ __vmr: 'etat:result', reqId: d.reqId, resp: window.__etat });
              else if (d.reqId && typeof d.__vmr === 'string' && !/:result$/.test(d.__vmr)) { const m = (d.p && d.p.cmd && d.p) || (d.payload && d.payload.cmd && d.payload) || (d.cmd && d.cmd.cmd && d.cmd) || (d.msg && d.msg.cmd && d.msg) || d, k = m && typeof m.cmd === 'string' ? m.cmd : ''; if (k) window.__cmds.push(m); let resp = null;
                if (k === 'taches') resp = { accepte: true, taches: taches[m.sansSerie && etat.version !== '5.827.0' ? 1 : 0] };
                if (k === 'serieReprendre') { resp = { accepte: m.confirme === true, code: '' }; window.__etat = { ...window.__etat, direct: { ...window.__etat.direct, serie: { ...window.__etat.direct.serie, k: 'entre', m: 'c.reprise', du: Date.now() + 40000 } } }; }
                if (k === 'vintedMontrer') resp = { accepte: true };
                dire({ __vmr: d.__vmr === 'exec' ? 'result' : d.__vmr + ':result', reqId: d.reqId, resp, ...(d.__vmr === 'exec' ? { result: resp, ok: !!resp } : {}) }); } }); },
            { etat: { ok: true, version: c.s === undefined ? '5.827.0' : '5.828.0', code: c.s === undefined ? '5.827.0' : '5.828.0', codeVersion: c.s === undefined ? '5.827.0' : '5.828.0', ext: 'banc', vrm: { connecte: true, user_id: B.U.id, email: B.U.email }, vinted: c.onglet === '' ? { uid: '51009999', login: 'boutique_sud' } : { uid: ACTIF, login: 'atelier_nord' }, ici: { appareil: APP }, direct: direct(c.s) },
              taches: [[tache('a', 'atelier', 'republier'), tache('b', 'file', 'baisse')], [tache('b', 'file', 'baisse')]].map((l) => ({ v: 1, taches: l, n: l.length, finies: 0, annulables: 0, echecs: false, par: { cours: l.length, attente: 0, echec: 0, fait: 0, annule: 0 } })) });
          await pg.goto('https://vrm.center/?tab=' + ec, { waitUntil: 'domcontentloaded' });
          const vu = await attendreQue(pg, () => [...document.querySelectorAll('[data-activite]')].some((x) => x.getClientRects().length), undefined, c.rien ? 9000 : 30000);
          await attendre(1200);
          const l = await lire(pg), t = await pg.evaluate(() => { const v = (x) => x && x.getClientRects().length > 0, a = [...document.querySelectorAll('[data-activite]')].find(v), g = [...document.querySelectorAll('button.n-act-geste')].filter(v), ta = document.querySelector('section[data-taches]'); const q = (x) => { const r = x.getBoundingClientRect(); return { x: r.left, r: r.right, h: r.height, c: getComputedStyle(x).color }; };
            return { mots: a ? a.innerText.replace(/\s+/g, ' ') : '', lu: a && a.getAttribute('aria-label'), etat: a && a.getAttribute('data-act-etat'), g: g.map((x) => x.getAttribute('data-act-geste')), rg: g[0] && q(g[0]), ra: a && q(a), taches: ta && ta.getAttribute('data-taches'), carte: [...document.querySelectorAll('[data-direct-lieu="journee"]')].filter(v).length, tout: [...document.querySelectorAll('button')].filter((x) => v(x) && x.textContent.trim() === 'Reprendre').length }; });
          await B.photo(pg, `serie-${q}-${ec}-${forme}-${TON}`);
          if (c.rien) { dit(!vu && l.n === 0, 'S6 une extension plus ancienne : aucun état supposé', l); dit(tel || t.taches === '2', 'S6b « Tâches » continue de dire la série', t); await ctx.close(); continue; }
          dit(vu && l.n === 1 && l.av === c.av && t.etat === c.etat, `S1 une pastille : ${c.av}, ${c.etat}`, [l, t]);
          dit(c.mots.test(tel ? t.lu : t.mots) || c.mots.test(t.lu), 'S2 en mots simples : ce qui se passe, pourquoi, quand', t);
          dit(l.touche && l.r.h >= 44 && !l.surTitre && !l.sur && l.large <= 0 && (!l.titre || !l.titre.coupe), 'S3 à sa place : 44 px, rien de recouvert ni coupé', l);
          if (!c.pres && !tel) { dit((c.geste ? [c.geste] : []).join() === t.g.join() && t.tout <= 1, c.geste ? 'S4 UN bouton, le bon' : 'S4 aucun bouton quand ça repart seul', t); dit(t.taches === '1' && !t.carte, 'S5 une seule voix : ni « Tâches », ni la carte d’Aujourd’hui', t); if (t.rg) dit(t.rg.h >= 44 && t.rg.x >= t.ra.r, 'S4b à côté, 44 px', t); }
          else dit(t.g.length === 0, 'S4 un autre ordinateur la mène : aucun bouton qui ne ferait rien', t);
          if (!vu) { await ctx.close(); continue; } // sans pastille, rien à ouvrir : les rouges ci-dessus le disent
          await pg.locator('[data-activite]').filter({ visible: true }).first().click();
          const f = await attendreQue(pg, () => { const x = document.querySelector('[data-activite-feuille]'), y = x && x.querySelector('[data-act-ligne="republier"]'); return y ? { t: y.innerText.replace(/\s+/g, ' '), g: [...y.querySelectorAll('[data-act-geste]')].map((b) => b.getAttribute('data-act-geste')), masque: !!y.querySelector('[data-act-masquer]'), pas: y.querySelector('[data-act-pas]') && y.querySelector('[data-act-pas]').textContent } : null; });
          await attendre(900); await B.photo(pg, `serie-feuille-${q}-${ec}-${forme}-${TON}`);
          dit(f && /sur 11/.test(f.t) && (c.etat !== 'cours' || /étape 2 sur 4/.test(f.pas || '')) && (!c.geste || f.g.join() === c.geste) && f.masque === ['arret', 'hors'].includes(c.etat), 'S7 le détail : où elle en est, l’étape ou la raison, le geste', f);
          if (q === 'arret') { await pg.keyboard.press('Escape'); await attendre(600); await pg.locator('button.n-act-geste').filter({ visible: true }).first().click();
            const a = await attendreQue(pg, () => { const x = [...document.querySelectorAll('[data-activite]')].find((y) => y.getClientRects().length); return x && x.getAttribute('data-act-etat') === 'pause' && !document.querySelector('button.n-act-geste') ? { mots: x.innerText.replace(/\s+/g, ' '), cmd: window.__cmds.filter((m) => m.cmd === 'serieReprendre') } : null; }, undefined, 12000);
            dit(a && a.cmd.length === 1 && a.cmd[0].confirme === true, 'S4c « Reprendre » : une commande, puis « la série repart », le bouton s’en va', a); await B.photo(pg, `serie-repart-${ec}-${forme}-${TON}`); }
          if (q === 'hors') { await pg.locator('[data-act-masquer]').click(); const a = await attendreQue(pg, () => ![...document.querySelectorAll('[data-activite]')].some((y) => y.getClientRects().length), undefined, 6000); dit(!!a, 'S7b « Masquer » : elle s’en va, sur cet appareil', a); }
          dit(!err.length, 'aucune erreur', err); await ctx.close();
        }
      }
      if (SEUL.includes('notif')) for (const coupe of [false, true]) {
        console.log(`\n── notification · ${forme} · ${coupe ? 'type coupé' : 'réglages par défaut'}`);
        B.semer('eteint'); M.st.tables.app_data = lignes().filter((r) => !/^push_/.test(r.id));
        lignes().push({ id: 'push_prefs', owner: B.U.id, updated_at: new Date().toISOString(), data: { calme: { actif: false }, ...(coupe ? { familles: { comptes: false } } : {}) } });
        const { ctx, pg, err } = await ouvrir(forme);
        await pg.addInitScript(() => { window.__iles = 0; new MutationObserver((m) => { for (const x of m) for (const n of x.addedNodes) if (n.querySelectorAll && ((n.matches && n.matches('[data-ext-en-ligne]')) || n.querySelector('[data-ext-en-ligne]'))) window.__iles++; }).observe(document, { childList: true, subtree: true }); });
        await pg.goto('https://vrm.center/?tab=annonces', { waitUntil: 'domcontentloaded' });
        const note = await attendreQue(pg, (id) => { const v = JSON.parse(localStorage.getItem('vrm_ext_passages') || 'null'); return v && v.nav[id] && v.nav[id].on === false ? { e: v.entrees.length } : null; }, APP);
        dit(note && note.e === 0, 'N0 le 1er chargement note « hors ligne », sans rien notifier', note);
        await attendre(6000);   // la liste des présences est gardée 5 s : la suivante est une vraie relecture
        poser(null); await signal(pg);
        const e = await attendreQue(pg, () => { const v = JSON.parse(localStorage.getItem('vrm_ext_passages') || 'null'); return v && v.entrees.length ? v.entrees : null; }, undefined, 15000);
        await attendre(1200);
        const iles = await pg.evaluate(() => window.__iles);
        dit(e && e.length === 1 && e[0].nav === APP, 'N1 revenue en ligne : UN passage noté', e);
        dit(coupe ? iles === 0 : iles >= 1, coupe ? 'N3 type coupé : aucun message' : 'N1b un message discret', iles);
        if (!coupe) await B.photo(pg, `notif-message-${forme}-${TON}`);
        await attendre(5500);
        await pg.evaluate(() => window.dispatchEvent(new Event('vrm:centre-notifs')));
        const c = await attendreQue(pg, () => { const f = document.querySelector('[data-centre-notifs][data-centre-etat]:not([data-centre-etat="lecture"])'); return f ? [...f.querySelectorAll('[data-centre-type="comptes"]')].map((x) => ({ nl: x.getAttribute('data-non-lue'), t: x.innerText.replace(/\s+/g, ' ') })) : null; });
        dit(c && (coupe ? c.length === 0 : c.length === 1 && c[0].nl === '1' && /Chrome \(Mac\)/.test(c[0].t)), coupe ? 'N3b ni entrée dans le centre' : 'N1c une entrée non lue : quel navigateur, hors ligne depuis quand', c);
        await attendre(500); if (!coupe) await B.photo(pg, `notif-centre-${forme}-${TON}`);
        poser(null); await pg.reload({ waitUntil: 'domcontentloaded' }); await attendre(7000);
        const ap = await pg.evaluate(() => ({ n: JSON.parse(localStorage.getItem('vrm_ext_passages')).entrees.length, iles: window.__iles }));
        dit(ap.n === 1 && ap.iles === 0, 'N2 recharger : rien de plus', ap);
        dit(!err.length, 'aucune erreur', err); await ctx.close();
      }
      if (SEUL.includes('voyant')) {
        console.log(`\n── la feuille « L’extension » · ${forme}`);
        B.semer('navigateurs'); poser(null);
        const { ctx, pg, err } = await ouvrir(forme);
        await pg.goto('https://vrm.center/?tab=annonces', { waitUntil: 'domcontentloaded' });
        await attendreQue(pg, () => { const b = [...document.querySelectorAll('.n-voyant')].find((x) => x.getClientRects().length); return b && b.getAttribute('data-voyant') === 'connecte'; }); await attendre(1000);
        await pg.locator('.n-voyant').filter({ visible: true }).first().click();
        const v = await attendreQue(pg, () => { const f = document.querySelector('[data-voyant-feuille][data-fv-pret="1"]'); return f ? [...f.querySelectorAll('[data-fv-nav]')].map((x) => ({ s: (x.querySelector('[data-fv-statut]') || { getAttribute: () => '' }).getAttribute('data-fv-statut'), c: x.querySelectorAll('[data-fv-nav-compte]').length, t: x.innerText.replace(/\s+/g, ' '), y: Math.round(x.getBoundingClientRect().bottom) })) : null; });
        dit(v && v.length === 2 && v[0].s === 'en' && v[0].c === 1 && /atelier_nord/.test(v[0].t), 'V1 le navigateur en ligne : sa pastille, son compte ouvert', v);
        dit(v && v[1].s === 'hors' && /epuis/.test(v[1].t) && /Opera/.test(v[1].t), 'V1b l’autre : hors ligne, depuis quand', v);
        dit(v && v[0].y < 844, 'V1c visible sans défiler', v);
        await attendre(1200); await B.photo(pg, `feuille-extension-${forme}-${TON}`);
        dit(!err.length, 'aucune erreur', err); await ctx.close();
      }
    }
  } finally { await fermer(); }
  console.log(`\n${ok} vert(s), ${ko} rouge(s)`); process.exit(ko ? 1 : 0);
})();

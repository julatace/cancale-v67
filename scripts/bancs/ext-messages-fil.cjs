// ════════════════════════════════════════════════════════════════════════
//  BANC « LE FIL D'UNE CONVERSATION DANS LE PANNEAU » (29 déc.) — Julien (onglet de travail, Mac 1512) : « je ne vois pas du tout
//  la conversation […] et je ne vois pas les messages qui ont été envoyés ». Le VRAI vrm-badge.js + vrm-ui.js (harnais de
//  grand-panneau.cjs) ; le fil vient de la VRAIE règle du fond (`filPanneauDe`, tirée de background.js) appliquée à des messages
//  INVENTÉS dans la forme rangée de Vinted (`entity_type`, `entity.user_id`, `created_at_ts` en secondes ; forme mesurée le 29 déc.,
//  clés seulement). On juge le RENDU (data-* et boîtes, jamais un libellé) :
//   F1. le fil montre les N messages, dans l'ordre, VISIBLES (hauteur > 0) même avec un en-tête chargé (IA, réponse proposée, offre) ;
//   F2. ses messages à droite, ceux de l'acheteur à gauche ; celui que VRM a envoyé (IA « fait ») porte `data-fil-vrm` et son heure ;
//   F3. les étapes de Vinted en lignes centrées ; l'offre en carte avec Accepter / Contre-offre ;
//   F4. la rangée d'une conversation dont le dernier message est de l'acheteur dit « à répondre » (`data-msg-etat="repondre"`),
//       même quand le tri du fond dit « rien à faire » ; l'aperçu nomme l'auteur (`data-msg-de`) ; elle passe devant ;
//   F5. aucune « note pas encore lue » ; F6. lecture ratée ⇒ « pas su » + Réessayer ; F7. les filtres tiennent (1512 et 390) ;
//   F8. la liste occupe la hauteur (1512) ; F9. ouvert sur le DERNIER message.
//  Captures : captures/ext-messages-fil/<largeur>-{fil,ko}.png — à REGARDER. `BANC_EXT=<arbre d'avant>/vinted-sync-extension` : rouge.
// ════════════════════════════════════════════════════════════════════════
require('./_porte-banc.cjs');
const pw = require('playwright');
const fs = require('fs'), path = require('path');
const RACINE = path.join(__dirname, '..', '..');
const EXT = process.env.BANC_EXT || path.join(RACINE, 'vinted-sync-extension');
const BADGE = fs.readFileSync(path.join(EXT, 'vrm-badge.js'), 'utf8');
// 31 déc. : le panneau ouvert charge aussi ses fichiers à la demande — vrm-pages.js porte le dessin des écrans refaits (css31) ; le banc mesure ce que l'on voit.
const UI = ['vrm-ui.js', 'vrm-pages.js'].filter((f) => fs.existsSync(path.join(EXT, f))).map((f) => fs.readFileSync(path.join(EXT, f), 'utf8')).join('\n');
const FOND = fs.readFileSync(path.join(EXT, 'background.js'), 'utf8');
const LOGO = fs.readFileSync(path.join(RACINE, 'vinted-sync-extension', 'logo-vrm-96.png'));
const SORTIE = process.env.BANC_CAPTURES ? path.join(process.env.BANC_CAPTURES, 'ext-messages-fil') : path.join(__dirname, 'captures', 'ext-messages-fil');
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('  ✅ ' + m); } else { ko++; console.log('  ❌ ' + m + (d !== undefined ? '  → ' + String(typeof d === 'string' ? d : JSON.stringify(d)).slice(0, 500) : '')); } };
const GP = fs.readFileSync(path.join(__dirname, 'grand-panneau.cjs'), 'utf8');
const i0 = GP.indexOf('const MIN = 60000'), i1 = GP.indexOf('const lire = (pg)');
const { ouvrir, LISTES } = new Function('BADGE', 'UI', 'LOGO', 'require', GP.slice(i0, i1) + '\nreturn { ouvrir, LISTES };')(BADGE, UI, LOGO, require);
// La VRAIE règle du fond : `atMessage` + `filPanneauDe`.
const a0 = FOND.indexOf('const atMessage = '), a1 = FOND.indexOf('\n}\n', FOND.indexOf('function filPanneauDe(')) + 3;
const filPanneauDe = new Function(FOND.slice(a0, a1) + '\nreturn filPanneauDe;')();
const T0 = Date.now(), MIN = 60000, S = (min) => Math.round((T0 - min * MIN) / 1000);
const OPP = 4242, MOI = 1111, CONV = '61000';
// Forme rangée de Vinted (valeurs inventées) : 7 messages écrits, 1 offre, 2 étapes.
const BRUT = [
  { entity_type: 'status_message', created_at_ts: S(300), entity: { title: 'Conversation démarrée', subtitle: '' } },
  { entity_type: 'message', created_at_ts: S(240), entity: { id: 1, body: 'Bonjour, elles sont toujours dispo ?', user_id: OPP } },
  { entity_type: 'message', created_at_ts: S(235), entity: { id: 2, body: 'Bonjour ! Oui, toujours disponibles.', user_id: MOI } },
  { entity_type: 'message', created_at_ts: S(200), entity: { id: 3, body: 'Elles taillent grand ?', user_id: OPP } },
  { entity_type: 'message', created_at_ts: S(190), entity: { id: 4, body: 'Non, elles taillent normalement, prends ta taille habituelle.', user_id: MOI } },
  { entity_type: 'offer_request_message', created_at_ts: S(120), entity: { id: 5, body: '', user_id: OPP, price: { amount: '52.0', currency_code: 'EUR' }, status_title: 'En attente' } },
  { entity_type: 'action_message', created_at_ts: S(110), entity: { title: 'Offre envoyée', subtitle: 'Le vendeur a 48 h pour répondre' } },
  { entity_type: 'message', created_at_ts: S(60), entity: { id: 6, body: 'Je peux envoyer des photos de la semelle si tu veux.', user_id: MOI } },
  { entity_type: 'message', created_at_ts: S(30), entity: { id: 7, body: 'Merci, ça marche', user_id: OPP } },
  { entity_type: 'message', created_at_ts: S(5), entity: { id: 8, body: 'Tu peux faire 55 € livrée ?', user_id: OPP } },
];
const FIL = filPanneauDe(BRUT, OPP);
const N_ECRITS = FIL.filter((m) => !m.offre && !m.systeme).length;   // 7
const MSG = [{ conv: CONV, qui: 'acheteur_banc', texte: 'Tu peux faire 55 € livrée ?', at: T0 - 5 * MIN, nonlu: true, dernierDeMoi: false, photo: '' }]
  .concat(Array.from({ length: 16 }, (_, i) => ({ conv: String(62000 + i), qui: 'personne_' + i, texte: 'Merci, bonne journée !', at: T0 - (i + 1) * 30 * MIN, nonlu: false, dernierDeMoi: i % 2 === 0 ? true : undefined, photo: '' })));
// la plus récente n'est PAS celle à répondre : elle doit quand même passer devant.
MSG[1].at = T0 - 2 * MIN;
const L = Object.assign({}, LISTES, { messages: { lu: T0 - 5 * MIN, liste: MSG }, offres: [{ conv: CONV, prix: 52, tx: '91000000077', oid: '7777', item: '7001', titre: 'Baskets banc 42', pseudo: 'acheteur_banc' }] });
const IA = { ok: true, reglage: { actif: true }, decisions: [{ id: 'd1', conv: CONV, pseudo: 'acheteur_banc', etat: 'fait', texte: 'Je peux envoyer des photos de la semelle si tu veux.', at: T0 - 61 * MIN, finAt: T0 - 60 * MIN, geste: 'repondre', sorte: 'reponse' },
  { id: 'd2', conv: '62003', pseudo: 'personne_3', etat: 'prevu', du: T0 + 7 * MIN, texte: 'Oui, toujours disponible.', at: T0 - MIN },
  { id: 'd3', conv: '62005', pseudo: 'personne_5', etat: 'au_vendeur', texte: '', at: T0 - 90 * MIN, raison: 'prix' },
  { id: 'd4', conv: '99999', etat: 'au_vendeur', texte: '', at: T0 - 95 * MIN, raison: 'prix' }] };
// « Ce que l'IA a fait » : la forme RANGÉE (`vrm_ia_journal.l`, clés mesurées le 29 déc. : a, at, e, k, lu, m, n, r, s, t), valeurs inventées.
const JOURNAL = [
  { s: 'favori', at: T0 - 20 * MIN, a: 'annonce:7001', k: 'banc1', m: 'vrm', r: 'ok', n: 1, e: [['message', 'Bonjour, tu as ajouté {article} à tes favoris !, Tu aimes ce modèle, c’est noté !, Merci pour ton intérêt.']] },
  { s: 'favori', at: T0 - 25 * 1440 * MIN, a: 'annonce:7002', k: 'banc2', m: 'vrm', r: 'ok', n: 1, t: 'Article banc ancien', e: [['message', 'Bonjour, une offre pour toi.']] },
  { s: 'reponse', at: T0 - 40 * MIN, a: 'conv:' + CONV, k: '', m: 'vrm', r: 'ok', n: 1, e: [['reponse', 'Oui, toujours disponible.']] },
];

async function un(nav, largeur, hauteur, mobile, mode) {
  const tag = `${largeur}${mode === 'ko' ? '-ko' : ''}`;
  const t = await ouvrir(nav, { scheme: 'dark', largeur, hauteur, mobile, L, apparence: 'sombre' });
  await t.pg.evaluate(({ fil, ia, mode, conv }) => {
    const avant = window.chrome.runtime.sendMessage;
    window.chrome.runtime.sendMessage = (msg, cb) => {
      const r = (v, d = 0) => { setTimeout(() => cb && cb(v), d); };
      if (msg && msg.action === 'filVintedCarte') { window.__filDemandes = (window.__filDemandes || []).concat([msg]); return mode === 'ko' ? r({ ok: true, messages: null, code: 'vinted-403' }, 400) : r({ ok: true, messages: fil, article: { id: '7001', titre: 'Baskets banc 42' } }, 400); }
      if (msg && msg.action === 'repondreAcheteurs') return r(msg.quoi === 'proposer' ? { ok: true, texte: 'Je peux faire 53 €.', source: 'modele' } : ia);
      if (msg && msg.action === 'triConversations') return r({ ok: true, lignes: [{ conv, groupe: 'rien', raison: 'rien-a-faire' }], compteGroupes: { repondre: 0 } });
      if (msg && msg.action === 'noteAcheteur') return r({ ok: true, note: { k: 'pas-su' } });
      if (msg && msg.action === 'iaJournal') return r({ ok: true, l: window.__journal, depuis: '2026-12-01T00:00:00.000Z' });
      return avant(msg, cb);
    };
  }, { fil: FIL, ia: IA, mode, conv: CONV });
  await t.pg.evaluate((j) => { window.__journal = j; }, JOURNAL);
  const R = (fn, arg) => t.pg.evaluate(fn, arg);
  const b = await R(() => { const x = document.getElementById('vrm-badge').shadowRoot.querySelector('.btn').getBoundingClientRect(); return { x: x.left + x.width / 2, y: x.top + x.height / 2 }; });
  await t.pg.mouse.move(5, 5); await t.pg.mouse.move(b.x, b.y); await t.pg.mouse.click(b.x, b.y); await t.pg.waitForTimeout(500);
  const clic = async (sel) => { const f = await R((s) => { const e = document.getElementById('vrm-badge').shadowRoot.querySelector(s); if (e) e.click(); return !!e; }, sel); await t.pg.waitForTimeout(400); return f; };
  let fait = await clic('[data-onglet-b="messages"]');
  if (!fait && mobile) { await clic('[data-vx-plus]'); fait = await clic('[data-onglet-b="messages"]'); }
  dit(fait, `${tag} : l'onglet Messages s'ouvre`);
  await t.pg.waitForTimeout(500);
  fs.mkdirSync(SORTIE, { recursive: true });
  if (mode !== 'ko') {
    await t.pg.screenshot({ path: path.join(SORTIE, `${tag}-liste.png`) });
    const Li = await R((conv) => {
      const r = document.getElementById('vrm-badge').shadowRoot;
      const vis = (e) => { const x = e.getBoundingClientRect(); return x.width > 0 && x.height > 0 && getComputedStyle(e).display !== 'none' && getComputedStyle(e).visibility !== 'hidden'; };
      const rangs = [...r.querySelectorAll('[data-conv-b]')].filter(vis);
      const la = rangs.find((e) => e.getAttribute('data-conv-b') === conv);
      const seg = r.querySelector('[data-tri-conv]'), sb = seg && seg.getBoundingClientRect();
      const boutons = seg ? [...seg.querySelectorAll('button')].map((e) => { const x = e.getBoundingClientRect(); return { l: x.left, rr: x.right, w: e.scrollWidth - e.clientWidth }; }) : [];
      const g = r.querySelector('.msg8 > .gauche5'), corps = r.querySelector('.corps6'), gb = g && g.getBoundingClientRect(), cb = corps && corps.getBoundingClientRect();
      const ul = g && g.querySelector('[data-defil="messages"]'), ub = ul && ul.getBoundingClientRect();
      const visibles = rangs.filter((e) => { const x = e.getBoundingClientRect(); return gb && x.top >= gb.top - 1 && x.bottom <= gb.bottom + 1; }).length;
      return { n: rangs.length, premier: rangs[0] ? rangs[0].getAttribute('data-conv-b') : '', etat: la ? la.getAttribute('data-msg-etat') : null, de: la ? la.getAttribute('data-msg-de') : null,
        txt: la ? la.textContent.replace(/\s+/g, ' ').trim() : '',
        seg: seg ? { debord: seg.scrollWidth - seg.clientWidth, dehors: boutons.filter((x) => x.l < sb.left - 1 || x.rr > sb.right + 1 || x.w > 1).length } : null,
        dbg: seg ? [getComputedStyle(seg).gap, getComputedStyle(seg).padding, getComputedStyle(seg).flexWrap, Math.round(sb.width), boutons.map((x) => Math.round(x.rr - x.l)).join("/"), [...seg.querySelectorAll("button")].map((e) => Math.round(e.getBoundingClientRect().top)).join("/")] : null,
        gauche: gb ? { haut: Math.round(gb.height), basCorps: cb ? Math.round(cb.bottom - gb.bottom) : null } : null, visibles };
    }, CONV);
    dit(Li.seg && Li.seg.debord <= 1 && Li.seg.dehors === 0, `${tag} : F7 les filtres tiennent dans la colonne (aucun coupé)`, Li.seg);
    dit(Li.etat === 'repondre', `${tag} : F4 la conversation dont l'acheteur a écrit en dernier dit « à répondre » (même si le tri dit « rien à faire »)`, { etat: Li.etat, txt: Li.txt });
    dit(Li.premier === CONV, `${tag} : F4 « à répondre » passe devant (même plus ancienne)`, Li.premier);
    if (!mobile) dit(Li.gauche && Li.gauche.basCorps != null && Li.gauche.basCorps <= 24 && Li.gauche.haut >= 420 && Li.visibles >= 4, `${tag} : F8 la liste occupe la hauteur (jusqu'en bas, ≥ 420 px, ≥ 4 rangées entières)`, Li);
    if (!mobile) {
      const C = await R(() => { const r = document.getElementById('vrm-badge').shadowRoot; return [...r.querySelectorAll('[data-ia29-liste] > li')].map((e) => e.getAttribute('data-ia29') + '|' + e.querySelector('b').textContent); });
      dit(C.length === 4 && C[0] === 'prochaine|personne_3' && C.includes('fait|acheteur_banc'), `${tag} : I1 la carte de l'IA : la prochaine réponse (qui), puis les dernières (qui, partie ou gardée)`, C);
    }
  }
  await clic(`[data-conv-b="${CONV}"]`); await t.pg.waitForTimeout(1200);
  const F = await R(({ conv }) => {
    const r = document.getElementById('vrm-badge').shadowRoot;
    const z = [...r.querySelectorAll(`[data-conv-ouverte="${conv}"]`)].find((e) => e.getBoundingClientRect().width > 0);
    if (!z) return null;
    const zr = z.getBoundingClientRect();
    const fil = z.querySelector('.msg8-fil'), m = z.querySelector('.msg8-m'), mb = m && m.getBoundingClientRect();
    const bulles = [...z.querySelectorAll('[data-fil-msg]')].map((e) => { const x = e.getBoundingClientRect(); return { de: e.getAttribute('data-fil-msg'), t: (e.querySelector('[data-fil-texte]') || e).textContent.trim().slice(0, 30), vrm: e.hasAttribute('data-fil-vrm'), heure: !!e.querySelector('time, small'), gauche: Math.round(x.left - zr.left), droite: Math.round(zr.right - x.right), h: Math.round(x.height) }; });
    const sys = [...z.querySelectorAll('[data-fil-systeme]')].map((e) => { const x = e.getBoundingClientRect(); return Math.abs((x.left + x.right) / 2 - (zr.left + zr.right) / 2); });
    const der = [...z.querySelectorAll('[data-fil-msg]')].pop(), db = der && der.getBoundingClientRect();
    const entieres = [...z.querySelectorAll('[data-fil-msg]')].filter((e) => { const x = e.getBoundingClientRect(); return mb && x.height > 0 && x.top >= mb.top - 1 && x.bottom <= mb.bottom + 1; }).length;
    return { entieres, bulles, sys, hautFil: fil ? Math.round(fil.getBoundingClientRect().height) : 0, hautM: mb ? Math.round(mb.height) : 0, dernierVu: !!(db && mb && db.bottom <= mb.bottom + 2 && db.top >= mb.top - 2 && db.height > 0),
      offre: !!z.querySelector('[data-offre] [data-offre-quoi="accept"]') && !!z.querySelector('[data-offre] [data-offre-contre-ouvrir]'),
      noteFausse: [...z.querySelectorAll('[data-conv-note]')].some((e) => /pas-su|pas encore|not yet/i.test(e.innerHTML)),
      ko: (() => { const k = z.querySelector('[data-fil-raison]'); return k ? { code: k.getAttribute('data-fil-raison'), relire: !!z.querySelector('[data-fil-relire]'), txt: k.textContent.trim() } : null; })(),
      squelette: !!z.querySelector('[data-fil-squelette]') };
  }, { conv: CONV });
  await t.pg.screenshot({ path: path.join(SORTIE, `${tag}-fil.png`) });
  if (mode === 'ko') {
    dit(F && F.ko && /403/.test(F.ko.code) && F.ko.relire && /—/.test(F.ko.txt), `${tag} : F6 lecture ratée ⇒ « — pas su : raison » + Réessayer`, F && F.ko);
  } else {
    const ecrits = F ? F.bulles : [];
    dit(ecrits.length === N_ECRITS, `${tag} : F1 les ${N_ECRITS} messages écrits sont dans le fil`, ecrits.length);
    const ordre = ['Bonjour, elles', 'Bonjour ! Oui', 'Elles taillent', 'Non, elles', 'Je peux envoyer', 'Merci, ça', 'Tu peux faire'];
    dit(ecrits.length === 7 && ecrits.every((x, i) => x.t.startsWith(ordre[i])), `${tag} : F1 dans l'ordre`, ecrits.map((x) => x.t));
    dit(F && F.hautM >= 160 && F.entieres >= 3 && ecrits.every((x) => x.h > 0), `${tag} : F1 le fil est VISIBLE (zone ≥ 160 px, ≥ 3 messages entiers à l'écran), en-tête chargé compris`, F && { zone: F.hautM, fil: F.hautFil, entieres: F.entieres });
    const moi = ecrits.filter((x) => x.de === 'moi'), lui = ecrits.filter((x) => x.de === 'autre');
    dit(moi.length === 3 && lui.length === 4 && moi.every((x) => x.droite < x.gauche) && lui.every((x) => x.gauche <= x.droite), `${tag} : F2 les siens à droite, l'acheteur à gauche`, ecrits);
    dit(ecrits.filter((x) => x.vrm).length === 1 && ecrits.find((x) => x.vrm).t.startsWith('Je peux envoyer') && ecrits.every((x) => x.heure), `${tag} : F2 le message envoyé par VRM porte « VRM », chacun son heure`, ecrits.map((x) => [x.t.slice(0, 8), x.vrm, x.heure]));
    dit(F && F.sys.length >= 2 && F.sys.every((d) => d < 30), `${tag} : F3 les étapes de Vinted en lignes centrées`, F && F.sys);
    dit(F && F.offre, `${tag} : F3 l'offre en carte avec Accepter et Contre-offre`, F && F.offre);
    dit(F && !F.noteFausse, `${tag} : F5 aucune « note pas encore lue »`, F && F.noteFausse);
    dit(F && F.dernierVu, `${tag} : F9 ouvert sur le dernier message`, F && F.dernierVu);
  }
  if (!mobile && mode !== 'ko') {
    await clic('[data-onglet-b="activite"]'); await t.pg.waitForTimeout(900);
    const J = await R(() => { const r = document.getElementById('vrm-badge').shadowRoot; const li = [...r.querySelectorAll('.ij-a')];
      return li.map((e) => ({ s: e.getAttribute('data-ij'), qui: (e.querySelector('[data-ij-qui]') || {}).textContent || '', versions: [...e.querySelectorAll('[data-ij-version]')].map((v) => v.textContent), destin: (e.querySelector('[data-ij-destin]') || { getAttribute: () => '' }).getAttribute('data-ij-destin'), texte: e.textContent })); });
    await t.pg.screenshot({ path: path.join(SORTIE, `${tag}-ia.png`) });
    await R(() => { const e = document.getElementById('vrm-badge').shadowRoot.querySelector('.ij'); if (e) e.scrollIntoView({ block: 'start' }); }); await t.pg.waitForTimeout(300);
    await t.pg.screenshot({ path: path.join(SORTIE, `${tag}-ia-journal.png`) });
    const fav = J.find((x) => x.s === 'favori'), rep = J.find((x) => x.s === 'reponse');
    const H = await R(() => { const r = document.getElementById('vrm-badge').shadowRoot, h = r.querySelector('.ia29h'); return { etat: h && h.getAttribute('data-ia29-etat'), pro: h && h.querySelector('[data-ia29-prochaine]').getAttribute('data-ia29-prochaine'), txt: h && h.textContent, atoi: [...r.querySelectorAll('[data-ia18-atoi] [data-ia18-qui]')].map((e) => e.textContent) }; });
    dit(H.etat === 'marche' && H.pro === 'oui' && /personne_3/.test(H.txt || ''), `${tag} : I5 en tête de L'IA : « en marche » qui bat, la prochaine action (qui, quand)`, H);
    dit(H.atoi.includes('personne_5') && H.atoi.includes('—') && !H.atoi.some((q) => /acheteur$|buyer$/i.test(q)), `${tag} : I6 « T'attend » nomme la personne, sinon « — » (jamais « Réponse à un acheteur »)`, H.atoi);
    dit(fav && fav.versions.length === 3 && !/cet article|\{article\}|!,/.test(fav.texte), `${tag} : I2 un message de favori : ses 3 versions une par ligne, aucun « cet article » ni « {article} »`, fav);
    const favs = J.filter((x) => x.s === 'favori').map((x) => x.destin);
    dit(favs.length === 2 && favs[0] === 'favoris' && favs[1] === 'vieux', `${tag} : I4 un message préparé dit où il est (Favoris) ; un favori de plus de 3 semaines dit qu'il ne partira plus`, favs);
    dit(rep && rep.qui === 'acheteur_banc', `${tag} : I3 une réponse dit À QUI (le pseudo de SA conversation)`, rep && rep.qui);
  }
  dit(!t.erreurs.length, `${tag} : aucune erreur de page`, t.erreurs);
  await t.ctx.close();
}

(async () => {
  dit(FIL.length === 10 && N_ECRITS === 7, 'la règle du fond lit la forme rangée (7 écrits, 1 offre, 2 étapes)', FIL.length);
  const nav = await pw.chromium.launch({ executablePath: fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined, args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
  try {
    for (const [largeur, hauteur, mobile, mode] of [[1512, 900, false, "ok"], [390, 844, true, "ok"], [1512, 900, false, "ko"]]) {
      try { await un(nav, largeur, hauteur, mobile, mode); } catch (e) { dit(false, `${largeur}-${mode} a tourné`, e && e.stack); }
    }
  } finally { await nav.close(); }
  console.log(`\n${ko ? '❌' : '✅'} ext-messages-fil : ${ok} vert(s), ${ko} rouge(s) — captures : ${SORTIE}`);
  process.exit(ko ? 1 : 0);
})();

// ════════════════════════════════════════════════════════════════════════
//  BANC « PANNEAU POLI » (29 déc., revue du panneau de l'extension) — le VRAI panneau (vrm-badge.js + vrm-ui.js) lié au VRAI
//  background.js (`_pont-panneau.cjs`), plus vrm-taches.js et vrm-action.js posés sur la même fausse page vinted.fr.
//  Données INVENTÉES (le dépôt est public). Ce qu'il juge (présentation seule, aucune règle changée) :
//   P1 · <etape-repub-une> + <repub-une-voix> (30 déc.) : pendant une republication, la carte du panneau dit l'étape annoncée —
//        (a) preuves de Vinted en retard sur l'étape annoncée, (b) aucune preuve ni frise ; et c'est la SEULE voix : la boîte Tâches
//        de la page ne redit pas l'article, l'écran sur Vinted se tait pendant que la carte est vue ;
//   P2 · Offres : le délai s'appelle « Répondre à une offre après » (jamais « Traiter un favori après ») ;
//   P3 · L'IA (Messages) : « Quelle IA : pas encore lu » n'est jamais écrit ;
//   P4 · vrm-depot.js : le prix minimum se demande « pour cet article » (jamais « paire ») ;
//   P5 · Accueil : la ligne « Ce compte : … » (doublon de la puce du compte) n'est plus là ;
//   P6 · en-tête de l'ordinateur : le bouton « Mettre à jour » est un rond ≤ 48 px, l'âge écrit à côté ;
//   P7 · la puce du compte a un contour neutre (pas la teinte « connecté ») ;
//   P8 · Accueil : le graphique des 7 jours tient en ≤ 160 px à 1512 et ≤ 200 px à 390 ;
//   P9 · L'IA éteinte : une ligne « Tout est éteint », aucun compteur à zéro dans l'Accueil ;
//   P10 · L'IA : hors offre, un cadenas « Pro » à la place de l'interrupteur ; l'état de chaque ligne en étiquette ;
//   P11 · L'IA à l'arrêt sans rien : pas de compteurs vides ;
//   P12 · E-mails en panne : pas de volet « Choisis un e-mail », pas d'onglets vides ;
//   P13 · Messages hors offre : la carte de l'IA sans la bande redite ;
//   P14 · Annonces : l'onglet « Cloud » sans « — » ;
//   P16 · 390 : la puce du compte sans nom tronqué (le nom reste lu) ;
//   P17 · 390 : Accueil, « Non lus » sur une ligne ;
//   P18 · Ventes : « Générer le bordereau à chaque vente » n'est plus posé sur « Toutes » (réglage rangé dans Automatisations →
//         Après-vente, « Bordereau tout seul », le même) ; il reste sur « Sans bordereau » ;
//   P19 · Annonces : rien à publier ⇒ pas de bande « À publier · Rien en attente » avant la liste ;
//   P20 · 1512 · Ventes : la phrase de Vinted (« … Envoie le colis avant le … ») se lit en entier (deux lignes au plus).
//  `BANC_EXT=<arbre d'avant>/vinted-sync-extension` : rouge attendu.
//  Captures : $BANC_CAPTURES/ext-poli-29dec/ (sinon le dossier temporaire).
// ════════════════════════════════════════════════════════════════════════
require('./_porte-banc.cjs');
const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');
const P = require('./_pont-panneau.cjs');
const EXT = P.EXT;
const lire = (f) => (fs.existsSync(path.join(EXT, f)) ? fs.readFileSync(path.join(EXT, f), 'utf8') : '');
const SORTIE = process.env.BANC_CAPTURES ? path.join(process.env.BANC_CAPTURES, 'ext-poli-29dec') : path.join(require('os').tmpdir(), 'banc-ext-poli-29dec');
fs.mkdirSync(SORTIE, { recursive: true });
let ko = 0, ok = 0;
const dit = (bon, quoi, detail) => { if (bon) { ok++; console.log(`  ✅ ${quoi}`); } else { ko++; console.log(`  ❌ ${quoi}${detail ? ' — ' + String(detail).slice(0, 400) : ''}`); } };
const FOND = lire('background.js');
const FP = (() => { const m = /const FICHIERS_PANNEAU = (\[[^\]]*\])/.exec(FOND); return m ? JSON.parse(m[1]) : []; })();
const APRES = ['vrm-taches.js', 'vrm-action.js'].concat(FP.filter((f) => f !== 'vrm-depot.js'));
const C_TACHE = { prepa: 'coffre', photo: 'coffre', brouillon: 'brouillon', suppression: 'supprimee', mel_cours: 'enligne' };

function storeSerie(T0, cas) {
  const MIN = P.MIN, id = '111002';
  const ids = ['111000', '111001', id, '111004', '111008'];
  const paires = { 111000: { etape: 'fait', at: T0 - 20 * MIN }, 111001: { etape: 'fait', at: T0 - 8 * MIN }, [id]: { etape: 'cours', at: T0 - MIN } };
  const action = { v: 1, uid: P.UID, sorte: 'republier', actif: true, enCours: true, fait: 2, total: 5, maj: T0, debut: T0 - 30 * MIN, item: { id, titre: 'Article inventé 41', num: '122' }, attente: '', prochain: null,
    bilan: [{ id: '111000', sorte: 'republier', ok: true, at: T0 - 20 * MIN }, { id: '111001', sorte: 'republier', ok: true, at: T0 - 8 * MIN }] };
  if (cas === 'retard') { paires[id].preuves = { coffre: T0 - 2 * MIN }; action.modif = { id, sorte: 'republier', debut: T0 - 3 * MIN, estimeMs: 90000, preuves: { coffre: T0 - 2 * MIN } }; action.repub = { id, fait: 2 }; }
  else { action.repub = { id, fait: 1 }; }
  return { vrmApparence: 'clair', vrmChoixComptes: { [P.UID]: { choix: 'oui', login: 'shop_sophie', at: T0 - P.J } },
    vrmAtelierRepub: { v: 1, uid: P.UID, ids, paires, noms: { [id]: { titre: 'Article inventé 41', num: '122' } }, etat: 'cours', i: 2, lanceLe: T0 - 30 * MIN, prochain: 0 }, vrmActionEnCours: action };
}
const ombreTxt = () => {
  const r = (id) => { const h = document.getElementById(id); return h && h.shadowRoot; };
  const b = r('vrm-badge'), t = r('vrm-taches'), a = r('vrm-action');
  const pan = b && b.querySelector('[data-sr18-carte="cours"] .sr18-frise li[aria-current="step"]');
  const tc = t && t.querySelector('[data-tache][data-statut="cours"]');
  const ov = a && (a.querySelector('.vu-frise li[data-etat="encours"], .vu-frise li[data-etat="cours"]') || a.querySelector('[data-action-chaine] li[data-etat="encours"]'));
  const pas = a && a.querySelector('[data-action-repub-pastille] .t');
  // la pastille de l'écran (panneau ouvert) dit l'étape en mots : on la relit par les mots de vrm-ui.js (`m3_e_<étape>`)
  const U = globalThis.VRM_UI, kp = pas && U ? ['coffre', 'brouillon', 'supprimee', 'enligne'].find((k) => pas.textContent.endsWith(U.T('m3_e_' + k))) : null;
  return { panneau: pan ? pan.getAttribute('data-etape') : null, taches: tc ? tc.getAttribute('data-etape') : null, ecran: ov ? ov.getAttribute('data-etape') : (kp || null), pastille: pas ? pas.textContent : null };
};

(async () => {
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server', '--disable-gpu', '--disable-dev-shm-usage'] });
  // ── P1 · une étape
  for (const cas of ['retard', 'sans-frise']) {
    const T0 = Date.now(), m = await P.monde({ store: storeSerie(T0, cas) });
    const t = await P.ouvrir(nav, m, { largeur: 1512, hauteur: 900, mobile: false, scheme: 'light', robot: true });
    await t.pg.evaluate((l) => { for (const js of l) { if (!js) continue; const s = document.createElement('script'); s.textContent = js; document.documentElement.appendChild(s); } }, APRES.map(lire));
    // l'action appartient au service worker du banc (posée après son démarrage : un worker neuf tient pour interrompue
    //    l'action d'un autre) — par chrome.storage, comme le vrai fond.
    { const inst = require('vm').runInContext('FILE_INSTANCE', m.f.ctx); await m.f.ctx.chrome.storage.local.set({ vrmActionEnCours: Object.assign({}, storeSerie(T0, cas).vrmActionEnCours, { inst, maj: Date.now() }) }); }
    await t.pg.waitForTimeout(900); await t.montrer(); await t.pg.waitForTimeout(900);
    await t.pg.evaluate(() => { const r = document.getElementById('vrm-badge').shadowRoot; const b = Array.from(r.querySelectorAll('[data-onglet-b="annonces"]')).find((x) => x.getClientRects().length); if (b) b.click(); });
    await t.pg.waitForTimeout(1300);
    const v = await t.pg.evaluate(ombreTxt);
    // La boîte Tâches se replie sous l'écran plein et le panneau : on lit la liste que le VRAI fond lui donne (`vueTaches`).
    if (process.env.DEBUG) console.log(JSON.stringify(m.f.store.vrmActionEnCours.fin), m.f.store.vrmActionEnCours.inst, require('vm').runInContext('FILE_INSTANCE', m.f.ctx));
    if (!v.taches) { try { const vt = await require('vm').runInContext('vueTaches()', m.f.ctx); const c = vt && (vt.taches || []).find((x) => x.statut === 'cours' && x.itemId === '111002'); v.taches = c && c.etape ? c.etape.c : null; } catch (e) { v.taches = 'erreur ' + e.message; } }
    const tache = v.taches ? (C_TACHE[v.taches] || v.taches) : null;
    console.log(`  · ${cas} : panneau=${v.panneau} tâches=${v.taches} écran=${v.ecran} pastille=${v.pastille}`);
    const attendu = 'brouillon';
    dit(v.panneau === attendu, `P1 ${cas} · la carte du panneau dit l'étape « ${attendu} »`, v.panneau);
    // 30 déc. (<repub-une-voix>, Julien : « il faut qu'il y en ait qu'un ») : la carte est LA voix de la série — la boîte Tâches de la
    //    page ne liste plus l'article (ce que le VRAI fond lui donne : `sansLaSerie(vueTaches())`) et l'écran sur Vinted se tait.
    let pageT = null; try { const vt = await require('vm').runInContext('vueTaches().then(sansLaSerie)', m.f.ctx); pageT = (vt.taches || []).filter((x) => x.itemId === '111002').length; } catch (e) { pageT = 'erreur ' + e.message; }
    void tache; dit(pageT === 0, `P1 ${cas} · la boîte Tâches de la page ne redit pas l'article de la série (la carte le dit)`, pageT);
    dit(!v.ecran && !v.pastille, `P1 ${cas} · l'écran sur Vinted se tait pendant que la carte est vue`, JSON.stringify([v.ecran, v.pastille]));
    await t.pg.screenshot({ path: path.join(SORTIE, `p1-${cas}-1512.jpg`), type: 'jpeg', quality: 55 });
    await t.fermer();
  }
  // ── P2-P4 · textes (source)
  const ui = lire('vrm-ui.js'), badge = require('./_badge-source.cjs')(EXT, lire('vrm-badge.js')), depot = lire('vrm-depot.js');
  dit(/section\('au6_delais', ligne\('au_attente_offre'/.test(badge) && /au_attente_offre: \{ fr: "Répondre à une offre après"/.test(ui), 'P2 · Offres : « Répondre à une offre après »');
  dit(/moteur && moteur\.k !== 'passu'/.test(ui), 'P3 · « Quelle IA : pas encore lu » jamais écrit (la bande le tait)');
  dit(!/brPrixMini: \{ fr: '[^']*paire/.test(depot), 'P4 · vrm-depot : « pour cet article »');
  // ── P5-P9 · Accueil et en-tête, 1512 et 390
  for (const [w, mob] of [[1512, false], [390, true]]) {
    const T0 = Date.now(), m = await P.monde({ store: { vrmApparence: 'clair', vrmChoixComptes: { [P.UID]: { choix: 'oui', login: 'shop_sophie', at: T0 - P.J } } } });
    const t = await P.ouvrir(nav, m, { largeur: w, hauteur: mob ? 844 : 900, mobile: mob, scheme: 'light', robot: true });
    await t.pg.evaluate((l) => { for (const js of l) { if (!js) continue; const s = document.createElement('script'); s.textContent = js; document.documentElement.appendChild(s); } }, APRES.slice(2).map(lire));
    await t.pg.waitForTimeout(700); await t.montrer(); await t.pg.waitForTimeout(1200);
    const v = await t.pg.evaluate(() => {
      const r = document.getElementById('vrm-badge').shadowRoot, main = r.querySelector('.main6') || r;
      const vis = (e) => e && e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden';
      const txt = main.innerText || '';
      const maj = Array.from(r.querySelectorAll('[data-vx-maj]')).filter(vis).map((e) => { const b = e.getBoundingClientRect(), cs = getComputedStyle(e), ic = e.querySelector('svg'), bi = ic ? ic.getBoundingClientRect() : { width: 0, height: 0 }; return { w: Math.round(b.width), bord: cs.borderTopWidth, fond: cs.backgroundColor, rond: Math.round(bi.width), rondH: Math.round(bi.height) }; });
      const chip = Array.from(r.querySelectorAll('.tete6 .pc9')).filter(vis)[0];
      const cs = chip ? getComputedStyle(chip) : null;
      const gb = Array.from(main.querySelectorAll('.mz-barres')).filter(vis)[0], graf = gb ? Math.round(gb.getBoundingClientRect().height) : 0;
      const pv = Array.from(main.querySelectorAll('p, div, span, small')).find((e) => /^Ce compte\s*:/.test((e.textContent || '').trim()) && e.children.length === 0 && e.getBoundingClientRect().height > 2 && e.getBoundingClientRect().width > 2);
      return { ceCompte: !!pv, zeros: /Envoyées\s*:\s*0[\s\S]{0,40}Prévues\s*:\s*0/.test(txt), eteinte: !!r.querySelector('[data-ia18-eteinte]'), maj, chip: cs ? { bord: cs.borderTopColor, fond: cs.backgroundColor } : null, graf };
    });
    console.log(`  · ${w} :`, JSON.stringify(v));
    dit(!v.ceCompte, `P5 ${w} · Accueil : pas de ligne « Ce compte : … »`);
    if (!mob) dit(v.maj.length > 0 && v.maj.every((x) => x.bord === '0px' && /rgba\(0, 0, 0, 0\)|transparent/.test(x.fond) && x.rond >= 36 && x.rond <= 48 && x.rondH === x.rond), 'P6 1512 · « Mettre à jour » : un rond de 36 à 48 px, l’âge écrit à côté (pas une boîte)', JSON.stringify(v.maj));
    const neutre = (c) => { const m = /(\d+(?:\.\d+)?)[, ]+(\d+(?:\.\d+)?)[, ]+(\d+(?:\.\d+)?)/.exec(String(c || '')); if (!m) return false; const x = [m[1], m[2], m[3]].map(Number), k = x.some((y) => y > 1) ? 1 : 255; return (Math.max(...x) - Math.min(...x)) * k < 24; };
    if (!mob) dit(!!v.chip && neutre(v.chip.bord), 'P7 · la puce du compte a un contour neutre', JSON.stringify(v.chip));
    dit(v.graf > 0 && v.graf <= (mob ? 120 : 160), `P8 ${w} · les barres des 7 jours tiennent en ≤ ${mob ? 120 : 160} px`, v.graf);
    dit(!v.zeros && v.eteinte, `P9 ${w} · L'IA éteinte : une ligne « Tout est éteint », aucun compteur à zéro`);
    await t.pg.screenshot({ path: path.join(SORTIE, `accueil-${w}.jpg`), type: 'jpeg', quality: 55 });
    await t.fermer();
  }
  // ── P10-P17 · pages
  const aller = async (t, p) => { await t.pg.evaluate((p) => { const r = document.getElementById('vrm-badge').shadowRoot; let b = Array.from(r.querySelectorAll(`[data-onglet-b="${p}"]`)).find((x) => x.getClientRects().length);
    if (!b) { const plus = r.querySelector('[data-vx-plus]'); if (plus) plus.click(); b = r.querySelector(`[data-onglet-b="${p}"]`); } if (b) b.click(); }, p); await t.pg.waitForTimeout(1300); };
  const profond = (sel) => { const out = []; const f = (root) => { root.querySelectorAll(sel).forEach((e) => out.push(e)); root.querySelectorAll('*').forEach((e) => { if (e.shadowRoot) f(e.shadowRoot); }); }; f(document); return out; };
  for (const [w, mob] of [[1512, false], [390, true]]) {
    const T0 = Date.now(), m = await P.monde({ store: { vrmApparence: 'clair', vrmChoixComptes: { [P.UID]: { choix: 'oui', login: 'shop_sophie', at: T0 - P.J } } } });
    const t = await P.ouvrir(nav, m, { largeur: w, hauteur: mob ? 844 : 900, mobile: mob, scheme: 'light', robot: true });
    await t.pg.evaluate((l) => { for (const js of l) { if (!js) continue; const s = document.createElement('script'); s.textContent = js; document.documentElement.appendChild(s); } }, APRES.slice(2).map(lire));
    await t.pg.waitForTimeout(700); await t.montrer(); await t.pg.waitForTimeout(1200);
    await t.pg.evaluate(`window.__profond = ${profond.toString()}`);
    if (mob) {
      const a0 = await t.pg.evaluate(() => { const r = document.getElementById('vrm-badge').shadowRoot, b = r.querySelector('.tete6 .pc9'), n = b && b.querySelector('b'), ks = [...r.querySelectorAll('.mz-ks [data-accueil] > span')];
        return { nomL: n ? Math.round(n.getBoundingClientRect().width) : -1, aria: b ? b.getAttribute('aria-label') : '', kh: ks.length ? Math.max(...ks.map((k) => Math.round(k.getBoundingClientRect().height))) : 0, kt: ks.map((k) => k.innerText.trim()).join(' | '), nonLus: r.querySelectorAll('[data-accueil="v6_non_lus"]').length, msgAFaire: r.querySelectorAll('[data-mz-faire="messages"]').length }; });
      dit(a0.nomL >= 0 && a0.nomL <= 1 && /shop_sophie/.test(a0.aria), 'P16 390 · la puce du compte : pas de nom tronqué, le nom reste lu', JSON.stringify(a0));
      // 30 déc. (refonte « carré », coordinateur : « le même nombre jamais deux fois ») : les non-lus sont dans « À faire », plus en case ; chaque case garde son libellé sur UNE ligne.
      dit(a0.kh > 0 && a0.kh <= 24 && /En vente/.test(a0.kt) && !a0.nonLus && a0.msgAFaire === 1, 'P17 390 · Accueil : les libellés des cases sur une ligne, les non-lus une seule fois (dans « À faire »)', JSON.stringify(a0));
    }
    await aller(t, 'activite');
    const ia = await t.pg.evaluate(() => { const r = document.getElementById('vrm-badge').shadowRoot; const li = Array.from(r.querySelectorAll('[data-ir9-trois] li[data-ir9-quoi]'));
      return { lignes: li.map((x) => ({ k: x.getAttribute('data-ir9-quoi'), sw: !!x.querySelector('[role="switch"], .sw7, input[type="checkbox"], [data-ir9-sw], [data-ir9-inter]'), pro: !!x.querySelector('[data-ir9-cadenas]'), et: !!x.querySelector('.ir9-et') })), calme: !!r.querySelector('[data-ia18-calme]'), n: !!r.querySelector('[data-ia18="coup-oeil"] .iav-n') }; });
    const msg = ia.lignes.find((x) => x.k === 'messages');
    dit(!!msg && msg.pro, `P10 ${w} · L'IA : « Répondre aux messages » hors offre porte le cadenas « Pro »`, JSON.stringify(ia.lignes));
    dit(ia.lignes.length === 3 && ia.lignes.every((x) => x.et), `P10 ${w} · L'IA : l'état de chaque ligne en étiquette`, JSON.stringify(ia.lignes));
    const rg = await t.pg.evaluate(() => { const r = document.getElementById('vrm-badge').shadowRoot; return { regler: r.querySelectorAll('[data-ir9-trois] [data-ir9-page="automatisations"]').length, autres: r.querySelectorAll('[data-ir9-trois] button').length }; });
    dit(ia.lignes.every((x) => !x.sw) && rg.regler === 1 && rg.autres === 1, `P10 ${w} · L'IA se lit ici et se règle à un seul endroit : aucun interrupteur, UN « Régler » vers Automatisations (1er janv.)`, JSON.stringify({ rg, l: ia.lignes }));
    dit(ia.calme && !ia.n, `P11 ${w} · L'IA à l'arrêt sans rien : pas de compteurs vides`, JSON.stringify(ia));
    await t.pg.screenshot({ path: path.join(SORTIE, `ia-${w}.jpg`), type: 'jpeg', quality: 55 });
    // (31 déc., Julien : « les mails peuvent être dans l'app pour tout le monde ») P12 : plus de page E-mails dans le panneau (son état de
    //    panne n'existe plus) ; la rangée « E-mails » ouvre l'écran de l'app dans un onglet.
    const em = await t.pg.evaluate((mob) => { const r = document.getElementById('vrm-badge').shadowRoot, l = Array.from(r.querySelectorAll('[data-mails-app="colonne"]')).filter((x) => x.classList.contains(mob ? 'tel7' : 'ordi7'));
      return { n: l.length, href: l[0] ? l[0].getAttribute('href') : '', cible: l[0] ? l[0].getAttribute('target') : '', page: !!r.querySelector('[data-onglet-b="emails"], [data-exm-de], [data-emails9]') }; }, mob);
    dit(em.n === 1 && em.href === 'https://vrm.center/?tab=emails' && em.cible === '_blank' && !em.page, `P12 ${w} · E-mails : aucune page dans le panneau, la rangée ouvre l'écran E-mails de l'app`, JSON.stringify(em));
    await aller(t, 'messages');
    const ms = await t.pg.evaluate(() => { const r = document.getElementById('vrm-badge').shadowRoot, c = r.querySelector('.ir9[data-ir9-etat="pro"]'), seg = Array.from(r.querySelectorAll('[data-tri-conv] > button')).filter((b) => b.getClientRects().length);
      return { pro: !!c, bande: c ? !!c.querySelector('.iac') : null, tops: Array.from(new Set(seg.map((b) => Math.round(b.getBoundingClientRect().top)))) }; });
    dit(ms.pro && ms.bande === false, `P13 ${w} · Messages hors offre : la carte de l'IA sans la bande redite`, JSON.stringify(ms));
    await t.pg.screenshot({ path: path.join(SORTIE, `messages-${w}.jpg`), type: 'jpeg', quality: 55 });
    await aller(t, 'annonces');
    const an = await t.pg.evaluate(() => { const r = document.getElementById('vrm-badge').shadowRoot, b = Array.from(r.querySelectorAll('.oa9 [data-onglet-b="cloud"]')).find((x) => x.getClientRects().length); return b ? b.innerText.replace(/\s+/g, ' ').trim() : null; });
    dit(an != null && !/—/.test(an), `P14 ${w} · Annonces : l'onglet « Cloud » sans « — »`, an);
    const pb = await t.pg.evaluate(() => { const r = document.getElementById('vrm-badge').shadowRoot; return Array.from(r.querySelectorAll('[data-pret="ferme"][data-pret-n="0"]')).filter((x) => x.getClientRects().length).length; });
    dit(pb === 0, `P19 ${w} · Annonces : pas de bande « À publier · Rien en attente »`, pb);
    await aller(t, 'ventes');
    const v0 = await t.pg.evaluate(() => { const r = document.getElementById('vrm-badge').shadowRoot; return { auto: !!Array.from(r.querySelectorAll('[data-ven-auto]')).find((x) => x.getClientRects().length), av: !!r.querySelector('[data-onglet-b]') }; });
    dit(!v0.auto, `P18 ${w} · Ventes « Toutes » : pas de carte « Générer le bordereau à chaque vente »`, JSON.stringify(v0));
    if (!mob) { const st = await t.pg.evaluate(() => { const r = document.getElementById('vrm-badge').shadowRoot; return Array.from(r.querySelectorAll('.table6 .art6 .st6')).filter((x) => x.getClientRects().length).map((x) => ({ t: x.textContent.slice(0, 40), coupe: x.scrollHeight > x.clientHeight + 1 || x.scrollWidth > x.clientWidth + 1 })); });
      dit(st.length > 0 && st.every((x) => !x.coupe), 'P20 1512 · Ventes : la phrase de Vinted se lit en entier', JSON.stringify(st.filter((x) => x.coupe)));
      const rg = await t.pg.evaluate(() => { const r = document.getElementById('vrm-badge').shadowRoot, b = Array.from(r.querySelectorAll('.barre6')).find((x) => x.getClientRects().length); return b ? Array.from(new Set(Array.from(b.children).filter((x) => x.getClientRects().length && getComputedStyle(x).position !== 'absolute').map((x) => Math.round(x.getBoundingClientRect().top / 8)))).length : 0; });
      dit(rg === 1, 'P18 1512 · Ventes : la barre d’outils garde sa ligne (recherche, Statut, Imprimer, réglage)', rg); }
    if (!mob) await t.pg.screenshot({ path: path.join(SORTIE, `ventes-${w}.jpg`), type: 'jpeg', quality: 55 });
    await t.fermer();
  }
  await nav.close();
  console.log(`\next-poli-29dec : ${ok} vert(s), ${ko} rouge(s) · captures : ${SORTIE}`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });

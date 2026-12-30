// ════════════════════════════════════════════════════════════════════════
//  BANC « MES MESSAGES » (<mm30>, 30 déc.) — Julien : « on doit pouvoir beaucoup mieux paramétrer les messages que l'IA envoie » ;
//  « au début c'est une phase de test et après on valide et ça répond à tout le monde ».
//  Le VRAI vrm-badge.js + vrm-ui.js (harnais de grand-panneau.cjs), Paramètres → Mes messages. Les réponses du fond ont la FORME
//  de `mesMessagesCarte` / `raCarte` ; les aperçus des favoris sont tirés par la VRAIE règle (src/favorisNaturels.js). Inventé :
//  aucune donnée réelle.
//   M1 la rangée « Mes messages » est dans Paramètres ; la page a ses 4 parties (ton, favoris, IA, essayer) ;
//   M2 « Poli » ⇒ une écriture { ton: 'poli' } ; une variable posée dans un nouveau modèle ⇒ l'aperçu le montre avec SON favori ;
//   M3 ESSAI : les brouillons (question + réponse), « Envoyer » ⇒ { quoi: 'brouillon', geste: 'envoyer' } ; le bilan ;
//   M4 « C'est bon, réponds tout seul » demande d'abord, puis { quoi: 'mode', mode: 'auto', confirme: true } ; AUTOMATIQUE affiché ;
//   M5 « Essayer » : { quoi: 'essayer' } ⇒ la réponse proposée, « Rien n'est envoyé » ; rien ne déborde, aucune erreur.
//  BANC_CAPTURES=<dossier> : mes-messages-{1440-sombre,1440-clair,390}-{essai,auto}.png ; BANC_AVANT=1 : la page Paramètres seule (avant).
// ════════════════════════════════════════════════════════════════════════
require('./_porte-banc.cjs');
const pw = require('playwright');
const fs = require('fs'), path = require('path');
const RACINE = path.join(__dirname, '..', '..');
const EXT = process.env.BANC_EXT || path.join(RACINE, 'vinted-sync-extension');
const BADGE = fs.readFileSync(path.join(EXT, 'vrm-badge.js'), 'utf8');
const UI = fs.readFileSync(path.join(EXT, 'vrm-ui.js'), 'utf8');
const LOGO = fs.readFileSync(path.join(RACINE, 'vinted-sync-extension', 'logo-vrm-96.png'));
const CAP = process.env.BANC_CAPTURES || '';
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('  ✅ ' + m); } else { ko++; console.log('  ❌ ' + m + (d !== undefined ? '  → ' + String(typeof d === 'string' ? d : JSON.stringify(d)).slice(0, 500) : '')); } };
const GP = fs.readFileSync(path.join(__dirname, 'grand-panneau.cjs'), 'utf8');
const i0 = GP.indexOf('const MIN = 60000'), i1 = GP.indexOf('const lire = (pg)');
const { ouvrir, LISTES } = new Function('BADGE', 'UI', 'LOGO', 'require', GP.slice(i0, i1) + '\nreturn { ouvrir, LISTES };')(BADGE, UI, LOGO, require);

(async () => {
  const FN = await import(path.join(RACINE, 'src/favorisNaturels.js'));
  const FM = await import(path.join(RACINE, 'src/favorisMessage.js'));
  // La FORME de `mesMessagesCarte · lire` (30 déc.) : 12 exemples rendus TELS QU'ILS PARTENT (pseudo, offre de l'envoi −5 % sur 64 €
  //   = 60,80 €, langue), l'offre calculée ; la même chaîne que le fond (fnChoisir puis personnaliserMessageFavori, prixOffreFavori).
  const EX = { pseudo: 'no3lina', titre: 'New Balance 9060 x Joe Freshgoods Baby Shower Blue Taille 40', itemId: '5550001', prix: 64 };
  const montant = Number(FM.prixOffreFavori(EX.prix, { mode: 'pct', valeur: 5 }));
  const rec = [], apercus = [];
  for (let i = 0; i < 12; i++) { const avec = i % 3 !== 1; const r = FN.fnChoisir({ gabarit: true, langue: 'fr', offre: avec, titre: EX.titre, reglage: null, recents: rec, dernier: rec[rec.length - 1], alea: () => ((i * 0.37) % 1) }); rec.push(r.cle); apercus.push({ texte: r.texte, rendu: FM.personnaliserMessageFavori(r.texte, EX.pseudo, () => 0, { article: EX.titre, prix: avec ? montant : null, langue: 'fr' }), offre: avec, cle: r.cle }); }
  const OFFRE = { montant, prix: EX.prix, mode: 'pct', valeur: 5, texte: FN.fnPrix(montant, 'fr'), texteSes: FM.prixTexteFavori(montant), prixTexte: FN.fnPrix(EX.prix, 'fr') };
  const MM = { ok: true, uid: '111', mm: { actif: false, v: 1, ton: 'decontracte', emoji: 'rare', signature: '', langueAcheteur: true, ia: { toujours: 'Envoi sous 48 h', jamais: 'dernier prix', aLui: { prix: false, authenticite: true, retours: true }, longueurMax: 300 } },
    modeles: [{ id: 'm1', texte: 'Salut {prénom}, je te fais {prix_offre} sur mes {article}, dis-moi !', actif: true }, { id: 'm2', texte: 'Hello {prénom}, toujours dispo si tu veux.', actif: false }], actifs: 1, exemple: EX, apercus, langue: 'fr', offre: OFFRE };
  const T0 = Date.now(), MIN = 60000;
  const RA = (essai) => ({ ok: true, uid: '111', reglage: { actif: true, essai, allumeAt: 1, ...(essai ? {} : { valideAt: 2 }) }, enLigne: true, ia: 'disponible', porte: 'oui',
    essaiBilan: essai ? { tel: 3, modifie: 1, non: 1, attente: 2 } : { tel: 4, modifie: 1, non: 1, attente: 0 },
    decisions: essai ? [
      { id: 'r:62001:a', conv: '62001', pseudo: 'camille.b', titre: 'Nike Dunk Low Panda 42', question: 'Bonjour, elles taillent comment ? Je fais du 42.', texte: 'Coucou camille.b, elles taillent normalement : prends ta taille habituelle.', etat: 'essai', essai: true, geste: 'message', sorte: 'message', at: T0 - 4 * MIN },
      { id: 'r:62002:b', conv: '62002', pseudo: 'lucas_75', titre: 'Asics Gel-Kayano 14 43', question: 'Toujours dispo ?', texte: 'Salut lucas_75, oui, toujours dispo !', etat: 'essai', essai: true, geste: 'message', sorte: 'message', at: T0 - 9 * MIN },
    ] : [{ id: 'r:62003:c', conv: '62003', pseudo: 'eva.r', titre: 'Adidas Samba OG 39', question: 'Vous faites un prix ?', texte: 'Hello eva.r, je peux te faire 52 €.', etat: 'fait', geste: 'negocier', sorte: 'nego', at: T0 - 6 * MIN }] });
  const nav = await pw.chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
  const tailles = [{ T: '1440-sombre', largeur: 1440, hauteur: 900, scheme: 'dark', ap: 'sombre' }, { T: '1440-clair', largeur: 1440, hauteur: 900, scheme: 'light', ap: 'clair' }, { T: '390', largeur: 390, hauteur: 844, mobile: true, scheme: 'dark', ap: 'sombre' }]
    .filter((x) => !process.env.BANC_TAILLES || process.env.BANC_TAILLES.split(',').includes(x.T));
  for (const o of tailles) {
    console.log('\n' + o.T);
    const t = await ouvrir(nav, { scheme: o.scheme, largeur: o.largeur, hauteur: o.hauteur, mobile: !!o.mobile, L: LISTES, apparence: o.ap });
    try {
      await t.pg.evaluate(({ mm, ra }) => {
        window.__mm = mm; window.__ra = ra; window.__envois = [];
        const avant = window.chrome.runtime.sendMessage;
        window.chrome.runtime.sendMessage = (msg, cb) => {
          if (msg && (msg.action === 'mesMessages' || msg.action === 'repondreAcheteurs')) {
            if (msg.quoi && msg.quoi !== 'lire') window.__envois.push(JSON.parse(JSON.stringify(msg)));
            let rep;
            if (msg.action === 'mesMessages') {
              if (msg.quoi === 'essayer') rep = { ok: true, essai: { repond: true, texte: 'Coucou, oui, toujours dispo ! Envoi sous 48 h', langue: 'fr' } };
              else { if (msg.quoi === 'ecrire') { const v = msg.valeur || {}; window.__mm.mm = Object.assign({}, window.__mm.mm, v, { ia: Object.assign({}, window.__mm.mm.ia, v.ia || {}) }); } rep = window.__mm; }
            } else {
              if (msg.quoi === 'mode') { if (msg.mode === 'auto' && msg.confirme !== true) rep = { ok: false, code: 'confirmation' }; else { window.__ra = window.__raDe(msg.mode !== 'auto'); rep = window.__ra; } }
              else if (msg.quoi === 'brouillon') { const d = window.__ra.decisions.find((x) => x.id === msg.id); if (d) { d.etat = 'prevu'; d.approuve = 'tel'; d.essai = false; window.__ra.essaiBilan.tel++; window.__ra.essaiBilan.attente--; } rep = window.__ra; }
              else rep = window.__ra;
            }
            setTimeout(() => cb && cb(JSON.parse(JSON.stringify(rep))), 40); return;
          }
          return avant(msg, cb);
        };
      }, { mm: MM, ra: RA(true) });
      await t.pg.evaluate(`window.__raDe = ${(() => { const f = RA.toString(); return `(${f.replace(/T0/g, String(T0)).replace(/MIN/g, String(MIN))})`; })()}`);
      const R = (fn, arg) => t.pg.evaluate(fn, arg);
      const b = await R(() => { const x = document.getElementById('vrm-badge').shadowRoot.querySelector('.btn').getBoundingClientRect(); return { x: x.left + x.width / 2, y: x.top + x.height / 2 }; });
      if (o.mobile) await t.pg.touchscreen.tap(b.x, b.y); else { await t.pg.mouse.move(b.x, b.y); await t.pg.mouse.click(b.x, b.y); }
      await t.pg.waitForTimeout(700);
      const clic = async (sel, w = 500) => { const f = await R((s) => { const e = document.getElementById('vrm-badge').shadowRoot.querySelector(s); if (e) { e.scrollIntoView({ block: 'center' }); e.click(); } return !!e; }, sel); await t.pg.waitForTimeout(w); return f; };
      let fait = await clic('[data-onglet-b="parametres"]');
      if (!fait) fait = await clic('[data-nav9="parametres"]');
      if (!fait && o.mobile) { await clic('[data-vx-plus]'); fait = await clic('[data-onglet-b="parametres"]'); }
      await t.pg.waitForTimeout(500);
      const rangee = await R(() => !!document.getElementById('vrm-badge').shadowRoot.querySelector('[data-par-sous-b="mesmessages"]'));
      if (process.env.BANC_AVANT && CAP) { fs.mkdirSync(CAP, { recursive: true }); await t.pg.screenshot({ path: path.join(CAP, `mes-messages-avant-${o.T}.png`) }); dit(true, 'avant : Paramètres capturé (rangée « Mes messages » : ' + (rangee ? 'oui' : 'non') + ')'); await t.ctx.close(); continue; }
      dit(fait && rangee, 'M1 Paramètres a la rangée « Mes messages »');
      await clic('[data-par-sous-b="mesmessages"]', 1200);
      const lireP = () => R(() => { const r = document.getElementById('vrm-badge').shadowRoot, m = r.querySelector('.mm30'); if (!m) return null; const cb = m.getBoundingClientRect();
        return { etat: m.getAttribute('data-mm30'), parts: [...m.querySelectorAll('[data-mm30-s]')].map((x) => x.getAttribute('data-mm30-s')), br: m.querySelectorAll('[data-mm30-br]').length, mode: (m.querySelector('[data-mm30-mode]') || {}).getAttribute ? m.querySelector('[data-mm30-mode]').getAttribute('data-mm30-mode') : '',
          bilan: (m.querySelector('[data-mm30-bilan]') || { textContent: '' }).textContent, defauts: [...m.querySelectorAll('[data-mm30-defauts] .mm30-b')].map((x) => x.textContent),
          deb: [...m.querySelectorAll('*')].filter((e) => { const x = e.getBoundingClientRect(); return x.width && (x.right > cb.right + 1 || x.left < cb.left - 1); }).map((e) => e.className || e.tagName).slice(0, 4) }; });
      const P = await lireP();
      dit(!!P && P.etat === 'pret' && ['ton', 'favoris', 'ia', 'essayer'].every((k) => P.parts.includes(k)), 'M1 la page a ses 4 parties : ton, favoris, IA, essayer', P);
      dit(!!P && P.defauts.length === 3 && P.defauts.every((x) => !/Joe Freshgoods|Taille 40|«/.test(x)) && P.defauts.some((x) => x.includes('no3lina')), 'M1 « Ce que VRM envoie » : 3 messages naturels sur SON favori, jamais le titre entier', P && P.defauts);
      // M6 (30 déc., revue) : jamais « [prix de l'offre] » hors des puces ; l'offre RÉELLE (60,80 €) dans les exemples et le fil ;
      //   le fil à droite et collant à l'ordinateur, sous « Ton » au téléphone ; « Voir d'autres exemples » en montre 3 autres.
      const F = await R(() => { const r = document.getElementById('vrm-badge').shadowRoot, m = r.querySelector('.mm30'), fil = m.querySelector('[data-mm30-fil]'), ton = m.querySelector('[data-mm30-s="ton"]'), fav = m.querySelector('[data-mm30-s="favoris"]');
        const sans = (el) => { const c = el.cloneNode(true); c.querySelectorAll('.mm30-chips').forEach((x) => x.remove()); return c.textContent; };
        const fb = fil && fil.getBoundingClientRect(), tb = ton.getBoundingClientRect();
        return { texte: sans(m), offre: fil && fil.querySelector('[data-mm30-fil-offre]') ? fil.querySelector('[data-mm30-fil-offre] b').textContent : '', filT: fil ? (fil.querySelector('[data-mm30-fil-texte]') || { textContent: '' }).textContent : '',
          larg: Math.round(m.getBoundingClientRect().width), adroite: !!fb && fb.left >= tb.right - 1, dessous: !!fb && fb.top >= tb.bottom - 1, colle: !!fil && getComputedStyle(fil).position === 'sticky', ex: [...fav.querySelectorAll('[data-mm30-defauts] li')].map((x) => x.getAttribute('data-mm30-ex-cle')), plus: !!fav.querySelector('[data-mm30-plus]') }; });
      if (process.env.BANC_DIAG) console.log(await R(() => { let e = document.getElementById('vrm-badge').shadowRoot.querySelector('.mm30'), out = []; while (e && e.getBoundingClientRect && out.length < 9) { const cs = getComputedStyle(e); out.push((e.className || e.tagName) + ' [' + [...e.attributes].map((a) => a.name).join(',') + '] w=' + Math.round(e.getBoundingClientRect().width) + ' mw=' + cs.maxWidth + ' ' + cs.display); e = e.parentElement; } const p = document.getElementById('vrm-badge').shadowRoot.querySelector('.mm30').parentElement; let rules = []; for (const sh of [...document.getElementById('vrm-badge').shadowRoot.styleSheets, ...(document.getElementById('vrm-badge').shadowRoot.adoptedStyleSheets||[])]) { try { for (const r of sh.cssRules) if (r.selectorText && /mm30\)/.test(r.selectorText)) rules.push(r.cssText.slice(0,160)); } catch (_) {} } return out.join('\n') + '\nmatches=' + p.matches(':has(> .mm30)') + ' ' + p.matches('.vx6:not([data-tel10]) [data-par-sous]') + '\n' + rules.join('\n'); }));
      if (process.env.BANC_DIAG) console.log(JSON.stringify({ larg: F.larg, adroite: F.adroite, colle: F.colle, dessous: F.dessous }));
      dit(!/\[prix de l|\[−%\]|\{prix/.test(F.texte), 'M6 aucun « [prix de l’offre] » ni variable brute hors des puces', F.texte.match(/.{0,40}(\[prix de l|\[−%\]|\{prix).{0,20}/));
      dit(F.offre === '60,80 €' && P.defauts.some((x) => x.includes('60,80 €')), 'M6 l’offre réelle (64 € − 5 % = 60,80 €) dans le fil et les exemples', { offre: F.offre, d: P.defauts });
      dit(o.largeur >= 1000 ? F.adroite && F.colle : F.dessous && !F.adroite, o.largeur >= 1000 ? 'M6 à l’ordinateur : le fil à droite, collant' : 'M6 au téléphone : le fil sous « Ton »', F);
      const cap = async (nom) => { if (!CAP) return; fs.mkdirSync(CAP, { recursive: true }); await t.pg.screenshot({ path: path.join(CAP, `mes-messages-${o.T}-${nom}.png`), fullPage: false }); };
      // la capture : le haut de la page (ton + favoris), puis l'IA
      await R(() => { const s = document.getElementById('vrm-badge').shadowRoot.querySelector('[data-mm30-s="ton"]'); if (s) s.scrollIntoView({ block: 'start' }); });
      await t.pg.waitForTimeout(700); await cap('haut');
      await clic('[data-mm30-plus]', 500);
      const ex2 = await R(() => [...document.getElementById('vrm-badge').shadowRoot.querySelectorAll('[data-mm30-defauts] li')].map((x) => x.getAttribute('data-mm30-ex-cle')));
      dit(F.plus && ex2.length === 3 && ex2.every((k) => !F.ex.includes(k)), 'M6 « Voir d’autres exemples » : 3 autres', { avant: F.ex, apres: ex2 });
      await clic('[data-mm30-ton="poli"]', 700);
      const e1 = await R(() => window.__envois.slice());
      dit(e1.some((x) => x.action === 'mesMessages' && x.quoi === 'ecrire' && x.valeur && x.valeur.ton === 'poli'), 'M2 « Poli » ⇒ une écriture { ton: poli }', e1);
      await R(() => { const t2 = document.getElementById('vrm-badge').shadowRoot.querySelector('[data-mm30-nouveau]'); t2.focus(); t2.value = 'Coucou '; t2.dispatchEvent(new Event('input', { bubbles: true })); });
      await clic('[data-mm30-var="prénom"]', 900);
      const ap = await R(() => (document.getElementById('vrm-badge').shadowRoot.querySelector('.mm30-ap .mm30-b') || { textContent: '' }).textContent);
      dit(/Coucou no3lina/.test(ap), 'M2 une variable posée ⇒ l’aperçu la montre avec SON favori', ap);
      // L'IA, ESSAI
      await R(() => { const s = document.getElementById('vrm-badge').shadowRoot.querySelector('[data-mm30-s="ia"]'); if (s) s.scrollIntoView({ block: 'start' }); });
      await t.pg.waitForTimeout(800);
      const P2 = await lireP();
      dit(P2.mode === 'essai' && P2.br === 2 && /Validés 3 · modifiés 1 · écartés 1/.test(P2.bilan), 'M3 ESSAI : 2 brouillons (question + réponse) et le bilan', P2);
      await cap('essai');
      await clic('[data-mm30-br-g="envoyer"]', 900);
      const e2 = await R(() => window.__envois.slice());
      dit(e2.some((x) => x.quoi === 'brouillon' && x.geste === 'envoyer' && x.id === 'r:62001:a'), 'M3 « Envoyer » ⇒ ce brouillon, et rien d’autre', e2.filter((x) => x.quoi === 'brouillon'));
      await clic('[data-mm30-valider-q]', 600);
      const conf = await R(() => !!document.getElementById('vrm-badge').shadowRoot.querySelector('.mm30-conf [data-mm30-valider]'));
      const e3a = await R(() => window.__envois.filter((x) => x.quoi === 'mode').length);
      dit(conf && e3a === 0, 'M4 « C’est bon, réponds tout seul » demande d’abord (rien n’est écrit)');
      await clic('.mm30-conf [data-mm30-valider]', 1000);
      const e3 = await R(() => window.__envois.filter((x) => x.quoi === 'mode'));
      await R(() => { const s = document.getElementById('vrm-badge').shadowRoot.querySelector('[data-mm30-s="ia"]'); if (s) s.scrollIntoView({ block: 'start' }); });
      await t.pg.waitForTimeout(2200);
      const P3 = await lireP();
      dit(e3.length === 1 && e3[0].mode === 'auto' && e3[0].confirme === true && P3.mode === 'auto' && P3.br === 0, 'M4 puis { mode: auto, confirme } ; AUTOMATIQUE affiché, plus de brouillons', { e3, P3 });
      await cap('auto');
      await R(() => { const t2 = document.getElementById('vrm-badge').shadowRoot.querySelector('[data-mm30-test]'); t2.value = 'Bonjour, toujours dispo ?'; t2.dispatchEvent(new Event('input', { bubbles: true })); });
      await clic('[data-mm30-essayer]', 900);
      const res = await R(() => { const r = document.getElementById('vrm-badge').shadowRoot.querySelector('[data-mm30-res]'); return r ? { k: r.getAttribute('data-mm30-res'), t: r.textContent } : null; });
      dit(!!res && res.k === 'repond' && /Envoi sous 48 h/.test(res.t), 'M5 « Essayer » : la réponse proposée, rien n’est envoyé', res);
      await R(() => { const s = document.getElementById('vrm-badge').shadowRoot.querySelector('[data-mm30-s="essayer"]'); if (s) s.scrollIntoView({ block: 'start' }); });
      await t.pg.waitForTimeout(500); await cap('essayer');
      const P4 = await lireP();
      dit(!P4.deb.length && !t.erreurs.length, 'M5 rien ne déborde, aucune erreur de page', { deb: P4.deb, e: t.erreurs });
    } catch (e) { dit(false, 'banc planté : ' + String(e && e.stack || e).slice(0, 400)); }
    await t.ctx.close();
  }
  await nav.close();
  console.log(`\n${ko ? '❌' : '✅'} mes-messages : ${ok} verts, ${ko} rouges`);
  process.exit(ko ? 1 : 0);
})();

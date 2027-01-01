// Banc : RANGER (Stock → « Ranger N »). Julien : un assistant qui l'aide à RANGER (quel article dans quelle case).
// ⚠️ 1er janv. 2027 : réécrit sur le Stock d'aujourd'hui (src/stockV2, 19 nov. « VRM natif », 9 déc. étagère au téléphone). L'espace
// « Cases » du plan 3D (`vrm_room`, `[data-rangement]`) n'est plus monté : la place vit dans `vrm_slots`. MÊMES exigences qu'avant :
//   · « À ranger » = les articles présents (en ligne, lus) sans case — ni celui déjà rangé, ni le vendu ;
//   · la PREMIÈRE case libre est proposée, écrite UNE fois, montrée sur le meuble ;
//   · aucune écriture avant le toucher ; le toucher écrit CET article dans CETTE case, en base, sans toucher aucun N° ;
//   · une autre case libre au choix ; le vendu encore rangé est « à sortir », et sa case n'est libérée que par SON toucher ;
//   · « Où est le N° X ? » montre la bonne case, sans rien écrire ; un N° absent est dit ;
//   · annonces pas lues ⇒ aucune proposition, et c'est dit ; ni débordement, ni erreur, à 390 tactile et 1512.
// Lancer : BANC_PORT=8640 node scripts/bancs/rangement.cjs (CAPTURES=dossier)
const path = require('path');
const A = require('./_stock-du-jour.cjs');
const PORT = Number(process.env.BANC_PORT) || 4747;
let ko = 0;
const dit = (c, m, d) => { if (!c) ko++; console.log((c ? 'OK  ' : 'KO  ') + m + (d != null && d !== '' ? ' — ' + d : '')); };
const essaie = async (quoi, fn) => { try { await fn(); } catch (e) { dit(false, quoi + ' — le contrôle a pu s’exécuter', String(e && e.message || e).split('\n')[0].slice(0, 200)); } };
const J = JSON.stringify;
const MEUBLES = [{ id: 'mA', name: 'Grille A', cols: 2, rows: 3 }, { id: 'mB', name: 'Étagère B', cols: 2, rows: 2 }];
const SLOTS = { 1: { m: 'mA', i: 0 }, 9: { m: 'mA', i: 1 } };
const base = (o) => A.nouvelleBase({ titres: { 1: 'Nike Air Max blanc 42', 2: 'Adidas Samba noir 40', 3: 'Salomon XT gris 44' }, vendus: { 9: 'New Balance vendue 41' }, meubles: MEUBLES, slots: SLOTS, ...o });
const meme = (s, attendu) => J(Object.entries(s).map(([k, v]) => [k, v.m, v.i]).sort()) === J(Object.entries(attendu).map(([k, v]) => [k, v.m, v.i]).sort());

(async () => {
  const srv = await A.demarrer(PORT), nav = await A.lancer();
  try {
    for (const L of [390, 1512]) {
      console.log(`\n── ${L} px ──`);
      const tel = L === 390, b = base(), nums0 = A.numerosNuage(b);
      const { ctx, pg, errs } = await A.ouvrir(nav, PORT, tel, b);
      const shot = (n) => pg.screenshot({ path: path.join(A.CAPT, `rangement-${L}-${n}.png`) }).catch(() => {});
      const pret = await A.vient(pg, '[data-ar-ligne]', 40000); dit(pret, `${L} : « À ranger » s'affiche dans Stock`);
      if (!pret) { await shot('absent'); await ctx.close(); continue; }
      await pg.waitForTimeout(1500);
      const liste = () => pg.$$eval('[data-ar-ligne]', (els) => els.filter((e) => e.getClientRects().length).map((e) => e.getAttribute('data-ar-ligne')));
      const proposee = async () => (tel ? 'mA:' + (Number(String(await A.attr(pg, '[data-v4st-ranger] [data-v4st-etat="vise"]', 'data-v4st-i')))) : A.attr(pg, '[data-sr-propose]', 'data-sr-propose'));

      // ── 1. La liste
      await essaie(`${L} : liste`, async () => {
        const l = await liste(); dit(J(l) === '["2","3"]', `${L} : « À ranger » = les 2 articles présents sans case (ni le N°1 rangé, ni le N°9 vendu)`, J(l));
        dit(await A.attr(pg, '[data-ar-n]', 'data-ar-n') === '2', `${L} : et le nombre dit est celui de la liste`);
        dit(await A.deborde(pg) <= 1, `${L} : aucun débordement horizontal`); await shot('liste');
      });
      // ── 2. La recherche
      await essaie(`${L} : recherche`, async () => {
        const champ = async (t) => { if (tel && !(await A.vis(pg, '[data-v4st-cherche]').count())) await A.toucher(pg, '[data-v4st-loupe]'); await A.vis(pg, tel ? 'input[data-v4st-cherche], [data-v4st-cherche] input' : '[data-sr-cherche]').first().fill(t); await pg.waitForTimeout(1000); };
        await champ('9');
        if (tel) {
          const r = await pg.$$eval('[data-v4st-res-paire]', (e) => e.map((x) => x.getAttribute('data-v4st-res-paire') + ':' + x.getAttribute('data-v4st-res-case')));
          dit(J(r) === '["9:A2"]', `${L} : « Où est le N°9 ? » dit SA case, et elle seule`, J(r));
          await A.toucher(pg, '[data-v4st-res-paire="9"]'); await pg.waitForTimeout(1000);
          const ch = await pg.$$eval('[data-v4st-etat="choisie"]', (e) => e.filter((x) => x.getClientRects().length).map((x) => x.getAttribute('data-v4st-case'))); dit(J(ch) === '["A2"]', `${L} : … et le toucher l'allume sur le meuble, seule`, J(ch));
          await A.toucher(pg, '[data-v4st-retour]'); await pg.waitForTimeout(700); await A.vis(pg, '[data-v4st-cherche]').count().then(() => {});
        } else {
          const ou = await A.attr(pg, '[data-sr-reponse="9"]', 'data-sr-reponse-ou'); dit(ou === 'Grille A|1|2', `${L} : « Où est le N°9 ? » dit SA case`, String(ou));
          const ici = await pg.$$eval('[data-sr-reponse] .is-ici[data-sm-case], [data-sr-reponse] .is-vise[data-sm-case]', (e) => e.map((x) => x.getAttribute('data-sm-case'))); dit(J(ici) === '["mA:1"]', `${L} : … et la montre sur le meuble, seule`, J(ici));
        }
        await champ('77'); dit(await A.vient(pg, tel ? '[data-v4st-rien]' : '[data-stock-rien]', 4000), `${L} : un N° absent n'est montré nulle part, et c'est dit`);
        await champ(''); if (tel && await A.vis(pg, '[data-v4st-retour]').count()) await A.toucher(pg, '[data-v4st-retour]');
        await pg.waitForTimeout(800); dit(meme(A.slotsNuage(b), SLOTS) && meme(await A.slotsIci(pg), SLOTS), `${L} : chercher n'écrit rien`);
      });
      // ── 3. Ranger : la première case libre, son toucher
      await essaie(`${L} : ranger`, async () => {
        await A.toucher(pg, tel ? '[data-v4st-a-ranger]' : '[data-sr-lancer]'); await A.vient(pg, tel ? '[data-v4st-ranger="2"]' : '[data-sr-courant="2"]', 8000); await pg.waitForTimeout(900);
        const p = await proposee(); dit(p === 'mA:2', `${L} : la première case libre proposée est Grille A, 2e rangée, 1re case`, p);
        const mots = tel ? await A.vis(pg, '[data-v4st-poser]').innerText() : await A.vis(pg, '[data-sr-propose]').innerText();
        dit(tel ? /\bA3\b/.test(mots) : /Grille A/.test(mots) && /2e rangée/.test(mots) && /1re case/.test(mots), `${L} : elle est dite en clair`, mots.replace(/\s+/g, ' '));
        dit(await A.vis(pg, tel ? '[data-v4st-poser]' : '[data-sr-propose]').count() === 1, `${L} : la destination est écrite UNE fois`);
        dit(await A.vis(pg, tel ? '[data-v4st-etat="vise"]' : '[data-sm-vise]').count() === 1, `${L} : et la case est montrée sur le meuble`);
        dit(meme(A.slotsNuage(b), SLOTS) && meme(await A.slotsIci(pg), SLOTS), `${L} : aucune écriture avant le toucher`); await shot('ranger');
        await A.toucher(pg, tel ? '[data-v4st-poser]' : '[data-sr-ranger-ici]');
        const veut = { ...SLOTS, 2: { m: 'mA', i: 2 } };
        dit(await A.attendre(() => meme(A.slotsNuage(b), veut)), `${L} : le toucher écrit le N°2 dans la case proposée, EN BASE, et rien d'autre ne bouge`, J(A.slotsNuage(b)));
        dit(A.numerosNuage(b) === nums0, `${L} : aucun numéro touché`);
        await A.vient(pg, tel ? '[data-v4st-ranger="3"]' : '[data-sr-courant="3"]', 5000); await pg.waitForTimeout(500);
        const p2 = await proposee(); dit(p2 === 'mA:3', `${L} : l'article suivant arrive, la proposition avance d'une case`, p2);
        // ── 4. Une autre case, au choix
        if (tel) { await A.toucher(pg, '[data-v4st-ranger] [data-v4st-case="A6"]'); await pg.waitForTimeout(500); dit(meme(A.slotsNuage(b), veut), `${L} : choisir une autre case ne range rien encore`); await A.toucher(pg, '[data-v4st-poser="A6"]'); }
        else { await A.toucher(pg, '[data-sr-onglet="mB"]'); await pg.waitForTimeout(500); dit(meme(A.slotsNuage(b), veut), `${L} : regarder un autre meuble ne range rien encore`); await A.toucher(pg, '[data-sr-grille="mB"] [data-sr-case="mB:1"]'); }
        const veut2 = { ...veut, 3: tel ? { m: 'mA', i: 5 } : { m: 'mB', i: 1 } };
        dit(await A.attendre(() => meme(A.slotsNuage(b), veut2)), `${L} : le N°3 est rangé dans la case touchée`, J(A.slotsNuage(b)));
        await pg.waitForTimeout(2200); const l = await liste(); dit(l.length === 0, `${L} : plus rien à ranger`, J(l));
      });
      // ── 5. Le vendu : sa case n'est libérée que par SON toucher
      await essaie(`${L} : à sortir`, async () => {
        if (tel) { await A.parPlus(pg, '[data-v4st-vers-liste]'); await pg.waitForTimeout(600); }
        dit(await A.attr(pg, '[data-stp-a-sortir]', 'data-stp-a-sortir') === '1', `${L} : le N°9 vendu, encore rangé, est « à sortir »`);
        await A.toucher(pg, '[data-stp-a-sortir]'); await pg.waitForTimeout(900);
        const ou = await A.attr(pg, '[data-stp-chercher-ou]', 'data-stp-chercher-ou'); dit(/Grille A · 1re rangée, 2e case/.test(String(ou)), `${L} : sa place est dite`, String(ou));
        dit(!!A.slotsNuage(b)['9'], `${L} : regarder ne libère rien`);
        await A.toucher(pg, '[data-stp-sorti="9"]');
        const ok = await A.attendre(() => !A.slotsNuage(b)['9'], 14000), s = A.slotsNuage(b);
        dit(ok && s['1'] && s['2'] && s['3'] && Object.keys(s).length === 3, `${L} : « C'est sorti » libère la case du N°9, et elle seule`, J(s));
        dit(A.numerosNuage(b) === nums0, `${L} : aucun numéro touché par la sortie`); await shot('sorti');
      });
      dit(await A.deborde(pg) <= 1, `${L} : toujours aucun débordement après les gestes`); dit(!errs.length, `${L} : aucune erreur d'app`, errs.join(' | '));
      await ctx.close();
      // ── 6. Pas lu ⇒ aucune proposition, et c'est dit
      await essaie(`${L} : pas lu`, async () => {
        const bp = base({ pasLu: true }); const r = await A.ouvrir(nav, PORT, tel, bp);
        const dite = await A.vient(r.pg, tel ? '[data-ar-passu]' : '[data-stock-actuelles]', 25000); await r.pg.waitForTimeout(2500);
        const mot = dite ? await A.vis(r.pg, tel ? '[data-ar-passu]' : '[data-stock-actuelles]').first().innerText() : '';
        dit(/pas lues/i.test(mot), `${L} : annonces pas lues ⇒ la raison est dite`, mot);
        dit(await A.vis(r.pg, '[data-ar-ligne], [data-sr-lancer], [data-v4st-ranger], [data-sr-seance]').count() === 0, `${L} : … et rien n'est proposé à ranger`);
        dit(meme(A.slotsNuage(bp), SLOTS) && !r.errs.length, `${L} : … rien d'écrit, aucune erreur`, r.errs.join(' | ')); await r.pg.screenshot({ path: path.join(A.CAPT, `rangement-${L}-paslu.png`) }).catch(() => {});
        await r.ctx.close();
      });
    }
  } catch (e) { dit(false, 'le banc a tourné jusqu’au bout', String(e && e.message).slice(0, 160)); }
  finally { await nav.close(); srv.close(); }
  console.log(ko ? `\n❌ ranger : ${ko} rouge(s)` : '\n✅ ranger : tout est vert');
  process.exit(ko ? 1 : 0);
})();

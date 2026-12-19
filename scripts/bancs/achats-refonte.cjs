// ═════════════════════════════════════════════════════════════════════════════
//  BANC « ACHATS, LA REFONTE » (19 déc. 2026). Julien (captures de son iPhone, sombre) : « trop vibe codé… pas compréhensible,
//  trop brouillon… catastrophique », et « ça me propose des points relais que j'ai même pas choisis ».
//  Vendeur INVENTÉ (_base-volume.cjs, `qr: true` : 7 comptes, ~560 achats, colis Chronopost au point avec code et QR) + les cas de
//  SA base, à la même forme, données inventées : un compte pas relu depuis 27 jours avec un achat « au point relais » d'il y a deux
//  mois (colis international, aucun code), un colis Chronopost gardé à l'AGENCE (évènement MD) au lieu du point prévu.
//  Vues : 390 tactile sombre/clair, 1512 sombre. Il exige :
//    H1 UN seul système de filtres : une rangée de statuts (`data-stc`) et UN bouton « Filtres » ; aucune autre rangée de sites,
//       de comptes, d'onglets soulignés, de tuiles de statut, ni « Photos · Liste » ni « Choisir une action » à l'écran ;
//    H2 en tête, ce qui l'attend : « À retirer » (nombre, point, date, « Codes ») ; un problème = UNE ligne calme (« À vérifier · N »),
//       jamais une carte ; aucune carte « N achats arrivés sans vente », aucune « Colis à vérifier » répétée, aucun panneau « Points
//       relais » vide, aucune note « Statuts de … lus il y a » au-dessus de la liste ;
//    H3 rien n'est coupé sous la barre du titre (aucun texte dont le haut passe sous elle au repos) ; aucun bouton seul sans libellé ;
//    H4 chaque cible ≥ 44 px au doigt ; au plus UN bouton plein ; aucune couleur orange, violette ou rouge ;
//    H5 la feuille « Filtres » porte sites, comptes, tri, recherche, affichage, et la fraîcheur en UNE ligne ;
//    H6 l'achat « au point » d'un compte pas relu n'est JAMAIS « À retirer » (ni dans la tête, ni sur sa rangée) : « À vérifier » ;
//    H7 aucune erreur JS, aucune clé de traduction brute ;
//    H8 (19 déc. soir, ses captures) au téléphone, aucune ligne d'état de colis coupée (« Au point depuis plus … »), aucun « Transporteur »
//       générique, la puce de statut choisie entière à l'écran (« 5 » seul : coupée à gauche).
//  SHOTS=<dossier> : garde les captures (regarde-les).  BANC_DIST=<dist d'avant> : doit être ROUGE.  CAPTURE_SEULE=1 : captures.
// ═════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs');
const B = require('./_bt-commun.cjs');
const SHOTS = process.env.SHOTS || '';
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
const VUES = (process.env.VUES || 'tel-sombre,tel,ordi-sombre').split(',');
const J0 = 864e5;
const iso = (j) => new Date(Date.now() - j * J0).toISOString();

function base() {
  const b = B.fabriquer({ qr: true });
  // (19 déc. soir) Des noms d'articles et de points RÉALISTES, tous INVENTÉS (villes et codes postaux fictifs) ; un casier et l'accueil
  // du même magasin à la MÊME adresse (deux lieux de retrait, deux cartes qui se suivent), les autres chacun la sienne.
  const ARTICLES = ['Asics Gel-Kayano 14 · 42', 'Veste en jean brut', 'New Balance 530 · 41', 'Pull col roulé en laine', 'Salomon XT-6 · 43', 'Sac cabas en cuir', 'Chemise en lin blanche', 'Nike Air Force 1 · 44'];
  const POINTS = ['Tabac de la Gare\n4 place de la Gare\n99010 Villebanc', 'Casier 24/7 Marchebanc\n2 rue du Commerce\n99020 Pontbanc', 'Marchebanc Accueil\n2 rue du Commerce\n99020 Pontbanc',
    'Librairie du Port\n8 quai Ouest\n99030 Portbanc', 'Fleuriste des Halles\n15 rue des Halles\n99040 Bourgbanc', 'Pressing Central\n31 avenue Foch\n99010 Villebanc',
    'Épicerie du Marché\n6 place du Marché\n99050 Saint-Banc', 'Café des Sports\n22 rue de Brest\n99060 Rivebanc'];
  let iq = 0;
  for (const r of b.rows) if (/^email_track_chronopost_/.test(r.id) && /^Paire \d+$/.test(String(r.data.artTitle || ''))) { r.data.artTitle = ARTICLES[iq % ARTICLES.length]; r.data.lieu = POINTS[iq % POINTS.length]; iq++; }
  const lignes = b.rows.filter((r) => /_orders_purchased$/.test(r.id));
  // Un compte PAS RELU depuis 27 jours (la lecture de « Mes commandes » la plus vieille), un achat « au point » d'il y a 60 jours,
  // colis international (n° postal d'un autre pays, aucun code) — la forme mesurée chez lui le 19 déc.
  const vieux = lignes[lignes.length - 1];
  vieux.data.capturedAt = iso(27);
  const o = vieux.data.payload.my_orders[0];
  Object.assign(o, { title: 'Exemple au point vieux banc', status: "La livraison n'a pas encore eu lieu - colis déposé en bureau de Poste ou point relais", transaction_user_status: 'needs_action', date: iso(60) });
  b.vieuxTx = String(o.transaction_id);
  const uidV = vieux.id.split('_')[1];
  b.rows.push({ id: `harvest_${uidV}_suivi_${o.transaction_id}`, data: { v: 1, tx: String(o.transaction_id), suivi: 'CP000000001IE', source: 'journey', capturedAt: iso(27) } });
  // Un colis Chronopost gardé à l'agence : l'e-mail du transporteur (SON n°) nomme l'agence, le suivi dit MD (mise à disposition).
  b.rows.push({ id: 'email_track_chronopost_XW000000777TS', data: { type: 'suivi', carrier: 'chronopost', suivi: 'XW000000777TS', status: 'available', statusLabel: 'Arrivé au point de retrait',
    subject: 'Votre colis est disponible XW000000777TS', receivedAt: iso(0.1), emailAt: iso(0.1), arriveLe: iso(0.1), consigne: false, account: '',
    lieu: "Parc d'activité des Essais, 1 rue de l'Exemple, 35999 Villebanc", artTitle: 'Veste banc agence', qrB64: null, code: null } });
  return b;
}

const LIRE = () => {
  const vis = (e) => { if (!e || !e.getClientRects().length) return false; const s = getComputedStyle(e); return s.visibility !== 'hidden' && s.display !== 'none' && Number(s.opacity) > 0.05; };
  const main = document.querySelector('#vrm-contenu') || document.body;
  const txt = (main.innerText || '').replace(/\s+/g, ' ');
  const tete = document.querySelector('[data-achats-tete]');
  const sel = (q) => [...main.querySelectorAll(q)].filter(vis);
  return {
    txt: txt.slice(0, 4000),
    stc: sel('[data-stc]').length, filtresBtn: [...document.querySelectorAll('[data-achats-filtres-ouvrir]')].filter(vis).length,
    rangeeSites: sel('[data-fa-sites], [data-achats-sites-rangee], .vrm-fa-sites').length,
    ongletsSoulignes: sel('[data-ak-onglet], .n-tt-onglets').length, tuilesStatut: sel('.av3-tuiles').length,
    vue: sel('[data-av-vue-choix], .vrm-achats-vue').length, choisirAction: sel('select[aria-label]').filter((s) => /action/i.test(s.getAttribute('aria-label'))).length,
    nagRelier: /achats arrivés sans vente/i.test(txt), colisVerifier: (txt.match(/Colis à vérifier/g) || []).length,
    statutsVieux: sel('[data-achats-statuts-vieux]').length, prVide: sel('[data-pr]').length,
    tete: tete ? { txt: tete.innerText.replace(/\s+/g, ' ').slice(0, 300), n: tete.getAttribute('data-achats-tete-n') } : null,
    puceRetirer: (() => { const b = sel('[data-av3-tuile="retirer"][data-av-n]')[0]; return b ? b.getAttribute('data-av-n') : null; })(),
    aVerifierN: (() => { const g = sel('[data-av-a-verifier-n]')[0]; return g ? g.getAttribute('data-av-a-verifier-n') : null; })(),
    pleins: sel('.sb-btn-plein, [data-v2-principal], .n-bouton-plein').length,
    sousCoupes: [...main.querySelectorAll('[data-av-rangee] .n-v3-ligne-sous')].filter(vis).filter((e) => [e, ...e.querySelectorAll('*')].some((t) => !t.classList.contains('vrm-sr') && t.clientWidth > 0 && t.scrollWidth > t.clientWidth + 1)).map((e) => e.innerText.slice(0, 40)),
    transpGenerique: [...main.querySelectorAll('[data-av-rangee] .n-v3-ligne-sous')].filter((e) => /^Transporteur\b/.test(e.innerText.trim())).length,
    puceChoisie: (() => { const b = main.querySelector('[data-stc] [aria-checked="true"]'); const d = b && b.closest('.stc-defile'); if (!b || !d) return null; const rb = b.getBoundingClientRect(), rd = d.getBoundingClientRect(); return { g: Math.round(rb.left - rd.left), d: Math.round(rd.right - rb.right) }; })(),
    cleBrute: (txt.match(/\b(?:ach|av3?|ac|as|pr|achats|atr)\.[a-zA-Z][a-zA-Z.]+/) || [''])[0],
  };
};

(async () => {
  const { srv, ICI } = await B.serveur(); const nav = await B.navigateur();
  const J = B.journal('achats-refonte');
  for (const vue of VUES) {
    const bb = base();
    const { pg, ctx, J: Jp } = await B.ouvrir(nav, vue, bb);
    try {
      // L'état de Julien (19 déc.) : « tableau » choisi AVANT la refonte, au téléphone et à l'ordinateur (posé une fois, comme un vrai choix ancien).
      if (!process.env.SANS_TABLEAU) await pg.addInitScript(() => { try { if (!localStorage.getItem('vrm_banc_tableau_pose')) { localStorage.setItem('vrm_banc_tableau_pose', '1'); localStorage.setItem('vrm_achats_vue_tel', 'tableau'); } } catch (_) {} });
      await B.demarrer(pg, ICI, 'achats');
      await pg.waitForTimeout(6000);
      if (SHOTS) { await pg.screenshot({ path: path.join(SHOTS, `${vue}.png`) }); await pg.screenshot({ path: path.join(SHOTS, `${vue}-plein.png`), fullPage: true }); }
      // Les colis « à vérifier » ouverts (leur ligne d'état est la plus longue) avant de mesurer H8.
      if (/^tel/.test(vue)) { await pg.evaluate(() => { const b = document.querySelector('[data-av-verif][aria-expanded="false"]'); if (b) b.click(); }); await pg.waitForTimeout(500); }
      const e = await pg.evaluate(LIRE);
      if (process.env.CAPTURE_SEULE) { console.log(vue, JSON.stringify(e).slice(0, 1500)); continue; }
      if (/^tel/.test(vue)) J.dit(vue, 'H1 une rangée de statuts et UN bouton « Filtres »', e.stc >= 1 && e.filtresBtn === 1, JSON.stringify({ stc: e.stc, f: e.filtresBtn }));
      if (/^tel/.test(vue)) J.dit(vue, 'H1 ni rangée de sites, ni onglets soulignés, ni tuiles de statut, ni « Photos · Liste », ni « Choisir une action »', !e.rangeeSites && !e.ongletsSoulignes && !e.tuilesStatut && !e.vue && !e.choisirAction, JSON.stringify({ s: e.rangeeSites, o: e.ongletsSoulignes, t: e.tuilesStatut, v: e.vue, a: e.choisirAction }));
      J.dit(vue, 'H2 la tête « À retirer » est là', !!e.tete, JSON.stringify(e.tete));
      J.dit(vue, 'H2 aucune carte de reproche, aucun panneau vide, aucune note de fraîcheur sur la liste', !e.nagRelier && e.colisVerifier <= 1 && !e.statutsVieux && !e.prVide, JSON.stringify({ n: e.nagRelier, c: e.colisVerifier, s: e.statutsVieux, p: e.prVide }));
      // (19 déc. nuit) la puce « À retirer » et le héros disent le MÊME nombre ; les « à vérifier » ont leur groupe, leur nombre.
      J.dit(vue, 'H9 la puce « À retirer » = le héros « Colis à retirer » ; les « à vérifier » dans leur groupe', !!e.tete && e.puceRetirer === e.tete.n && Number(e.aVerifierN) > 0, JSON.stringify({ puce: e.puceRetirer, heros: e.tete && e.tete.n, aVerifier: e.aVerifierN }));
      J.dit(vue, 'H4 au plus un bouton plein', e.pleins <= 1, String(e.pleins));
      J.dit(vue, 'H6 l’achat au point d’un compte pas relu n’est jamais « À retirer »', await pg.evaluate((tx) => { const r = document.querySelector(`[data-av-tuile="${tx}"], [data-av-rangee-tx="${tx}"]`); return !r || !/À retirer/.test(r.innerText); }, bb.vieuxTx));
      if (/^tel/.test(vue)) J.dit(vue, 'H8 aucune ligne d’état coupée, aucun « Transporteur » générique', !e.sousCoupes.length && !e.transpGenerique, JSON.stringify({ c: e.sousCoupes.slice(0, 3), t: e.transpGenerique }));
      if (/^tel/.test(vue)) {
        // La rangée défilée à droite (comme son pouce l'avait laissée), puis un autre statut choisi et revenu : la puce choisie revient entière.
        const p0 = await pg.evaluate(() => { const d = document.querySelector('[data-stc] .stc-defile'); if (d) d.scrollLeft = 120; return true; });
        await pg.evaluate(() => { const b = [...document.querySelectorAll('[data-stc] [role="radio"]')][1]; if (b) b.click(); });
        await pg.waitForTimeout(400);
        await pg.evaluate(() => { const b = [...document.querySelectorAll('[data-stc] [role="radio"]')][0]; if (b) b.click(); });
        await pg.waitForTimeout(600);
        const pc = await pg.evaluate(() => { const b = document.querySelector('[data-stc] [aria-checked="true"]'); const d = b && b.closest('.stc-defile'); if (!b || !d) return null; const rb = b.getBoundingClientRect(), rd = d.getBoundingClientRect(); return { g: Math.round(rb.left - rd.left), d: Math.round(rd.right - rb.right) }; });
        J.dit(vue, 'H8 la puce de statut choisie est entière à l’écran', p0 && pc && pc.g >= 0 && pc.d >= 0, JSON.stringify({ avant: e.puceChoisie, apres: pc }));
      }
      J.dit(vue, 'H7 aucune erreur JS, aucune clé brute', !Jp.erreurs.filter((x) => !/^warning\b/i.test(String(x))).length && !e.cleBrute, JSON.stringify(Jp.erreurs.filter((x) => !/^warning\b/i.test(String(x))).slice(0, 3)) + ' ' + e.cleBrute);
    } catch (err) { J.dit(vue, 'le banc a tourné', false, String(err && err.message || err).slice(0, 300)); }
    finally { await ctx.close().catch(() => {}); }
  }
  await nav.close(); srv.close();
  process.exit(J.fin(SHOTS || null) ? 1 : 0);
})();

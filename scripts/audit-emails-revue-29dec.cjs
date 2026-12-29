// ════════════════════════════════════════════════════════════════════════════
// AUDIT DE LA REVUE DE L'ÉCRAN E-MAILS (29 déc.) — chaque défaut corrigé a son contrôle, ROUGE sur le code d'avant.
// Exécute les modules PURS (import dynamique) et lit les sources (commentaires retirés) quand la règle est dans un écran.
//   node scripts/audit-emails-revue-29dec.cjs      (RACINE=<arbre> pour juger un autre arbre, ex. le code d'avant)
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path');
const { pathToFileURL } = require('url');
const R = process.env.RACINE || path.join(__dirname, '..');
const lire = (f) => fs.readFileSync(path.join(R, f), 'utf8');
const sansCommentaires = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`\\])\/\/[^\n]*/g, '$1');
let ko = 0, ok = 0;
const verifie = (nom, cond, detail = '') => { if (cond) { ok++; } else { ko++; console.log('✗ ' + nom + (detail ? ' — ' + detail : '')); } };
const imp = (f) => import(pathToFileURL(path.join(R, f)).href);

(async () => {
  // ── A. Ventes e-mail (#0 #1 #7 #35) ─────────────────────────────────────────
  const V = await imp('api/_lib/ventes-email-sites.js');
  const now = Date.parse('2026-12-20T12:00:00Z');
  const ligne = (o) => ({ site: 'ebay', vente: 'true', issue: 'sure', venduLe: '2026-12-10T10:00:00Z', montant: { net: { valeur: 80, devise: 'EUR' } }, titre: 'Article', ev: {}, ...o });
  // A1 (#0) une vente sûre de 61 jours reste dans VENDU, plus dans « à envoyer »
  {
    const l = V.ventesEmailSites({ lignes: [ligne({ id: 'vente_email_ebay_c12_11111_11111', commande: '12-11111-11111', venduLe: '2026-10-20T10:00:00Z' })], ebay: [], maintenant: now });
    const vendu = typeof V.venduDe === 'function' ? V.venduDe(l) : V.pourVendu(l.sures);
    verifie('A1 vente e-mail de plus de 60 j toujours dans VENDU', vendu.length === 1 && vendu[0].prix === '80', JSON.stringify(vendu));
    const c = V.colisEmailAEnvoyer(l);
    verifie('A1b … mais plus « à envoyer »', c && c.total === 0 && V.aMontrer(l).length === 0, JSON.stringify(c));
  }
  // A2 (#1 #35) la même vente rangée sous `_c` et `_a` ⇒ une seule vente ; l'annulation de `_a` défait `_c`
  {
    const a = ligne({ id: 'vente_email_ebay_c12_34567_89012', commande: '12-34567-89012', annonce: '234567890123' });
    const b = ligne({ id: 'vente_email_ebay_a234567890123', commande: '', annonce: '234567890123' });
    const l = V.ventesEmailSites({ lignes: [a, b], ebay: [], maintenant: now });
    verifie('A2 une vente, pas deux (identité commande/annonce)', l.sures.length === 1 && V.pourVendu(l.sures).length === 1, String(l.sures.length));
    const bAnnulee = { ...b, vente: 'false', ev: { annulation: '2026-12-11' } };
    const l2 = V.ventesEmailSites({ lignes: [a, bAnnulee], ebay: [], maintenant: now });
    verifie('A2b une annulation qui ne porte que l\'annonce défait la vente', l2.sures.length === 0, String(l2.sures.length));
    const c2 = ligne({ id: 'vente_email_ebay_c12_22222_22222', commande: '12-22222-22222', annonce: '234567890123' });
    const l3 = V.ventesEmailSites({ lignes: [a, c2, b], ebay: [], maintenant: now });
    verifie('A2c annonce seule portée par deux commandes : rien deviné, hors totaux', l3.sures.length === 2 && l3.aConfirmer.length === 1, `${l3.sures.length}/${l3.aConfirmer.length}`);
  }
  // A3 (#7) eBay : la commande B d'une annonce à 2 exemplaires, l'objet capté par la commande A, reste comptée
  {
    const b = ligne({ id: 'vente_email_ebay_c12_22222_22222', commande: '12-22222-22222', annonce: '234567890123' });
    const l = V.ventesEmailSites({ lignes: [b], ebay: [{ orderId: '12-11111-11111', lineItems: [{ legacyItemId: '234567890123' }] }], maintenant: now });
    const vue = l.aConfirmer.find((x) => x.commande === '12-22222-22222');
    verifie('A3 commande eBay lue, objet capté par une autre commande : visible « à confirmer », jamais cachée', !l.sures.length && !!vue && vue.peutEtreDeja === true, JSON.stringify(l).slice(0, 160));
    const l2 = V.ventesEmailSites({ lignes: [b], ebay: [{ orderId: '12-22222-22222', lineItems: [] }], maintenant: now });
    verifie('A3b la capture de la même commande gagne', l2.sures.length === 0);
  }
  // A4 (#1) écriture : la ligne déjà rangée se trouve par les champs
  {
    let C = null; try { C = await imp('api/_lib/vente-email-classeur.js'); } catch (_) {}
    const f = C && C.ligneVenteParIdentite;
    verifie('A4 ligneVenteParIdentite existe', typeof f === 'function');
    if (typeof f === 'function') {
      const L = [{ id: 'vente_email_ebay_c12_34567_89012', commande: '12-34567-89012', annonce: '2345' }];
      verifie('A4b annonce seule ⇒ la ligne _c', f(L, { annonce: '2345' }) === L[0].id);
      verifie('A4c deux commandes de la même annonce ⇒ rien', f([...L, { id: 'vente_email_ebay_c12_2', commande: '12-2', annonce: '2345' }], { annonce: '2345' }) === '');
    }
    const src = sansCommentaires(lire('api/email-inbound.js'));
    verifie('A4d traiterVenteSite cherche par les champs rangés', /ligneVenteParIdentite\(/.test(src) && /data->>annonce\.eq\./.test(src));
  }
  // A5 (#6) VENDU sans les sites fermés
  {
    const app = sansCommentaires(lire('src/App.jsx'));
    const m = /const importeesVendu = \(sites\) => ([^\n]+)/.exec(app);
    verifie('A5 importeesVendu écarte les sites « Bientôt »', !!m && /estBientotIci/.test(m[1]), m ? m[1].slice(0, 120) : 'absente');
  }

  // ── B. Ventes et achats des autres sites dans la boîte (#2 #10) ─────────────
  {
    const RS = await imp('api/_lib/resume-email.js');
    const BE = await imp('api/_lib/boite-email.js');
    const r = RS.resumeClassement(200, { type: 'vente-site', site: 'ebay', issue: 'sure', evenement: 'vente', commande: '12-34567-89012', annonce: '2345' }, { article: 'Nike Dunk' });
    verifie('B1 le résumé d\'une vente-site garde site, commande, article', r.t === 'vente-site' && r.cmd === '12-34567-89012' && r.a === 'Nike Dunk', JSON.stringify(r));
    const rp = RS.resumeClassement(200, { type: 'vente-site', site: 'leboncoin', issue: 'probable', evenement: 'vente', annonce: '2345' }, {});
    verifie('B1b une vente « à confirmer » est à vérifier', rp.av === 'analyse', JSON.stringify(rp));
    verifie('B2 vente-site rangée sous « Ventes »', BE.rubriqueEmail({ type: 'vente-site' }) === 'ventes' && /vente-site/.test(decodeURIComponent(BE.filtreBoite('ventes'))));
    verifie('B3 achat-site et achat-a-verifier rangés sous « Achats »', BE.rubriqueEmail({ type: 'achat-site' }) === 'achats' && BE.rubriqueEmail({ type: 'achat-a-verifier' }) === 'achats' && /achat-site/.test(decodeURIComponent(BE.filtreBoite('achats'))));
    let B = null; try { B = await imp('src/boiteEmails.js'); } catch (e) { verifie('B4 src/boiteEmails.js se charge', false, String(e).slice(0, 120)); }
    if (B) {
      const ea = { id: 'x1', type: 'achat-site', etat: 'integre', resume: { v: 1, t: 'achat-site', si: 'ebay', tx: '12-11111-11111', nv: 1 } };
      const o = B.objetRelie(ea);
      verifie('B4 un achat eBay lu par e-mail a son geste « Voir l’achat »', !!o && o.k === 'achat' && /tab=achats/.test(o.url), JSON.stringify(o));
      verifie('B4b … et sa famille est « Achats », pas « Gardés »', B.familleEmail(ea) === 'achats', B.familleEmail(ea));
      const ev = { id: 'x2', type: 'vente-site', etat: 'integre', resume: r };
      const ov = B.objetRelie(ev);
      verifie('B5 une vente eBay lue par e-mail ouvre Ventes', !!ov && /tab=cat_ventes/.test(ov.url) && B.familleEmail(ev) === 'ventes', JSON.stringify(ov));
    }
  }

  console.log(`audit-emails-revue-29dec : ${ok} vert(s), ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });

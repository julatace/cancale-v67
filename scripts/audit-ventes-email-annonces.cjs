// ════════════════════════════════════════════════════════════════════════════
//  AUDIT « LES VENTES VUES PAR E-MAIL, DANS ANNONCES » (18 déc.)
//  Récit : docs/passation/2026-12-18-ventes-email-annonces.md.
//  Julien : « c'est bon dans les Ventes, mais dans Annonces, dans les "vendus par e-mail", je ne vois pas cette vente ».
//  Il EXÉCUTE la règle (src/ventesEmailAnnonces.js) sur la FORME mesurée le 18 déc. (lecture seule) — valeurs INVENTÉES :
//    · la ligne de Ventes vue par e-mail (`ventesEmailFraiches`) : { transaction_id, _txMail, _venteEmail, _acc, _t, title,
//      price: { amount }, photo: images1.vinted.net/t/{dossier}/150x210/{fichier}.jpeg?s=… } ;
//    · l'annonce lue (forme commune) : { site: 'vinted', id, compte, etat, photo: …/tc/{dossier}/{fichier}.jpeg, lu }.
//   E1 dressing de plus de 24 h (annonce « à confirmer ») lu avant l'e-mail, même image ⇒ reliée (cas mesuré) ;
//   E2 une vente dont l'annonce n'est dans AUCUNE lecture ⇒ visible, seule, avec titre, photo, prix, date, compte ;
//   E3 50 annonces au même titre, aucune à l'image de l'e-mail ⇒ aucune reliée (jamais le titre), la vente reste seule ;
//   E4 le n° de transaction relie (Vinted dit l'annonce) ; vers l'annonce d'un AUTRE compte ⇒ rien ;
//   E5 dressing relu APRÈS l'e-mail ⇒ rien de relié, la vente reste visible (Ventes la montre) ;
//   E6 le N° d'une vente seule : par identité seulement ; deux N° qui se contredisent ⇒ aucun ;
//   E7 « pas su » (listes absentes) ⇒ rien, sans erreur ; une vente déjà « vendue » dans la liste n'est pas redite ;
//   E8 l'écran : Annonces reçoit la liste de Ventes publiée par la coque, montre les ventes seules, chaque rangée se touche.
//  `--prouve` : chaque mutation réaffaiblit une règle ⇒ l'audit doit tomber.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path');
const { pathToFileURL } = require('url');
const { prouver, sansCommentaires } = require('./_mutations-audit.cjs');
const R = process.env.AUDIT_RACINE || path.join(__dirname, '..');

if (process.argv.includes('--prouve')) {
  const F = 'src/ventesEmailAnnonces.js';
  prouver(__filename, path.join(__dirname, '..'), {
    'seulement les annonces EN LIGNE (le défaut du 18 déc.)': [[F, "export const ETATS_RELIABLES = ['enligne', 'aconfirmer'];", "export const ETATS_RELIABLES = ['enligne'];"]],
    'une vente sans annonce disparaît': [[F, '    seules.push(v);', '']],
    'relier par le TITRE': [[F, '      const id = str(txnItem[tx]); const a = parId.get(id);', "      const id = str(txnItem[tx]); const a = parId.get(id) || cand.find((y) => String((A.find((z) => str(z.id) === y.id) || {}).titre || '') === String(f.title || ''));"]],
    'le n° de transaction relie sans garde (autre compte, lecture d’après)': [[F, '      if (!annonceAdmise(a, n, fiches)) continue;', '']],
    'deux N° qui se contredisent : le premier': [[F, "  return cands.size === 1 ? [...cands.values()][0] : '';", "  return cands.size ? [...cands.values()][0] : '';"]],
    'l’écran ne montre pas les ventes seules': [['src/natif/ecrans/Annonces.jsx', '  const seulesM = Array.isArray(ventesMailSeules) ? ventesMailSeules : [];', '  const seulesM = [];']],
    'la coque ne publie pas la liste de Ventes': [['src/App.jsx', 'const ventesEmailCoqueLues = () => _ventesEmailCoquePub.ventes;', 'const ventesEmailCoqueLues = () => undefined;']],
  });
  return;
}

let ko = 0;
const dit = (c, m, d) => { if (!c) ko++; console.log(`${c ? '✅' : '❌'} ${m}${!c && d ? ' — ' + String(d).slice(0, 400) : ''}`); };
const lire = (f) => { try { return sansCommentaires(fs.readFileSync(path.join(R, f), 'utf8')); } catch (_) { return ''; } };

(async () => {
  let E = null;
  try { E = await import(pathToFileURL(path.join(R, 'src', 'ventesEmailAnnonces.js')).href); } catch (e) { dit(false, 'la règle existe (src/ventesEmailAnnonces.js)', e.message); }
  if (E && typeof E.ventesEmailAnnonces === 'function') {
    const UID = '111222333', AUTRE = '444555666';
    const H = 3600000, T0 = Date.parse('2026-12-18T09:00:00Z');
    const ph = (d, f, t) => (t ? `https://images1.vinted.net/t/${d}/150x210/${f}.jpeg?s=abc` : `https://images1.vinted.net/tc/${d}/${f}.jpeg?s=def`);
    const acc = (u) => ({ vinted_user_id: u, login: 'compte_' + u.slice(0, 3) });
    const vente = (o) => ({ transaction_id: o.tx || ('email:email_sale_' + o.k), _txMail: o.tx || '', _venteEmail: true, _fromEmail: true, _acc: acc(o.uid || UID), _t: o.t || T0,
      title: o.titre || 'Pull col rond bleu', price: { amount: o.prix || '25.00' }, ...(o.photo ? { photo: o.photo } : {}), ...(o.marque ? { _numeroMarque: o.marque } : {}) });
    const annonce = (o) => ({ site: 'vinted', id: o.id, compte: o.uid || UID, etat: o.etat || 'enligne', titre: o.titre || 'Pull col rond bleu', photo: o.photo || null, lu: o.lu != null ? o.lu : T0 - 25 * H });
    const comptes = { [UID]: 'compte_111', [AUTRE]: 'compte_444' };

    // E1
    {
      const r = E.ventesEmailAnnonces({ mails: [], fraiches: [vente({ tx: '90000000001', photo: ph('dos11111aa', 'fic11111', true) })],
        annonces: [annonce({ id: '7001', etat: 'aconfirmer', photo: ph('dos11111aa', 'fic11111') })], comptes });
      dit(r.parMail.has('7001') && r.parMail.get('7001').cle === '90000000001', 'E1 dressing de plus de 24 h (« à confirmer »), même image : l’annonce est reliée', JSON.stringify([...r.parMail]));
      dit(r.seules.length === 0, 'E1 reliée ⇒ pas redite seule');
    }
    // E2
    {
      const r = E.ventesEmailAnnonces({ mails: [], fraiches: [vente({ tx: '90000000002', photo: ph('dos22222bb', 'fic22222', true), prix: '31.50', titre: 'Pull laine écru' })], annonces: [], comptes });
      const s = r.seules[0] || {};
      dit(r.seules.length === 1 && s.cle === '90000000002' && s.tx === '90000000002' && s.titre === 'Pull laine écru' && s.prix === 31.5 && s.uid === UID && s.pseudo === 'compte_111' && s.t === T0 && /dos22222bb/.test(s.photo || ''),
        'E2 vente sans annonce : visible, seule, avec titre, photo, prix, date et compte', JSON.stringify(r.seules));
      dit(s.numero === '', 'E2 sans identité : aucun N°');
    }
    // E3
    {
      const memes = Array.from({ length: 50 }, (_, i) => annonce({ id: String(8000 + i), photo: ph('autre' + String(i).padStart(5, '0'), 'fichx' + String(i).padStart(4, '0')) }));
      const r = E.ventesEmailAnnonces({ mails: [], fraiches: [vente({ tx: '90000000003', photo: ph('dos33333cc', 'fic33333', true) })], annonces: memes, comptes });
      dit(r.parMail.size === 0 && r.seules.length === 1, 'E3 50 annonces au même titre, aucune à son image : aucune reliée, la vente reste seule');
      const sans = E.ventesEmailAnnonces({ mails: [], fraiches: [vente({ tx: '90000000013' })], annonces: memes, comptes, txnItem: { '90000000013': '99999999' } });
      dit(sans.parMail.size === 0 && sans.seules.length === 1, 'E3 sans photo, transaction vers une annonce absente : rien de relié (jamais le titre)');
    }
    // E4
    {
      const an = [annonce({ id: '7004', etat: 'aconfirmer' }), annonce({ id: '7044', uid: AUTRE })];
      const r = E.ventesEmailAnnonces({ mails: [], fraiches: [vente({ tx: '90000000004' }), vente({ tx: '90000000044' })], annonces: an, comptes, txnItem: { '90000000004': '7004', '90000000044': '7044' } });
      dit(r.parMail.has('7004') && r.parMail.get('7004').via === 'transaction', 'E4 le n° de transaction relie à l’annonce que Vinted dit', JSON.stringify([...r.parMail]));
      dit(!r.parMail.has('7044') && r.seules.some((s) => s.cle === '90000000044'), 'E4 vers l’annonce d’un AUTRE compte : rien, la vente reste seule');
    }
    // E5
    {
      const r = E.ventesEmailAnnonces({ mails: [], fraiches: [vente({ tx: '90000000005', photo: ph('dos55555ee', 'fic55555', true) })],
        annonces: [annonce({ id: '7005', photo: ph('dos55555ee', 'fic55555'), lu: T0 + H })], comptes, txnItem: { '90000000005': '7005' } });
      dit(r.parMail.size === 0 && r.seules.length === 1, 'E5 dressing relu APRÈS l’e-mail : rien de relié, la vente reste visible');
    }
    // E6
    {
      const fiches = { '6001': { numero: '42' }, '6002': { numero: '43', photo: ph('dos66666ff', 'fic66666') } };
      const a = E.ventesEmailAnnonces({ mails: [], fraiches: [vente({ tx: '90000000006' })], annonces: [], comptes, fiches, txnItem: { '90000000006': '6001' } });
      dit((a.seules[0] || {}).numero === '42', 'E6 N° par n° de transaction → sa fiche');
      const b = E.ventesEmailAnnonces({ mails: [], fraiches: [vente({ tx: '90000000016', photo: ph('dos66666ff', 'fic66666', true) })], annonces: [], comptes, fiches, txnItem: {} });
      dit((b.seules[0] || {}).numero === '43', 'E6 N° par la photo exacte → UNE fiche');
      const c = E.ventesEmailAnnonces({ mails: [], fraiches: [vente({ tx: '90000000026', photo: ph('dos66666ff', 'fic66666', true) })], annonces: [], comptes, fiches, txnItem: { '90000000026': '6001' } });
      dit((c.seules[0] || {}).numero === '', 'E6 deux N° qui se contredisent : aucun', JSON.stringify(c.seules));
      const d = E.ventesEmailAnnonces({ mails: [], fraiches: [vente({ tx: '90000000036', marque: '17' })], annonces: [], comptes, fiches: {}, txnItem: {} });
      dit((d.seules[0] || {}).numero === '17', 'E6 N° lu par la marque du serveur');
      const deuxFiches = { '6003': { numero: '50', photo: ph('dos77777gg', 'fic77777') }, '6004': { numero: '51', photo: ph('dos77777gg', 'fic77777') } };
      const e = E.ventesEmailAnnonces({ mails: [], fraiches: [vente({ tx: '90000000046', photo: ph('dos77777gg', 'fic77777', true) })], annonces: [], comptes, fiches: deuxFiches });
      dit((e.seules[0] || {}).numero === '', 'E6 deux fiches à la même image : aucun N°');
    }
    // E7
    {
      let ok = true, r = null; try { r = E.ventesEmailAnnonces({ mails: null, fraiches: undefined, annonces: undefined }); } catch (_) { ok = false; }
      dit(ok && r && r.parMail.size === 0 && Array.isArray(r.seules) && r.seules.length === 0, 'E7 « pas su » : rien, sans erreur');
      const v = E.ventesEmailAnnonces({ mails: [], fraiches: [vente({ tx: '90000000007' })], annonces: [annonce({ id: '7007', etat: 'vendue' })], comptes, txnItem: { '90000000007': '7007' } });
      dit(v.seules.length === 0, 'E7 une vente déjà « vendue » dans la liste n’est pas redite');
    }
  }
  // E8 l'écran
  const eg = lire('src/ecrans/AnnoncesEgalite.jsx'), an = lire('src/natif/ecrans/Annonces.jsx'), app = lire('src/App.jsx');
  dit(/ventesEmailAnnonces\(\{ mails, fraiches: ventesEmailCoqueLues\(\)/.test(eg) && /ventesMailSeules=\{(?:vintedIci \? )?seulesMail(?: : \[\])?\}/.test(eg), 'E8 Annonces prend la liste de Ventes publiée par la coque');
  dit(/publierVentesEmailCoque\(Array\.isArray\(ventesCoque\) \? ventesEmailCoque : undefined\)/.test(app) && /const (?:ventesEmailCoque = useVentesEmailFraiches|\[ventesEmailCoque, etatMailsCoque\] = useVentesEmailEtat)\(/.test(app) && /function useVentesEmailFraiches\([^)]*\) \{ return useVentesEmailEtat\([^)]*\)\[0\]; \}/.test(app), 'E8 la coque publie SA liste (`useVentesEmailFraiches`, la règle de Ventes)');
  dit(/const seulesM = Array\.isArray\(ventesMailSeules\) \? ventesMailSeules : \[\];/.test(an) && /ventesMailSeules = null/.test(an), 'E8 Annonces lit les ventes seules qu’on lui passe');
  dit(/const ventesEmailCoqueLues = \(\) => _ventesEmailCoquePub\.ventes;/.test(app) && /_ventesEmailCoquePub\.ventes = v;/.test(app), 'E8 la coque garde la liste publiée et la rend');
  dit(/seulesM\.map\(\(v\) => <React\.Fragment[\s\S]{0,200}<Rangee[\s\S]{0,900}onClick=\{\(\) => ouvrirVenteMail\(/.test(an), 'E8 chaque vente seule est une rangée qui se touche (SA fiche)');
  dit(/<DansFiche cle=\{k\} place="contexte" seulementFiche>/.test(an) && /'https:\/\/www\.vinted\.fr\/member\/transactions\/' \+ encodeURIComponent\(v\.tx\)/.test(an) && /\^\\d\{6,20\}\$\/\.test\(String\(v\.tx/.test(an), 'E8 la fiche de la vente : date, compte, « Ouvrir sur Vinted » (SA transaction, n° lu seulement)');
  dit(/onClick=\{onFiche && a\.numero \? \(\) => onFiche\(a\) : \(\) => ouvrirVenteMail\(/.test(an), 'E8 une annonce reliée sans N° s’ouvre aussi');
  dit(/\['enligne', 'toutes', 'vendue'\]\.includes\(filtre\.etat\)/.test(an), 'E8 le groupe se voit sur « En ligne », « Toutes », « Vendues »');
  console.log(ko ? `\n❌ ${ko} rouge(s)` : '\n✅ tout vert');
  process.exit(ko ? 1 : 0);
})();

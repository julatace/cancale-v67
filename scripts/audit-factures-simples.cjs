#!/usr/bin/env node
// scripts/audit-factures-simples.cjs — (14 déc., lot factures-simples) EXÉCUTE les vraies règles :
//   S  « Envoyée le … à … » : seulement la trace du serveur d'envoi (envoi.etat 'envoyee' ou journal `envois`) ; pas de
//      trace / date illisible ⇒ rien ; rangement à envoyer / envoyées ;
//   P  le PDF au logo VRM (30 déc., remplace le « carré » du 14 déc.) : bandeau noir, logo vectoriel (le tracé du SVG,
//      pair-impair), le vendeur émetteur en haut, toutes les mentions, les liens vrm.center ; L le tracé = le SVG, pdf-lib épinglé ;
//   M  l'e-mail : défaut court (n°, montant), SON objet et SON texte avec {prénom} {numéro} {montant}, refus d'une
//      variable inconnue, un modèle refusé jamais envoyé tel quel ; HTML sans encadré « Total payé » ;
//   R  la route d'envoi (api/_lib/facture-pro.js) passe bien `cfg` (lu dans vrm_pro_facture) à `emailFacture`.
// `--prouve` : chaque règle rougit sur une mutation (copie de l'arbre, règle réaffaiblie, l'audit relancé dessus).
'use strict';
const fs = require('fs'); const os = require('os'); const path = require('path'); const { execFileSync } = require('child_process');
const { pathToFileURL } = require('url');
const RACINE = process.env.RACINE_AUDIT || path.join(__dirname, '..');
let ok = 0, ko = 0;
const dit = (c, l, d = '') => { if (c) { ok++; console.log('✅ ' + l); } else { ko++; console.log('❌ ' + l + (d ? ' — ' + d : '')); } };
const imp = (p) => import(pathToFileURL(path.join(RACINE, p)).href);
const luhn = (s) => { let t = 0; for (let i = 0; i < s.length; i++) { let n = +s[s.length - 1 - i]; if (i % 2) { n *= 2; if (n > 9) n -= 9; } t += n; } return t % 10 === 0; };

async function principal() {
  const E = await imp('src/facturePro/envoiAcheteur.js');
  const R = await imp('src/facturePro/regle.js');
  // ── S ──
  dit(typeof E.traceEnvoi === 'function', 'S0 la règle de la trace existe');
  if (typeof E.traceEnvoi === 'function') {
    const base = { emiseLe: '2026-12-10T08:00:00Z', numero: 'FA-2026-0001' };
    const t1 = E.traceEnvoi({ ...base, envoi: { etat: 'envoyee', at: '2026-12-12T13:32:00Z', via: 'vrm' } });
    const dh = t1 && E.dateHeureEnvoi(t1, 'fr-FR');
    dit(dh && /12 déc/.test(dh.date) && dh.heure === '14:32', 'S1 envoyée ⇒ « 12 déc. » à « 14:32 » (heure de Paris)', JSON.stringify(dh));
    dit(E.traceEnvoi({ ...base, envoi: { etat: 'refusee', at: '2026-12-12T13:32:00Z' } }) === null, 'S2 un envoi refusé n’est pas une trace');
    dit(E.traceEnvoi({ ...base, envoi: { etat: 'en-cours', at: '2026-12-12T13:32:00Z' } }) === null && E.traceEnvoi({ ...base, envoi: { etat: 'incertaine', at: '2026-12-12T13:32:00Z' } }) === null, 'S3 « en cours » / « incertaine » ne sont pas « envoyée »');
    dit(E.traceEnvoi({ ...base, status: 'sent', sentAt: '2026-12-12T13:32:00Z' }) === null, 'S4 un statut sans trace d’envoi ⇒ rien (jamais deviné)');
    dit(E.traceEnvoi({ ...base, envoi: { etat: 'envoyee', at: 'pas une date' } }) === null, 'S5 date illisible ⇒ rien');
    const t2 = E.traceEnvoi({ ...base, envoi: { etat: 'refusee', at: '2026-12-13T09:00:00Z' }, envois: [{ etat: 'envoyee', at: '2026-12-11T09:00:00Z' }, { etat: 'refusee', at: '2026-12-13T09:00:00Z' }] });
    dit(t2 && t2.at === '2026-12-11T09:00:00.000Z', 'S6 le journal `envois` garde l’envoi réussi même si un renvoi a échoué');
    const L = [{ id: 'a', ...base, envoi: { etat: 'envoyee', at: '2026-12-12T13:32:00Z' } }, { id: 'b', ...base }, { id: 'c', ...base, envoi: { etat: 'refusee', at: '2026-12-12T13:32:00Z' } }];
    dit(E.rangerParEnvoi(L, 'envoyees').map((x) => x.id).join() === 'a' && E.rangerParEnvoi(L, 'a-envoyer').map((x) => x.id).join() === 'b,c', 'S7 rangement : envoyées = trace ; à envoyer = émise ou échec');
  }
  // ── P ── (30 déc. — Julien, sur la maquette : « pour la facture, c'est top ». Le dessin au logo VRM REMPLACE le dessin
  // carré noir sur blanc du 14 déc. : P1/P2 « aucune couleur, aucun arrondi » deviennent « le bandeau et le logo sont là,
  // le vendeur reste l'émetteur en haut, toutes les mentions sont écrites ».)
  const PL = await import(require.resolve('pdf-lib', { paths: [RACINE, path.join(__dirname, '..')] }));
  const { pdfFacture } = await imp('src/facturePro/pdf.js');
  const rects = []; const textes = []; const ops = []; const annots = [];
  const PDFLib = { ...PL, PDFDocument: { create: async (...a) => {
    const doc = await PL.PDFDocument.create(...a); const ajout = doc.addPage.bind(doc);
    doc.addPage = (...b) => { const p = ajout(...b);
      const dR = p.drawRectangle.bind(p); p.drawRectangle = (o = {}) => { rects.push(o); return dR(o); };
      const dT = p.drawText.bind(p); p.drawText = (x, o = {}) => { textes.push({ t: x, x: o.x, y: o.y, size: o.size }); return dT(x, o); };
      const dO = p.pushOperators.bind(p); p.pushOperators = (...o) => { ops.push(...o.map(String)); return dO(...o); };
      const dA = p.node.addAnnot.bind(p.node); p.node.addAnnot = (r) => { annots.push(String(doc.context.lookup(r))); return dA(r); };
      return p; };
    return doc; } } };
  const SN = (() => { for (let k = 0; k < 10; k++) if (luhn('90012345' + k)) return '90012345' + k; })();
  const SIRET = (() => { for (let k = 0; k < 1e5; k++) { const s = SN + String(k).padStart(5, '0'); if (luhn(s)) return s; } })();
  const CFG = { nom: 'Atelier Banc EI', forme: 'EI', siret: SIRET, adresse: '1 rue du Banc', codePostal: '35000', ville: 'Rennes', tva_regime: 'franchise', prefixe: 'FA', couleur: '#1f6f4a', email: 'atelier@banc.test' };
  const c = R.contenuFacture(CFG, { acheteur: { nom: 'Camille Exemple', adresse: ['8 rue des Exemples', '75011 Paris'], email: 'camille@banc.test' }, designation: 'Paire 42', centimes: 12950, venteLe: '2026-12-10T10:00:00Z', reference: '17123456789', plateforme: 'Vinted' }, { numero: 'FA-2026-0042', emiseLe: Date.parse('2026-12-12T08:00:00Z') });
  const octets = await pdfFacture(c, { PDFLib, facturx: false });
  const H = 841.89, W = 595.28;
  const noir = (col) => col && col.type === 'RGB' && col.red === 0 && col.green === 0 && col.blue === 0;
  const bandeau = rects.find((o) => noir(o.color) && o.width >= W - 1 && o.y + o.height >= H - 0.5 && o.height >= 50);
  dit(!!bandeau, 'P1 le bandeau NOIR pleine largeur en tête de page', JSON.stringify(rects.map((o) => [Math.round(o.y), Math.round(o.width)])));
  // Le logo : le tracé de src/marque/traceVrm.js (son 1er point, ses 4 contours), rempli en pair-impair (f*), en blanc.
  const T_ = await imp('src/marque/traceVrm.js').catch(() => ({ TRACE_VRM: '', LARGEUR_VRM: 0 }));
  const premier = T_.TRACE_VRM.match(/^M([\d.]+) ([\d.]+)/);
  const mv = ops.filter((o) => / m$/.test(o));
  const ff = ops.filter((o) => o === 'f*').length;
  dit(premier && mv.some((o) => o === `${Number(premier[1])} ${Number(premier[2])} m`) && ff >= 2 && ops.some((o) => o === '1 1 1 rg'),
    'P2 le logo VRM est dessiné en vectoriel (le tracé de l’icône, rempli pair-impair, blanc dans le bandeau ; et petit en pied)', `moveTo=${mv.length} f*=${ff}`);
  const TX = textes.map((x) => x.t).join(' ');
  dit(/TVA non applicable, art\. 293 B du CGI/.test(TX) && /SIRET/.test(TX) && /acquitt/.test(TX) && /FA-2026-0042/.test(TX) && /DÉSIGNATION/i.test(TX) && /QTÉ/i.test(TX) && R.mentionsManquantes(c).length === 0,
    'P3 les mentions et le tableau sont tous là (293 B, SIRET, acquittée, n°, désignation, qté) et `mentionsManquantes` est vide');
  const nomV = textes.find((x) => x.t === 'Atelier Banc EI'); const nomA = textes.find((x) => x.t === 'Camille Exemple');
  const emise = textes.find((x) => /^ÉMISE PAR/.test(x.t)); const desig = textes.find((x) => /^DÉSIGNATION/.test(x.t));
  dit(nomV && nomA && emise && desig && nomV.y > H - 160 && nomV.y > nomA.y && nomV.size >= nomA.size && nomV.y > desig.y && nomV.y < H - 78,
    'P4 le vendeur reste l’ÉMETTEUR : « Émise par » et son nom en grand juste sous le bandeau, au-dessus de l’acheteur et du tableau', nomV ? `${Math.round(nomV.y)} / ${nomV.size}` : 'absent');
  dit(/Facture générée avec/.test(TX) && /vrm\.center/.test(TX) && annots.filter((a) => /vrm\.center/.test(a) && /\/F 4/.test(a)).length >= 2,
    'P5 « Facture générée avec VRM · vrm.center » en tête et en pied, liens imprimables (PDF/A : /F 4)', String(annots.length));
  // L1 : une seule source pour le tracé — le module est le symbole #vrm du SVG, octet pour octet.
  const svg = fs.readFileSync(path.join(__dirname, '..', 'public', 'vrm-marque-icone.svg'), 'utf8');
  const dSvg = (svg.match(/ d="([^"]+)"/) || [])[1]; const vb = (svg.match(/viewBox="0 0 ([\d.]+) 100"/) || [])[1];
  dit(dSvg === T_.TRACE_VRM && Number(vb) === T_.LARGEUR_VRM, 'L1 le tracé du PDF EST celui de public/vrm-marque-icone.svg (même chaîne, même largeur)');
  // L2 : pdf-lib épinglé, et ce dont le logo dépend existe toujours (un changement de pdf-lib rougit ici).
  const pj = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'package.json'), 'utf8'));
  const PLm = PL.default || PL;
  dit(pj.dependencies['pdf-lib'] === '1.17.1' && PLm.PDFOperatorNames && PLm.PDFOperatorNames.FillEvenOdd === 'f*' && ['pushGraphicsState', 'popGraphicsState', 'concatTransformationMatrix', 'setFillingColor', 'moveTo', 'lineTo', 'appendBezierCurve', 'closePath', 'PDFString'].every((k) => typeof PLm[k] === 'function') && typeof PLm.PDFOperator.of === 'function',
    'L2 pdf-lib épinglé à 1.17.1 ; le remplissage pair-impair (f*) et les opérateurs du logo existent', pj.dependencies['pdf-lib']);
  // L3 : relu dans le PDF ÉCRIT (flux de la page décodés), l'opérateur f* est bien là.
  let flux = '';
  try {
    const relu = await PLm.PDFDocument.load(octets);
    const cts = relu.getPage(0).node.Contents();
    const liste = cts instanceof PLm.PDFArray ? cts.asArray().map((r) => relu.context.lookup(r)) : [cts];
    for (const st of liste) flux += st instanceof PLm.PDFRawStream ? Buffer.from(PLm.decodePDFRawStream(st).decode()).toString('latin1') : Buffer.from(st.getContents()).toString('latin1');
  } catch (e) { flux = ''; }
  dit(/(^|\s)f\*(\s|$)/.test(flux), 'L3 le PDF écrit porte bien l’opérateur f* (le creux du R)', String(flux.length));
  // ── M ──
  const m = R.emailFacture({}, c, { via: 'vrm' });
  dit(/^Bonjour Camille,\nVoici votre facture FA-2026-0042 de 129,50/.test(m.texte) && m.texte.split('\n').filter(Boolean).length <= 4, 'M1 défaut court : bonjour, une phrase (n° + montant), signature', m.texte);
  const txt = (h) => h.replace(/<style[\s\S]*?<\/style>/g, '').replace(/<[^>]+>/g, ' ');
  // (30 déc., e-mail EN CASES — Julien : « Le mail est parfait », remplace B2 et le « Total payé » du kit du 18 déc.)
  // Une case par écriture, dans l'ordre : le noir (montant en grand), « Payée » + date, « Vendu par », l'article, n° · date,
  // la mention, puis « VRM · vrm.center ». Le texte par défaut (« Bonjour … ») n'est PAS dans le HTML ; SON message, quand
  // il l'a écrit, vient entier après les cases. Le montant n'est écrit qu'une fois (hors préentête) ; aucun « Total payé ».
  const ordre = ['heros', 'montant', 'statut', 'boutique', 'produit', 'titre', 'numero', 'emise', 'mention', 'pied'].map((k) => m.html.indexOf(`data-carte="${k}"`));
  const montantH = (m.html.match(/data-carte="montant"[^>]*>([^<]+)</) || [])[1];
  const sansPre = m.html.replace(/<div style="display:none[^>]*>[^<]*<\/div>/, '');   // sans le préentête caché
  const avecSien = R.emailFacture({ message: 'Merci {prénom}, à bientôt !' }, c, { via: 'vrm' });
  const iMsg = avecSien.html.indexOf('data-carte="message"');
  dit(ordre.every((x, k) => x > 0 && (k === 0 || x > ordre[k - 1])) && montantH === '129,50' && sansPre.split('129,50').length === 2 && !/Total payé/.test(m.html)
    && !/data-carte="message"/.test(m.html) && !/Bonjour/.test(sansPre)
    && iMsg > avecSien.html.indexOf('data-carte="mention"') && iMsg < avecSien.html.indexOf('data-carte="pied"') && /data-carte="message"[^>]*>Merci Camille, à bientôt !</.test(avecSien.html),
    'M2 HTML en cases : montant, payée, vendu par, article, n° · date, mention, pied ; le « Bonjour » par défaut absent, SON message entier après les cases', ordre.join(' '));
  // M9 la photo de l'article est celle de CETTE vente (n° de transaction), Vinted seulement, un seul article — jamais une autre.
  const FPR = await imp('api/_lib/facture-pro.js');
  const ph = 'https://images1.vinted.net/t/a/f800/1.jpeg';
  const cmd = [{ transaction_id: 111, photo: { url: 'https://images1.vinted.net/t/b/f800/2.jpeg' } }, { transaction_id: 222, photo: { url: ph } }];
  const pv = FPR.photoDeLaVente;
  dit(pv(cmd, '222', c) === ph && pv(cmd, '333', c) === '' && pv([{ transaction_id: 222, photo: 'https://exemple.test/x.jpeg' }], '222', c) === ''
    && pv(cmd, '222', { ...c, lignes: [c.lignes[0], c.lignes[0]] }) === '' && pv([...cmd, { transaction_id: 222, photo: { url: 'https://images1.vinted.net/t/c/f800/3.jpeg' } }], '222', c) === ''
    && /photo: photoDeLaVente\(lu\.commandes, tx, c\)/.test(fs.readFileSync(path.join(RACINE, 'api/_lib/facture-pro.js'), 'utf8')),
    'M9 la photo : celle de la vente de CE n° (jamais une autre, jamais deux, un article, images de Vinted), passée à l’e-mail');
  const ac = R.emailFacture({}, c, { via: 'vrm', photo: 'https://exemple.test/x.jpeg', lien: 'http://vrm.center/f/' + 'a'.repeat(48) });
  dit(!/exemple\.test/.test(ac.html) && !/data-carte="bouton"/.test(ac.html) && !/data-carte="photo"/.test(ac.html) && /data-carte="titre"/.test(ac.html), 'M10 photo d’un autre hôte ⇒ aucune photo (le titre seul) ; lien pas signé ⇒ aucun bouton');
  // M11 (30 déc., Julien : « mets pas la taille… mets rien ») AUCUNE taille, avec ou sans photo, même si le détail en porte une.
  const cT = { ...c, lignes: [{ ...c.lignes[0], details: { marque: 'Marque', taille: '47' } }] };
  const vis = (h) => h.replace(/<style[\s\S]*?<\/style>/g, '').replace(/<[^>]+>/g, ' ');
  dit([R.emailFacture({}, cT, { via: 'vrm' }).html, R.emailFacture({}, cT, { via: 'vrm', photo: 'https://images1.vinted.net/t/a/f800/1.jpeg' }).html].every((h) => !/\b47\b/.test(vis(h)) && !/\bTaille\b/.test(vis(h))), 'M11 aucune taille dans l’e-mail (un livre se vend aussi)');
  dit(typeof R.refusModeleMail === 'function', 'M3 la règle de refus existe');
  if (typeof R.refusModeleMail === 'function') {
    const p = R.emailFacture({ sujet: 'Ta facture {numéro} — {montant}', message: 'Salut {prénom} ! Merci 🙏 ({numero})' }, c);
    dit(p.sujet === 'Ta facture FA-2026-0042 — 129,50 €'.replace(' €', ' €') || /^Ta facture FA-2026-0042 — 129,50/.test(p.sujet), 'M4 SON objet, variables remplies', p.sujet);
    dit(p.texte === 'Salut Camille ! Merci 🙏 (FA-2026-0042)', 'M5 SON texte, tel quel, variables remplies', p.texte);
    dit(R.refusModeleMail('Bonjour {nom}') && R.refusModeleMail('Bonjour {prénom') && R.refusModeleMail('x'.repeat(3000)) && R.refusModeleMail('a\nb', { sujet: true, max: 150 }) && !R.refusModeleMail('Bonjour {Prénom}, {numéro} {montant} {boutique}'), 'M6 refus : variable inconnue, accolade seule, trop long, objet sur deux lignes ; accepté : les variables connues');
    const r = R.emailFacture({ message: 'Bonjour {nom}' }, c);
    dit(!/\{nom\}/.test(r.texte) && r.modeleRefuse === true && /Voici votre facture/.test(r.texte), 'M7 un modèle refusé n’est jamais envoyé tel quel : le texte proposé part, et c’est dit');
    const sansPrenom = R.emailFacture({}, { ...c, acheteur: { ...c.acheteur, nom: '' } });
    dit(/^Bonjour,\n/.test(sansPrenom.texte), 'M8 prénom absent ⇒ « Bonjour, » (jamais « Bonjour , »)', sansPrenom.texte.slice(0, 20));
  }
  // ── R ──
  const route = fs.readFileSync(path.join(RACINE, 'api/_lib/facture-pro.js'), 'utf8');
  dit(/lireLigne\('vrm_pro_facture', owner\)/.test(route) && /emailFacture\(cfg \|\| \{\}, c,/.test(route), 'R1 la route d’envoi lit SA fiche (vrm_pro_facture, côté serveur) et la passe à l’e-mail');
  const fiche = fs.readFileSync(path.join(RACINE, 'src/facturePro/ReglageEmail.jsx'), 'utf8');
  dit(/if \(!r\) upd\(k, v\)/.test(fiche), 'R2 l’écran n’enregistre qu’un texte accepté');
}

const MUTATIONS = [
  ['M photo d’une autre vente', 'api/_lib/facture-pro.js', "(o) => o && String(o.transaction_id) === String(tx));\n  const urls", "(o) => !!o);\n  const urls"],
  ['M message du vendeur perdu', 'src/facturePro/emailCarte.js', "${msg ? `<p class=\"k-gris\" data-carte=\"message\"", "${false ? `<p class=\"k-gris\" data-carte=\"message\""],
  ['M message par défaut remis', 'src/facturePro/regle.js', "message: sien ? corps : '', lien, photo", "message: corps, lien, photo"],
  ['S trace = statut', 'src/facturePro/envoiAcheteur.js', "  if (f.envoi && typeof f.envoi === 'object' && f.envoi.etat === 'envoyee') cands.push(f.envoi);", "  if (f.envoi && typeof f.envoi === 'object') cands.push(f.envoi); if (f.sentAt) cands.push({ at: f.sentAt });"],
  ['P bandeau retiré', 'src/facturePro/pdf.js', "page.drawRectangle({ x: 0, y: H - hB, width: W, height: hB, color: c(NOIR) });", ''],
  ['P logo retiré', 'src/facturePro/pdf.js', "  logoVrm(M, H - (hB - lH) / 2, lW, BLANC);", ''],
  ['P logo plein (sans creux)', 'src/facturePro/pdf.js', "PL.PDFOperator.of(PL.PDFOperatorNames.FillEvenOdd)", "PL.PDFOperator.of(PL.PDFOperatorNames.FillNonZero)"],
  ['P vendeur sous le tableau', 'src/facturePro/pdf.js', "  let yG = H - hB - 30;", "  let yG = 300;"],
  ['P mention oubliée', 'src/facturePro/pdf.js', "    for (const l of couper(m, f, 9, largM)) lignesM.push({ l, font: f, t: 9, couleur: TXT });", ''],
  ['P lien sans /F', 'src/facturePro/pdf.js', "Type: 'Annot', Subtype: 'Link', F: 4,", "Type: 'Annot', Subtype: 'Link',"],
  ['M modèle refusé envoyé', 'src/facturePro/regle.js', "remplirModeleMail(sien && !refusM ? sien : defaut, vals)", "remplirModeleMail(sien || defaut, vals)"],
  ['M inconnue acceptée', 'src/facturePro/regle.js', "  if (inconnues.length) return { code: 'inconnue', inconnues: [...new Set(inconnues)] };", ''],
  ['R écran écrit tout', 'src/facturePro/ReglageEmail.jsx', 'if (!r) upd(k, v);', 'upd(k, v);'],
];
if (process.argv.includes('--prouve')) {
  const src = path.join(__dirname, '..'); let vus = 0;
  for (const [nom, f, avant, apres] of MUTATIONS) {
    const d = fs.mkdtempSync(path.join(os.tmpdir(), 'fs-mut-'));
    execFileSync('bash', ['-c', `cd "${src}" && git ls-files src api | tar -cf - -T - | tar -xf - -C "${d}"`]);
    const p = path.join(d, f); const s = fs.readFileSync(p, 'utf8');
    if (!s.includes(avant)) { console.log(`❌ mutation « ${nom} » : texte visé absent`); ko++; continue; }
    fs.writeFileSync(p, s.replace(avant, apres));
    let rouge = false; try { execFileSync(process.execPath, [__filename], { env: { ...process.env, RACINE_AUDIT: d }, stdio: 'pipe' }); } catch (_) { rouge = true; }
    console.log(rouge ? `✓ prouvé : « ${nom} » est vu` : `❌ mutation « ${nom} » passe inaperçue`); if (rouge) vus++; else ko++;
    fs.rmSync(d, { recursive: true, force: true });
  }
  console.log(`${vus}/${MUTATIONS.length} mutations vues`); process.exit(ko ? 1 : 0);
}
principal().then(() => { console.log(`\n${ok} ✅ · ${ko} ❌`); process.exit(ko ? 1 : 0); }).catch((e) => { console.error('❌', e); process.exit(1); });

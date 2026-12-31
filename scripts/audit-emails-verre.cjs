// scripts/audit-emails-verre.cjs
// ════════════════════════════════════════════════════════════════════════════
// AUDIT « TOUS LES E-MAILS EN VERRE DÉPOLI » (15 nov., Julien : « intègre les e-mails
// à l'agent design »). Il EXÉCUTE chaque gabarit — les e-mails que VRM envoie (essai
// j1/j3/j6, bilan du mois, preuve d'adresse, facture Pro, essai de la boîte des
// factures, e-mail d'essai, suppression prévue / faite, fin d'abonnement) et les six
// modèles de compte Supabase (supabase/templates/*.html, français ET anglais) — sur des
// données INVENTÉES, et juge sur le HTML produit :
//   (18 déc., lot kit-mails — Julien envoie le « Kit professionnel ») LA FORME DU KIT remplace la v4 blanche du 11 déc. :
//   F1 la forme commune d'api/_lib/mail-verre.js, TELLE QUELLE : la même feuille (`styleVerre()`), le noir (page et colonne
//      de 500), « VRM.center » en tête (le NOM de la boutique pour une facture de vendeur), le titre 32 px blanc ;
//   F2 au plus UNE pilule blanche (coins de 28, mot noir) ;
//   F3 tableaux et styles EN LIGNE : aucune feuille ni police externe, aucun script, chaque `<td>`, `<p>`, `<a>`, `<h1>`
//      porte son `style=` ; largeur 500 (table fantôme d'Outlook comprise) ;
//   F4 aucune image (le kit n'en a pas), aucune ressource distante, liens https (ou la variable de Supabase) ;
//   F5 poids < 100 Ko ;
//   F6 le NOIR déclaré (`color-scheme: dark`, meta) et aucune variante claire ;
//   F7 Supabase : chaque variable attendue est là, le code en GRAND et sélectionnable ;
//   F8 contrastes AA des jetons du kit (sur le noir et sur la plaque graphite) ;
//   F9 aucun violet ; F10 le pied est le dernier bloc, sous son filet ; F11 le chiffre en affiche n'est pas redit ;
//   F12 seulement les coins du kit (28, 16, 14, 13).
// `--prouve` : chaque règle doit rougir sur un e-mail abîmé exprès.
// ════════════════════════════════════════════════════════════════════════════
const fs = require('fs');
const path = require('path');
const { pathToFileURL } = require('url');
const RACINE = path.join(__dirname, '..');

const lin = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
const L = (h) => { const n = h.replace('#', ''); const [r, g, b] = [0, 2, 4].map((i) => parseInt(n.slice(i, i + 2), 16)); return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b); };
const C = (a, b) => { const x = L(a), y = L(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };

(async () => {
  const imp = (p) => import(pathToFileURL(path.join(RACINE, p)).href);
  const MV = await imp('api/_lib/mail-verre.js');
  const RE = await imp('api/_lib/relances-essai.js');
  const BM = await imp('api/_lib/bilan-mois.js');
  const PA = await imp('api/_lib/preuve-adresse.js');
  const FR = await imp('src/facturePro/regle.js');
  const FP = await imp('api/_lib/facture-pro.js');
  const ME = await imp('api/_lib/mail-essai.js');
  const SD = await imp('api/_lib/suppression-differee.js');
  const SC = await imp('api/_lib/suppression-compte.js');
  const CP = await imp('api/_lib/clients-partis.js');
  const CY = await imp('api/_lib/cycle-mails.js');   // (1er déc., lot mails-cycle)
  const SM = await imp('api/_lib/bilan-semaine-mail.js');
  const { MODELES, LANGUES: LANGUES_MODELES, blocsLangues } = require('./modeles-email.cjs');
  globalThis.VRM_EDITEUR = undefined;
  const V = MV.VERRE, FEUILLE = MV.styleVerre();
  const fin = new Date(Date.now() + 3 * 86400e3).toISOString(), lien = 'https://vrm.center/api/compte?mode=relances&d=demonstration';
  const mails = {
    'essai j1': RE.texteRelance('j1', { fin, lien }).html,
    'essai j3': RE.texteRelance('j3', { fin, lien, relie: { vinted: false, emails: true, notifications: false } }).html,
    'essai j6': RE.texteRelance('j6', { fin, lien }).html,
    'bilan du mois': BM.texteBilanMois({ libelle: 'octobre 2026', vendu: { etat: 'su', n: 3, eur: 120 }, recu: { etat: 'su', eur: 100 }, benefice: { etat: 'su', brut: 40, n: 3, nCout: 3, manque: [] }, meilleure: null }, { lien: 'https://vrm.center/api/compte?mode=bilan-mois&d=demonstration' }).html,
    'preuve d’adresse': PA.emailConfirmation('demo@exemple.test', 'https://vrm.center/?confirmer-adresse=demonstration').html,
    'essai de la boîte des factures': FP.mailBoiteEssai().html,
    'e-mail d’essai': ME.mailEssai().html,
    'suppression prévue': SD.mailDemande({ effaceLe: new Date(Date.now() + 30 * 86400e3).toISOString(), contact: 'contact@exemple.test' }).html,
    'suppression faite': SC.mailSuppression({ fait: ['tes ventes'], contact: 'contact@exemple.test' }).html,
    'fin d’abonnement': CP.mailAvis({ quand: '15 décembre 2026' }).html,
    // (1er déc., lot mails-cycle) le cycle d'abonnement et « Ta semaine »
    'paiement échoué': CY.mailCycle('impaye-j0', { montant: 1699, lien: 'https://vrm.center/api/compte?mode=stripe-lien&j=demo' }).html,
    'essai fini J+3': CY.mailCycle('essai-fini-j3', { lien: 'https://vrm.center/api/compte?mode=stripe-lien&j=demo', desinscription: 'https://vrm.center/api/compte?mode=relances&d=demo', chiffres: { debut: Date.now() - 9 * 86400e3, ventes: { etat: 'su', n: 4, eur: 220 }, comptes: 1 } }).html,
    'inscrit J+1': CY.mailCycle('ins-j1', { lien: 'https://vrm.center/?tab=extension', desinscription: 'https://vrm.center/api/compte?mode=relances&d=demo' }).html,   // (1er déc. soir, lot mails-neuf)
    'ta semaine': SM.texteSemaine({ lundi: '2026-11-23', dimanche: '2026-11-29', vendu: { etat: 'su', n: 3, eur: 150 }, benefice: { etat: 'pas-su' }, aEnvoyer: { etat: 'su', n: 1 }, aRetirer: { etat: 'pas-su' } }, { lien: 'https://vrm.center/x' }).html,
  };
  const supa = {};
  for (const m of MODELES) supa[m.id] = fs.readFileSync(path.join(RACINE, 'supabase', 'templates', `${m.id}.html`), 'utf8');
  // (17 nov.) Les cinq langues des modèles (scripts/modeles-email.cjs, `blocsLangues`).
  const blocs = (src) => blocsLangues(src);

  function regles(nom, html, { marque = false, modele = null, langue = 'fr' } = {}) {
    const f = [];
    const exige = (ok, quoi) => { if (!ok) f.push(`${nom} : ${quoi}`); };
    exige(html.includes(FEUILLE), 'F1 la feuille commune (styleVerre) n’y est pas telle quelle');
    // (18 déc., le kit) LA FORME : le noir (page et colonne), « VRM.center » en tête (le NOM de la boutique pour la facture
    // d'un vendeur), le titre blanc, au plus UNE pilule blanche, le pied sous un filet à la fin de la colonne.
    exige(new RegExp(`data-vv="toile"[^>]*bgcolor="${V.toile}"`).test(html) && new RegExp(`data-vv="carte"[^>]*max-width:${V.largeur}px;background:${V.carte}`).test(html), 'F1 le noir du kit (page et colonne) absent');
    exige(marque ? !/data-vv="marque"[^>]*>VRM\.center</.test(html) && /data-vv="marque"[^>]*>[^<]+</.test(html) : /data-vv="marque"[^>]*>VRM\.center<\/p>/.test(html), 'F1 « VRM.center » en tête (le nom de la boutique sur la facture d’un vendeur)');
    exige(new RegExp(`<h1[^>]*data-vv="titre"[^>]*font-size:32px[^>]*color:${V.titre}`).test(html), 'F1 le titre du kit (32 px, blanc) absent');
    // F12 les coins du kit, et eux seuls : pilule 28, code 16, total 14, PDF / à faire 13.
    const rayons = [...html.matchAll(/border-radius:(\d+)px/g)].map((x) => Number(x[1]));
    const permis = [V.rayonBouton, V.rayonCode, V.rayonPlaque, V.rayonPdf];
    exige(rayons.every((x) => permis.includes(x)), `F12 un arrondi de ${rayons.filter((x) => !permis.includes(x)).join(', ')} px — le kit n’a que ${permis.join(', ')}`);
    const pleins = (html.match(/<td[^>]*data-vv="plein"/g) || []).length;
    exige(pleins <= 1 && (!pleins || new RegExp(`data-vv="plein" bgcolor="${V.plein}"[^>]*border-radius:${V.rayonBouton}px`).test(html) && new RegExp(`color:${V.pleinMot}`).test(html)), `F2 ${pleins} bouton(s) — au plus une pilule blanche`);
    exige(!/<link\b|@import|<script\b/i.test(html) && !/<style>[^<]*url\(/i.test(html), 'F3 feuille, police ou script externe');
    const sansStyle = [...html.replace(/<!--\[if mso\]>[\s\S]*?<!\[endif\]-->/g, '').matchAll(/<(td|p|a|h1)\b(?![^>]*\bstyle=)[^>]*>/g)].map((x) => x[0].slice(0, 60));
    exige(!sansStyle.length, `F3 sans style en ligne : ${sansStyle.slice(0, 3).join(' | ')}`);
    exige(new RegExp(`max-width:${V.largeur}px`).test(html) && new RegExp(`<!--\\[if mso\\]><table role="presentation" width="${V.largeur}"`).test(html), `F3 largeur ${V.largeur} (et table fantôme d’Outlook) absente`);
    // F4 AUCUNE ressource distante : ni image, ni fond en `url(`, ni `src=` ; les liens sont https (ou la variable de Supabase).
    exige(!/<img\b|\bsrc=|url\(/i.test(html), `F4 ressource chargée : ${(html.match(/<img\b[^>]*>|\bsrc="[^"]*"|url\([^)]*\)/i) || [''])[0].slice(0, 80)}`);
    const hrefs = [...html.matchAll(/href="([^"]*)"/g)].map((x) => x[1]);
    exige(hrefs.every((h) => /^https:\/\//.test(h) || /^\{\{ \.ConfirmationURL \}\}$/.test(h) || (modele && modele.id === 'email_changed' && /^mailto:[^\s"<>@?]+@[^\s"<>?]+\?subject=/.test(h))), `F4 lien qui n’est pas https : ${hrefs.filter((h) => !/^https:\/\//.test(h)).join(' ')}`);
    exige(!/src="data:|url\(data:/i.test(html), 'F4 image en base64');
    exige(Buffer.byteLength(html) < 100 * 1024, `F5 poids ${Math.round(Buffer.byteLength(html) / 1024)} Ko`);
    // F6 (18 déc., le kit — remplace « Mail que en blanc ») : le NOIR déclaré, aucune variante claire.
    exige(!/prefers-color-scheme|data-ogs[cb]|color-scheme"\s+content="[^"]*light|color-scheme:[^;}"]*light/i.test(html), 'F6 une variante claire est revenue — le kit est noir');
    exige(/:root\{color-scheme:dark;supported-color-schemes:dark\}/.test(html) && /<meta name="color-scheme" content="dark">/.test(html) && /<meta name="supported-color-schemes" content="dark">/.test(html), 'F6 le noir du kit non déclaré (color-scheme: dark, meta)');
    exige(!/#(?:7c3aed|8b5cf6|6d28d9|a855f7|9333ea|5b21b6)/i.test(html) && !/violet|purple/i.test(html), 'F9 violet');
    exige(new RegExp(`<html lang="${langue}"`).test(html), `lang « ${langue} »`);
    // F10 le pied du kit : UN paragraphe sous un filet, le DERNIER bloc de la colonne.
    exige(new RegExp(`<p data-vv="pied" style="border-top:1px solid ${V.filet}[^"]*"[^>]*>(?:(?!<p\\b)[\\s\\S])*?</p></td></tr></table>`).test(html), 'F10 le pied n’est pas le dernier bloc, sous son filet');
    const heros = (html.match(/class="vv-heros"[^>]*>([^<]+)</) || [])[1];
    if (heros) exige(html.split(`>${heros}<`).length === 2, `F11 le chiffre en affiche (${heros}) redit dans les rangées`);
    if (['bilan du mois', 'ta semaine'].includes(nom)) exige(!!heros, 'F11 aucun chiffre en affiche dans un e-mail de chiffres');
    if (modele) {
      const att = ['email_change', 'email_changed', 'confirmation', 'invite'].includes(modele.id) ? ['{{ .Email }}'] : [];
      if (modele.lien) att.push(modele.lien);
      if (modele.id === 'email_changed') att.push('href="mailto:', '{{ .OldEmail }}');
      if (modele.code) att.push('{{ .Token }}');
      if (modele.id === 'email_change') att.push('{{ .NewEmail }}');
      for (const a of att) exige(html.includes(a), `F7 variable ${a} absente`);
      exige(modele.id === 'email_change' || !html.includes('{{ .NewEmail }}'), 'F7 {{ .NewEmail }} hors du changement d’adresse');
      const vars = [...html.matchAll(/\{\{\s*\.([A-Za-z]+)/g)].map((x) => x[1]);
      exige(vars.every((x) => ['ConfirmationURL', 'Token', 'TokenHash', 'Email', 'NewEmail', 'Data', 'SiteURL', 'RedirectTo', 'OldEmail', 'Provider', 'FactorType'].includes(x)), `F7 variable inconnue de Supabase : ${vars.join(',')}`);
      if (modele.code) exige(/data-vv="chiffres"[^>]*font-size:37px[^>]*user-select:all[^>]*>\{\{ \.Token \}\}</.test(html), 'F7 le code n’est pas EN GRAND et sélectionnable');
    }
    return f;
  }
  // (30 déc., e-mail B2 — Julien : « Bien, applique ce que tu me montres ») L'e-mail de la FACTURE n'a plus la forme du kit :
  // c'est la carte noire (src/facturePro/emailCarte.js). Ses règles à elle (G), dont l'EXCEPTION aux images, minimale et
  // nommée : la photo de l'article sur les serveurs d'images de Vinted — rien d'autre. (31 déc.) Le logo est le MOT « VRM »
  // en texte blanc sur la case noire : plus aucune image hébergée chez VRM (pixel espion possible, audit-emails-beaux B4).
  const EC = await imp('src/facturePro/emailCarte.js');
  const LIEN_DEMO = 'https://vrm.center/f/' + 'd'.repeat(48), PHOTO_DEMO = 'https://images1.vinted.net/t/demo/f800/photo.jpeg';
  const contenuDemo = { type: 'facture', numero: 'FA-2026-0001', emiseJour: '30/12/2026', venteJour: '27/12/2026', vendeur: { nom: 'Boutique Démo' }, acheteur: { nom: 'Client Démo' }, lignes: [{ designation: 'Article de démonstration', details: { marque: 'Marque Démo', taille: '42' } }], totaux: { ht: 3200, tva: null, ttc: 3200 }, mentions: ['TVA non applicable, art. 293 B du CGI'] };
  const cartes = {
    'facture Pro': FR.emailFacture({}, contenuDemo, { via: 'vrm', lien: LIEN_DEMO, photo: PHOTO_DEMO }).html,
    'facture Pro sans lien ni photo': FR.emailFacture({}, contenuDemo, { via: 'boite' }).html,
  };
  function reglesCarte(nom, html, { bouton = true } = {}) {
    const f = []; const exige = (ok, quoi) => { if (!ok) f.push(`${nom} : ${quoi}`); };
    const imgs = [...html.matchAll(/<img\b[^>]*>/gi)].map((x) => x[0]);
    const srcs = imgs.map((i) => (i.match(/\bsrc="([^"]*)"/) || [])[1] || '');
    exige(srcs.every((u) => EC.PHOTO_MAIL_OK.test(u)) && imgs.every((i) => /data-carte="photo"/.test(i)), `G1 image hors de l'exception (la photo Vinted de l'article) : ${srcs.filter((u) => !EC.PHOTO_MAIL_OK.test(u)).join(', ').slice(0, 90)}`);
    exige(/<div data-carte="logo"[^>]*>VRM<\/div>/.test(html), 'G1 le logo VRM (le mot, en texte) absent');
    // (30 déc.) La photo de Vinted est un portrait : largeur seule, jamais une hauteur imposée (Outlook et Gmail l'étireraient).
    exige(imgs.filter((i) => /data-carte="photo"/.test(i)).every((i) => !/\bheight="|[;"\s]height:\s*\d/.test(i)), 'G1 la photo a une hauteur imposée (étirée dans Outlook / Gmail)');
    exige((html.match(/\bsrc=/g) || []).length === imgs.length && !/url\(|src="data:/i.test(html), 'G2 ressource chargée hors <img> ou en base64');
    exige(!/<link\b|@import|<script\b/i.test(html), 'G2 feuille, police ou script externe');
    const hrefs = [...html.matchAll(/href="([^"]*)"/g)].map((x) => x[1]);
    exige(hrefs.every((h) => /^https:\/\//.test(h)), `G3 lien qui n'est pas https : ${hrefs.filter((h) => !/^https:\/\//.test(h)).join(' ')}`);
    const sansStyle = [...html.replace(/<!--\[if mso\]>[\s\S]*?<!\[endif\]-->/g, '').matchAll(/<(td|p|a|div)\b(?![^>]*\bstyle=)[^>]*>/g)].map((x) => x[0].slice(0, 60));
    exige(!sansStyle.length, `G4 sans style en ligne : ${sansStyle.slice(0, 3).join(' | ')}`);
    exige(/max-width:600px/.test(html) && /<!--\[if mso\]><table role="presentation" width="600"/.test(html), 'G5 largeur 600 (et table fantôme d’Outlook) absente');
    const btn = (html.match(/data-carte="bouton"/g) || []).length;
    exige(bouton ? btn === 1 && html.includes(`href="${LIEN_DEMO}"`) : btn === 0, `G6 ${btn} bouton(s) — un seul, et seulement avec le lien signé`);
    exige(/prefers-color-scheme:dark/.test(html) && /<meta name="color-scheme" content="light dark">/.test(html), 'G7 le sombre (Apple Mail, iOS) non déclaré');
    exige(Buffer.byteLength(html) < 100 * 1024, `G8 poids ${Math.round(Buffer.byteLength(html) / 1024)} Ko`);
    exige(!/#(?:7c3aed|8b5cf6|6d28d9|a855f7|9333ea|5b21b6)/i.test(html) && !/violet|purple/i.test(html), 'G9 violet');
    exige(/<p class="k-gris" data-carte="pied"[^>]*>VRM · <a href="https:\/\/vrm\.center"[^>]*>vrm\.center<\/a><\/p>\s*<\/td><\/tr><\/table>/.test(html), 'G10 « VRM · vrm.center » n’est pas le dernier bloc');
    exige(/<html lang="fr"/.test(html), 'G11 lang « fr »');
    // G12 (30 déc., Julien : « mets pas la taille… des fois c'est des livres… mets rien ») AUCUNE taille rendue, nulle part.
    const visible = html.replace(/<style[\s\S]*?<\/style>/g, '').replace(/<[^>]+>/g, ' ');
    exige(!/\b(Taille|Size|Talla|Taglia|Größe)\b/i.test(visible) && !/\b42\b/.test(visible) && !/data-carte="taille"/.test(html), 'G12 une taille est écrite dans l’e-mail');
    return f;
  }
  const toutesCartes = (K) => [...reglesCarte('facture Pro', K['facture Pro']), ...reglesCarte('facture Pro sans lien ni photo', K['facture Pro sans lien ni photo'], { bouton: false })];
  const marques = new Set([]);
  const tout = (M, S, K = cartes) => {
    const f = toutesCartes(K);
    for (const [nom, html] of Object.entries(M)) f.push(...regles(nom, html, { marque: marques.has(nom) }));
    for (const m of MODELES) {
      const b = blocs(S[m.id]);
      if (!b) { f.push(`supabase ${m.id} : blocs par langue introuvables`); continue; }
      for (const l of LANGUES_MODELES) f.push(...regles(`supabase ${m.id} ${l}`, b[l], { modele: m, langue: l }));
    }
    return f;
  };
  // F8 : les contrastes de la forme (jetons) — en clair seulement (11 déc.).
  // F8 : les contrastes du kit (jetons) — sur le noir et sur la plaque graphite.
  const paires = [
    ['titre/noir', V.titre, V.carte, 4.5], ['texte/noir', V.texte, V.carte, 4.5], ['gris/noir', V.gris, V.carte, 4.5], ['gris/graphite', V.gris, V.graphite, 4.5],
    ['texte/graphite', V.texte, V.graphite, 4.5], ['blanc/graphite', V.encre, V.graphite, 4.5], ['mot/pilule', V.pleinMot, V.plein, 4.5], ['vert/noir', V.vert, V.carte, 4.5],
  ];
  const fautesC = paires.filter(([, a, b, s]) => C(a, b) < s).map(([n, a, b]) => `F8 ${n} ${C(a, b).toFixed(2)}:1 < 4,5`);

  let rouge = 0;
  const fautes = tout(mails, supa).concat(fautesC);
  for (const f of fautes) console.error('✗ ' + f);
  rouge += fautes.length;
  if (!fautes.length) console.log(`✓ ${Object.keys(mails).length} e-mails de VRM et ${MODELES.length} modèles Supabase (5 langues) : la forme du kit (le noir, « VRM.center », une pilule blanche, les coins du kit), styles en ligne, 500 px, aucune ressource distante, < 100 Ko, noir déclaré, variables Supabase, contrastes AA (${paires.map(([n, a, b]) => `${n} ${C(a, b).toFixed(1)}`).join(' · ')})`);

  if (process.argv.includes('--prouve')) {
    const muter = (fn) => { const M = Object.fromEntries(Object.entries(mails).map(([k, v]) => [k, fn(v, k)])); const S = Object.fromEntries(Object.entries(supa).map(([k, v]) => [k, fn(v, k)])); const K = Object.fromEntries(Object.entries(cartes).map(([k, v]) => [k, fn(v, k)])); return tout(M, S, K).length; };
    const mutations = [
      ['F1 feuille commune changée', (h, k) => (k === 'bilan du mois' ? h.split('.vv-px{').join('.vv-x{') : h)],
      ['F12 bouton redevenu carré', (h, k) => (k === 'essai j1' ? h.split(`border-radius:${V.rayonBouton}px`).join('border-radius:0px') : h)],
      ['F12 un arrondi étranger', (h, k) => (k === 'magic_link' ? h.replace('data-vv="carte" width="100%" cellspacing="0" cellpadding="0" border="0" style="', 'data-vv="carte" width="100%" cellspacing="0" cellpadding="0" border="0" style="border-radius:20px;') : h)],
      ['F1 titre en gris', (h, k) => (k === 'magic_link' ? h.replace(/(<h1[^>]*)color:#ffffff/, '$1color:#6B6B73') : h)],
      ['F1 colonne retirée', (h, k) => (k === 'ta semaine' ? h.split('data-vv="carte"').join('data-vv="x"') : h)],
      ['F1 mot VRM.center retiré', (h, k) => (k === 'essai j6' ? h.replace(/data-vv="marque"([^>]*)>VRM\.center</, 'data-vv="marque"$1><') : h)],
      ['F4 image distante', (h, k) => (k === 'paiement échoué' ? h.replace('</h1>', '</h1><img src="https://exemple.test/p.png" alt="" style="display:block">') : h)],
      ['F4 lien http', (h, k) => (k === 'inscrit J+1' ? h.replace(/href="https:\/\//, 'href="http://') : h)],
      ['F2 deux boutons', (h, k) => (k === 'essai j1' ? h.replace(/(<td data-vv="plein"[\s\S]*?<\/td>)/, '$1$1') : h)],
      ['F3 feuille externe', (h, k) => (k === 'invite' ? h.replace('</head>', '<link rel="stylesheet" href="https://exemple.test/a.css"></head>') : h)],
      ['F3 style en ligne retiré', (h, k) => (k === 'e-mail d’essai' ? h.replace(/<p data-vv="note" style="[^"]*"/, '<p data-vv="note"') : h)],
      ['F4 image en base64', (h, k) => (k === 'preuve d’adresse' ? h.replace('</h1>', '</h1><div style="background:url(data:image/png;base64,AAAA)"></div>') : h)],
      ['G1 image étrangère dans la facture', (h, k) => (k === 'facture Pro' ? h.replace('</h1>', '').replace('<div style="max-width:600px', '<img src="https://exemple.test/pixel.png" alt="" style="display:block"><div style="max-width:600px') : h)],
      ['G1 logo remis en image hébergée', (h, k) => (k === 'facture Pro sans lien ni photo' ? h.replace(/<div data-carte="logo"[^>]*>VRM<\/div>/, '<img data-carte="logo" src="https://vrm.center/logo-vrm-mail.png" width="74" height="20" alt="VRM"><div data-carte="logo">VRM</div>') : h)],
      ['G1 photo d’un autre hôte', (h, k) => (k === 'facture Pro' ? h.split('https://images1.vinted.net/').join('https://exemple.test/') : h)],
      ['G1 photo étirée (hauteur imposée)', (h, k) => (k === 'facture Pro' ? h.replace('<img data-carte="photo" ', '<img data-carte="photo" height="48" ') : h)],
      ['G1 logo VRM retiré', (h, k) => (k === 'facture Pro sans lien ni photo' ? h.replace(/<div data-carte="logo"[^>]*>VRM<\/div>/, '') : h)],
      ['G3 lien http dans la facture', (h, k) => (k === 'facture Pro' ? h.replace('href="https://vrm.center"', 'href="http://vrm.center"') : h)],
      ['G6 bouton sans lien signé', (h, k) => (k === 'facture Pro sans lien ni photo' ? h.replace('<p class="k-gris" data-carte="pied"', '<table role="presentation" style="margin:0"><tr><td data-carte="bouton" style="padding:0">x</td></tr></table><p class="k-gris" data-carte="pied"') : h)],
      ['G7 sombre retiré', (h, k) => (k === 'facture Pro' ? h.split('prefers-color-scheme:dark').join('prefers-color-scheme:x') : h)],
      ['G12 taille remise', (h, k) => (k === 'facture Pro' ? h.replace('data-carte="titre"', 'data-carte="titre" title=""><span style="margin:0">Taille 42</span><i style="margin:0"') : h)],
      ['G10 pied retiré', (h, k) => (k === 'facture Pro' ? h.replace(/<p class="k-gris" data-carte="pied"[\s\S]*?<\/p>/, '') : h)],
      ['F5 trop lourd', (h, k) => (k === 'recovery' ? h.replace('</body>', `<p style="margin:0">${'x'.repeat(110 * 1024)}</p></body>`) : h)],
      ['F6 variante claire remise', (h, k) => (k === 'suppression faite' ? h.replace('</style>', '@media (prefers-color-scheme:light){.vv-px{background-color:#FFFFFF!important} }</style>') : h)],
      ['F6 Outlook clair remis', (h, k) => (k === 'magic_link' ? h.replace('</style>', '[data-ogsc] .vv-titre{color:#16181D!important}</style>') : h)],
      ['F6 « light only » remis', (h, k) => (k === 'essai j1' ? h.split('content="dark"').join('content="light only"') : h)],
      ['F7 code retiré', (h, k) => (k === 'reauthentication' ? h.split('{{ .Token }}').join('') : h)],
      ['F7 variable inventée', (h, k) => (k === 'email_change' ? h.split('{{ .Email }}').join('{{ .Courriel }}') : h)],
      ['F1 page redevenue blanche', (h, k) => (k === 'essai j1' ? h.split(`bgcolor="${V.toile}"`).join('bgcolor="#F4F4F6"') : h)],
      ['F10 pied remonté au milieu', (h, k) => (k === 'paiement échoué' ? h.replace(/(<p data-vv="pied"[\s\S]*?<\/p>)(<\/td><\/tr><\/table>)/, '$1<p style="margin:0">après</p>$2') : h)],
      ['F11 chiffre en affiche redit', (h, k) => (k === 'bilan du mois' ? h.replace('</body>', '<p style="margin:0">' + ((h.match(/class="vv-heros"[^>]*>([^<]+)</) || [])[1] || '') + '</p></body>') : h)],
      ['F11 chiffre en affiche absent', (h, k) => (k === 'ta semaine' ? h.split('class="vv-heros"').join('class="vv-x"') : h)],
      ['F9 bouton violet', (h, k) => (k === 'essai j3' ? h.split(`data-vv="plein" bgcolor="${V.plein}"`).join('data-vv="plein" bgcolor="#7C3AED"') : h)],
    ];
    for (const [nom, fn] of mutations) {
      const n = muter(fn);
      if (n) console.log(`✓ prouvé : « ${nom} » est vu (${n})`);
      else { console.error(`✗ « ${nom} » passe inaperçu`); rouge++; }
    }
  }
  if (rouge) { console.error(`${rouge} faute(s).`); process.exit(1); }
  console.log('OK : tous les e-mails ont la forme commune (le kit du 18 déc.).');
})().catch((e) => { console.error('✗ ' + (e && e.stack || e)); process.exit(1); });

#!/usr/bin/env node
// scripts/audit-emails-beaux.cjs
// ════════════════════════════════════════════════════════════════════════════
// AUDIT « DES E-MAILS BEAUX, CLAIRS, COURTS ET PAREILS » (17 nov., Julien :
// « Améliore les emails aussi »). Il EXÉCUTE chaque fabrique d'e-mail de VRM
// (scripts/emails-catalogue.cjs : essai j1/j3/j6, bilan du mois complet et partiel,
// preuve d'adresse, e-mail d'essai, essai de la boîte des factures, avis avant
// suppression, suppression demandée, compte supprimé, facture et avoir Pro) dans
// les CINQ langues de l'app, sur des données inventées, et juge :
//   B1 la forme commune (api/_lib/mail-verre.js, le kit du 18 déc.) : le noir, la colonne, « VRM.center » (ou la
//      boutique), le titre, la feuille commune ;
//   B2 le nombre de boutons : UN (zéro seulement pour ce qui n'a rien à ouvrir) — et
//      chaque bouton est « à toute épreuve » sous Outlook (un `v:roundrect` VML, même
//      adresse, même mot) ;
//   B3 le texte brut : jamais vide, il porte le titre et l'adresse du bouton ;
//   B4 aucun pixel espion : aucune image hors du logo hébergé (aucune sur la facture
//      d'un vendeur), aucune image de 1 px, aucun lien d'image vers un autre site ;
//   B5 chaque montant donné se lit TEL QUEL (la règle de l'app : `eurosMail`), et
//      aucun autre montant n'apparaît (rien d'inventé) ;
//   B6 le sujet : non vide, 70 caractères au plus ;
//   B7 la langue : `lang` du document, aucun trou `{…}` resté, le titre et le sujet
//      changent avec la langue (sauf la facture : langue de l'acheteur), et la table
//      api/_lib/mail-textes.js a les MÊMES clés, non vides, dans les cinq langues ;
//   B8 qui envoie : « VRM.center » au pied de chaque e-mail de VRM (le kit, 18 déc.) ; la facture d'un vendeur : SON
//      nom, et VRM seulement au pied (« Envoyé via VRM.center », le kit) ; « Gérer mes e-mails » sur les facultatifs.
// `--mutations` : chaque règle doit rougir sur un e-mail abîmé exprès.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path');
const { pathToFileURL } = require('url');
const RACINE = path.resolve(process.argv.find((a) => a.startsWith('--racine='))?.slice(9) || path.join(__dirname, '..'));
const { catalogue } = require('./emails-catalogue.cjs');

const LANGUES = ['fr', 'en', 'es', 'it', 'de'];
const FACULTATIFS = new Set(['essai-j1', 'essai-j3', 'essai-j6', 'bilan', 'bilan-partiel']);
const PIED = 'data-vv="pied"';

(async () => {
  let MT, MV;
  try {
    MT = await import(pathToFileURL(path.join(RACINE, 'api/_lib/mail-textes.js')).href);
    MV = await import(pathToFileURL(path.join(RACINE, 'api/_lib/mail-verre.js')).href);
  } catch (e) { console.error('❌ api/_lib/mail-textes.js ou mail-verre.js absent : aucun e-mail n’a ses mots dans les cinq langues —', String(e.message).split('\n')[0]); process.exit(1); }
  const V = MV.VERRE, FEUILLE = MV.styleVerre();
  const parLangue = {};
  for (const l of LANGUES) parLangue[l] = await catalogue(RACINE, l);

  // Les montants écrits dans un texte (« 1 842,50 € », « €1,842.50 », « 1.842,50 € »).
  const montantsLus = (t) => [...String(t).matchAll(/€\s?\d[\d.,   ]*\d|\d[\d.,   ]*\d\s?€/g)].map((x) => x[0].replace(/\s+$/, ''));

  function regles(mailsParLangue, T = MT.TEXTES_MAIL) {
    const f = [];
    const exige = (ok, quoi) => { if (!ok) f.push(quoi); };
    // B7 — la table des mots : mêmes clés, non vides, partout.
    const cles = Object.keys(T.fr);
    for (const l of LANGUES) {
      exige(T[l] && typeof T[l] === 'object', `B7 ${l} : table absente`);
      if (!T[l]) continue;
      const manque = cles.filter((k) => typeof T[l][k] !== 'string' || !T[l][k].trim());
      const enTrop = Object.keys(T[l]).filter((k) => !(k in T.fr));
      exige(!manque.length, `B7 ${l} : clé(s) absente(s) ou vide(s) : ${manque.slice(0, 5).join(', ')}`);
      exige(!enTrop.length, `B7 ${l} : clé(s) inconnue(s) du français : ${enTrop.slice(0, 5).join(', ')}`);
      const trous = cles.filter((k) => T[l][k] && JSON.stringify((T.fr[k].match(/\{\w+\}/g) || []).sort()) !== JSON.stringify((T[l][k].match(/\{\w+\}/g) || []).sort()));
      exige(!trous.length, `B7 ${l} : trous {…} différents du français : ${trous.slice(0, 5).join(', ')}`);
    }
    for (const l of LANGUES) {
      for (const m of mailsParLangue[l]) {
        const n = `${m.id} [${l}]`;
        const h = m.html, t = m.texte;
        const sansOutlook = h.replace(/<!--\[if mso\]>[\s\S]*?<!\[endif\]-->/g, '');
        // B1 — (31 déc.) la facture et l'avoir d'un vendeur (`m.marque`) ont LEUR forme, approuvée par Julien le 30 déc. (« Le mail
        // est parfait ») : la carte en cases de src/facturePro/emailCarte.js (le noir avec le mot VRM et le montant, la boutique,
        // le pied). Elle seule, toujours la même ; tous les autres e-mails gardent le kit commun (mail-verre.js).
        const carte = (x) => new RegExp(`data-carte="${x}"`).test(h);
        if (m.marque) exige(['heros', 'logo', 'montant', 'boutique', 'pied'].every(carte) && /class="k-page"[^>]*bgcolor="#E4E4E7"/.test(h), `B1 ${n} : la forme de la facture (emailCarte.js) n’est pas utilisée`);
        else exige(h.includes(FEUILLE) && h.includes('data-vv="toile"') && h.includes('data-vv="carte"') && h.includes('data-vv="marque"') && h.includes('data-vv="titre"') && new RegExp(`data-vv="toile"[^>]*bgcolor="${V.toile}"`).test(h), `B1 ${n} : la forme commune (mail-verre.js) n’est pas utilisée`);
        // B2
        // (18 déc., le kit) Le pied est UN paragraphe sous un filet (`data-vv="pied"` : VRM.center, gérer, ne plus recevoir) ;
        // le corps s'arrête avant.
        const coupe = m.marque ? 'data-carte="pied"' : PIED;
        const corps = sansOutlook.split(coupe)[0];
        const liens = (corps.match(/<a\s/g) || []).length;
        const pleins = (h.match(m.marque ? /<td[^>]*data-carte="bouton"/g : /<td[^>]*data-vv="plein"/g) || []).length;
        const vml = [...h.matchAll(/<v:roundrect\b[^>]*href="([^"]*)"[^>]*>[\s\S]*?<center[^>]*>([\s\S]*?)<\/center>/g)];
        const aHref = [...corps.matchAll(/<a\b[^>]*href="([^"]*)"[^>]*>([\s\S]*?)<\/a>/g)];
        exige(liens === m.bouton && pleins === m.bouton, `B2 ${n} : ${liens} lien(s) d’action et ${pleins} bouton(s) — ${m.bouton} attendu`);
        exige(vml.length === m.bouton && (!m.bouton || (aHref[0] && vml[0][1] === aHref[0][1] && vml[0][2] === aHref[0][2])), `B2 ${n} : bouton pas « à toute épreuve » sous Outlook (VML ${vml.length}, même adresse et même mot)`);
        // B3
        const titre = (/<h1[^>]*>([\s\S]*?)<\/h1>/.exec(h) || [])[1] || '';
        const dec = (s) => s.replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/\u2011/g, '-');
        exige(t.trim().length > 30 && (m.marque || t.includes(dec(titre))) && (!m.bouton || (aHref[0] && t.includes(dec(aHref[0][1])))), `B3 ${n} : texte brut vide, ou sans le titre / l’adresse du bouton`);
        // B4
        const imgs = [...MV.sansSigne(h).matchAll(/<img\b[^>]*>/gi)].map((x) => x[0]);
        // (11 déc. nuit) AUCUNE image hors LE signe de VRM (balise exacte, vrm.center, aucun pixel espion possible ailleurs).
        exige(imgs.length === 0, `B4 ${n} : image(s) dans l’e-mail (pixel espion ?) : ${imgs.map((i) => i.slice(0, 80)).join(' | ')}`);
        exige(!/background(-image)?\s*[:=]\s*["']?url\(/i.test(h.replace(FEUILLE, '')) && !/<(?:iframe|object|embed|script)\b/i.test(h), `B4 ${n} : ressource distante ou script`);
        // B5
        const attendus = [...(m.montants || []).map((x) => MT.eurosMail(x, l)), ...(m.montantsCentimes || []).map((c) => MT.eurosFr(c / 100))];
        const lus = montantsLus(t);
        // La facture : son texte brut est SON message, mot pour mot (audit-facture-en-tva F15) ;
        // le montant du PDF se lit dans le petit tableau du HTML.
        // La carte de la facture écrit le montant en très grand, « € » à part (`data-carte="montant"`) : il se lit tel quel,
        // espaces mis à part — le même nombre, au centime, sans rien autour.
        const sansBlancs = (x) => dec(String(x).replace(/<[^>]+>/g, '')).replace(/[\s\u00a0\u202f]+|&nbsp;/g, '');
        const montantCarte = m.marque ? (/data-carte="montant"[^>]*>([\s\S]*?)<\/div>/.exec(h) || [])[1] : null;
        for (const a of attendus) exige((m.marque || t.includes(a)) && (m.marque ? montantCarte != null && sansBlancs(montantCarte) === sansBlancs(a) : dec(h).includes(a)), `B5 ${n} : le montant « ${a} » ne se lit pas tel quel`);
        const autres = lus.filter((x) => !attendus.includes(x));
        exige(!autres.length, `B5 ${n} : montant(s) qui ne viennent d’aucune donnée : ${autres.join(' · ')}`);
        // B6
        exige(m.sujet.trim().length > 0 && [...m.sujet].length <= 70, `B6 ${n} : sujet vide ou trop long (${[...m.sujet].length} car.) : ${m.sujet}`);
        // B7
        // (11 déc.) Deux e-mails ne parlent que français (l'envoi ne connaît pas la langue) : nouvel appareil, alerte de la sonde.
        if (!m.marque && !m.francaisSeul) {
          exige(new RegExp(`<html lang="${l}"`).test(h), `B7 ${n} : lang du document`);
          exige(!/\{[a-zA-Z]+\}/.test(t + h + m.sujet), `B7 ${n} : un trou {…} n’a pas été rempli`);
          if (l !== 'fr') {
            const fr = mailsParLangue.fr.find((x) => x.id === m.id);
            exige(fr && fr.sujet !== m.sujet && !t.includes(fr.texte.split('\n')[0]), `B7 ${n} : sujet ou titre resté en français`);
          }
        }
        // B10 (1er déc. soir — Julien a rejeté plusieurs versions pour « trop de texte ») : la phrase sous le titre est
        // UNE phrase courte. (18 déc.) Le kit de Julien porte des phrases jusqu'à 30 mots (« Nouvelle connexion détectée ») :
        // 32 mots au plus en français, 36 ailleurs — jamais un paragraphe ; un chapitre : un titre de 3 mots, une phrase de 6 ; le pied tient en 2 lignes (+ les mentions
        // de l'éditeur, si elles sont remplies) ; la facture d'un vendeur porte SON message, jamais raccourci.
        if (!m.marque) {
          const mots = (x) => dec(x.replace(/<[^>]+>/g, ' ')).replace(/&nbsp;|\u00a0/g, ' ').split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;
          const phrase = (/data-vv="phrase"[^>]*>([\s\S]*?)<\/p>/.exec(h) || [])[1] || '';
          exige(mots(phrase) <= (l === 'fr' ? 32 : 36), `B10 ${n} : la phrase sous le titre fait ${mots(phrase)} mots (32 au plus)`);
          for (const c of h.matchAll(/data-vv="chapitre"[^>]*>([\s\S]*?)<img/g)) {
            const t2 = (/<h2[^>]*>([\s\S]*?)<\/h2>/.exec(c[1]) || [])[1] || '', p2 = (/<p[^>]*>([\s\S]*?)<\/p>/.exec(c[1]) || [])[1] || '';
            exige(mots(t2) <= 3 && mots(p2) <= 6, `B10 ${n} : chapitre trop long (${mots(t2)} + ${mots(p2)} mots ; 3 + 6 au plus)`);
          }
          const piedP = (sansOutlook.split(PIED)[1] || '').split('</p>')[0];
          exige((piedP.match(/<br>/g) || []).length <= 1 + (piedP.includes('SIRET') ? 1 : 0), `B10 ${n} : le pied fait plus de 2 lignes`);
        }
        // B8
        const pied = sansOutlook.includes(coupe) ? sansOutlook.slice(sansOutlook.indexOf(coupe)) : '';
        // (31 déc.) La facture d'un vendeur : SON nom (la case « Vendu par ») ; VRM seulement dans le mot de la case noire
        // (la carte approuvée) et au pied (« VRM · vrm.center »), nulle part ailleurs.
        const horsMarqueVrm = (x) => x.replace(/xmlns:[a-z]="[^"]*"/g, '').replace(/<div data-carte="logo"[^>]*>VRM<\/div>/, '').replace(/(data-carte="pied"[^>]*>)VRM · (<a [^>]*>vrm\.center<\/a><\/p>)/, '$1$2');
        exige(m.marque ? !/VRM/.test(horsMarqueVrm(h)) && /data-carte="boutique"[^>]*>[^<\s]/.test(h) : (/^[^>]*>VRM\.center(<br>|<\/p>)/.test(pied) && /^VRM\.center$/m.test(t.split('\n—\n')[1] || '')), `B8 ${n} : ${m.marque ? 'VRM nommé dans la facture d’un vendeur ailleurs qu’au pied' : 'qui envoie (VRM.center) absent du pied'}`);
        if (!m.marque) exige(/section=notifications/.test(pied) === (FACULTATIFS.has(m.id) || m.facultatif === true), `B8 ${n} : « Gérer mes e-mails » ${(FACULTATIFS.has(m.id) || m.facultatif === true) ? 'absent d’un e-mail facultatif' : 'sur un e-mail obligatoire'}`);
      }
    }
    return f;
  }

  // B9 — le lien de preuve d'adresse renvoyé vers la boîte n'est jamais pris pour une vente :
  // email-inbound.js reconnaît son sujet dans les cinq langues.
  const PA = await import(pathToFileURL(path.join(RACINE, 'api/_lib/preuve-adresse.js')).href);
  const inbound = require('fs').readFileSync(path.join(RACINE, 'api/email-inbound.js'), 'utf8');
  // (18 déc.) le sujet français au vouvoiement est reconnu par une regex insensible à la casse de email-inbound.js.
  const reconnus = (PA.SUJETS_PREUVE || []).filter((x) => /confirme ton adresse/i.test(x) || (/^Confirmez votre adresse de réception VRM$/.test(x) && inbound.includes('confirmez votre adresse de r[ée]ception VRM')) || inbound.includes(x));
  const fautesB9 = (PA.SUJETS_PREUVE || []).length === 5 && reconnus.length === 5 ? [] : ['B9 email-inbound.js ne reconnaît pas les cinq sujets du lien de preuve d’adresse'];
  const fautes = regles(parLangue);
  fautes.push(...fautesB9);
  for (const x of fautes) console.error('❌ ' + x);
  const n = LANGUES.reduce((s, l) => s + parLangue[l].length, 0);
  if (!fautes.length) console.log(`✅ ${parLangue.fr.length} e-mails × ${LANGUES.length} langues (${n} rendus) : forme commune, un bouton à toute épreuve (VML), texte brut, aucun pixel, montants tels quels, sujets ≤ 70, cinq langues complètes, qui envoie`);
  let rouge = fautes.length;

  if (process.argv.includes('--mutations')) {
    const muter = (fn) => Object.fromEntries(LANGUES.map((l) => [l, parLangue[l].map((m) => fn({ ...m }, l))]));
    const T2 = JSON.parse(JSON.stringify(MT.TEXTES_MAIL));
    const mutations = [
      ['B1 forme commune retirée', () => regles(muter((m) => (m.id === 'preuve' ? { ...m, html: m.html.split('data-vv="carte"').join('data-x="carte"') } : m)))],
      ['B2 deux boutons', () => regles(muter((m) => (m.id === 'essai-j1' ? { ...m, html: m.html.replace(/(<td data-vv="plein"[\s\S]*?<\/td>)/, '$1$1') } : m)))],
      ['B2 bouton VML d’Outlook retiré', () => regles(muter((m) => (m.id === 'bilan' ? { ...m, html: m.html.replace(/<!--\[if mso\]><v:roundrect[\s\S]*?<!\[endif\]-->/g, '') } : m)))],
      ['B3 texte brut vide', () => regles(muter((m) => (m.id === 'mail-essai' ? { ...m, texte: '' } : m)))],
      ['B10 phrase trop longue', () => regles(muter((m) => (m.id === 'cycle-impaye-j0' ? { ...m, html: m.html.replace(/(data-vv="phrase"[^>]*>)/, '$1Le prélèvement n’est pas passé, règle-le en un toucher pour garder VRM, puis relis ta facture, vérifie ta carte, ouvre ton espace, regarde tes ventes et tes colis, et reviens quand tu veux. ') } : m)))],
      ['B4 logo en image remis', () => regles(muter((m) => (m.id === 'cycle-impaye-j0' ? { ...m, html: m.html.replace('</h1>', '</h1><img src="https://vrm.center/mails/vrm-logo-plaque.png" width="88" height="30" alt="VRM" style="display:block">') } : m)))],
      ['B4 pixel espion', () => regles(muter((m) => (m.id === 'demande' ? { ...m, html: m.html.replace('</body>', '<img src="https://suivi.exemple.test/o.gif" width="1" height="1" alt=""></body>') } : m)))],
      ['B5 montant changé (bilan)', () => regles(muter((m) => (m.id === 'bilan' ? { ...m, texte: m.texte.split(MT.eurosMail(1842.5, 'fr')).join(MT.eurosMail(1842, 'fr')) } : m)))],
      ['B5 montant inventé', () => regles(muter((m) => (m.id === 'essai-j6' ? { ...m, texte: m.texte + '\nPrix : 16,99 €' } : m)))],
      ['B6 sujet trop long', () => regles(muter((m) => (m.id === 'avis' ? { ...m, sujet: m.sujet + ' — '.repeat(30) } : m)))],
      ['B7 clé allemande absente', () => { const T = JSON.parse(JSON.stringify(T2)); delete T.de['bilan.bouton']; return regles(parLangue, T); }],
      ['B7 sujet resté en français', () => regles(muter((m, l) => (m.id === 'essai-j3' && l === 'it' ? { ...m, sujet: parLangue.fr.find((x) => x.id === 'essai-j3').sujet } : m)))],
      ['B7 trou pas rempli', () => regles(muter((m) => (m.id === 'demande' ? { ...m, texte: m.texte + ' {quand}' } : m)))],
      ['B8 signature retirée', () => regles(muter((m) => (m.id === 'supprime' ? { ...m, html: m.html.replace(/(data-vv="pied"[^>]*>)VRM\.center/, '$1') } : m)))],
      ['B1 forme de la facture retirée', () => regles(muter((m) => (m.id === 'facture' ? { ...m, html: m.html.split('data-carte="heros"').join('data-x="heros"') } : m)))],
      ['B2 lien d’action dans la facture sans lien signé', () => regles(muter((m) => (m.id === 'avoir' ? { ...m, html: m.html.replace('<p class="k-gris" data-carte="pied"', '<a href="https://exemple.test/x">Voir</a><p class="k-gris" data-carte="pied"') } : m)))],
      ['B4 logo de la facture remis en image', () => regles(muter((m) => (m.id === 'facture' ? { ...m, html: m.html.replace(/<div data-carte="logo"[^>]*>VRM<\/div>/, '<img data-carte="logo" src="https://vrm.center/logo-vrm-mail.png" width="74" height="20" alt="VRM">') } : m)))],
      ['B5 montant de la facture changé', () => regles(muter((m) => (m.id === 'facture' ? { ...m, html: m.html.replace(/(data-carte="montant"[^>]*>)89,90/, '$189,00') } : m)))],
      ['B8 VRM dans la case du vendeur', () => regles(muter((m) => (m.id === 'avoir' ? { ...m, html: m.html.replace(/(data-carte="boutique"[^>]*>)/, '$1VRM ') } : m)))],
      ['B8 VRM dans la facture', () => regles(muter((m) => (m.id === 'facture' ? { ...m, html: m.html.replace('</body>', '<p style="margin:0">Envoyé par VRM</p></body>') } : m)))],
    ];
    for (const [nom, fn] of mutations) {
      const k = fn().length;
      if (k) console.log(`✅ mutation « ${nom} » : vue (${k})`);
      else { console.error(`❌ mutation « ${nom} » : passe inaperçue`); rouge++; }
    }
  }
  if (rouge) { console.error(`❌ ${rouge} rouge(s)`); process.exit(1); }
  console.log('OK : les e-mails de VRM sont beaux, clairs, courts et pareils, dans les cinq langues.');
})().catch((e) => { console.error('❌ l’audit a levé :', e && e.stack); process.exit(1); });

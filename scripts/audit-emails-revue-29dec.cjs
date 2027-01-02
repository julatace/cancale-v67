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
    const l = V.ventesEmailSites({ sites: V.SITES_EMAIL, lignes: [ligne({ id: 'vente_email_ebay_c12_11111_11111', commande: '12-11111-11111', venduLe: '2026-10-20T10:00:00Z' })], ebay: [], maintenant: now });
    const vendu = typeof V.venduDe === 'function' ? V.venduDe(l) : V.pourVendu(l.sures);
    verifie('A1 vente e-mail de plus de 60 j toujours dans VENDU', vendu.length === 1 && vendu[0].prix === '80', JSON.stringify(vendu));
    const c = V.colisEmailAEnvoyer(l);
    verifie('A1b … mais plus « à envoyer »', c && c.total === 0 && V.aMontrer(l).length === 0, JSON.stringify(c));
  }
  // A2 (#1 #35) la même vente rangée sous `_c` et `_a` ⇒ une seule vente ; l'annulation de `_a` défait `_c`
  {
    const a = ligne({ id: 'vente_email_ebay_c12_34567_89012', commande: '12-34567-89012', annonce: '234567890123' });
    const b = ligne({ id: 'vente_email_ebay_a234567890123', commande: '', annonce: '234567890123' });
    const l = V.ventesEmailSites({ sites: V.SITES_EMAIL, lignes: [a, b], ebay: [], maintenant: now });
    verifie('A2 une vente, pas deux (identité commande/annonce)', l.sures.length === 1 && V.pourVendu(l.sures).length === 1, String(l.sures.length));
    const bAnnulee = { ...b, vente: 'false', ev: { annulation: '2026-12-11' } };
    const l2 = V.ventesEmailSites({ sites: V.SITES_EMAIL, lignes: [a, bAnnulee], ebay: [], maintenant: now });
    verifie('A2b une annulation qui ne porte que l\'annonce défait la vente', l2.sures.length === 0, String(l2.sures.length));
    const c2 = ligne({ id: 'vente_email_ebay_c12_22222_22222', commande: '12-22222-22222', annonce: '234567890123' });
    const l3 = V.ventesEmailSites({ sites: V.SITES_EMAIL, lignes: [a, c2, b], ebay: [], maintenant: now });
    verifie('A2c annonce seule portée par deux commandes : rien deviné, hors totaux', l3.sures.length === 2 && l3.aConfirmer.length === 1, `${l3.sures.length}/${l3.aConfirmer.length}`);
  }
  // A3 (#7) eBay : la commande B d'une annonce à 2 exemplaires, l'objet capté par la commande A, reste comptée
  {
    const b = ligne({ id: 'vente_email_ebay_c12_22222_22222', commande: '12-22222-22222', annonce: '234567890123' });
    const l = V.ventesEmailSites({ sites: V.SITES_EMAIL, lignes: [b], ebay: [{ orderId: '12-11111-11111', lineItems: [{ legacyItemId: '234567890123' }] }], maintenant: now });
    const vue = l.aConfirmer.find((x) => x.commande === '12-22222-22222');
    verifie('A3 commande eBay lue, objet capté par une autre commande : visible « à confirmer », jamais cachée', !l.sures.length && !!vue && vue.peutEtreDeja === true, JSON.stringify(l).slice(0, 160));
    const l2 = V.ventesEmailSites({ sites: V.SITES_EMAIL, lignes: [b], ebay: [{ orderId: '12-22222-22222', lineItems: [] }], maintenant: now });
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
    // (31 déc.) Fermé SANS être caché ⇒ écarté ; CACHÉ (décision du 30 déc., src/plateformesVisibles.js) ⇒ « rien ne sort d'un total ».
    verifie('A5 importeesVendu écarte les sites fermés (`horsTotauxPour`)', !!m && /!\(x && x\.site && horsTotauxPour\(x\.site\)\)/.test(m[1]), m ? m[1].slice(0, 120) : 'absente');
    { const po = require('fs').readFileSync(require('path').join(__dirname, '..', 'src', 'plateformesOuvertesApp.js'), 'utf8'), h = /export const horsTotauxPour = \(site, proprio = ETAT\.proprio\) => (\{[^\n]*\});/.exec(po);
      const regle = h ? new Function('site', 'proprio', 'plateformePO', 'plateformeCachee', 'ouvertesPour', h[1].slice(1, -1)) : null, jouer = (s, cachees, ouv) => regle(s, false, (x) => x, (x) => cachees.includes(x), () => ouv);
      verifie('A5b un site caché reste dans les totaux ; fermé sans être caché en sort ; ouvert y est', !!regle && jouer('leboncoin', ['leboncoin'], ['vinted']) === false && jouer('leboncoin', [], ['vinted']) === true && jouer('ebay', [], ['vinted', 'ebay']) === false, h ? h[1] : 'absente'); }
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

  // ── C. L'écran E-mails dans la langue choisie (#3 #4 #5 #8 #9 #25 #27 #46 #47 #50) ─────────────
  {
    globalThis.__vrmBancLangues = true;
    const I = await imp('src/i18n/index.js');
    try { const FRD = await imp('src/i18n/langues/fr.js'); I.ajouterSourceApp(FRD.default || FRD.fr || FRD); } catch (e) { verifie('C le dictionnaire français se charge', false, String(e).slice(0, 120)); }
    const A = await imp('src/emailsApercu.js');
    const J = await imp('src/journalEmail.js');
    const RE = await imp('src/receptionEmail.js');
    const now = Date.parse('2026-12-20T12:00:00Z');
    const collecteur = { etat: 'succes', dernierPassage: '2026-12-20T11:58:00Z', dernierSucces: '2026-12-20T11:58:00Z' };
    // C0 (#9) le collecteur commun tourne, mais rien de CE vendeur depuis 12 jours ⇒ jamais « oui »
    const r12 = A.reponseReception({ collecteur, dernierEmail: '2026-12-08T10:00:00Z' }, now);
    verifie('C0 collecteur actif + aucun e-mail du vendeur depuis 12 j ⇒ pas « oui »', r12.etat !== 'oui', r12.etat + ' · ' + r12.titre);
    verifie('C0b collecteur actif + e-mail récent ⇒ « oui »', A.reponseReception({ collecteur, dernierEmail: '2026-12-20T11:00:00Z' }, now).etat === 'oui');
    // C0c (#46) le pluriel accorde le possessif et l'adjectif
    const gc = A.gestesEmails({ d: { adresses: [{ adresse: 'a@x.fr', comptes: [], declaree: true }, { adresse: 'b@x.fr', comptes: [], declaree: true }], emails: [] }, quarantaine: [], preuves: { cloisonnee: true, adresses: {} } });
    const conf = gc.find((g) => g.k === 'confirmer'), cpt = gc.find((g) => g.k === 'compte');
    verifie('C0c « 2 adresses pas encore confirmées : leurs e-mails »', !!conf && /2 adresses pas encore confirmées : leurs e-mails/.test(conf.phrase), conf && conf.phrase);
    verifie('C0c2 « 2 adresses sans leur compte » (le possessif suit le nombre)', !!cpt && /2 adresses sans leur compte/.test(cpt.phrase), cpt && cpt.phrase);
    // C0d (#36) « au moins » quand la route a d'autres e-mails
    const gv = A.gestesEmails({ d: { adresses: [{ adresse: 'a@x.fr', comptes: [{ id: 1 }] }], emails: [{ etat: 'a-verifier' }], plus: true }, quarantaine: [], preuves: { cloisonnee: false } });
    verifie('C0d « à vérifier » partiel dit « au moins »', gv.some((g) => g.k === 'verifier' && /au moins/i.test(g.phrase)), JSON.stringify(gv.map((g) => g.phrase)));
    if (typeof I.appliquerLangue === 'function') await I.appliquerLangue('en');
    verifie('C1 la langue de banc est l\'anglais', I.langueCourante() === 'en', I.langueCourante());
    const FR = /(\b(tes|ton|ta|pas encore|à vérifier|reçu|rangé|Gardé|Ouvrir|Aucune|Rien|réessaie|Bordereau|Colis|Achat|Vente|il y a)\b|e-mails?\b)/i;
    const textes = [];
    const pousse = (nom, t) => textes.push([nom, String(t || '')]);
    const rep = A.reponseReception({ collecteur, dernierEmail: '2026-12-20T11:56:00Z' }, now);
    pousse('reponse.titre', rep.titre); pousse('reponse.phrase', rep.phrase);
    for (const g of A.gestesEmails({ d: { adresses: [{ adresse: 'a@x.fr', comptes: [] }], emails: [{ etat: 'a-verifier' }] }, quarantaine: [], preuves: { cloisonnee: false } })) { pousse('geste.' + g.k, g.phrase); pousse('bouton.' + g.k, g.bouton); }
    const f = A.ceQueVrmAFait({ emails: [{ etat: 'integre', type: 'bordereau' }, { etat: 'integre', type: 'suivi' }, { etat: 'erreur', type: 'achat' }, { etat: 'integre', type: 'newsletter' }] });
    for (const l of f.lignes) pousse('fait.' + l.k, l.phrase);
    const lec = J.lectureEmail({ etat: 'a-verifier', subject: 'X', from: 'no-reply@vinted.fr', resume: { v: 1, t: 'bordereau', tx: '123', pdf: 0, av: 'sans-pdf' } });
    pousse('journal.quoi', lec.quoi); pousse('journal.raison', lec.raison); pousse('journal.geste', lec.geste);
    pousse('journal.etat', J.ETATS_JOURNAL.verifier.mot);
    pousse('journal.filtres', (typeof J.filtresType === 'function' ? J.filtresType() : J.FILTRES_TYPE).map((x) => x[1]).join(' | '));
    pousse('reception.destination', RE.destinationEmail({ etat: 'erreur', type: 'achat' }));
    pousse('reception.type', RE.typesEmail.bordereau);
    const fautes = textes.filter(([, t]) => FR.test(t));
    verifie('C2 Aperçu, Journal et réception sans français en anglais', fautes.length === 0, fautes.map(([n, t]) => n + '=« ' + t.slice(0, 70) + ' »').join(' ; '));
    verifie('C3 (#25) une erreur dit qu\'elle revient toute seule, comme le Journal', /on its own/i.test(RE.destinationEmail({ etat: 'erreur' })), RE.destinationEmail({ etat: 'erreur' }));
    await I.appliquerLangue('fr');
    // C4 les écrans : chaînes en dur retirées
    const rec = sansCommentaires(lire('src/ReceptionEmails.jsx'));
    verifie('C4 (#8) « rien à faire » exige des preuves LUES (pas su ≠ rien)', /preuves!=null/.test(rec.replace(/\s/g, '')) && /data-apercu-preuves="pas-su"/.test(rec));
    verifie('C4b (#27) ReceptionEmails sans libellés ni pannes en dur', !/'Rangé'|'Pas encore mesuré'|quoi="La réception/.test(rec));
    const jr = sansCommentaires(lire('src/JournalEmails.jsx'));
    verifie('C4c (#27 #47) Journal : segments, date et couverture par tr()', !/\['', 'Tout'\]|'date non lue'|quoi="Le journal|emails\.texte4/.test(jr));
    const esp = sansCommentaires(lire('src/EspaceEmails.jsx'));
    verifie('C4d (#50) onglets E-mails par tr()', !/"Aperçu · Réception"|"Adresses"/.test(esp));
    const rg = sansCommentaires(lire('src/ecrans/Reglages.jsx'));
    const em = rg.slice(rg.indexOf('const PREUVE_LIGNE'), rg.indexOf('function ConnexionsSetting'));
    const enDur = ["t: 'lien expiré'", '>Mes adresses de réception<', ">Bloqué<", '>Configurer<', '>Retirer<', '+ Ajouter une adresse', 'Les ajouter toutes', 'Comprendre les adresses et le transfert', 'email{v.n>1', "} jours`"].filter((x) => em.includes(x));
    verifie('C5 (#5 #48) l\'onglet Adresses passe par tr()', enDur.length === 0, enDur.join(' · '));
    const ra = sansCommentaires(lire('api/email-rattacher.js'));
    verifie('C6 (#24) plus de chemin « Réglages → Mes adresses de réception » dans les refus', !/Réglages → Mes adresses de réception/.test(ra));
    verifie('C6b (#24) le refus est rédigé par l\'app d\'après sa raison', /function messagePreuve\(/.test(rg) && /RAISONS_PREUVE/.test(rg));
  }

  // ── D. Boîte, navigation, serveur (#11 #12 #13 #14 #15 #17 #18 #19 #20 #21 #22 #23 #28 #29 #30 #31 #32 #33 #34) ──────
  {
    const ra = sansCommentaires(lire('api/email-rattacher.js')).replace(/\s+/g, ' ');
    verifie('D1 (#29) « compte=1&lire=… » passe par la porte de l\'offre', /&& !req\.query\.lire;/.test(ra) && /if \(q\.lire && !porte\.droits\)/.test(ra));
    // D2 (#31) la dernière page du journal est DITE, jamais redonnée comme une suite — exécuté
    const RE = await imp('api/_lib/reception-email.js');
    const lignesJ = Array.from({ length: 60 }, (_, i) => ({ id: 'email_reception_' + i, at: new Date(Date.UTC(2026, 11, 20) - i * 6e4).toISOString(), etat: 'integre', type: 'suivi', subject: 's', from: 'no-reply@vinted.fr' }));
    const fetcher = async (u) => ({ ok: true, status: 200, headers: { get: () => null }, json: async () => (/id=eq\.vrm_emails_lus/.test(u) ? [] : /select=id,at/.test(u) || /select=id%2Cat/.test(u) ? lignesJ : lignesJ), text: async () => '[]' });
    let rp = null; try { rp = await RE.lireJournalEmail({ owner: '11111111-1111-1111-1111-111111111111', url: 'https://x', headers: {}, fetcher, page: 99, parPage: 50 }); } catch (e) { rp = { erreur: String(e) }; }
    verifie('D2 (#31) page demandée au-delà du plafond ⇒ suite faux', rp && rp.suite === false, JSON.stringify(rp && { page: rp.page, suite: rp.suite, plafond: rp.plafond, erreur: rp.erreur }));
    const bx = sansCommentaires(lire('src/BoiteEmails.jsx'));
    const bxs = bx.replace(/\s+/g, ' ');
    verifie('D2b (#31) le client s\'arrête sur une page redonnée', /Number\(r\.json\.page\) !== page/.test(bxs));
    verifie('D3 (#11) les nombres des pastilles sont ceux du compte choisi', /nombres\.current\.compte !== compteDesNombres/.test(bxs));
    verifie('D4 (#12 #13) la demande d\'ailleurs est servie puis éteinte ; « adresses » déplie les réglages', /const servirDemande/.test(bxs) && /d\.vers === 'adresses' \|\| d\.vers === 'journal'\) setVoirReglages\(true\); else d\.on = false/.test(bxs) && /demande=\{\(\)=>DEMANDE_ADRESSES\}/.test(lire('src/App.jsx')));
    const relier = bxs.slice(bxs.indexOf("vue === 'relier' ?"), bxs.indexOf("vue === 'relier' ?") + 400);
    verifie('D5 (#14) « Relier ma boîte » a son entrée d\'historique (retour du système ⇒ la boîte)', /<FermeAuRetour fermer=\{\(\) => setVue\('boite'\)\}/.test(relier));
    verifie('D6 (#15) « Non lus » partiel porte « + » comme « À traiter »', /\(k === 'atraiter' \|\| k === 'nonlus'\) && N\.plus/.test(bxs));
    verifie('D7 (#17) « Sélectionner » ferme l\'e-mail ouvert (un seul plein)', /setFeuille\(false\); setOuvert\(''\); serie\.ouvrir\(\)/.test(bxs));
    verifie('D8 (#18) la vue « Tout » (par nature) dit le jour', /heureOuJour\(dateEmail\(e\), useContext\(JourDansLigne\)\)/.test(bxs) && /<JourDansLigne\.Provider value=\{groupes\.some/.test(bxs));
    verifie('D9 (#19) le bouton « Vérifier les adresses » échappe au revert-layer', /:not\([^)]*\.vrm-mail-compte-a-verifier \*\)/.test(lire('src/emails-mail.css')));
    verifie('D10 (#20) boîte vide : « Relier ma boîte » une seule fois', /large && !videRelier \?/.test(bxs) && /!large && pages !== undefined && !videRelier/.test(bxs));
    verifie('D11 (#21 #23) chaque identité une fois, plus de phrase de vingt mots', /new Set\(relies\.map/.test(bxs) && !/emails\.relieAucunColis/.test(bxs));
    const meta = bxs.slice(bxs.indexOf('data-boite-meta'), bxs.indexOf('data-boite-meta') + 600);
    verifie('D12 (#22) la ligne du bas ne redit ni la date ni le compte', !/quandLong/.test(meta) && !/e\.compte\.nom/.test(meta));
    const inb = sansCommentaires(lire('api/email-inbound.js')).replace(/\s+/g, ' ');
    verifie('D13 (#28) une adresse VRM lue dans les en-têtes garde la vérification de signature', /parEntetes: !enveloppe\.length/.test(inb) && (inb.match(/\(!unique \|\| unique\.parEntetes\) && !req\.__ownerForce/g) || []).length === 2);
    verifie('D14 (#30) la facture n\'est pas relue entière pour savoir si elle existe', /select=id,number:data->>number,status:data->>status/.test(inb));
    verifie('D15 (#32) N° « pas su » ⇒ 503, jamais une erreur avalée', /typeof lecteurN !== 'function'\) \{ await ko503\(\); return true; \}/.test(inb));
    verifie('D16 (#33) la naissance d\'une vente est un état de la ligne, rejouable', /nouvelle = !cur \|\| cur\.effets === 'attente'/.test(inb) && /effets: 'faits'/.test(inb));
    // D17 (#34) les gestes lu / non lu partent dans l'ordre des touchers, un à la fois — exécuté
    const EL = await imp('src/emailsLusEcriture.js');
    const journal = []; let enCours = 0, maxEnCours = 0; let ligneLus = null;
    const f2 = async (u, o = {}) => {
      enCours++; maxEnCours = Math.max(maxEnCours, enCours); await new Promise((r) => setTimeout(r, 5));
      try {
        if (!o.method) return { ok: true, status: 200, json: async () => (ligneLus ? [{ id: 'vrm_emails_lus', data: ligneLus }] : []) };
        const corps = JSON.parse(o.body); const d = Array.isArray(corps) ? corps[0].data : corps.data; journal.push(o.method); ligneLus = d;
        return { ok: true, status: 201, json: async () => [{ id: 'vrm_emails_lus' }] };
      } finally { enCours--; }
    };
    const opt = { url: 'https://x', entetes: () => ({}), avecOwner: (x) => x, owner: 'u1', cloisonne: true, fetcher: f2 };
    await Promise.all([EL.ecrireEmailsLus([{ k: 'nonlu', id: 'email_reception_a', at: '2026-12-20T10:00:00Z' }], opt), EL.ecrireEmailsLus([{ k: 'lu', id: 'email_reception_a', at: '2026-12-20T10:00:00Z' }], opt)]);
    verifie('D17 (#34) une écriture à la fois', maxEnCours === 1, 'en même temps : ' + maxEnCours);
  }

  // ── E. Mineurs (#38 #39 #41 #44 #52) ────────────────────────────────────────────────────────────────────────────────
  {
    const inb = sansCommentaires(lire('api/email-inbound.js')).replace(/\s+/g, ' ');
    const cf = inb.slice(inb.indexOf('export function cleFinalisation'), inb.indexOf('export function cleFinalisation') + 400);
    verifie('E1 (#39) le versement prend LE n° de transaction unique (txDuTexteEmail), jamais le premier', /txDuTexteEmail\(texte\)/.test(cf));
    const off = inb.slice(inb.indexOf("LE MONTANT DE L'OFFRE") > 0 ? inb.indexOf('const montant = (textAll.match(/offre') : 0);
    verifie('E2 (#38) plus de repli « premier € du message » pour une offre', !/\|\| \(textAll\.match\(\/\(\\d\+\[,\.\]\?\\d\*\)\\s\*€\/\) \|\| \[\]\)\[1\]/.test(inb));
    const bx = sansCommentaires(lire('src/BoiteEmails.jsx')).replace(/\s+/g, ' ');
    verifie('E3 (#41) liste vide : la rubrique avant le compte', /aVerif && !rubrique && !tri \? 'rien-a-verifier' : rubrique \|\| tri \? 'rubrique-vide' : adresse \? 'compte-vide'/.test(bx));
    verifie('E4 (#44) plus de point sur « Comptes à relier »', !/n-mail-arelier-point/.test(bx));
    verifie('E5 (#52) « Tout marquer lu » remet le compteur des non-lus à ce qui reste', /setToutLuJusqua\(pages\.dernierAt\)/.test(bx));
  }

  console.log(`audit-emails-revue-29dec : ${ok} vert(s), ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });

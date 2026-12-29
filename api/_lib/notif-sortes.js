// ═══ LES SORTES DE NOTIFICATIONS ET `rediger` (sortis de api/_lib/notif-redaction.js le 24 déc., tels quels) ═══
// Pourquoi un fichier à part : l'app n'appelle `rediger` qu'à la demande (aperçus des notifications), alors que le
// reste de la règle de rédaction (coupes, dates en clair, textes groupés) part au démarrage. Réunies dans le même
// fichier, les sortes, leurs textes en cinq langues et leurs fabriques (argent-notif, colis-rappel-textes) partaient
// au démarrage avec lui (~10 Ko compressés, budget-vitesse). Le serveur et les audits les lisent toujours par
// api/_lib/notif-redaction.js (réexport) : aucun texte, aucune règle n'a changé.
// ⚠️ Import circulaire voulu (notif-redaction réexporte d'ici, ici on lit ses outils) : rien ne doit lire un de ces
// outils au CHARGEMENT de ce fichier, seulement dans une fonction.
import { CORPS_MAX, NOM_COURT_MAX, PLATEFORME_COURTE, TITRE_MAX, TXT, avantClair, couperMot, dateClaire, dureeLangue, espaces, heureTexte, joindre, langueNotif, montantClair, nomCourt, partsParis, sansIdentifiant, str } from './notif-redaction.js';
import { redigerBilanMois, redigerSeuil, redigerBilanSemaine } from './argent-notif.js';   // (15 nov., lot argent-plus) · (7 déc.) + la semaine
import { redigerColisMatin, redigerResumeSoir } from './colis-rappel-textes.js';   // (7 déc., lot notifs-serveur)
import { redigerFinFavoris, redigerFinLot, redigerFavoriEnvoye, redigerAchatsOutil } from './fin-lot-textes.js';   // (23 déc., ext. 5.791) la fin d'un lot
import { redigerGestesAuto } from './gestes-auto-textes.js';   // (23 déc.) ce que VRM a fait seul

// Un titre « fait · objet » : l'objet n'y entre que s'il tient en 40 caractères ;
// sinon le fait seul (l'objet descend dans le corps). `brut` (le titre de l'annonce) :
// le nom court prend toute la place qui reste (« Vendu 62 € · Nike Air Max 1 blanche
// T42 » garde la marque, « Offre de 55 € · 9060 vert/blanc T38 » la retire).
function titreAvecObjet(fait, objet, brut = '') {
  const place = TITRE_MAX - fait.length - 3;
  const o = brut ? nomCourt(brut, place >= 12 ? place : NOM_COURT_MAX) || objet : objet;
  const t = o ? `${fait} · ${o}` : fait;
  return t.length <= TITRE_MAX ? { title: t, reste: '' } : { title: couperMot(fait, TITRE_MAX), reste: objet };
}
const num = (n) => { const s = str(n).trim(); return /^[A-Za-z]?\d{1,6}$/.test(s) ? `N°${s.toUpperCase()}` : ''; };

// ── LES SORTES ──────────────────────────────────────────────────────────────
const SORTES_BASE = {
  // (15 nov., lot argent-plus) Le bilan de fin de mois et un seuil de l'année (api/_lib/argent-notif.js) :
  // les données viennent des règles (src/bilanFinMois.js, src/alertesSeuils.js), les mots d'ici.
  bilanMois: (d, T, ctx) => redigerBilanMois(d, { langue: ctx.langue, max: CORPS_MAX }),
  // (7 déc., fix-mails-bilan-masse) La notification du dimanche : le geste (colis à envoyer) d'abord, 5 langues.
  bilanSemaine: (d, T, ctx) => redigerBilanSemaine(d, { langue: ctx.langue, max: CORPS_MAX }),
  seuil: (d, T, ctx) => redigerSeuil(d, { langue: ctx.langue }),
  // Un compte relié pour la première fois. `comptes` : [{ plateforme, nom }] — le
  // nom est SON pseudo (le compte du vendeur, jamais un acheteur) ; sans nom, la
  // plateforme (« Ton compte Vestiaire est relié »), jamais l'identifiant.
  compteRelie: (d, T) => {
    const l = (Array.isArray(d.comptes) ? d.comptes : []).filter(Boolean);
    if (!l.length) return null;
    const nomDe = (c) => { const n = sansIdentifiant(espaces(c.nom), { strict: true }).slice(0, 24); return n && !/^\d+$/.test(n) ? n : ''; };
    if (l.length === 1) {
      const c = l[0], n = nomDe(c), p = PLATEFORME_COURTE[c.plateforme] || '';
      const t = n ? T.compteNomme(n) : T.compteSansNom(p);
      return { title: t.length <= TITRE_MAX ? t : (n ? couperMot(n, TITRE_MAX) : T.compteSansNom(p)), body: joindre(n ? p : '', T.compteCorps), ligne: n || p };
    }
    const noms = l.slice(0, 3).map((c) => nomDe(c) || PLATEFORME_COURTE[c.plateforme] || '').filter(Boolean);
    const reste = l.length - Math.min(3, l.length);
    return { title: T.comptesN(l.length), body: T.comptesCorps(noms.join(', ') + (reste > 0 ? ` +${reste}` : '')), ligne: noms.join(', ') };
  },
  // Une vente Vinted (e-mail « Ton article s'est vendu »). Le compte : SON pseudo.
  vendu: (d, T, ctx) => {
    const a = nomCourt(d.article), e = montantClair(d.prix, ctx.langue);
    const { title, reste } = titreAvecObjet(T.vendu(e), a, d.article);
    return { title, body: joindre(reste, espaces(d.compte).slice(0, 24), d.verification ? T.venduVerif : d.ailleurs ? T.venduAilleurs : T.venduCorps), ligne: joindre(e, a) };
  },
  // « Vendu 62 € · Nike Air Max 1 / N°215 · touche pour saisir ton prix d'achat. »
  // `ventes` : [{ num, eur, titre }] — le N° vient de la fiche (par identité).
  prixAchat: (d, T, ctx) => {
    const l = (Array.isArray(d.ventes) ? d.ventes : []).filter(Boolean);
    if (!l.length) return null;
    if (l.length === 1) {
      const v = l[0], n = num(v.num), a = nomCourt(v.titre), e = montantClair(v.eur, ctx.langue);
      const { title, reste } = titreAvecObjet(T.vendu(e), a || n, v.titre);
      const nCorps = n && !title.includes(n) ? n : '';
      const geste = T.prixCorps(nCorps).replace(/^\s*·\s*/, '');
      return { title, body: joindre(reste && reste !== n ? reste : '', nCorps ? geste : geste.charAt(0).toUpperCase() + geste.slice(1)), ligne: joindre(e, a || n) };
    }
    const nums = l.slice(0, 3).map((v) => num(v.num)).filter(Boolean).join(', ') + (l.length > 3 ? '…' : '');
    return { title: T.prixN(l.length), body: T.prixNCorps(nums), ligne: nums };
  },
  // Le bordereau de retour d'un ACHAT : « À renvoyer : Autry donna ».
  retourAchat: (d, T, ctx) => {
    const a = nomCourt(d.article, TITRE_MAX - 14);
    return { title: couperMot(T.retourTitre(a), TITRE_MAX), body: T.retourCorps(avantClair(d.limite, ctx)), ligne: a };
  },
  // (15 nov., lot retours-suivi) Le colis d'un RETOUR d'achat, lu chez le transporteur (n° EXACT du
  // bordereau de retour) : « Retour déposé · Nike Air Max », « Retour livré au vendeur », puis le
  // remboursement d'un achat (e-mail « … a été remboursée ») : « Remboursé · 62 € ».
  retourDepose: (d, T) => {
    const a = nomCourt(d.article);
    const { title, reste } = titreAvecObjet(T.retourDepose, a, d.article);
    return { title, body: joindre(reste, T.retourDeposeCorps(espaces(d.transporteur).slice(0, 20))), ligne: a };
  },
  retourLivre: (d, T) => {
    const a = nomCourt(d.article);
    const { title, reste } = titreAvecObjet(T.retourLivre, a, d.article);
    return { title, body: joindre(reste, T.retourLivreCorps), ligne: a };
  },
  // (15 nov., lot retour-parfait) Le rappel d'un retour pas encore déposé : `quand` 'veille' (le soir,
  // « Retour à déposer avant demain 10 h ») ou 'jour' (le matin du dernier jour, « Dernier jour pour ton
  // retour » / « À déposer avant 10 h »). L'heure est celle LUE (Paris) ; sans heure lue, aucune n'est dite.
  retourRappel: (d, T, ctx) => {
    const a = nomCourt(d.article);
    const lm = Date.parse(str(d.limite));
    if (d.quand === 'jour') {
      const p = d.heure !== false && Number.isFinite(lm) ? partsParis(lm) : null;
      return { title: T.retourJour, body: joindre(T.retourJourCorps(p ? heureTexte(p.h, p.mi, ctx.langue) : ''), a), ligne: a };
    }
    const av = avantClair(d.heure === false && d.jour ? d.jour : d.limite, ctx);
    return { title: couperMot(T.retourVeille(av), TITRE_MAX), body: joindre(a, T.retourVeilleCorps), ligne: a };
  },
  // (23 nov., « Colis en danger ») Le colis d'une VENTE au point relais de l'acheteur, qui repart à la date LUE
  // chez le transporteur (api/_lib/colis-danger.js). Le jour en clair, jamais « demain » (lue plus tard).
  colisDanger: (d, T, ctx) => {
    const a = nomCourt(d.article);
    const dc = dateClaire(d.limite, { maintenant: ctx.maintenant, langue: ctx.langue, relatif: false });
    const { title, reste } = titreAvecObjet(T.danger, a, d.article);
    return { title, body: joindre(T.dangerCorps(dc ? dc.texte : ''), reste), ligne: a };
  },
  // (24 nov., lot suivi-ventes) Le colis d'une VENTE lu chez le transporteur : au point (le nom du point LU), retiré.
  envoiPoint: (d, T) => {
    const a = nomCourt(d.article);
    const { title, reste } = titreAvecObjet(T.envoiPoint, a, d.article);
    return { title, body: joindre(T.envoiPointCorps(espaces(d.lieu).slice(0, 40)), reste), ligne: a };
  },
  envoiRetire: (d, T) => {
    const a = nomCourt(d.article);
    const { title, reste } = titreAvecObjet(T.envoiRetire, a, d.article);
    return { title, body: joindre(reste, T.envoiRetireCorps), ligne: a };
  },
  rembourse: (d, T, ctx) => {
    const e = montantClair(d.montant, ctx.langue), a = nomCourt(d.article);
    const { title, reste } = titreAvecObjet(T.rembourse(e), a, d.article);
    return { title, body: joindre(reste, T.rembourseCorps), ligne: joindre(e, a) };
  },
  // Une offre reçue. Jamais le pseudo de l'acheteur. `juge` : { etat, prix } (le
  // copilote, reconnu AU TITRE seulement : « à vérifier »).
  offre: (d, T, ctx) => {
    const a = nomCourt(d.article), e = montantClair(d.montant, ctx.langue);
    const { title, reste } = titreAvecObjet(T.offre(e), a, d.article);
    const j = d.juge && typeof d.juge === 'object' ? d.juge : null;
    const conseil = j && j.etat === 'ambigu' ? T.conseilAmbigu : j && j.etat === 'unique' && montantClair(j.prix, ctx.langue) ? T.conseilPrix(montantClair(j.prix, ctx.langue)) : '';
    // (16 nov., lot vente-email-absente) UNE OFFRE VINTED N'EXPIRE PAS (Julien, 11 nov.) : seules
    // les offres Vestiaire expirent. L'échéance « expire dans 24 h » ne se dit que pour
    // `site: 'vestiaire'` — jamais par défaut (l'e-mail « Nouvelle offre » est celui de Vinted).
    const ech = str(d.site).toLowerCase() === 'vestiaire' ? T.expire24 : '';
    const corps = joindre(reste, conseil ? conseil.charAt(0).toUpperCase() + conseil.slice(1) : T.offreCorps, ech);
    // Le regroupement dit l'article (« 9060 vert/blanc T38 ») et, pour Vestiaire seulement,
    // l'échéance ; le montant seulement si l'article n'est pas lu.
    return { title, body: corps, ligne: [a || e, ech].filter(Boolean).join(', ') };
  },
  argent: (d, T, ctx) => {
    const e = montantClair(d.montant, ctx.langue), a = nomCourt(d.article);
    return { title: T.argent(e), body: joindre(a, espaces(d.compte).slice(0, 24), T.argentCorps), ligne: joindre(e, a) };
  },
  venduVestiaire: (d, T, ctx) => {
    const a = nomCourt(d.titre), e = montantClair(d.montant, ctx.langue);
    const { title, reste } = titreAvecObjet(T.venduVc, a, d.titre);
    return { title, body: joindre(reste, T.venduVcCorps(e, avantClair(d.limite, ctx))), ligne: joindre(a, e) };
  },
  // (10 déc., ventes-email-plateformes) Une vente Leboncoin, eBay ou Vestiaire reconnue dans SON e-mail (api/_lib/vente-email-classeur.js) :
  // « Nouvelle vente Vestiaire · 120 € », l'article, puis le geste (l'extension sur le site pour le détail et le bordereau).
  venduSite: (d, T, ctx) => {
    const site = PLATEFORME_COURTE[str(d.site)] || 'Vinted', a = nomCourt(d.titre), e = montantClair(d.montant, ctx.langue);
    return { title: T.venduSite(site, e), body: joindre(a, T.venduSiteCorps(site)), ligne: joindre(a, e) };
  },
  bordereau: (d, T, ctx) => {
    const n = num(d.numero), a = nomCourt(d.modele);
    return { title: T.bord(!!d.tamponne), body: joindre(n, a, T.bordCorps(avantClair(d.dateLimite, ctx), !!d.tamponne)), ligne: joindre(n, a) };
  },
  // Un message : l'article, jamais le pseudo de l'acheteur ; le compte = SON pseudo.
  message: (d, T) => {
    const a = nomCourt(d.paire);
    const { title, reste } = titreAvecObjet(T.message, a, d.paire);
    const ex = espaces(d.extrait);
    return { title, body: joindre(reste, espaces(d.compte).slice(0, 24), ex ? `« ${couperMot(ex, 50)} »` : T.messageCorps), ligne: a };
  },
  annulation: (d, T) => {
    const a = nomCourt(d.article);
    const { title, reste } = titreAvecObjet(T.annulation, a, d.article);
    return { title, body: joindre(reste, T.annulationCorps(d.raison ? couperMot(d.raison, 30) : '')), ligne: a };
  },  // (1er déc., bug-litige-email) L'acheteur a signalé un problème : Vinted SUSPEND la vente (api/_lib/litige-email.js).
  // L'échéance est celle LUE : l'instant écrit dans le sujet (`limite`, ISO), sinon « dans les 48 heures » du corps, sinon rien.
  // (11 déc., ebay-vendue-ailleurs-serveur) Un article vendu ailleurs, encore achetable sur eBay : `fait` 'pause' | 'fin' (VRM l'a
  // retiré, eBay l'a confirmé) ou '' (rien fait : son geste). Le N° et l'article ; jamais un identifiant d'annonce.
  ebayEncore: (d, T) => {
    const f = ['pause', 'fin'].includes(str(d.fait)) ? str(d.fait) : '';
    const site = PLATEFORME_COURTE[str(d.venduSur).toLowerCase()] || '', n = num(d.numero), a = nomCourt(d.titre);
    return { title: T.ebayEncore(f), body: joindre(n, a, T.ebayEncoreCorps(site, f)), ligne: joindre(n, a) };
  },
  // (18 déc., vendue-retirer-partout) « Vendu : N°125 · Air Max 90 » / « À retirer sur Leboncoin · retiré d’eBay ✓ · vu par
  // e-mail : ouvre Vinted pour confirmer ». Les sites et le N° seulement (jamais un identifiant d'annonce, jamais un pseudo).
  venduRetirer: (d, T) => {
    const nums = (Array.isArray(d.numeros) ? d.numeros : []).map(num).filter(Boolean);
    if (!nums.length) return null;
    const noms = (l) => (Array.isArray(l) ? l : []).map((x) => PLATEFORME_COURTE[str(x)]).filter(Boolean).join(', ');
    const a = nomCourt(d.titre), site = PLATEFORME_COURTE[str(d.venduSur)] || 'Vinted';
    const en = noms(d.enLigne), ret = (Array.isArray(d.retires) ? d.retires : []).map((x) => PLATEFORME_COURTE[str(x)]).filter(Boolean), ver = noms(d.aVerifier);
    if (!en && !ret.length && !ver) return null;
    const corps = joindre(en ? T.vrRetirer(en) : '', ...ret.map((x) => T.vrRetire(x)), ver ? T.vrVerifier(ver) : '', d.email ? T.vrEmail(site) : '');
    return { title: joindre(T.vr(nums.join(', ')), a), body: corps.charAt(0).toUpperCase() + corps.slice(1), ligne: joindre(nums.join(', '), a) };
  },
  litige: (d, T, ctx) => {
    const a = nomCourt(d.article);
    const h = Number.isInteger(d.delaiH) && d.delaiH > 0 ? d.delaiH : null;
    const { title, reste } = titreAvecObjet(T.litige, a, d.article);
    return { title, body: joindre(reste, T.litigeCorps(d.limite ? avantClair(d.limite, ctx) : '', h)), ligne: a };
  },
};
// (15 nov., lot fiabilite-auto) Le contrôle de nuit : `lignes` = [{ cle, n }] — des clés et des
// nombres seulement (jamais un N°, un n° de transaction, un pseudo). Le plus grave d'abord.
const SORTE_controleNuit = (d, T) => {
  const l = (Array.isArray(d.lignes) ? d.lignes : []).filter((x) => x && T.ctl[x.cle] && Number.isInteger(x.n) && x.n > 0);
  if (!l.length) return null;
  const phrases = l.slice(0, 2).map((x) => T.ctl[x.cle](x.n));
  return { title: T.ctlTitre(l.length), body: `${phrases.join(' · ')}. ${T.ctlVoir}`, ligne: phrases[0] };
};

// ── (7 déc., lot notifs-serveur) LES RAPPELS QUI AVAIENT LEUR PROPRE TEXTE, en cinq langues ─────────────
// Revue des notifications du serveur (7 déc.) : le rappel du matin, le résumé du soir, le dernier jour d'un
// retrait, l'arrivée d'un colis, la vérification demandée par Vinted, la paire vendue encore en ligne, l'essai
// et le colis VENDU qui revient partaient en français pour un compte en/es/it/de (« restent en français »,
// limite d'une session du 15 nov., jamais une décision de Julien : le 11 nov., « VRM se traduit »).
// Chaque émetteur garde son texte français en repli ; `sendPushToAll` le refait ici.
const SORTE_colisMatin = (d, T, ctx) => redigerColisMatin(d, ctx.langue);
// (23 déc., ext. 5.791) La fin d'un LOT d'automatisation : les favoris (nombres du bilan serveur), une série de republications.
const SORTE_finFavoris = (d, T, ctx) => redigerFinFavoris(d, ctx.langue);
const SORTE_favoriEnvoye = (d, T, ctx) => redigerFavoriEnvoye(d, ctx.langue);   // (27 déc.) chaque message aux favoris parti
const SORTE_achatsOutil = (d, T, ctx) => redigerAchatsOutil(d, ctx.langue);   // (27 déc. soir) des achats nouveaux lus sur Kops ou V-Tools
const SORTE_finLot = (d, T, ctx) => redigerFinLot(d, ctx.langue);
const SORTE_gestesAuto = (d, T, ctx) => redigerGestesAuto(d, ctx.langue);   // (23 déc.) ce que VRM a fait seul
const SORTE_resumeSoir = (d, T, ctx) => redigerResumeSoir(d, ctx.langue);
const T2 = {
  fr: {
    // (23 déc., ext. 5.779 `arretpush`) L'extension s'est arrêtée seule et ne repart pas sans lui : le geste à faire.
    arretFrein: 'Pause de prudence', arretFreinCorps: (h) => `Vinted a demandé de ralentir : reprise à ${h}, rien à faire.`,
    arretForme: 'Vinted a changé une page', arretFormeCorps: 'VRM ne lit plus cette page ; installe la mise à jour dès que VRM la propose.',
    arretUrgence: 'Tout est encore arrêté', arretUrgenceCorps: 'aucun geste automatique ; touche Reprendre dans VRM.',
    dernier: 'Dernier jour', demain: 'Demain dernier jour', colisDe: (n) => `Colis ${n}`,
    aujourdhui: 'À retirer aujourd’hui', demainQuand: 'À retirer demain', avantH: (h) => ` avant ${h}`,
    jusquau: (j, h) => `À retirer jusqu’au ${j}${h ? ` à ${h}` : ''}`, code: (c) => `code ${c}`, numero: (nom, s) => `${nom} n°${s}`,
    attend: (s) => `${s} t'attend`, tonColis: 'Ton colis', tonColisDe: (t) => `Ton colis ${t}`, jusquaL: (l, h, vers) => `${vers ? 'vers le' : "jusqu'au"} ${l}${h ? ` à ${h}` : ''}`, auPoint: 'Au point de retrait',
    verif: 'Vinted demande une vérification', verifCorps: 'fais-la sur vinted.fr, puis touche Reprendre dans VRM.',
    deco: 'Compte Vinted déconnecté', decoCorps: 'reconnecte-toi sur vinted.fr ; VRM attend sans agir.',
    decoDepuis: (d) => `pas relu depuis ${d}`, decoAttente: (n) => `${n} action${n > 1 ? 's' : ''} en attente`, decoGeste: 'reconnecte-toi sur vinted.fr.',
    // Le vocabulaire du vendeur (`mots`, motsServeur) ; sans lui, le mot neutre « article ».
    enLigne1: (m) => `${m.Un || 'Un article'} vendu${m.e == null ? '' : m.e} encore en ligne`, enLigneN: (n, m) => `${n} ${m.noms || 'articles'} vendu${m.es == null ? 's' : m.es} encore en ligne`,
    retire: (sites, n, m) => `${sites} : retire-${n > 1 ? 'les' : (m.la || 'le')}, risque de double vente.`,
    test: 'VRM — test réussi !', testCorps: 'Les notifications push fonctionnent sur tes appareils.',
    bilanVendu: (site, e) => `Vendu${e} sur ${site}`, bilanRetire: (sites, e) => `retiré${e} sur ${sites}`, bilanReste: (sites) => `reste à faire : ${sites}`, bilanPartout: (e) => `Retiré${e} partout`,
    restreint: (n) => `Compte ${n} restreint`, restreintJusqua: (d) => `Jusqu’au ${d} : plus rien d’automatique dessus.`, restreintCorps: 'Plus rien d’automatique dessus jusqu’à la levée.', suspendu: (n) => `Compte ${n} suspendu`, suspenduCorps: 'VRM ne fait plus rien d’automatique dessus.', leve: (n) => `${n} : restriction levée`, leveCorps: 'L’automatique reprend selon tes réglages.',
    annulee: 'Vente annulée', annuleeCorps: 'L’acheteur est remboursé : l’article reste chez toi.', perdu: 'Colis peut-être perdu', perduCorps: 'Vinted te demande une action : ouvre la conversation.', aRenvoyer: 'Retour à renvoyer', aRenvoyerCorps: (d) => `${d ? `avant le ${d} — ` : ''}le bordereau arrive par e-mail`, reparti: 'Colis reparti', repartiCorps: 'Le transporteur le renvoie à l’expéditeur. Vérifie l’achat.',
    retourArrive: 'Retour arrivé · Remettre en ligne ?', retourArriveCorps: (nom, e) => `${nom || 'Ton article'} est revenu${e} chez toi. Il repart en stock sous son N°.`, enLigne: (n, site) => `N° ${n} en ligne sur ${site}`, enLigneCorps: 'Vue en ligne. Touche pour ouvrir l’annonce.', repub1: 'Republication programmée pas partie', repubN: (n) => `${n} republications programmées pas parties`, repubCorps1: (h, c) => `Ouvre VRM pour la reprogrammer : prévue à ${h}${c ? ` sur ${c}` : ''}, aucun appareil ouvert.`, repubCorpsN: 'Aucun appareil ouvert à l’heure, rien envoyé. Ouvre VRM pour les reprogrammer.',
    revient: 'Ta vente revient', revientCorps: 'Le transporteur renvoie le colis chez toi. Vérifie la vente sur Vinted.',
  },
  en: {
    arretFrein: 'Safety pause', arretFreinCorps: (h) => `Vinted asked to slow down: resumes at ${h}, nothing to do.`,
    arretForme: 'Vinted changed a page', arretFormeCorps: 'VRM can’t read this page; install the update as soon as VRM offers it.',
    arretUrgence: 'Everything is still stopped', arretUrgenceCorps: 'no automatic action; tap Resume in VRM.',
    dernier: 'Last day', demain: 'Last day tomorrow', colisDe: (n) => `${n} parcel`,
    aujourdhui: 'Pick up today', demainQuand: 'Pick up tomorrow', avantH: (h) => ` by ${h}`,
    jusquau: (j, h) => `Pick up by ${j}${h ? `, ${h}` : ''}`, code: (c) => `code ${c}`, numero: (nom, s) => `${nom} ${s}`,
    attend: (s) => `${s} is waiting`, tonColis: 'Your parcel', tonColisDe: (t) => `Your ${t} parcel`, jusquaL: (l, h, vers) => `${vers ? 'around' : 'until'} ${l}${h ? ` at ${h}` : ''}`, auPoint: 'At the pickup point',
    verif: 'Vinted asks for a verification', verifCorps: 'do it on vinted.fr, then tap Resume in VRM.',
    deco: 'Vinted account signed out', decoCorps: 'sign in again on vinted.fr; VRM waits meanwhile.',
    decoDepuis: (d) => `not read for ${d}`, decoAttente: (n) => `${n} action${n > 1 ? 's' : ''} waiting`, decoGeste: 'sign in again on vinted.fr.',
    enLigne1: () => 'Sold item still listed', enLigneN: (n) => `${n} sold items still listed`,
    retire: (sites, n) => `${sites}: remove ${n > 1 ? 'them' : 'it'}, risk of double sale.`,
    test: 'VRM — test passed!', testCorps: 'Push notifications work on your devices.',
    bilanVendu: (site) => `Sold on ${site}`, bilanRetire: (sites) => `removed from ${sites}`, bilanReste: (sites) => `still to do: ${sites}`, bilanPartout: () => 'Removed everywhere',
    restreint: (n) => `Account ${n} restricted`, restreintJusqua: (d) => `Until ${d}: nothing automatic on it.`, restreintCorps: 'Nothing automatic on it until the restriction ends.', suspendu: (n) => `Account ${n} suspended`, suspenduCorps: 'VRM no longer does anything automatic on it.', leve: (n) => `${n}: restriction lifted`, leveCorps: 'Automatic actions resume as you set them.',
    annulee: 'Sale cancelled', annuleeCorps: 'The buyer is refunded: the item stays with you.', perdu: 'Parcel may be lost', perduCorps: 'Vinted asks you to act: open the conversation.', aRenvoyer: 'Return to send back', aRenvoyerCorps: (d) => `${d ? `before ${d} — ` : ''}the label comes by e-mail`, reparti: 'Parcel going back', repartiCorps: 'The carrier is returning it to the sender. Check the purchase.',
    retourArrive: 'Return arrived · List it again?', retourArriveCorps: (nom) => `${nom || 'Your item'} is back with you. It goes back to stock under its N°.`, enLigne: (n, site) => `N° ${n} live on ${site}`, enLigneCorps: 'Seen online. Tap to open the listing.', repub1: 'Scheduled relisting not sent', repubN: (n) => `${n} scheduled relistings not sent`, repubCorps1: (h, c) => `Open VRM to schedule it again: planned at ${h}${c ? ` on ${c}` : ''}, no device open.`, repubCorpsN: 'No device open at the time, nothing sent. Open VRM to schedule them again.',
    revient: 'Your sale is coming back', revientCorps: 'The carrier is sending the parcel back to you. Check the sale on Vinted.',
  },
  es: {
    arretFrein: 'Pausa de prudencia', arretFreinCorps: (h) => `Vinted pidió ir más despacio: sigue a las ${h}, nada que hacer.`,
    arretForme: 'Vinted cambió una página', arretFormeCorps: 'VRM ya no lee esta página; instala la actualización cuando VRM la proponga.',
    arretUrgence: 'Todo sigue parado', arretUrgenceCorps: 'ningún gesto automático; toca Reanudar en VRM.',
     dernier: 'Último día', demain: 'Mañana último día', colisDe: (n) => `Paquete ${n}`,
    aujourdhui: 'Recoger hoy', demainQuand: 'Recoger mañana', avantH: (h) => ` antes de las ${h}`,
    jusquau: (j, h) => `Recoger hasta el ${j}${h ? ` a las ${h}` : ''}`, code: (c) => `código ${c}`, numero: (nom, s) => `${nom} ${s}`,
    attend: (s) => `${s} te espera`, tonColis: 'Tu paquete', tonColisDe: (t) => `Tu paquete ${t}`, jusquaL: (l, h, vers) => `${vers ? 'hacia el' : 'hasta el'} ${l}${h ? ` a las ${h}` : ''}`, auPoint: 'En el punto de recogida',
    verif: 'Vinted pide una verificación', verifCorps: 'hazla en vinted.fr y toca Reanudar en VRM.',
    deco: 'Cuenta de Vinted desconectada', decoCorps: 'vuelve a conectarte en vinted.fr; VRM espera.',
    decoDepuis: (d) => `sin leer desde hace ${d}`, decoAttente: (n) => `${n} acci${n > 1 ? 'ones' : 'ón'} en espera`, decoGeste: 'vuelve a conectarte en vinted.fr.',
    enLigne1: () => 'Artículo vendido aún en línea', enLigneN: (n) => `${n} artículos vendidos aún en línea`,
    retire: (sites, n) => `${sites}: retíra${n > 1 ? 'los' : 'lo'}, riesgo de doble venta.`,
    test: 'VRM — ¡prueba superada!', testCorps: 'Las notificaciones push funcionan en tus dispositivos.',
    bilanVendu: (site) => `Vendido en ${site}`, bilanRetire: (sites) => `retirado de ${sites}`, bilanReste: (sites) => `queda por hacer: ${sites}`, bilanPartout: () => 'Retirado en todas partes',
    restreint: (n) => `Cuenta ${n} restringida`, restreintJusqua: (d) => `Hasta el ${d}: nada automático en ella.`, restreintCorps: 'Nada automático en ella hasta que se levante.', suspendu: (n) => `Cuenta ${n} suspendida`, suspenduCorps: 'VRM ya no hace nada automático en ella.', leve: (n) => `${n}: restricción levantada`, leveCorps: 'Lo automático vuelve según tus ajustes.',
    annulee: 'Venta cancelada', annuleeCorps: 'Al comprador se le reembolsa: el artículo se queda contigo.', perdu: 'Paquete quizá perdido', perduCorps: 'Vinted te pide una acción: abre la conversación.', aRenvoyer: 'Devolución por enviar', aRenvoyerCorps: (d) => `${d ? `antes del ${d} — ` : ''}la etiqueta llega por e-mail`, reparti: 'Paquete devuelto', repartiCorps: 'El transportista lo devuelve al remitente. Revisa la compra.',
    retourArrive: 'Devolución recibida · ¿Volver a publicar?', retourArriveCorps: (nom) => `${nom || 'Tu artículo'} ha vuelto a ti. Vuelve al stock con su N°.`, enLigne: (n, site) => `N° ${n} en línea en ${site}`, enLigneCorps: 'Visto en línea. Toca para abrir el anuncio.', repub1: 'Republicación programada no enviada', repubN: (n) => `${n} republicaciones programadas no enviadas`, repubCorps1: (h, c) => `Reprográmala en VRM: prevista a las ${h}${c ? ` en ${c}` : ''}, ningún dispositivo abierto.`, repubCorpsN: 'Ningún dispositivo abierto a la hora, nada enviado. Abre VRM para reprogramarlas.',
    revient: 'Tu venta vuelve', revientCorps: 'El transportista te devuelve el paquete. Revisa la venta en Vinted.',
  },
  it: {
    arretFrein: 'Pausa di prudenza', arretFreinCorps: (h) => `Vinted chiede di rallentare: riprende alle ${h}, niente da fare.`,
    arretForme: 'Vinted ha cambiato una pagina', arretFormeCorps: 'VRM non legge più questa pagina; installa l’aggiornamento appena VRM lo propone.',
    arretUrgence: 'È ancora tutto fermo', arretUrgenceCorps: 'nessun gesto automatico; tocca Riprendi in VRM.',
    dernier: 'Ultimo giorno', demain: 'Domani ultimo giorno', colisDe: (n) => `Pacco ${n}`,
    aujourdhui: 'Da ritirare oggi', demainQuand: 'Da ritirare domani', avantH: (h) => ` entro le ${h}`,
    jusquau: (j, h) => `Da ritirare entro ${j}${h ? `, ${h}` : ''}`, code: (c) => `codice ${c}`, numero: (nom, s) => `${nom} ${s}`,
    attend: (s) => `${s} ti aspetta`, tonColis: 'Il tuo pacco', tonColisDe: (t) => `Il tuo pacco ${t}`, jusquaL: (l, h, vers) => `${vers ? 'verso il' : 'fino al'} ${l}${h ? ` alle ${h}` : ''}`, auPoint: 'Al punto di ritiro',
    verif: 'Vinted chiede una verifica', verifCorps: 'falla su vinted.fr, poi tocca Riprendi in VRM.',
    deco: 'Account Vinted disconnesso', decoCorps: 'riaccedi su vinted.fr; VRM aspetta.',
    decoDepuis: (d) => `non letto da ${d}`, decoAttente: (n) => `${n} azion${n > 1 ? 'i' : 'e'} in attesa`, decoGeste: 'riaccedi su vinted.fr.',
    enLigne1: () => 'Articolo venduto ancora online', enLigneN: (n) => `${n} articoli venduti ancora online`,
    retire: (sites, n) => `${sites}: rimuovil${n > 1 ? 'i' : 'o'}, rischio di doppia vendita.`,
    test: 'VRM — test riuscito!', testCorps: 'Le notifiche push funzionano sui tuoi dispositivi.',
    bilanVendu: (site) => `Venduto su ${site}`, bilanRetire: (sites) => `rimosso da ${sites}`, bilanReste: (sites) => `da fare: ${sites}`, bilanPartout: () => 'Rimosso ovunque',
    restreint: (n) => `Account ${n} limitato`, restreintJusqua: (d) => `Fino al ${d}: niente di automatico.`, restreintCorps: 'Niente di automatico fino alla revoca.', suspendu: (n) => `Account ${n} sospeso`, suspenduCorps: 'VRM non fa più nulla di automatico.', leve: (n) => `${n}: limitazione revocata`, leveCorps: 'Le azioni automatiche riprendono secondo le tue impostazioni.',
    annulee: 'Vendita annullata', annuleeCorps: 'L’acquirente è rimborsato: l’articolo resta a te.', perdu: 'Pacco forse perso', perduCorps: 'Vinted ti chiede un’azione: apri la conversazione.', aRenvoyer: 'Reso da rispedire', aRenvoyerCorps: (d) => `${d ? `entro il ${d} — ` : ''}l’etichetta arriva per e-mail`, reparti: 'Pacco in ritorno', repartiCorps: 'Il corriere lo rimanda al mittente. Controlla l’acquisto.',
    retourArrive: 'Reso arrivato · Rimetterlo online?', retourArriveCorps: (nom) => `${nom || 'Il tuo articolo'} è tornato da te. Torna in stock con il suo N°.`, enLigne: (n, site) => `N° ${n} online su ${site}`, enLigneCorps: 'Visto online. Tocca per aprire l’annuncio.', repub1: 'Ripubblicazione programmata non partita', repubN: (n) => `${n} ripubblicazioni programmate non partite`, repubCorps1: (h, c) => `Riprogrammala in VRM: prevista alle ${h}${c ? ` su ${c}` : ''}, nessun dispositivo aperto.`, repubCorpsN: 'Nessun dispositivo aperto all’ora, niente inviato. Apri VRM per riprogrammarle.',
    revient: 'La tua vendita torna indietro', revientCorps: 'Il corriere ti rimanda il pacco. Controlla la vendita su Vinted.',
  },
  de: {
    arretFrein: 'Vorsichtspause', arretFreinCorps: (h) => `Vinted bat um weniger Tempo: weiter um ${h}, nichts zu tun.`,
    arretForme: 'Vinted hat eine Seite geändert', arretFormeCorps: 'VRM liest diese Seite nicht mehr; installiere das Update, sobald VRM es anbietet.',
    arretUrgence: 'Alles ist noch gestoppt', arretUrgenceCorps: 'keine automatische Aktion; tippe in VRM auf Fortsetzen.',
    dernier: 'Letzter Tag', demain: 'Morgen letzter Tag', colisDe: (n) => `Paket ${n}`,
    aujourdhui: 'Heute abholen', demainQuand: 'Morgen abholen', avantH: (h) => ` bis ${h}`,
    jusquau: (j, h) => `Abholen bis ${j}${h ? `, ${h}` : ''}`, code: (c) => `Code ${c}`, numero: (nom, s) => `${nom} ${s}`,
    attend: (s) => `${s} wartet auf dich`, tonColis: 'Dein Paket', tonColisDe: (t) => `Dein ${t}-Paket`, jusquaL: (l, h, vers) => `${vers ? 'um den' : 'bis'} ${l}${h ? ` um ${h}` : ''}`, auPoint: 'Am Abholpunkt',
    verif: 'Vinted verlangt eine Prüfung', verifCorps: 'erledige sie auf vinted.fr, dann tippe in VRM auf Fortsetzen.',
    deco: 'Vinted-Konto abgemeldet', decoCorps: 'melde dich auf vinted.fr neu an; VRM wartet.',
    decoDepuis: (d) => `seit ${d} nicht gelesen`, decoAttente: (n) => `${n} Aktion${n > 1 ? 'en' : ''} warten`, decoGeste: 'melde dich auf vinted.fr neu an.',
    enLigne1: () => 'Verkaufter Artikel noch online', enLigneN: (n) => `${n} verkaufte Artikel noch online`,
    retire: (sites, n) => `${sites}: entferne ${n > 1 ? 'sie' : 'ihn'}, Gefahr eines Doppelverkaufs.`,
    test: 'VRM — Test erfolgreich!', testCorps: 'Push-Benachrichtigungen funktionieren auf deinen Geräten.',
    bilanVendu: (site) => `Verkauft auf ${site}`, bilanRetire: (sites) => `entfernt von ${sites}`, bilanReste: (sites) => `noch zu tun: ${sites}`, bilanPartout: () => 'Überall entfernt',
    restreint: (n) => `Konto ${n} eingeschränkt`, restreintJusqua: (d) => `Bis ${d}: nichts Automatisches mehr.`, restreintCorps: 'Nichts Automatisches mehr, bis die Einschränkung endet.', suspendu: (n) => `Konto ${n} gesperrt`, suspenduCorps: 'VRM macht dort nichts Automatisches mehr.', leve: (n) => `${n}: Einschränkung aufgehoben`, leveCorps: 'Die Automatik läuft wieder nach deinen Einstellungen.',
    annulee: 'Verkauf storniert', annuleeCorps: 'Der Käufer bekommt sein Geld zurück: der Artikel bleibt bei dir.', perdu: 'Paket vielleicht verloren', perduCorps: 'Vinted bittet dich um eine Aktion: öffne die Unterhaltung.', aRenvoyer: 'Rücksendung zu verschicken', aRenvoyerCorps: (d) => `${d ? `vor dem ${d} — ` : ''}das Etikett kommt per E-Mail`, reparti: 'Paket geht zurück', repartiCorps: 'Der Versanddienst schickt es an den Absender zurück. Prüfe den Kauf.',
    retourArrive: 'Rücksendung da · Wieder einstellen?', retourArriveCorps: (nom) => `${nom || 'Dein Artikel'} ist zurück bei dir. Er geht unter seiner N° zurück ins Lager.`, enLigne: (n, site) => `N° ${n} online auf ${site}`, enLigneCorps: 'Online gesehen. Tippe, um die Anzeige zu öffnen.', repub1: 'Geplante Neueinstellung nicht gesendet', repubN: (n) => `${n} geplante Neueinstellungen nicht gesendet`, repubCorps1: (h, c) => `Öffne VRM zum Neuplanen: geplant um ${h}${c ? ` auf ${c}` : ''}, kein Gerät offen.`, repubCorpsN: 'Zur Zeit kein Gerät offen, nichts gesendet. Öffne VRM zum Neuplanen.',
    revient: 'Dein Verkauf kommt zurück', revientCorps: 'Der Versanddienst schickt das Paket an dich zurück. Prüfe den Verkauf auf Vinted.',
  },
};
// L'heure de Paris d'un instant, écrite comme la carte du colis en français (« 09 h 05 »), sinon selon la langue.
const heureDe = (ms, l) => { const p = Number.isFinite(ms) ? partsParis(ms) : null; if (!p) return ''; return l === 'fr' ? `${String(p.h).padStart(2, '0')} h ${String(p.mi).padStart(2, '0')}` : heureTexte(p.h, p.mi, l); };
// Le jour seul, en clair (« dim. 6 déc. »), d'un « AAAA-MM-JJ » ou d'un instant.
const jourSeul = (v, ctx) => {
  let x = v;
  if (typeof v === 'number') { const p = partsParis(v); if (!p) return ''; x = `${p.y}-${String(p.m).padStart(2, '0')}-${String(p.d).padStart(2, '0')}`; }
  const d = dateClaire(x, { maintenant: ctx.maintenant, langue: ctx.langue, relatif: false });
  return d ? d.texte : '';
};
// Le dernier jour d'un retrait (« dernier ») ou la veille (« demain ») — la date LUE (jour `limite`, heure
// `limiteAt`). Rangée pour plus tard (heures calmes, jour calme) : le JOUR en clair, jamais « aujourd'hui ».
const SORTE_retrait = (d, T, ctx) => {
  const W = T2[ctx.langue];
  const nom = espaces(d.transporteur).slice(0, 20) || 'Colis';
  const quoi = espaces(d.article).slice(0, 60) || W.colisDe(nom);
  const at = Number(d.limiteAt);
  const aAt = Number.isFinite(at) && at > 0;
  const h = aAt ? heureDe(at, ctx.langue) : '';
  let quand;
  if (ctx.relatif) quand = (d.etat === 'demain' ? W.demainQuand : W.aujourdhui) + (h ? W.avantH(h) : '');
  else {
    const jour = /^\d{4}-\d{2}-\d{2}$/.test(str(d.limite)) ? jourSeul(str(d.limite), ctx) : aAt ? jourSeul(at, ctx) : '';
    quand = jour ? W.jusquau(jour, h) : (d.etat === 'demain' ? W.demainQuand : W.aujourdhui);
  }
  const code = espaces(d.code);
  const fait = `📍 ${d.etat === 'demain' ? W.demain : W.dernier}`;
  const morceaux = [quand, espaces(d.lieu).slice(0, 45), code ? W.code(code) : '', d.suivi ? W.numero(nom, espaces(d.suivi).slice(0, 30)) : ''].filter(Boolean);
  // Le titre tient en 40 caractères : un article trop long descend dans le corps, ENTIER (jamais coupé), devant
  // si tout tient en 90, sinon EN DERNIER : le quand, le point, le code et le n° (l'identité du colis) passent avant
  // lui, seul l'article peut être coupé à 90 (11 déc., train des oubliés : audit-suivi-colis, la veille).
  if (`${fait} · ${quoi}`.length > TITRE_MAX) {
    const devant = [quoi, ...morceaux].join(' · ');
    return { title: fait, body: devant.length <= CORPS_MAX ? devant : [...morceaux, quoi].join(' · '), ligne: quoi };
  }
  return { title: `${fait} · ${quoi}`, body: morceaux.join(' · '), ligne: quoi };
};
// L'arrivée d'un colis au point de retrait (la forme de `texteArrivee`, api/_lib/notif-textes.js — `lieu` et
// `code` déjà courts et propres, passés par l'émetteur). La date toujours en clair (jamais « demain »).
const SORTE_arrivee = (d, T, ctx) => {
  const W = T2[ctx.langue];
  const a = espaces(d.article).slice(0, 48);
  const tp = espaces(d.transporteur).slice(0, 20);
  const sujet = a || (tp ? W.tonColisDe(tp) : W.tonColis);
  const c = espaces(d.code), c2 = espaces(d.code2);
  // Une date illisible garde la forme JJ/MM de `texteArrivee` (rien n'est perdu en passant par la langue).
  const jm = /(\d{4})-(\d{2})-(\d{2})/.exec(str(d.limite));
  const lim = /^\d{4}-\d{2}-\d{2}$/.test(str(d.limite).slice(0, 10)) ? jourSeul(str(d.limite).slice(0, 10), ctx) : (jm ? `${jm[3]}/${jm[2]}` : '');
  const morceaux = [espaces(d.lieu), c ? W.code(`${c}${c2 ? ' + ' + c2 : ''}`) : '', lim ? W.jusquaL(lim, espaces(d.limiteHeure), !!d.vers) : ''].filter(Boolean);
  const corps = morceaux.length ? morceaux.join(' · ') : (tp && a ? tp : W.auPoint);
  if (W.attend(sujet).length > TITRE_MAX && a) {
    const t = tp && W.attend(W.tonColisDe(tp)).length <= TITRE_MAX ? W.attend(W.tonColisDe(tp)) : W.attend(W.tonColis);
    const devant = [a, ...morceaux].join(' · ');
    return { title: t, body: devant.length <= CORPS_MAX ? devant : [...morceaux, a].join(' · '), ligne: a };
  }
  return { title: W.attend(sujet), body: corps, ligne: a || sujet };
};
// (19 déc.) Une durée (ms) dans la langue du compte : « 12 min », « 3 h » (« 3 Std. »), « 2 j » / « 2 d » / « 2 g » / « 2 T. ».
// Vinted a arrêté l'extension sur un compte : une vérification (captcha) ou une déconnexion. `compte` = SON pseudo.
const SORTE_verification = (d, T, ctx) => {
  const W = T2[ctx.langue];
  const nom = espaces(d.compte).slice(0, 40);
  const deco = d.quoi === 'deconnecte';
  // (19 déc.) La déconnexion dit le CONCRET : depuis quand le compte n'est plus relu, et ce qui attend (api/_lib/deco-notif.js).
  if (deco && (str(d.depuis) || Number(d.depuisMs) > 0 || Number.isInteger(d.attente))) {
    const sep = ctx.langue === 'fr' ? ' : ' : ': ';
    const duree = dureeLangue(d.depuisMs, ctx.langue) || str(d.depuis).slice(0, 12);
    const morceaux = [duree ? W.decoDepuis(duree) : '', Number.isInteger(d.attente) && d.attente > 0 ? W.decoAttente(d.attente) : ''].filter(Boolean);
    const corps = `${nom ? nom + ' · ' : ''}${morceaux.join(' · ')}${morceaux.length ? sep : ''}${W.decoGeste}`;
    return { title: W.deco, body: corps.length <= CORPS_MAX ? corps : `${morceaux.join(' · ')}${morceaux.length ? sep : ''}${W.decoGeste}`, ligne: nom };
  }
  return { title: `🛑 ${deco ? W.deco : W.verif}`, body: `${nom ? nom + (ctx.langue === 'fr' ? ' : ' : ': ') : ''}${deco ? W.decoCorps : W.verifCorps}`, ligne: nom };
};
// (23 déc., ext. 5.779 `arretpush`) L'extension s'est arrêtée et ne repart pas seule (frein long de Vinted, page changée,
// « Tout arrêter » resté posé) : api/_lib/arret-extension-notif.js. `heure` = l'heure de reprise (HH:MM, Paris) pour le frein.
const SORTE_arret = (d, T, ctx) => {
  const W = T2[ctx.langue];
  const nom = espaces(d.compte).slice(0, 30);
  const sep = ctx.langue === 'fr' ? ' : ' : ': ';
  const q = d.quoi === 'frein' ? 'Frein' : d.quoi === 'forme' ? 'Forme' : 'Urgence';
  const corps0 = q === 'Frein' ? W.arretFreinCorps(str(d.heure).slice(0, 5) || '—') : W['arret' + q + 'Corps'];
  const corps = `${nom ? nom + sep : ''}${corps0}`;
  return { title: W['arret' + q], body: corps.length <= CORPS_MAX ? corps : corps0, ligne: nom };
};
// Une paire vendue, encore en ligne sur un autre site depuis 30 min : le geste TIENT dans les 90 caractères.
// `mots` : le vocabulaire du vendeur en français (« paire » / « article », motsServeur).
const SORTE_retraitsRetard = (d, T, ctx) => {
  const W = T2[ctx.langue];
  const n = Number.isInteger(d.n) && d.n > 0 ? d.n : 1;
  const m = d.mots && typeof d.mots === 'object' ? d.mots : {};
  const nums = (Array.isArray(d.nums) ? d.nums : []).slice(0, 3).map(num).filter(Boolean).join(', ');
  const sites = (Array.isArray(d.sites) ? d.sites : []).map((x) => espaces(x).slice(0, 12)).filter(Boolean).join(', ');
  return { title: `⚠️ ${n > 1 ? W.enLigneN(n, m) : W.enLigne1(m)}`, body: joindre(nums, W.retire(sites, n, m)), ligne: nums };
};
// (29 déc., revue api) Le bilan d'UNE vente retirée des autres sites (retraits-retard-notif.js `notifierRetraitsBilan`) :
// les faits de `texteBilan` (site de la vente, N°, sites constatés, reste à faire), dits dans la langue du vendeur.
const SORTE_retraitBilan = (d, T, ctx) => {
  const W = T2[ctx.langue];
  const e = d.mots && typeof d.mots === 'object' && typeof d.mots.e === 'string' ? d.mots.e : '';
  const liste = (x) => (Array.isArray(x) ? x : []).map((y) => espaces(y).slice(0, 14)).filter(Boolean).join(', ');
  const faits = liste(d.faits), reste = liste(d.reste);
  const tete = `${W.bilanVendu(espaces(d.venduSur).slice(0, 14) || '—', e)}${num(d.num) ? ' · ' + num(d.num) : ''}`;
  const corps = joindre(faits ? W.bilanRetire(faits, e) : '', reste ? W.bilanReste(reste) : '');
  return { title: d.fini ? `✅ ${tete}` : tete, body: d.fini ? joindre(W.bilanPartout(e), corps) : corps, ligne: num(d.num) };
};
// (29 déc., revue api) Un compte Vinted restreint, suspendu ou levé (api/_lib/compte-bloque-notif.js) : l'alerte que le
// vendeur doit comprendre dans SA langue ; la date de fin au format de la langue (jamais l'heure : le jour seul).
const SORTE_compteRestriction = (d, T, ctx) => {
  const W = T2[ctx.langue];
  const n = espaces(d.nom).slice(0, 24) || (/^\d{1,15}$/.test(str(d.uid)) ? 'n° ' + str(d.uid) : '—');
  if (d.quoi === 'suspendu') return { title: `⛔ ${W.suspendu(n)}`, body: W.suspenduCorps, ligne: n };
  if (d.quoi === 'leve') return { title: `✅ ${W.leve(n)}`, body: W.leveCorps, ligne: n };
  const jour = d.jusqua ? dateClaire(String(d.jusqua).slice(0, 10), { maintenant: ctx.maintenant, langue: ctx.langue, relatif: false }) : null;
  return { title: `⚠ ${W.restreint(n)}`, body: jour && jour.texte ? W.restreintJusqua(jour.texte) : W.restreintCorps, ligne: n };
};
// (29 déc., revue api) Vente annulée, colis peut-être perdu, retour à renvoyer, colis reparti (api/email-inbound.js) : dans
// la langue du vendeur, le titre de l'article dans le titre s'il tient (sinon dans le corps), comme `venteRevient`.
const sorteAvecArticle = (cle, corps, emoji) => (d, T, ctx) => {
  const W = T2[ctx.langue];
  const a = nomCourt(d.article);
  const { title, reste } = titreAvecObjet(W[cle], a, d.article);
  return { title: `${emoji} ${title}`, body: joindre(reste, typeof W[corps] === 'function' ? W[corps](d.limite ? (dateClaire(String(d.limite).slice(0, 10), { maintenant: ctx.maintenant, langue: ctx.langue, relatif: false }) || {}).texte || '' : '') : W[corps]), ligne: a };
};
const SORTE_venteAnnulee = sorteAvecArticle('annulee', 'annuleeCorps', '↩️');
const SORTE_colisPerdu = sorteAvecArticle('perdu', 'perduCorps', '⚠️');
const SORTE_retourARenvoyer = sorteAvecArticle('aRenvoyer', 'aRenvoyerCorps', '↩️');
const SORTE_colisReparti = sorteAvecArticle('reparti', 'repartiCorps', '↩️');
// (29 déc., revue api) Le retour arrivé chez lui (retour-vente-notif.js), l'annonce vue en ligne (enligne-notif.js) et la
// republication programmée pas partie (repub-programme-notif.js) : dans la langue du vendeur, les mêmes faits.
const SORTE_retourArrive = (d, T, ctx) => {
  const W = T2[ctx.langue];
  const nom = nomCourt(d.article) || espaces(d.article).slice(0, 30);
  const e = d.mots && typeof d.mots.e === 'string' ? d.mots.e : '';
  return { title: W.retourArrive, body: W.retourArriveCorps(nom, e), ligne: nom };
};
const SORTE_enLigne = (d, T, ctx) => {
  const W = T2[ctx.langue];
  const n = espaces(d.numero).slice(0, 12), site = espaces(d.site).slice(0, 20);
  return { title: W.enLigne(n, site), body: W.enLigneCorps, ligne: n };
};
const SORTE_repubManque = (d, T, ctx) => {
  const W = T2[ctx.langue];
  const n = Number.isInteger(d.n) && d.n > 0 ? d.n : 1;
  if (n > 1) return { title: W.repubN(n), body: W.repubCorpsN, ligne: '' };
  let h = '';
  // L'heure à la minute (« 18 h 00 », « 18:00 ») : c'est l'heure qu'il avait choisie.
  try { const t = Date.parse(String(d.at || '')); if (Number.isFinite(t)) { const p = partsParis(t); if (p) h = ctx.langue === 'fr' ? `${p.h} h ${String(p.mi).padStart(2, '0')}` : `${p.h}:${String(p.mi).padStart(2, '0')}`; } } catch (_) { h = ''; }
  const c = espaces(d.compte).slice(0, 20);
  return { title: W.repub1, body: W.repubCorps1(h || '—', c), ligne: c };
};
const SORTE_test = (d, T, ctx) => ({ title: `🔔 ${T2[ctx.langue].test}`, body: T2[ctx.langue].testCorps, ligne: '' });
// (7 déc.) Le colis d'une VENTE que le transporteur renvoie chez le vendeur : jamais « vérifie le
// remboursement » (c'est l'acheteur qui est remboursé), le geste est de suivre la vente.
const SORTE_venteRevient = (d, T, ctx) => {
  const W = T2[ctx.langue];
  const a = nomCourt(d.article);
  const { title, reste } = titreAvecObjet(W.revient, a, d.article);
  return { title: `↩️ ${title}`, body: joindre(reste, W.revientCorps), ligne: a };
};
// Les sortes dont le corps porte un n° de SUIVI (imprimé sur le colis, demandé au point relais) : le filtre
// des identifiants ne retire pas « Mondial Relay n°12345678 » (un n° de compte ou de transaction, si).
const SORTES_SUIVI = new Set(['retrait']);

// (24 déc., allègement du démarrage) Les sortes sont réunies ici en UN objet, jamais complétées après coup
// (`SORTES.x = …`) : une affectation après coup est un effet que le bundler ne sait pas retirer — l'app,
// qui n'appelle pas `rediger`, embarquait alors au démarrage toutes les sortes et leurs textes (~70 Ko).
const SORTES = { ...SORTES_BASE, controleNuit: SORTE_controleNuit, colisMatin: SORTE_colisMatin, finFavoris: SORTE_finFavoris, finLot: SORTE_finLot, favoriEnvoye: SORTE_favoriEnvoye, achatsOutil: SORTE_achatsOutil, gestesAuto: SORTE_gestesAuto, resumeSoir: SORTE_resumeSoir, retrait: SORTE_retrait, arrivee: SORTE_arrivee, verification: SORTE_verification, arret: SORTE_arret, retraitsRetard: SORTE_retraitsRetard, retraitBilan: SORTE_retraitBilan, compteRestriction: SORTE_compteRestriction, venteAnnulee: SORTE_venteAnnulee, colisPerdu: SORTE_colisPerdu, retourARenvoyer: SORTE_retourARenvoyer, colisReparti: SORTE_colisReparti, retourArrive: SORTE_retourArrive, enLigne: SORTE_enLigne, repubManque: SORTE_repubManque, test: SORTE_test, venteRevient: SORTE_venteRevient };

export const SORTES_NOTIF = Object.keys(SORTES);

// Le texte d'une sorte, dans une langue. Rend { title, body, ligne } (titre ≤ 40,
// corps ≤ 90, sans identifiant technique) ou null (sorte inconnue / rien à dire).
export function rediger(r, { langue = 'fr', maintenant = Date.now(), relatif = true } = {}) {
  if (!r || typeof r !== 'object' || !SORTES[r.sorte]) return null;
  const l = langueNotif(langue);
  let out = null;
  try { out = SORTES[r.sorte](r, TXT[l], { langue: l, maintenant, relatif }); } catch (_) { out = null; }
  if (!out || !out.title) return null;
  const strict = !SORTES_SUIVI.has(r.sorte);
  return {
    title: couperMot(sansIdentifiant(out.title, { strict: true }), TITRE_MAX),
    body: couperMot(sansIdentifiant(out.body || '', { strict }), CORPS_MAX),
    ligne: couperMot(sansIdentifiant(out.ligne || '', { strict: true }), CORPS_MAX - 20),
  };
}


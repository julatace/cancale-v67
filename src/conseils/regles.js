// ══════════════════════════════════════════════════════════════════════════════
//  LE ROBOT QUI CONSEILLE — LES RÈGLES DE DÉPART (11 déc. 2026, robot-conseiller)
// ══════════════════════════════════════════════════════════════════════════════
//  Chaque règle : { id, source, urgence, ecrans, requis?, appareil?, poids?, juger(valeur, { maintenant }) → conseil | null }.
//  `valeur` est TOUJOURS une valeur LUE (le moteur a déjà écarté `undefined` en cours et `null` pas su) ; sa forme est
//  celle que rend src/conseils/sources.js. Une règle ne recalcule rien : elle lit le nombre que l'écran propriétaire
//  publie et décide seulement s'il y a un geste à proposer.
//  Les phrases sont des CLÉS (`tr`, 5 langues : src/i18n/langues/*/robotConseiller.js), « article », jamais « paire »
//  (décision de Julien du 11 déc.). `fait` = l'empreinte de ce que dit le conseil : un « Pas maintenant » tient tant
//  qu'elle ne change pas.
//  eBay : ses règles vivent dans src/ebay/conseils.js (`REGLES_EBAY`, même contrat) — branchées par LigneConseil.
// ══════════════════════════════════════════════════════════════════════════════
import { quandDe } from './moteur.js';
import { localeCourante } from '../i18n/index.js';

const entier = (x) => Number.isInteger(x) && x >= 0;

export const REGLES = [
  // 1. COLIS À ENVOYER — avant la date limite la plus proche (la publication de Ma journée, `vrm_colis_aposter`).
  {
    id: 'colis-envoyer', source: 'colisEnvoyer', urgence: 'presse', ecrans: ['ventes'], poids: 1,
    juger: (v, { maintenant }) => {
      if (!v || !entier(v.n) || v.n < 1) return null;
      const p = v.premier || null;
      const quand0 = p && !p.estimee ? quandDe(p.jour, maintenant) : null;
      const quand = quand0 === 'passe' ? null : quand0;   // jamais « au plus tard le 12 » quand le 12 est passé
      const retard = entier(v.enRetard) && v.enRetard > 0 ? v.enRetard : 0;
      const phrase = retard ? { cle: 'rc.envoyer.retard', v: { n: v.n, r: retard } }
        : quand ? { cle: 'rc.envoyer.avant', v: { n: v.n, quand, jour: p.jour, heure: p.heure || '' } }
          : { cle: 'rc.envoyer.n', v: { n: v.n } };
      const phraseSansN = retard ? { cle: 'rc.envoyer.retardSansN', v: { n: retard } }
        : quand ? { cle: 'rc.envoyer.avantSansN', v: { quand, jour: p.jour, heure: p.heure || '' } } : { cle: 'rc.envoyer.sansN' };
      return {
        urgence: 'presse', phrase, phraseSansN,
        // <robot-parle-vrai> : dit seulement quand ça presse (en retard, ou limite LUE aujourd'hui / demain) ; « 5 colis à envoyer » est déjà à l'écran.
        //   Et seulement pour des ventes relues du jour (`enRetardSur`, `jourSur`) : un vieil état « à envoyer » n'est pas un retard.
        utile: (entier(v.enRetardSur) && v.enRetardSur > 0) || ['aujourdhui', 'demain'].includes(v.jourSur ? quandDe(v.jourSur, maintenant) : null) ? 'geste' : '',
        geste: { cle: 'rc.geste.voirColis', tab: 'cat_bord', onglet: 'envoyer' },
        preuve: { n: v.n, ouvre: { tab: 'cat_bord', onglet: 'envoyer' } },
        fait: `${v.n}|${retard}|${p ? p.jour : ''}`,
      };
    },
  },
  // 2. COLIS À RETIRER — avant la fin de la garde (la publication d'Achats, `vrm_colis_retirer` : `urgents` = 1 jour ou moins).
  {
    id: 'colis-retirer', source: 'colisRetirer', urgence: 'presse', ecrans: ['achats'], poids: 2,
    juger: (v, { maintenant }) => {
      if (!v || !entier(v.n) || v.n < 1) return null;
      const urg = entier(v.urgents) && v.urgents > 0 ? v.urgents : 0;
      const quand = v.premier ? quandDe(v.premier, maintenant) : null;
      const phrase = urg ? { cle: 'rc.retirer.urgent', v: { n: v.n, u: urg } }
        : quand && quand !== 'passe' ? { cle: 'rc.retirer.avant', v: { n: v.n, quand, jour: v.premier } }
          : { cle: 'rc.retirer.n', v: { n: v.n } };
      const phraseSansN = urg ? { cle: 'rc.retirer.urgentSansN', v: { n: urg } }
        : quand && quand !== 'passe' ? { cle: 'rc.retirer.avantSansN', v: { quand, jour: v.premier } } : { cle: 'rc.retirer.sansN' };
      return {
        urgence: urg ? 'presse' : 'vend', phrase, phraseSansN,
        utile: urg || quand === 'aujourdhui' || quand === 'demain' ? 'geste' : '',   // <robot-parle-vrai> : la fin de la garde, pas « 4 colis à retirer »
        geste: { cle: 'rc.geste.voirRetraits', tab: 'cat_bord', onglet: 'retirer' },
        preuve: { n: v.n, ouvre: { tab: 'cat_bord', onglet: 'retirer' } },
        fait: `${v.n}|${urg}|${v.premier || ''}`,
      };
    },
  },
  // 3. DEUX ARTICLES SOUS LE MÊME N° — le seul rouge (§7). La publication de `vrm_a_trancher` (« numeros-double »).
  {
    id: 'numeros-double', source: 'numerosDouble', urgence: 'presse', ecrans: ['ventes', 'annonces', 'garage'], poids: 0,
    juger: (v) => {
      if (!v || !entier(v.n) || v.n < 1) return null;
      const nums = Array.isArray(v.nums) ? v.nums.filter(Boolean).slice(0, 3) : [];
      return {
        urgence: 'presse', utile: 'geste', attitude: 'souci', doublon: true,
        phrase: { cle: 'rc.double.n', v: { n: v.n } }, phraseSansN: { cle: 'rc.double.sansN', v: {} },
        geste: { cle: 'rc.geste.corriger', tab: 'cat_bord', onglet: 'envoyer', cible: '[data-numeros-double]' },
        preuve: { n: v.n, ouvre: { tab: 'cat_bord', onglet: 'envoyer', cible: '[data-numeros-double]' } },
        fait: `${v.n}|${nums.join(',')}`,
      };
    },
  },
  // 4. VENDU ICI, ENCORE EN LIGNE AILLEURS — à retirer avant une double vente (le centre de notifications de la coque :
  //    ses lignes `retrait`, la règle `numerosDejaVendus` par IDENTITÉ, jamais le titre).
  {
    id: 'vendu-en-ligne', source: 'venduesEnLigne', urgence: 'presse', ecrans: ['annonces', 'ventes'], poids: 3,
    juger: (v) => {
      if (!v || !entier(v.n) || v.n < 1) return null;
      const ouvre = { tab: v.tab || 'journee' };
      return {
        // <robot-parle-vrai> : « encore en ligne » d'après une lecture du site de moins de 3 jours ; plus vieille ⇒ à sa demande seulement.
        urgence: 'presse', utile: v.vieux === true ? '' : 'geste',
        phrase: { cle: 'rc.vendu.n', v: { n: v.n } }, phraseSansN: { cle: 'rc.vendu.sansN', v: {} },
        geste: { cle: 'rc.geste.retirer', ...ouvre }, preuve: { n: v.n, ouvre },
        fait: `${v.n}|${v.sig || ''}`,
      };
    },
  },
  // 5. LA DÉCLARATION URSSAF — le rappel du centre de notifications (`rappelUrssaf` : période finie, pas notée
  //    « déclarée », 3 premiers jours du mois ou 7 derniers avant l'échéance ; micro-entrepreneur seulement).
  {
    id: 'urssaf', source: 'urssaf', urgence: 'presse', ecrans: ['compta'], poids: 4,
    juger: (v, { maintenant }) => {
      if (!v || v.aFaire !== true || typeof v.dueIso !== 'string') return null;
      const quand = quandDe(v.dueIso, maintenant);
      return {
        urgence: v.proche ? 'presse' : 'entretien', utile: quand && quand !== 'passe' ? 'geste' : '',
        phrase: { cle: v.proche ? 'rc.urssaf.proche' : 'rc.urssaf.mois', v: { label: String(v.label || ''), quand: quand || 'date', jour: v.dueIso } },
        geste: { cle: 'rc.geste.declarer', tab: 'argent_declarer' },
        preuve: { n: null, ouvre: { tab: 'argent_declarer' } },
        fait: `${v.label}|${v.dueIso}|${v.proche ? 1 : 0}`,
      };
    },
  },
  // 6. LES OFFRES REÇUES QUI ATTENDENT SA RÉPONSE — la liste « Offres reçues restées sans réponse » (src/offresSansReponse.js,
  //    choix n° 33 de Julien) publiée par Messages. Aucune durée (« depuis 24 h » est refusé, §3) : l'offre, c'est tout.
  {
    id: 'offres-attente', source: 'offres', urgence: 'vend', ecrans: ['messages', 'annonces'], requis: false, poids: 1,
    juger: (v) => {
      if (!v || !entier(v.n) || v.n < 1) return null;
      return {
        // <robot-parle-vrai> : une offre de plus de 48 h n'attend plus (elle a expiré, ou la conversation n'a pas été relue).
        urgence: 'vend', utile: Number(v.recentes) > 0 ? 'geste' : '',
        phrase: { cle: 'rc.offres.n', v: { n: v.n } }, phraseSansN: { cle: 'rc.offres.sansN', v: {} },
        geste: { cle: 'rc.geste.repondre', tab: 'messages' }, preuve: { n: v.n, ouvre: { tab: 'messages' } },
        fait: `${v.n}|${v.sig || ''}`,
      };
    },
  },
  // 7. ANNONCES SANS PRIX MINI alors que les offres automatiques en dépendent (le chiffre publié par Annonces,
  //    `annonces.prixMini` : sans seuil, rien n'est accepté — CLAUDE.md §3).
  {
    id: 'prix-mini', source: 'prixMini', urgence: 'vend', ecrans: ['annonces'], requis: false, poids: 2,
    juger: (v) => {
      if (!v || v.offresAuto !== true || !entier(v.total) || !entier(v.nbMini)) return null;
      const n = v.total - v.nbMini;
      if (n < 1) return null;
      return {
        urgence: 'vend', bulle: 'prix-mini',
        phrase: { cle: 'rc.prixMini.n', v: { n } }, phraseSansN: { cle: 'rc.prixMini.sansN', v: {} },
        geste: { cle: 'rc.geste.selectionner', tab: 'cat_annonces', vue: 'selection' },
        preuve: { n, ouvre: { tab: 'cat_annonces', vue: 'selection' } },
        fait: `${v.total}|${v.nbMini}`,
      };
    },
  },
  // 8. PRIX D'ACHAT MANQUANTS — le bénéfice ne compte pas ces articles (la publication `vrm_a_trancher`,
  //    « achats-sans-prix », par Annonces). Le chiffre faux est la porte pour le corriger (§5) : « Saisir ».
  {
    id: 'prix-achat', source: 'prixAchat', urgence: 'entretien', ecrans: ['annonces', 'compta', 'garage'], poids: 1,
    juger: (v) => {
      if (!v || !entier(v.n) || v.n < 1) return null;
      return {
        urgence: 'entretien', bulle: 'prix-achat',
        phrase: { cle: 'rc.achat.n', v: { n: v.n } }, phraseSansN: { cle: 'rc.achat.sansN', v: {} },
        geste: { cle: 'rc.geste.saisir', tab: 'cat_annonces', vue: 'sansachat' },
        preuve: { n: v.n, ouvre: { tab: 'cat_annonces', vue: 'sansachat' } },
        fait: String(v.n),
      };
    },
  },
  // 9. REPUBLICATIONS INTERROMPUES — « Reprendre » (l'atelier Republier, 5.408 : chaque paire arrêtée en route).
  {
    id: 'repub-interrompue', source: 'repub', urgence: 'entretien', ecrans: ['annonces'], requis: false, poids: 2,
    juger: (v) => {
      if (!v || !entier(v.n) || v.n < 1) return null;
      return {
        urgence: 'entretien', utile: 'geste',
        phrase: { cle: 'rc.repub.n', v: { n: v.n } }, phraseSansN: { cle: 'rc.repub.sansN', v: {} },
        geste: { cle: 'rc.geste.reprendre', tab: 'cat_annonces', vue: 'republier' },
        preuve: { n: v.n, ouvre: { tab: 'cat_annonces', vue: 'republier' } },
        fait: `${v.n}|${v.sig || ''}`,
      };
    },
  },
  // 10. UN COMPTE PAS RELU — ses ventes datent (`comptesARelireDe(liveStats)`, LA règle de la puce de Colis).
  {
    id: 'compte-a-relire', source: 'comptes', urgence: 'entretien', ecrans: ['ventes', 'achats', 'messages'], poids: 3,
    juger: (v0, ctx = {}) => {
      if (!Array.isArray(v0) || !v0.length) return null;
      // (11 déc., urgence ventes) Ces âges sont ceux de la LISTE DES VENTES du compte. Là où la note « Ventes de X lues le … ·
      // ouvre Mes ventes » (src/ventes/NoteVentesPasRelues.jsx) le dit déjà pour CE compte (Ventes, Ma journée : `ctx.contexte.pasRelues`,
      // les uid que l'écran Ventes a publiés), le robot se tait pour lui — jamais deux messages sur la fraîcheur d'un compte.
      const pasRelues = ctx.contexte && ctx.contexte.pasRelues instanceof Set ? ctx.contexte.pasRelues : null;
      const dejaDit = (c) => !!(pasRelues && (ctx.ecran === 'ventes' || ctx.ecran === 'journee') && c && pasRelues.has(String(c.uid || '')));
      // (19 déc., app-intelligente) La coupure de ce compte, déjà dite UNE fois par le robot qui guide (src/robot/anomalies.js) : tue ici.
      const guide = ctx.contexte && ctx.contexte.guideComptes instanceof Set ? ctx.contexte.guideComptes : null;
      const ditGuide = (c) => !!(guide && c && guide.has(String(c.uid || '')));
      const v = v0.filter((c) => !dejaDit(c) && !ditGuide(c));
      if (!v.length) return { ailleurs: true };
      const noms = v.map((c) => String(c && c.login || '')).filter(Boolean);
      const jours = Math.max(...v.map((c) => Number(c && c.jours) || 0));
      const dateCourte = (ms) => { try { return new Date(ms).toLocaleDateString(localeCourante(), { day: 'numeric', month: 'short' }); } catch (_) { return ''; } };
      const phrase = v.length === 1 && noms[0] && Number.isFinite(Number(v[0].lu)) && dateCourte(Number(v[0].lu))
        ? { cle: 'rc.compte.ventes', v: { compte: noms[0], date: dateCourte(Number(v[0].lu)) } }
        : v.length === 1 && noms[0] && jours >= 2
        ? { cle: 'rc.compte.un', v: { compte: noms[0], j: Math.round(jours) } }
        : { cle: 'rc.compte.n', v: { n: v.length } };
      return {
        urgence: 'entretien', phrase,
        geste: { cle: 'rc.geste.comptes', tab: 'vintedaccounts' },
        preuve: { n: v.length, ouvre: { tab: 'vintedaccounts' } },
        fait: noms.sort().join(','),
      };
    },
  },
  // 11. L'EXTENSION ABSENTE OU PAS À JOUR — sur un ordinateur seulement (un iPhone n'en a pas). Le chiffre de la coque
  //     (`coque.extension`, la règle `extEstEnRetard`).
  {
    id: 'extension', source: 'extension', urgence: 'entretien', ecrans: ['annonces', 'ventes', 'messages'], appareil: 'ordinateur', poids: 4,
    juger: (v) => {
      if (v !== 'absente' && v !== 'retard') return null;
      return {
        urgence: 'entretien',
        phrase: { cle: v === 'retard' ? 'rc.ext.retard' : 'rc.ext.absente', v: {} },
        geste: { cle: v === 'retard' ? 'rc.geste.mettreAJour' : 'rc.geste.installer', tab: 'extension' },
        preuve: { n: null, ouvre: { tab: 'extension' } },
        fait: v,
      };
    },
  },
];

// ════════════════════════════════════════════════════════════════════════════
// « TÉLÉCHARGER TOUTES MES DONNÉES » — RGPD art. 15 et 20 (12 nov., lot
// agent2-ouverture-clients, validé par Julien : « indispensable »)
// ════════════════════════════════════════════════════════════════════════════
// Généré CÔTÉ SERVEUR, pour le compte de SA session (jeton vérifié par Supabase),
// page par page (`suite`) : chaque réponse reste sous la limite de Vercel
// (4,5 Mo), une ligne trop grande part en plusieurs morceaux du MÊME fichier.
// L'app assemble les morceaux dans un zip (un seul dossier) — elle n'ajoute rien.
//
// CE QUI PART : toutes ses lignes `app_data` (ventes, achats, annonces captées,
// e-mails rangés, réglages, factures Pro…), ses comptes de revente (identifiant,
// pseudo, site), son abonnement, son parrainage (son code, des NOMBRES), les
// signalements qu'il a envoyés, ses adresses prouvées, son e-mail de connexion ; (29 déc.) l'historique de l'IA, ses N° gardés,
// le journal et les commandes de l'agent eBay, son profil et ses messages envoyés dans la communauté.
// CE QUI NE PART PAS, et le fichier LISEZMOI le dit :
//   · les HTML bruts, transactions brutes, relevés techniques (lourds) : leur RÉSUMÉ
//     part (id, date, `meta`) ; (22 déc.) les PDF et pièces jointes, eux, partent EN
//     ENTIER dans `pieces/`, une ligne par appel, en morceaux (`PIECES`) ;
//   · les jetons et clés (Vinted, eBay, widget, téléphones, anciennes clés de services) : un
//     fichier téléchargé ne doit jamais pouvoir ouvrir un compte ;
//   · l'identité des AUTRES (le parrain, les filleuls) : seulement des nombres.
// ⚠️ CHAQUE lecture porte `owner=eq.<lui>` (ou, sous le propriétaire neutre /
//    le propriétaire de l'installation, `data->>owner` / `data->>de` = lui) ;
//    `scripts/audit-export-rgpd.cjs` sert deux vendeurs et exige que rien de
//    l'autre ne sorte. Lecture ratée ⇒ 503 : jamais une page vide qui aurait
//    l'air complète (« rien lu » ≠ « rien »).
// ════════════════════════════════════════════════════════════════════════════
import { sbCle } from './cle.js';
import { fetchAvecDelai } from './fetch-delai.js';   // (12 nov.) chaque appel sortant a un délai
import { PROPRIETAIRE_NEUTRE } from './proprietaire-email.js';
import { chiffresParrain, modeActuel, ibanMasque, vueFilleuls } from './parrainage-regle.js';   // (25 nov.) le parrainage à 20 %

// Lignes LOURDES : seul leur résumé part (motifs `like` de PostgREST).
export const LOURDS = ['harvest_*_txn_*', 'harvest_*_label_*', 'email_bord_*', 'email_html_*', 'email_qpj_*', 'email_ipj_*', 'backup_*', 'lbc_catalogue', 'lbc_recon', 'harvest_*_seen_urls', 'harvest_*_wreq_*', 'harvest_*_pickup_points', 'ebay_categories'];
// (22 déc.) Les PDF et pièces jointes (bordereaux, factures, pièces des e-mails) : RGPD art. 20, « tout ce que
// VRM garde » — ils partent EN ENTIER, dans `pieces/`, UNE ligne par appel, coupée en morceaux de `MORCEAU`
// (une ligne de plusieurs Mo ne fait jamais une réponse de plus de 4,5 Mo ; jamais `select=data` en lot).
export const PIECES = ['harvest_*_label_*', 'email_bord_*', 'email_qpj_*', 'email_ipj_*'];
// Lignes SECRÈTES : rien ne part (ni contenu, ni résumé).
export const SECRETS = ['ebay_tokens*', 'push_subs', 'vrm_photoroom_cle', 'photoroom_cle', 'vrm_widget_token', 'vrm_sms_token', 'jeton_*', 'vrm_coffre*'];
// Un champ de jeton, où qu'il soit dans une ligne, est retiré.
// ⚠️ (29 déc., revue api-sécurité) `jeton` aussi : les liens publics VIVANTS du vendeur y sont rangés en clair
// (`vrm_comptable.data.jeton`, `vrm_agenda.data.jeton`, `vrm_aidant.data.liens[].jeton`, `vrm_catalogue_*.data.jeton`,
// `lien.jeton` d'une facture) : un fichier exporté ne doit jamais pouvoir ouvrir la compta, les colis ou les codes de retrait.
const CLE_SECRETE = /^(access_token|refresh_token|csrf_token|id_token|client_secret|password|mot_de_passe|motDePasse|p256dh|auth|secret|cle_api|api_key|apiKey|token|jeton)$/i;
// Les clés secrètes rangées COMME CHAMP (la ligne `main` porte `vrm_widget_token` et
// `vrm_sms_token` : api/widget.js les y lit) partent aussi — les mêmes noms que `SECRETS`.
const CLE_SECRETE_LIGNE = /^(ebay_tokens.*|push_subs|vrm_widget_token|vrm_sms_token|jeton_.*|vrm_coffre.*)$/i;
export function sansSecrets(v, prof = 0) {
  if (prof > 60 || v === null || typeof v !== 'object') return v;
  if (Array.isArray(v)) return v.map((x) => sansSecrets(x, prof + 1));
  const o = {};
  for (const k of Object.keys(v)) if (!CLE_SECRETE.test(k) && !CLE_SECRETE_LIGNE.test(k)) o[k] = sansSecrets(v[k], prof + 1);
  return o;
}
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const MORCEAU = 1500000;          // caractères par réponse (< 4,5 Mo une fois en JSON)
const LOT = 25;                          // lignes lues par appel
export const DOSSIER = (quand = new Date()) => `VRM-mes-donnees-${quand.toISOString().slice(0, 10)}`;
export const nomFichier = (id) => String(id).replace(/[^\w.-]+/g, '_').slice(0, 120) || 'ligne';

const enc = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
export function lireCurseur(s) {
  if (!s) return { p: 'lignes', a: '', m: 0 };
  try {
    const c = JSON.parse(Buffer.from(String(s), 'base64url').toString('utf8'));
    if (!c || !['lignes', 'resumes', 'pieces', 'compte', 'longues'].includes(c.p) || typeof c.a !== 'string' || !Number.isInteger(c.m) || c.m < 0 || (c.cur != null && typeof c.cur !== 'string')) return null;
    return c;
  } catch (_) { return null; }
}
const pas = (l) => l.map((x) => `id.not.like.${x}`).join(',');

async function lire(url, service, chemin, fetcher) {
  try {
    const r = await fetcher(`${url}/rest/v1/${chemin}`, { headers: sbCle(service), signal: AbortSignal.timeout(15000) });
    if (r.status === 404) return [];            // table absente ici : rien à exporter
    if (!r.ok) return null;
    const j = await r.json();
    return Array.isArray(j) ? j : null;
  } catch (_) { return null; }
}
// (31 déc.) Supabase rend 1 000 lignes AU PLUS, quel que soit `limit=`, sans le dire (§4.5) : une liste se lit donc PAGE
// PAR PAGE, dans un ordre stable (`order=` sur une clé unique), jusqu'à une page courte. Une page ratée, ou une liste sans
// fin (`PAGES_MAX`) ⇒ `null` : jamais une liste coupée donnée pour complète.
export const PAGE_BASE = 1000;
const PAGES_MAX = 100;
const lirePage = (url, service, chemin, fetcher, debut) => lire(url, service, `${chemin}&limit=${PAGE_BASE}&offset=${debut}`, fetcher);
async function lireListe(url, service, chemin, fetcher) {
  const tout = [];
  for (let i = 0; i < PAGES_MAX; i++) {
    const l = await lirePage(url, service, chemin, fetcher, i * PAGE_BASE);
    if (!l) return null;
    tout.push(...l);
    if (l.length < PAGE_BASE) return tout;
  }
  return null;
}
// Les listes qui peuvent être LONGUES et lourdes : leur première page est dans compte.json, la suite dans `suite/`, une page
// par fichier et par appel (une réponse reste sous la limite de Vercel).
const LONGUES = [
  ['historique-ia', (o) => `ia_generations?owner=eq.${o}&select=generation,periode,sorte,article,rang,credit,demandes,cree&order=cree.asc,generation.asc`],
  ['agent-ebay-journal', (o) => `vrm_agent_journal?owner=eq.${o}&select=at,compte,geste,cible,numero,resultat,centimes,texte,ref,source&order=at.asc,id.asc`],
  ['agent-ebay-commandes', (o) => `vrm_agent_commandes?owner=eq.${o}&select=plateforme,compte,commande,etape,rang,branche,numero,voie&order=plateforme.asc,compte.asc,commande.asc`],
  ['communaute-messages', (o) => `vrm_communaute_messages?de=eq.${o}&select=texte,envoye_le,lu_le,masque&order=envoye_le.asc,id.asc`],
];

// Une page de l'export. `utilisateur` : { id, email, created_at } LU dans le jeton
// (jamais un champ envoyé par le navigateur). Rend { code, corps }.
// (30 déc., « Tout télécharger ») `pieces: false` : les PDF et pièces jointes ne partent PAS (leur résumé, oui — `resumes`) ;
// le fichier unique que l'app assemble (src/toutTelecharger.js) le DIT. Tout le reste est identique.
export async function pageExport({ utilisateur, curseur, url, service, proprio = '', fetcher = fetchAvecDelai, maintenant = Date.now(), pieces = true }) {
  if (!utilisateur || !UUID.test(String(utilisateur.id || ''))) return { code: 401, corps: { ok: false, erreur: 'session' } };
  if (!service) return { code: 503, corps: { ok: false, erreur: 'pas-su', message: "Export pas prêt sur ce serveur. Réessaie plus tard." } };
  const c = lireCurseur(curseur);
  if (!c) return { code: 400, corps: { ok: false, erreur: 'curseur' } };
  const o = encodeURIComponent(utilisateur.id);
  const dossier = DOSSIER(new Date(maintenant));
  const pasSu = { code: 503, corps: { ok: false, erreur: 'pas-su', message: "Je n'ai pas pu tout lire. Rien n'est perdu : relance l'export dans un instant." } };
  const morceaux = [];
  let budget = MORCEAU;

  if (c.p === 'lignes') {
    // Curseur : `a` = dernier id ENTIÈREMENT sorti ; `cur` + `m` = une ligne trop
    // grande en cours (ses `m` premiers caractères sont déjà partis).
    const base = `app_data?owner=eq.${o}&and=(${pas(SECRETS)},${pas(LOURDS)})&select=id,updated_at,data&order=id.asc`;
    let a = c.a, suite = null, lues = 0;
    const sortir = (l, depuis) => {
      const donnees = sansSecrets(l.data);
      // Un signalement reçu (propriétaire de l'installation) : jamais l'identifiant de qui l'a envoyé.
      if (/^signalement_/.test(String(l.id)) && donnees && typeof donnees === 'object') delete donnees.de;
      const texte = JSON.stringify({ id: l.id, modifie: l.updated_at || null, donnees }, null, 2);
      const reste = texte.slice(depuis), nom = `${dossier}/donnees/${nomFichier(l.id)}.json`;
      if (reste.length > budget) {
        if (morceaux.length && budget < 50000) return { p: 'lignes', a, cur: l.id, m: depuis };
        morceaux.push({ nom, texte: reste.slice(0, budget) });
        return { p: 'lignes', a, cur: l.id, m: depuis + budget };
      }
      morceaux.push({ nom, texte: reste }); budget -= reste.length; a = l.id; return null;
    };
    if (c.cur) {
      const une = await lire(url, service, `${base}&id=eq.${encodeURIComponent(c.cur)}`, fetcher);
      if (!une) return pasSu;
      if (une[0] && (!une[0].owner || une[0].owner === utilisateur.id)) suite = sortir(une[0], c.m); else a = c.cur;
    }
    if (!suite) {
      const lignes = await lire(url, service, `${base}${a ? `&id=gt.${encodeURIComponent(a)}` : ''}&limit=${LOT}`, fetcher);
      if (!lignes) return pasSu;
      lues = lignes.length;
      for (const l of lignes) {
        if (l.owner && l.owner !== utilisateur.id) continue;                     // défense : jamais la ligne d'un autre
        suite = sortir(l, 0);
        if (suite) break;
      }
      if (!suite) suite = lignes.length < LOT ? { p: 'resumes', a: '', m: 0 } : { p: 'lignes', a, m: 0 };
    }
    return { code: 200, corps: { ok: true, morceaux, suite: enc(suite), fini: false, etape: 'lignes', lues } };
  }
  if (c.p === 'resumes') {
    const filtreA = c.a ? `&id=gt.${encodeURIComponent(c.a)}` : '';
    const ou = `or=(${LOURDS.map((x) => `id.like.${x}`).join(',')})`;
    const lignes = await lire(url, service, `app_data?owner=eq.${o}&${ou}${filtreA}&select=id,updated_at,meta&order=id.asc&limit=500`, fetcher);
    if (!lignes) return pasSu;
    if (lignes.length) morceaux.push({ nom: `${dossier}/resumes/${String(c.m + 1).padStart(3, '0')}.json`, texte: JSON.stringify(lignes.filter((l) => !l.owner || l.owner === utilisateur.id).map((l) => ({ id: l.id, modifie: l.updated_at || null, resume: sansSecrets(l.meta || null) })), null, 2) });
    const suite = lignes.length < 500 ? { p: pieces ? 'pieces' : 'compte', a: '', m: 0 } : { p: 'resumes', a: lignes[lignes.length - 1].id, m: c.m + 1 };
    return { code: 200, corps: { ok: true, morceaux, suite: enc(suite), fini: false, etape: 'resumes', lues: lignes.length } };
  }
  if (c.p === 'pieces' && pieces) {
    // Curseur : `a` = dernière pièce ENTIÈREMENT sortie ; `cur` + `m` = la pièce en cours (ses `m` premiers caractères partis).
    // Une seule ligne lue par appel : une pièce pèse jusqu'à quelques Mo (jamais un lot de `data` lourdes).
    const ou = `or=(${PIECES.map((x) => `id.like.${x}`).join(',')})`;
    const base = `app_data?${ou}&owner=eq.${o}&and=(${pas(SECRETS)})&select=id,owner,updated_at,data&order=id.asc&limit=1`;
    const chemin = c.cur ? `${base}&id=eq.${encodeURIComponent(c.cur)}` : `${base}${c.a ? `&id=gt.${encodeURIComponent(c.a)}` : ''}`;
    const lignes = await lire(url, service, chemin, fetcher);
    if (!lignes) return pasSu;
    const l = lignes[0];
    if (!l) {
      const suite = c.cur ? { p: 'pieces', a: c.cur, m: 0 } : { p: 'compte', a: '', m: 0 };   // la pièce en cours a disparu : on passe
      return { code: 200, corps: { ok: true, morceaux, suite: enc(suite), fini: false, etape: 'pieces', lues: 0 } };
    }
    if (l.owner && l.owner !== utilisateur.id) return pasSu;                   // défense : jamais la pièce d'un autre
    const texte = JSON.stringify({ id: l.id, modifie: l.updated_at || null, donnees: sansSecrets(l.data) }, null, 2);
    const depuis = c.cur ? c.m : 0;
    const reste = texte.slice(depuis);
    const nom = `${dossier}/pieces/${nomFichier(l.id)}.json`;
    let suite;
    if (reste.length > MORCEAU) { morceaux.push({ nom, texte: reste.slice(0, MORCEAU) }); suite = { p: 'pieces', a: c.a, cur: l.id, m: depuis + MORCEAU }; }
    else { morceaux.push({ nom, texte: reste }); suite = { p: 'pieces', a: l.id, m: 0 }; }
    return { code: 200, corps: { ok: true, morceaux, suite: enc(suite), fini: false, etape: 'pieces', lues: 1 } };
  }

  if (c.p === 'longues') {
    // Curseur : `a` = la liste en cours ; `m` = les lignes déjà sorties.
    const i = LONGUES.findIndex(([nom]) => nom === c.a);
    if (i < 0) return { code: 400, corps: { ok: false, erreur: 'curseur' } };
    const lignes = await lirePage(url, service, LONGUES[i][1](o), fetcher, c.m);
    if (!lignes) return pasSu;
    if (lignes.length) morceaux.push({ nom: `${dossier}/suite/${LONGUES[i][0]}-${String(Math.floor(c.m / PAGE_BASE) + 1).padStart(3, '0')}.json`, texte: JSON.stringify(lignes.map((x) => sansSecrets(x)), null, 2) });
    const suite = lignes.length >= PAGE_BASE ? { p: 'longues', a: c.a, m: c.m + PAGE_BASE } : LONGUES[i + 1] ? { p: 'longues', a: LONGUES[i + 1][0], m: PAGE_BASE } : null;
    return { code: 200, corps: { ok: true, morceaux, suite: suite && enc(suite), fini: !suite, etape: 'longues', lues: lignes.length } };
  }

  // c.p === 'compte' : tout ce qui n'est pas dans app_data, en une page.
  const [comptes, abo, code, parrain, filleul, preuves, signalements, gains, choix, iban, verses, lignesP, montrer] = await Promise.all([
    lire(url, service, `vinted_accounts?owner=eq.${o}&select=vinted_user_id,login,domain`, fetcher),
    lire(url, service, `abonnements?owner=eq.${o}&select=statut,plan,fin_periode,annule_fin_periode,mode_test,client_stripe`, fetcher),
    lire(url, service, `parrainage_codes?owner=eq.${o}&select=code`, fetcher),
    lireListe(url, service, `parrainages?parrain=eq.${o}&select=paye_le,credit_parrain_le&order=inscrit.asc,filleul.asc`, fetcher),
    lire(url, service, `parrainages?filleul=eq.${o}&select=inscrit,paye_le,credit_filleul_le`, fetcher),
    lire(url, service, `app_data?owner=eq.${PROPRIETAIRE_NEUTRE}&id=like.vrm_email_preuve_*&data->>owner=eq.${o}&select=id,updated_at,adresse:data->>adresse`, fetcher),
    proprio ? lire(url, service, `app_data?owner=eq.${encodeURIComponent(proprio)}&id=like.signalement_*&data->>de=eq.${o}&select=id,updated_at,data`, fetcher) : Promise.resolve([]),
    // (25 nov.) Le parrainage à 20 % (049) : ses gains (des NOMBRES, filleuls anonymes), son choix, son IBAN masqué.
    lireListe(url, service, `parrainage_gains?parrain=eq.${o}&select=facture,filleul,montant_centimes,facture_centimes,paye_le,mois,due_le,annulee_le,annulee_raison,rembourse_centimes,credite_le&order=facture.asc`, fetcher),
    lire(url, service, `parrainage_choix?parrain=eq.${o}&select=mode,le&order=le.asc`, fetcher),
    lire(url, service, `parrainage_iban?parrain=eq.${o}&select=iban,titulaire,le`, fetcher),
    lire(url, service, `parrainage_versements?parrain=eq.${o}&select=montant_centimes,verse_le`, fetcher),
    // (25 nov.) Ses filleuls (anonymes : « Filleul N », ordre d'inscription) et, s'il est filleul, son choix de montrer son prénom.
    lireListe(url, service, `parrainages?parrain=eq.${o}&select=filleul,inscrit&order=inscrit.asc,filleul.asc`, fetcher),
    lire(url, service, `app_data?owner=eq.${o}&id=eq.vrm_parrainage_montrer&select=montrer:data->>montrer,nom:data->>nom,le:data->>le`, fetcher),
  ]);
  // (29 déc., revue sécurité v18 — RGPD art. 15/20) Ce que VRM garde EN SON NOM hors de app_data : l'historique de l'IA
  // (ia_generations, 067), ses N° gardés (numeros_gardes, 068), le journal de l'agent eBay (le texte EXACT de ce qui est
  // parti en son nom, 014) et les commandes que l'agent a suivies, son profil et les messages qu'IL a envoyés dans la
  // communauté (018). Chaque lecture porte `owner=eq.<lui>` (ou `de=eq.<lui>`) ; une table absente ⇒ [] (rien à exporter) ;
  // le coffre de l'agent (ses accès chiffrés) ne part jamais.
  const [iaGen, agentJournal, agentCommandes, commuMessages, numGardes, commuProfil] = await Promise.all([
    ...LONGUES.map(([, chemin]) => lirePage(url, service, chemin(o), fetcher, 0)),
    lire(url, service, `numeros_gardes?owner=eq.${o}&select=numeros,garde_le`, fetcher),
    lire(url, service, `vrm_communaute_profils?owner=eq.${o}&select=pseudo,ville,pays,lat,lon,cree_le,maj_le`, fetcher),
  ]);
  if ([iaGen, numGardes, agentJournal, agentCommandes, commuProfil, commuMessages].some((x) => x === null)) return pasSu;
  // (27 déc., pf-serveur) L'IBAN posé aujourd'hui vit dans `affiliation_iban` (072, chiffré) : dit masqué, comme à l'écran.
  const iban2 = await lire(url, service, `affiliation_iban?beneficiaire=eq.pr-${o}&select=pays,fin4,maj`, fetcher);
  if (iban2 === null) return pasSu;
  const i2 = iban2[0] && iban2[0].fin4 ? { iban_masque: `${iban2[0].pays || ''}•• •••• ${iban2[0].fin4}`, titulaire: null, le: iban2[0].maj || null } : null;
  if ([comptes, abo, code, parrain, filleul, preuves, signalements, gains, choix, iban, verses, lignesP, montrer].some((x) => x === null)) return pasSu;
  const ch = chiffresParrain({ gains, choix, versements: verses, maintenant, limite: Infinity });
  const compte = {
    exporte_le: new Date(maintenant).toISOString(),
    connexion: { email: utilisateur.email || null, compte_cree_le: utilisateur.created_at || null },
    comptes_de_revente: comptes,
    abonnement: abo[0] || null,
    parrainage: {
      ton_code: (code[0] && code[0].code) || null,
      tes_filleuls: { inscrits: parrain.length, ont_paye: parrain.filter((x) => x.paye_le).length, mois_offerts: parrain.filter((x) => x.credit_parrain_le).length },
      parraine: filleul[0] ? { inscrit_le: filleul[0].inscrit || null, mois_offert: !!filleul[0].credit_filleul_le } : null,
      // (25 nov.) Tes 20 % : le mode choisi (et son historique), l'IBAN masqué, les montants.
      reglement: { mode: modeActuel(choix, maintenant), choix_successifs: choix.map((c) => ({ mode: c.mode, le: c.le })), iban: iban[0] ? { iban_masque: ibanMasque(iban[0].iban), titulaire: iban[0].titulaire || null, le: iban[0].le || null } : i2 },
      tes_gains: { total_centimes: ch.totalCentimes, en_attente_centimes: ch.attenteCentimes, credite_centimes: ch.crediteCentimes, verse_centimes: ch.verseCentimes, a_verser_centimes: ch.aVerserCentimes,
        detail: ch.historique.map((x) => ({ filleul: x.filleul ? 'Filleul ' + x.filleul : null, mois: x.mois, paye_le: x.payeLe, du_le: x.dueLe, centimes: x.centimes, etat: x.etat })) },
      tes_filleuls_detail: vueFilleuls({ lignes: lignesP, gains, choix, versements: verses, maintenant }).filleuls.map((f) => ({ filleul: 'Filleul ' + f.rang, inscrit_le: f.inscritLe, mois_payes: f.moisPayes, gagne_centimes: f.gagneCentimes,
        paiements: f.paiements.map((x) => ({ paye_le: x.payeLe, paye_centimes: x.payeCentimes, ta_part_centimes: x.partCentimes, etat: x.etat })) })),
      // Filleul : ton choix de montrer (ou non) ton prénom à ton parrain (décoché par défaut).
      montrer_prenom_au_parrain: montrer[0] ? { montrer: String(montrer[0].montrer) === 'true', prenom: montrer[0].nom || null, le: montrer[0].le || null } : { montrer: false, prenom: null },
    },
    adresses_prouvees: preuves.map((p) => ({ adresse: p.adresse || null, le: p.updated_at || null })),
    signalements_envoyes: signalements.map((s) => { const d = sansSecrets(s.data || {}); delete d.de; return { id: s.id, le: s.updated_at || null, ...d }; }),
    historique_ia: iaGen,
    numeros_gardes: numGardes[0] || null,
    agent_ebay: { journal: agentJournal.map((x) => sansSecrets(x)), commandes_suivies: agentCommandes },
    communaute: { profil: commuProfil[0] || null, messages_envoyes: commuMessages },
  };
  morceaux.push({ nom: `${dossier}/compte.json`, texte: JSON.stringify(compte, null, 2) });
  morceaux.push({ nom: `${dossier}/LISEZMOI.txt`, texte: lisezMoi(maintenant) });
  const longue = [iaGen, agentJournal, agentCommandes, commuMessages].findIndex((l) => l.length >= PAGE_BASE);
  const suite = longue < 0 ? null : { p: 'longues', a: LONGUES[longue][0], m: PAGE_BASE };
  return { code: 200, corps: { ok: true, morceaux, suite: suite && enc(suite), fini: !suite, etape: 'compte' } };
}

export function lisezMoi(maintenant = Date.now()) {
  const jour = new Date(maintenant).toLocaleDateString('fr-FR', { timeZone: 'Europe/Paris', day: 'numeric', month: 'long', year: 'numeric' });
  return [
    `Tes données VRM — exportées le ${jour}`,
    '',
    'compte.json      : ton e-mail de connexion, tes comptes de revente, ton abonnement, ton parrainage (des nombres), tes adresses prouvées, tes signalements,',
    '                   l’historique de l’IA, tes N° gardés, le journal de l’agent eBay (ce qui est parti en ton nom), ton profil et tes messages de la communauté.',
    'suite/           : la suite des listes de plus de 1 000 lignes de compte.json (IA, agent eBay, messages), dans l’ordre.',
    'donnees/         : un fichier par ligne de tes données (ventes, achats, annonces, e-mails rangés, réglages, factures…), au format JSON.',
    'resumes/         : le résumé des éléments lourds (bordereaux PDF, pièces jointes, transactions brutes) : identifiant, date, résumé.',
    'pieces/          : les PDF et pièces jointes EN ENTIER (bordereaux, factures, pièces des e-mails), au format JSON (le PDF y est en base64).',
    '',
    'Ce qui ne figure pas ici, exprès :',
    ' - les transactions brutes, les copies HTML des e-mails et les relevés techniques : leur résumé est dans resumes/ ;',
    ' - les jetons et clés de connexion (Vinted, eBay, widget, téléphones, anciennes clés de services) : un fichier ne doit jamais pouvoir ouvrir un compte ;',
    ' - l’identité des autres personnes (parrain, filleuls) : seulement des nombres.',
    '',
    'Pour corriger ou supprimer : Paramètres → Mon compte. Pour toute question : l’adresse de contact des mentions légales (vrm.center/legal/mentions-legales.html).',
    '',
  ].join('\r\n');
}

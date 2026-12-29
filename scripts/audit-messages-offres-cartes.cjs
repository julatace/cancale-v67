#!/usr/bin/env node
// ═════════════════════════════════════════════════════════════════════════════
//  AUDIT — L'OFFRE DANS LE FIL, COMME VINTED (21 déc., lot messages-favoris-21dec)
//  Julien : « fais le même affichage que pour Vinted, mais dans VRM ». Chaque offre du fil est une carte qui DIT son état :
//  proposée · contre-offre · acceptée · refusée · expirée · remplacée · à vérifier — jamais deviné (un état inconnu ⇒
//  « à vérifier », jamais « proposée »). La règle : src/messages/offreCarte.js ; elle est exécutée ici.
//   A. chaque état depuis le code de `etatOffreVinted` (src/offresVinted.js, exécuté) et depuis le libellé seul ;
//   B. l'offre tranchée ICI (commande lue « fait ») gagne ; une offre partie (annonce vendue) est « expirée » ;
//   C. le côté (la tienne à droite, l'acheteur à gauche, inconnu au milieu) et l'écart (−18 %) ;
//   D. le fil REND la carte (BulleOffre dans Comptabilite) et normalise `etat` ; les gestes restent derrière la porte
//      (CarteOffre + GestesOffreVinted : Accepter DEMANDE toujours) — aucun geste dans BulleOffre.
//  --mutation : chaque règle retirée ⇒ ROUGE.
// ═════════════════════════════════════════════════════════════════════════════
const fs = require('fs'), path = require('path');
const { pathToFileURL } = require('url');
const { chargerModule } = require('./_module-mute.cjs');
const RACINE = path.join(__dirname, '..');
const FICHIER = path.join(RACINE, 'src/messages/offreCarte.js');
const lire = (r) => fs.readFileSync(path.join(RACINE, r), 'utf8');
const sansCommentaires = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`])\/\/.*$/gm, '$1');
const MUTATION = process.argv.includes('--mutation');

async function verifier(M, V, S) {
  const res = []; const dit = (ok, quoi, d) => res.push({ ok: !!ok, quoi, d: d == null ? '' : String(d) });
  const e = (o, x) => M.etatCarteOffre(o, x);
  // A. depuis le vrai `etatOffreVinted` (statuts Vinted inventés à la forme lue : `status`, `status_title`)
  const etatDe = (ent) => V.etatOffreVinted(ent).etat;
  const cas = [
    [{ status: 20 }, 'acceptee'], [{ status: 30 }, 'refusee'], [{ status: 10 }, 'proposee'],
  ];
  for (const [ent, attendu] of cas) {
    const code = etatDe(ent);
    const got = e({ sens: 'recue', etat: code, montant: 40 });
    dit(got === attendu, `A1 Vinted ${JSON.stringify(ent)} (${code}) ⇒ ${attendu}`, got);
  }
  dit(e({ sens: 'recue', statut: 'Offre acceptée' }) === 'acceptee', 'A2 le libellé seul « Offre acceptée » ⇒ acceptée', e({ sens: 'recue', statut: 'Offre acceptée' }));
  dit(e({ sens: 'recue', statut: 'Offre refusée' }) === 'refusee', 'A3 « Offre refusée » ⇒ refusée', e({ sens: 'recue', statut: 'Offre refusée' }));
  dit(e({ sens: 'recue', statut: 'En attente' }) === 'proposee', 'A4 « En attente » reçue ⇒ proposée', e({ sens: 'recue', statut: 'En attente' }));
  dit(e({ sens: 'recue', statut: 'Offre expirée' }) === 'expiree', 'A5 « Offre expirée » ⇒ expirée', e({ sens: 'recue', statut: 'Offre expirée' }));
  dit(e({ sens: 'recue', statut: 'Offre précédente' }) === 'remplacee', 'A6 « précédente » ⇒ remplacée', e({ sens: 'recue', statut: 'Offre précédente' }));
  dit(e({ sens: 'envoyee', statut: '' }) === 'contre', 'A7 ta contre-offre sans réponse ⇒ contre-offre', e({ sens: 'envoyee', statut: '' }));
  dit(e({ sens: 'recue', statut: 'Quelque chose' }) === 'averifier', 'A8 un état inconnu ⇒ à vérifier (jamais « proposée »)', e({ sens: 'recue', statut: 'Quelque chose' }));
  dit(e({}) === 'averifier', 'A9 sans rien ⇒ à vérifier', e({}));
  // B.
  dit(e({ sens: 'recue', statut: 'En attente' }, { tranchee: 'accepter' }) === 'acceptee', 'B1 acceptée ICI ⇒ acceptée tout de suite', '');
  dit(e({ sens: 'recue', statut: 'En attente' }, { tranchee: 'refuser' }) === 'refusee', 'B2 refusée ICI ⇒ refusée', '');
  dit(e({ sens: 'recue', statut: 'En attente' }, { close: true }) === 'expiree', 'B3 offre partie (article vendu) ⇒ expirée, jamais « proposée »', '');
  // C.
  dit(M.coteOffre({ sens: 'envoyee' }) === 'moi' && M.coteOffre({ sens: 'recue' }) === 'eux' && M.coteOffre({}) === 'milieu', 'C1 le côté : la tienne à droite, l\'acheteur à gauche, inconnu au milieu', '');
  dit(M.ecartOffre(41, 50) === 18 && M.ecartOffre(60, 50) === null && M.ecartOffre(40, null) === null, 'C2 l\'écart : −18 %, rien au-dessus ni sans prix', '');
  dit(Object.keys(M.TON_OFFRE).sort().join() === [...M.ETATS_OFFRE].sort().join() && M.TON_OFFRE.proposee === 'ambre' && M.TON_OFFRE.acceptee === 'encre' && !Object.values(M.TON_OFFRE).some((t) => /orange|violet|rouge|vert/.test(t)), 'C3 chaque état a son ton (ambre = geste, vert = fait ; ni orange, ni violet, ni rouge)', JSON.stringify(M.TON_OFFRE));
  // D. le rendu
  const compta = sansCommentaires(S.compta);
  dit(/<BulleOffre offre=\{m\.offre\}/.test(compta) && !/className="vrm-chat-offer-event"/.test(compta), 'D1 le fil rend chaque offre en carte (BulleOffre), plus la ligne d\'événement', '');
  dit(/etat:m\.entity_type==='offer_request_message'\?etatOffreVinted\(e\)\.etat/.test(compta), 'D2 la conversation normalisée porte l\'état lu (etatOffreVinted)', '');
  const bulle = sansCommentaires(S.bulle);
  dit(/etatCarteOffre\(/.test(bulle) && !/envoyerGeste|deposer\(|fetch\(|onClick/.test(bulle), 'D3 BulleOffre affiche seulement (aucun geste, aucun envoi)', '');
  const carte = sansCommentaires(S.carte);
  dit(/askConfirm|confirme/.test(S.gestes) && /data-vmo-tag="proposee"/.test(carte), 'D4 l\'offre à trancher garde ses gestes confirmés (GestesOffreVinted) et dit « Proposée »', '');
  return res;
}

(async () => {
  const V = await import(pathToFileURL(path.join(RACINE, 'src/offresVinted.js')).href);
  const S = { compta: lire('src/ecrans/Comptabilite.jsx'), bulle: lire('src/messages/BulleOffre.jsx'), carte: lire('src/agir/CarteOffre.jsx'), gestes: lire('src/agir/Agir.jsx') };
  const res = await verifier(await chargerModule(FICHIER), V, S);
  let rouges = 0;
  for (const r of res) { console.log(`${r.ok ? '✅' : '❌'} ${r.quoi}${r.ok ? '' : '  → ' + r.d}`); if (!r.ok) rouges++; }
  if (MUTATION) {
    const muts = [
      ['inconnu = proposée', [["return 'averifier';\n}", "return 'proposee';\n}"]], /A8/],
      ['tranchée ignorée', [["if (tranchee === 'accepter') return 'acceptee';", '']], /B1/],
      ['offre partie ignorée', [["if (close) return 'expiree';", '']], /B3/],
      ['côté deviné', [[": 'milieu';", ": 'eux';"]], /C1/],
      ['libellé expiré non lu', [["if (/expir|annul|cancel|retir|termin/i.test(t)) return 'terminee';", '']], /A5/],
    ];
    for (const [nom, m, attendu] of muts) {
      const r = await verifier(await chargerModule(FICHIER, m), V, S);
      const rouge = r.filter((x) => !x.ok && attendu.test(x.quoi));
      console.log(`${rouge.length ? '✅' : '❌'} mutation « ${nom} » ⇒ rouge`); if (!rouge.length) rouges++;
    }
    const r = await verifier(await chargerModule(FICHIER), V, { ...S, compta: S.compta.replace('<BulleOffre offre={m.offre}', '<div className="vrm-chat-offer-event" x={m.offre}') });
    const ok = r.some((x) => !x.ok && /^D1/.test(x.quoi)); console.log(`${ok ? '✅' : '❌'} mutation « l'ancienne ligne d'événement » ⇒ rouge`); if (!ok) rouges++;
  }
  console.log(rouges ? `\n❌ audit-messages-offres-cartes : ${rouges} rouge(s)` : '\n✅ audit-messages-offres-cartes : tout est vert');
  process.exit(rouges ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });

// ════════════════════════════════════════════════════════════════════════════
//  MODE VACANCES PARTOUT (9 déc. 2026, lot mode-vacances) — les contrôles EXÉCUTÉS,
//  appelés par scripts/audit-mode-vacances.cjs (et ses mutations `--prouve`).
//
//  P  la règle de l'app (src/vacancesPartout.js), chargée telle quelle :
//     dates, rappel au jour de fin, Vinted (l'avant LU, déjà en vacances ⇒ rien rouvert,
//     pas su ⇒ « à vérifier », jamais rouvert au hasard ; pas su ≠ fait), Leboncoin (demande
//     confirmée, `etats` de l'extension jamais touchés, un clic incertain ⇒ pas su), eBay,
//     Vestiaire (pas lu ≠ fait ; SON « C'est fait »).
//  E  le serveur eBay (api/_lib/ebay-vacances.js) contre un FAUX eBay qui compte chaque
//     appel et une fausse base qui garde l'état : sans confirmation ⇒ rien ; base illisible
//     ⇒ rien ; l'avant LU chez eBay et NOTÉ avant l'écriture (note ratée ⇒ rien ne part) ;
//     seul le délai part (aucun champ de livraison) ; « fait » seulement relu ; pas de réponse
//     ⇒ incertain ; borné à LOT par appel ; le retour ne remet que ce qui a été posé, et rien
//     si eBay montre un autre délai (changé par lui).
//  Données INVENTÉES (dépôt public).
// ════════════════════════════════════════════════════════════════════════════
const fs = require('fs'), path = require('path'), os = require('os');

async function charger(src, nom) {
  const f = path.join(os.tmpdir(), `vacp-${nom}-${process.pid}-${Math.random().toString(36).slice(2)}.mjs`);
  fs.writeFileSync(f, src);
  try { return await import(f); } finally { try { fs.unlinkSync(f); } catch (_) {} }
}

// Un faux eBay : `annonces` = { id: { delai, actif, fixe } } ; options pour casser une étape.
function fauxEbay(annonces, o = {}) {
  const appels = [];
  const etat = JSON.parse(JSON.stringify(annonces));
  const itemXml = (id, a) => `<GetItemResponse><Ack>Success</Ack><Item><ItemID>${id}</ItemID><ListingType>${a.fixe === false ? 'Chinese' : 'FixedPriceItem'}</ListingType><DispatchTimeMax>${a.delai}</DispatchTimeMax><SellingStatus><ListingStatus>${a.actif === false ? 'Completed' : 'Active'}</ListingStatus></SellingStatus></Item></GetItemResponse>`;
  const client = {
    async trading(appel, inner) {
      appels.push({ appel, inner, at: appels.length });
      if (o.avantAppel) o.avantAppel(appel, inner);
      if (appel === 'GetMyeBaySelling') {
        if (o.listeKo) return { ok: false, ack: 'Failure', xml: '' };
        const ids = Object.keys(etat);
        return { ok: true, ack: 'Success', xml: `<ActiveList><Item><ItemID>${ids.join('</ItemID></Item><Item><ItemID>')}</ItemID></Item><PaginationResult><TotalNumberOfPages>1</TotalNumberOfPages></PaginationResult></ActiveList>` };
      }
      const id = (/<ItemID>(\d+)<\/ItemID>/.exec(inner) || [])[1];
      if (appel === 'GetItem') {
        if (o.lectureKo && o.lectureKo.includes(id)) return { ok: false, ack: '', xml: '' };
        if (o.relectureKo && o.relectureKo.includes(id) && appels.filter((x) => x.appel === 'GetItem' && x.inner.includes(`<ItemID>${id}<`)).length > 1) return { ok: false, ack: '', xml: '' };
        const a = etat[id]; if (!a) return { ok: false, ack: 'Failure', xml: '' };
        return { ok: true, ack: 'Success', xml: itemXml(id, a) };
      }
      if (appel === 'ReviseFixedPriceItem') {
        if (o.sansAck && o.sansAck.includes(id)) return { ok: false, ack: '', xml: '' };
        if (o.refus && o.refus.includes(id)) return { ok: false, ack: 'Failure', refus: true, err: 'refusé', xml: '' };
        const d = Number((/<DispatchTimeMax>(\d+)<\/DispatchTimeMax>/.exec(inner) || [])[1]);
        if (!o.ignore || !o.ignore.includes(id)) etat[id].delai = d;
        return { ok: true, ack: 'Success', xml: '' };
      }
      return { ok: false, ack: 'Failure', xml: '' };
    },
  };
  return { client, appels, etat };
}
function fausseBase({ lectureKo = false, ecritureKo = null } = {}) {
  let data = null, n = 0;
  return {
    get data() { return data; },
    lireDonnee: async () => (lectureKo ? undefined : data ? JSON.parse(JSON.stringify(data)) : null),
    modifierDonnee: async (id, owner, fn) => {
      n++;
      if (lectureKo) return null;
      if (ecritureKo && ecritureKo(n, data)) return false;
      const x = fn(data ? JSON.parse(JSON.stringify(data)) : null);
      if (x === undefined) return false;
      data = x; return true;
    },
  };
}

async function controlesPartout({ regleSrc, ebaySrc }) {
  const out = [];
  const dit = (ok, m, d = '') => out.push({ ok: !!ok, m, d });
  let R = null, E = null;
  try { R = await charger(regleSrc, 'regle'); } catch (e) { dit(false, 'P0 src/vacancesPartout.js se charge', e.message); }
  try { E = await charger(ebaySrc, 'ebay'); } catch (e) { dit(false, 'E0 api/_lib/ebay-vacances.js se charge', e.message); }
  if (R) {
    const J = '2026-12-09';
    dit(R.datesInvalides('2026-12-10', '2026-12-20', J) === '' && R.datesInvalides('2026-12-20', '2026-12-10', J) === 'ordre' && R.datesInvalides('2026-12-01', '2026-12-05', J) === 'passe'
      && R.datesInvalides('', '2026-12-20', J) === 'format' && R.datesInvalides('2026-12-10', '2027-06-01', J) === 'long', 'P1 dates : ordre, passé, format, 90 jours au plus');
    const s = R.normaliserSejour({ du: '2026-12-10', au: '2026-12-20', sites: { vinted: ['111'] }, parti: { at: 5, avant: { vinted: { 111: false } } } });
    dit(!R.rappelRetour(s, '2026-12-19') && R.rappelRetour(s, '2026-12-20') && R.rappelRetour(s, '2026-12-22')
      && !R.rappelRetour({ ...s, rentre: { at: 9 } }, '2026-12-22') && !R.rappelRetour({ ...s, parti: null }, '2026-12-22'), 'P2 rappel le jour de fin (et après), plus après « Je suis rentré », jamais avant le départ');
    dit(R.departVinted({ lu: true, porteOk: true }) === 'deja' && R.departVinted({ lu: false, porteOk: false }) === 'ouvrir' && R.departVinted({ lu: null, porteOk: false }) === 'ouvrir'
      && R.departVinted({ lu: false, porteOk: true }) === 'envoyer', 'P3 Vinted au départ : déjà en vacances ⇒ rien ; porte fermée ⇒ « ouvre ce compte » ; sinon envoyé');
    dit(R.retourVinted(false) === 'rouvrir' && R.retourVinted(true) === 'laisser' && R.retourVinted(null) === 'verifier' && R.retourVinted(undefined) === 'verifier',
      'P4 Vinted au retour : rouvert seulement si l’avant LU était « ouvert » ; déjà en vacances ⇒ laissé ; pas su ⇒ à vérifier, jamais rouvert');
    dit(R.avantVinted(null) === null && R.avantVinted(undefined) === null && R.avantVinted(true) === true && R.avantVinted(false) === false
      && R.normaliserSejour({ parti: { at: 1, avant: { vinted: { 111: 'oui' } } } }).parti.avant.vinted['111'] === null, 'P5 l’avant Vinted = l’état LU, sinon null (jamais supposé, même rangé mal formé)');
    dit(R.etatVinted({ lu: null, suivi: null, voulu: true }) === 'passu' && R.etatVinted({ lu: undefined, suivi: null, voulu: true }) === 'passu'
      && R.etatVinted({ lu: false, suivi: { etat: 'incertain' }, voulu: true }) === 'passu' && R.etatVinted({ lu: true, suivi: null, voulu: true }) === 'fait'
      && R.etatVinted({ lu: false, suivi: null, voulu: true }) === 'afaire' && R.etatVinted({ lu: false, suivi: { etat: 'attente' }, voulu: true }) === 'afaire'
      && R.etatVinted({ lu: false, suivi: { etat: 'fait' }, voulu: false }) === 'fait', 'P6 Vinted : pas su ≠ fait ; un envoi pas relu ≠ fait ; fait = lu ou relu par l’extension');
    const ETATS = { abcd1234: { demandeAt: 7, voulu: 'pause', pausees: ['1'], finiAt: 0 } };
    const d1 = R.avecDemandesLbc({ etats: ETATS, demandes: { autre0000: { voulu: 'pause', at: 1, confirme: true } } }, ['abcd1234', 'pas un id !'], 'pause', 50);
    dit(JSON.stringify(d1.etats) === JSON.stringify(ETATS) && d1.demandes.abcd1234.confirme === true && d1.demandes.abcd1234.voulu === 'pause' && d1.demandes.abcd1234.at === 50
      && d1.demandes.autre0000.at === 1 && Object.keys(d1.demandes).length === 2, 'P7 Leboncoin : demande confirmée pour CE compte seulement ; les états de l’extension jamais touchés');
    dit(R.etatLbc(null, 'abcd1234', { at: 7, voulu: 'pause' }) === 'passu' && R.etatLbc({}, 'abcd1234', { at: 7, voulu: 'pause' }) === 'afaire'
      && R.etatLbc({ abcd1234: { demandeAt: 6, voulu: 'pause', finiAt: 9 } }, 'abcd1234', { at: 7, voulu: 'pause' }) === 'afaire'
      && R.etatLbc({ abcd1234: { demandeAt: 7, voulu: 'pause', finiAt: 9, incertaines: ['2'] } }, 'abcd1234', { at: 7, voulu: 'pause' }) === 'passu'
      && R.etatLbc({ abcd1234: { demandeAt: 7, voulu: 'pause', finiAt: 9, incertaines: [], refusees: [] } }, 'abcd1234', { at: 7, voulu: 'pause' }) === 'fait'
      && R.etatLbc({ abcd1234: { demandeAt: 7, voulu: 'pause', finiAt: 9 } }, 'abcd1234', { at: 7, voulu: 'reprise' }) === 'afaire', 'P8 Leboncoin : fait seulement fini pour CETTE demande, sans clic incertain ; lecture ratée ⇒ pas su');
    const K = (k) => ({ n: 3, faits: 0, inchanges: 0, hors: 0, autres: 0, refuses: 0, incertains: 0, passu: 0, restent: 0, remis: 0, touches: 0, retourRestent: 0, retourIncertains: 0, ...k });
    dit(R.etatEbay(null, true) === 'passu' && R.etatEbay({ sens: 'depart', compteurs: K({ restent: 2 }) }, true) === 'afaire' && R.etatEbay({ sens: 'depart', compteurs: K({ incertains: 1 }) }, true) === 'passu'
      && R.etatEbay({ sens: 'depart', compteurs: K({ passu: 1 }) }, true) === 'passu' && R.etatEbay({ sens: 'depart', compteurs: K({ faits: 3 }) }, true) === 'fait'
      && R.etatEbay({ sens: 'retour', compteurs: K({ retourRestent: 1 }) }, false) === 'afaire' && R.etatEbay({ sens: 'retour', compteurs: K({ retourIncertains: 1 }) }, false) === 'passu'
      && R.etatEbay({ actif: false, compteurs: K({}) }, true) === 'afaire', 'P9 eBay : fait seulement sans reste ni incertain ; pas lu ⇒ pas su');
    dit(R.etatVestiaire({ lu: null, dit: 0, voulu: true }) === 'afaire' && R.etatVestiaire({ lu: false, dit: 0, voulu: true }) === 'afaire' && R.etatVestiaire({ lu: true, dit: 0, voulu: true }) === 'fait'
      && R.etatVestiaire({ lu: null, dit: 123, voulu: true }) === 'fait', 'P10 Vestiaire : pas lu ≠ fait ; lu en vacances ou SON « C’est fait »');
    const n = R.normaliserSejour({ message: 'x'.repeat(5000), sites: { vinted: ['1', '1', ''], ebay: 'principal' }, du: '12/12/2026' });
    dit(n.message.length === R.MESSAGE_MAX && n.sites.vinted.length === 1 && n.sites.ebay.length === 0 && n.du === '' && R.phase(n) === 'brouillon' && n.message.startsWith('x'), 'P11 séjour normalisé : message borné, sites dédoublonnés, date illisible écartée');
  }
  if (E) {
    const D = E.delaiPourRetour('2026-12-20', Date.parse('2026-12-09T10:00:00Z'));
    const L = E.delaiPourRetour('2027-03-01', Date.parse('2026-12-09T10:00:00Z'));
    dit(D && D.delai === 15 && D.jours === 12 && L && L.delai === 30 && L.plafonne === true && E.delaiPourRetour('2026-12-01', Date.parse('2026-12-09T10:00:00Z')) === null, 'E1 délai : le plus court d’eBay qui couvre l’absence, 30 j au plus, date passée refusée');
    const AU = '2026-12-20', T = Date.parse('2026-12-09T10:00:00Z');
    const ctx = { owner: 'o', compte: { principal: true } };
    const monter = (annonces, oe = {}, ob = {}) => { const eb = fauxEbay(annonces, oe); const base = fausseBase(ob); const V = E.creerVacancesEbay({ lireDonnee: base.lireDonnee, modifierDonnee: base.modifierDonnee, client: async () => ({ client: eb.client }), horloge: () => T }); return { eb, base, V }; };
    { const { eb, V } = monter({ 101: { delai: 3 } }); const r = await V.partir({ au: AU }, ctx); dit(r.status === 400 && eb.appels.length === 0, 'E2 sans SA confirmation : 400, aucun appel à eBay', JSON.stringify(r)); }
    { const { eb, V } = monter({ 101: { delai: 3 } }, {}, { lectureKo: true }); const r = await V.partir({ au: AU, confirme: true }, ctx); dit(r.status === 503 && eb.appels.length === 0, 'E3 état illisible (base) : rien n’est envoyé à eBay', JSON.stringify(r.body)); }
    { const { eb, base, V } = monter({ 101: { delai: 3 } }, { listeKo: true }); const r = await V.partir({ au: AU, confirme: true }, ctx); dit(r.status === 503 && base.data === null && !eb.appels.some((a) => a.appel === 'ReviseFixedPriceItem'), 'E4 annonces en ligne pas relues : rien noté, rien écrit'); }
    {
      let noteAuMoment = null;
      const box = {};
      const { eb, base, V } = monter({ 101: { delai: 3 }, 102: { delai: 30 }, 103: { delai: 2 }, 104: { delai: 1, fixe: false } }, { lectureKo: ['103'], avantAppel: (appel, inner) => { if (appel === 'ReviseFixedPriceItem' && inner.includes('<ItemID>101<')) noteAuMoment = JSON.parse(JSON.stringify(box.base.data.comptes.principal.items['101'])); } });
      box.base = base;
      const r = await V.partir({ au: AU, confirme: true }, ctx);
      const it = base.data.comptes.principal.items;
      const revs = eb.appels.filter((a) => a.appel === 'ReviseFixedPriceItem');
      dit(r.status === 200 && it['101'].e === 'fait' && it['101'].avant === 3 && it['101'].pose === 15 && eb.etat['101'].delai === 15, 'E5 annonce à 3 j : relue, notée, posée à 15 j, RELUE ⇒ fait (l’avant 3 j gardé)', JSON.stringify(it['101']));
      dit(noteAuMoment && noteAuMoment.e === 'encours' && noteAuMoment.avant === 3, 'E6 l’avant est NOTÉ avant l’écriture chez eBay', JSON.stringify(noteAuMoment));
      dit(it['102'].e === 'inchange' && it['103'].e === 'passu' && it['104'].e === 'autre' && revs.length === 1, 'E7 déjà ≥ 15 j ⇒ laissé ; illisible ⇒ pas su, pas touché ; enchère ⇒ pas touchée', JSON.stringify(it));
      dit(revs.every((a) => /^<Item><ItemID>\d+<\/ItemID><DispatchTimeMax>\d+<\/DispatchTimeMax><\/Item>$/.test(a.inner)) && !revs.some((a) => /Shipping|Free|Price|Quantity/i.test(a.inner)), 'E8 seul le délai part (aucun champ de livraison, de prix, de stock)', revs.map((a) => a.inner).join(' | '));
      dit(r.body.compteurs.faits === 1 && r.body.compteurs.inchanges === 1 && r.body.compteurs.passu === 1 && r.body.compteurs.restent === 0, 'E9 compteurs : 1 fait, 1 inchangé, 1 pas su, rien ne reste', JSON.stringify(r.body.compteurs));
      // Le retour : 101 remis à 3 ; 102 (inchangé) jamais touché.
      const r2 = await V.rentrer({ confirme: true }, ctx);
      const revs2 = eb.appels.filter((a) => a.appel === 'ReviseFixedPriceItem').slice(1);
      dit(r2.status === 200 && eb.etat['101'].delai === 3 && base.data.comptes.principal.items['101'].r === 'remis' && revs2.length === 1 && revs2[0].inner.includes('<ItemID>101<') && eb.etat['102'].delai === 30 && base.data.comptes.principal.fini,
        'E10 « Je suis rentré » : 101 remis à son délai d’avant (relu), l’inchangé jamais touché, retour fini', JSON.stringify({ e: eb.etat, r: r2.body.compteurs }));
    }
    { // Note « en cours » ratée ⇒ rien ne part chez eBay.
      const { eb, V } = monter({ 101: { delai: 3 } }, {}, { ecritureKo: (n) => n === 2 });
      const r = await V.partir({ au: AU, confirme: true }, ctx);
      dit(r.status === 503 && !eb.appels.some((a) => a.appel === 'ReviseFixedPriceItem'), 'E11 la note avant l’écriture a échoué : rien n’est envoyé à eBay', JSON.stringify(r.body));
    }
    { // Pas de réponse claire, et relecture différente ⇒ jamais « fait ».
      const { base, V } = monter({ 101: { delai: 3 }, 102: { delai: 2 } }, { sansAck: ['101'], ignore: ['102'] });
      await V.partir({ au: AU, confirme: true }, ctx);
      const it = base.data.comptes.principal.items;
      dit(it['101'].e === 'incertain' && it['102'].e === 'ecart' && R && R.etatEbay({ sens: 'depart', compteurs: E.compteurs(base.data.comptes.principal) }, true) === 'passu', 'E12 eBay muet ⇒ incertain ; relu autre délai ⇒ écart ; jamais « fait » (pas su)', JSON.stringify(it));
    }
    { // Le retour : il a changé lui-même le délai (5 j) ⇒ rien n'est écrit.
      const { eb, base, V } = monter({ 101: { delai: 3 } });
      await V.partir({ au: AU, confirme: true }, ctx);
      eb.etat['101'].delai = 5;
      const n0 = eb.appels.filter((a) => a.appel === 'ReviseFixedPriceItem').length;
      await V.rentrer({ confirme: true }, ctx);
      dit(eb.appels.filter((a) => a.appel === 'ReviseFixedPriceItem').length === n0 && eb.etat['101'].delai === 5 && base.data.comptes.principal.items['101'].r === 'touche', 'E13 retour : un délai changé par lui n’est jamais écrasé (« touché par toi »)');
      const r3 = await V.rentrer({}, ctx);
      dit(r3.status === 400, 'E14 le retour aussi exige SA confirmation');
    }
    { // Borné : 12 annonces ⇒ au plus LOT écritures par appel, puis la suite.
      const ann = Object.fromEntries(Array.from({ length: 12 }, (_, i) => [String(200 + i), { delai: 2 }]));
      const { eb, V } = monter(ann);
      const r = await V.partir({ au: AU, confirme: true }, ctx);
      const n1 = eb.appels.filter((a) => a.appel === 'ReviseFixedPriceItem').length;
      const r2 = await V.partir({ au: AU, confirme: true }, ctx);
      const n2 = eb.appels.filter((a) => a.appel === 'ReviseFixedPriceItem').length;
      dit(n1 === E.LOT && r.body.compteurs.restent === 12 - E.LOT && n2 === 2 * E.LOT && eb.appels.filter((a) => a.appel === 'GetMyeBaySelling').length === 1, 'E15 au plus LOT annonces par appel ; la liste n’est relue qu’une fois', `${n1}/${n2}`);
    }
  }
  return out;
}

// Les mutations : chacune doit faire rougir au moins un contrôle.
const MUT_PARTOUT = {
  pas_su_rouvre: (s) => s.replace("  return 'verifier';\n}", "  return 'rouvrir';\n}"),
  deja_rouvert: (s) => s.replace("if (avant === true) return 'laisser';", ''),
  vinted_pas_su_fait: (s) => s.replace("if (lu === null || lu === undefined) return 'passu';", "if (lu === null || lu === undefined) return 'fait';"),
  envoi_vaut_fait: (s) => s.replace("if (suivi && suivi.etat === 'fait') return 'fait';", "if (suivi && (suivi.etat === 'fait' || suivi.etat === 'attente')) return 'fait';"),
  avant_suppose: (s) => s.replace("export const avantVinted = (lu) => (typeof lu === 'boolean' ? lu : null);", 'export const avantVinted = (lu) => lu === true;'),
  lbc_incertain_fait: (s) => s.replace("if (Number(e.finiAt) > 0) return inc || ref ? 'passu' : 'fait';", "if (Number(e.finiAt) > 0) return 'fait';"),
  lbc_autre_demande: (s) => s.replace("if (!e || Number(e.demandeAt) !== Number(at) || e.voulu !== voulu) return 'afaire';", "if (!e) return 'afaire';"),
  lbc_lecture_ko: (s) => s.replace("if (etats === undefined || etats === null || !(Number(at) > 0)) return 'passu';", "if (etats === undefined || etats === null) return 'afaire';"),
  lbc_sans_confirme: (s) => s.replace('confirme: true });', 'confirme: false });'),
  ebay_incertain_fait: (s) => s.replace("return k.incertains > 0 || k.passu > 0 ? 'passu' : 'fait';", "return 'fait';"),
  vc_pas_lu_fait: (s) => s.replace("return dit ? 'fait' : 'afaire';", "return 'fait';"),
  rappel_avant: (s) => s.replace('return jourMs(aujourdhui) >= jourMs(s.au);', 'return true;'),
};
const MUT_EBAY = {
  sans_confirme: (s) => s.replace("if (b.confirme !== true) return refus(400, 'confirmation', 'Mode vacances non confirmé — rien n\\'a changé sur eBay.');", ''),
  note_apres: (s) => s.replace("if (!(await noter(ctx, (x) => { if (!x || x.sens !== 'depart') return undefined; x.items[id] = { e: 'encours', avant: a.delai, pose: delai }; return x; }))) return refus(503, 'note', 'Je n\\'ai pas pu le noter dans VRM — rien n\\'a été envoyé à eBay.');", ''),
  fait_sans_relu: (s) => s.replace("fin = !apres ? { e: 'incertain', avant: a.delai, pose: delai } : apres.delai === delai", 'fin = true'),
  muet_vaut_fait: (s) => s.replace("if (!w || !w.ack) fin = { e: 'incertain', avant: a.delai, pose: delai };", "if (!w || !w.ack) fin = { e: 'fait', avant: a.delai, pose: delai };"),
  inchange_ecrit: (s) => s.replace("else if (a.delai >= delai) note = { e: 'inchange', avant: a.delai };", ''),
  illisible_ecrit: (s) => s.replace("if (!a) note = { e: 'passu', raison: 'lecture' };", "if (!a) continue;"),
  ecrase_touche: (s) => s.replace("else if (a.delai !== it.pose) note = { r: 'touche', lu: a.delai };", ''),
  retour_sans_confirme: (s) => s.replace("if (b.confirme !== true) return refus(400, 'confirmation', 'Retour non confirmé — rien n\\'a changé sur eBay.');", ''),
  sans_borne: (s) => s.replace("export const LOT = 5;", 'export const LOT = 500;'),
  base_ko_ecrit: (s) => s.replace("if (e === undefined) return refus(503, 'pas-su', 'Je n\\'ai pas pu relire tes vacances eBay — rien n\\'a été envoyé.');\n    const ref = refDe(ctx.compte);\n    let c = e.comptes[ref];\n    if (obj(c) && c.sens === 'retour'", "const ref = refDe(ctx.compte);\n    let c = (e || { comptes: {} }).comptes[ref];\n    if (obj(c) && c.sens === 'retour'"),
  delai_court: (s) => s.replace('const delai = DELAIS_EBAY.find((d) => d >= jours);', 'const delai = DELAIS_EBAY[0];'),
};

module.exports = { controlesPartout, MUT_PARTOUT, MUT_EBAY, fauxEbay, fausseBase };

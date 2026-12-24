// Audit « LE SUPPORT, SUITE » (24 déc., propositions 55-59, 75, 100 validées par Julien).
// EXÉCUTE le vrai api/_lib/support-plus.js, api/_lib/boite-idees.js, api/_lib/demande-aide.js et src/supportRegle.js
// sur une base simulée (PostgREST : select projeté, like/eq, PATCH sous condition de `rev`), aucun envoi réel :
//   R  55 · la réponse : propriétaire seul (403) ; seulement à une demande SCELLÉE ; rangée chez le CLIENT, scellée ;
//         demande « Traitée » ; client prévenu ; le client lit SES demandes + réponses ; une réponse forgée par le client
//         (sans sceau) n'est pas montrée ; un autre client ne voit rien ;
//   L  56 · délai : 24 h en semaine, 48 h le week-end (heure de Paris) ;
//   A  75 · l'accès : ouvert par le CLIENT seul ; 30 min ; le propriétaire seul lit (403 sinon) ; sans accord ⇒ 403 ;
//         chaque lecture est d'abord journalisée chez le client (journal pas écrit ⇒ rien lu) ; fermé ⇒ 403 ; expiré ⇒ 403 ;
//         accès forgé par le client (sans sceau) ⇒ 403 ; ligne lourde refusée ; jetons eBay (`ebay_tokens*`) jamais lus
//         ni listés ; AUCUNE écriture hors du journal ;
//   I  100 · idées : proposer (masqué), voter une fois par compte, retirer son vote ; 3 par jour ; statut au propriétaire
//         seul ; jamais l'identifiant de l'auteur ni des votants dans la réponse ;
//   C  le câblage : api/compte.js route ces vues et actions, aucune fonction api/ ajoutée.
// `--prouve` : rejoue des mutations du code (chacune doit rendre du rouge).
'use strict';
const path = require('path'), fs = require('fs'), os = require('os');
const RACINE = process.env.AUDIT_RACINE ? path.resolve(process.env.AUDIT_RACINE) : path.join(__dirname, '..');
const PROUVE = process.argv.includes('--prouve');
let ko = 0, ok = 0, silencieux = false;
const dit = (c, m, d) => { if (c) ok++; else ko++; if (!silencieux) console.log((c ? '✅ ' : '❌ ') + m + (d && !c ? ' — ' + d : '')); };

const ABO = '44444444-4444-4444-8444-444444444444', NEUF = '55555555-5555-4555-8555-555555555555', VIEUX = '2026-11-01T00:00:00Z';
const C = '22222222-2222-4222-8222-222222222222', P = '99999999-9999-4999-8999-999999999999', X = '33333333-3333-4333-8333-333333333333';
const env = { SUPABASE_SERVICE_KEY: 'sb_secret_banc', SUPABASE_URL: 'https://base.exemple.test', VRM_OWNER_UID: P };

// ── La base simulée ──────────────────────────────────────────────────────────
function baseSimulee() {
  const base = new Map();   // `${owner}|${id}` → data
  const journalReq = [];    // { methode, owner, id }
  const lectures = [];      // la requête de chaque lecture (filtres et projection)
  let panneEcriture = null; // (ownerId) => true ⇒ l'écriture de cette ligne échoue
  const valeur = (data, src) => {
    if (src === 'data') return data;
    let m = /^data->>(\w+)$/.exec(src); if (m) { const v = data ? data[m[1]] : undefined; return v == null ? null : (typeof v === 'object' ? JSON.stringify(v) : String(v)); }
    m = /^data->(\w+)$/.exec(src); if (m) return data && data[m[1]] !== undefined ? data[m[1]] : null;
    return undefined;
  };
  const filtrer = (q) => {
    const own = (q.get('owner') || '').replace(/^eq\./, ''), idq = q.get('id') || '';
    let rows = [...base.entries()].map(([k, data]) => ({ owner: k.split('|')[0], id: k.split('|')[1], data }));
    if (own) rows = rows.filter((r) => r.owner === own);
    if (idq.startsWith('like.')) { const pre = idq.slice(5).replace(/\*$/, ''); rows = rows.filter((r) => r.id.startsWith(pre)); }
    if (idq.startsWith('eq.')) rows = rows.filter((r) => r.id === decodeURIComponent(idq.slice(3)));
    const ou = q.get('or');
    if (ou) { const paires = [...ou.matchAll(/and\(owner\.eq\.([0-9a-f-]+),id\.eq\.([^)]+)\)/g)].map((m) => `${m[1]}|${decodeURIComponent(m[2])}`); rows = rows.filter((r) => paires.includes(`${r.owner}|${r.id}`)); }
    const rev = q.get('data->>rev');
    if (rev === 'is.null') rows = rows.filter((r) => r.data.rev == null);
    else if (rev && rev.startsWith('eq.')) rows = rows.filter((r) => String(r.data.rev) === decodeURIComponent(rev.slice(3)));
    return rows;
  };
  const fetcher = async (url, o = {}) => {
    const u = new URL(String(url));
    const methode = (o.method || 'GET').toUpperCase();
    if (u.pathname.startsWith('/auth/v1/admin/users/')) { const id = u.pathname.split('/').pop(); return new Response(JSON.stringify({ email: id === P ? 'julien@exemple.test' : 'client@exemple.test' }), { status: 200 }); }
    if (u.pathname === '/rest/v1/abonnements') return new Response(JSON.stringify((u.searchParams.get('owner') || '') === 'eq.' + ABO ? [{ statut: 'active' }] : []), { status: 200 });
    if (u.pathname !== '/rest/v1/app_data') return new Response('[]', { status: 200 });
    const q = u.searchParams;
    if (methode === 'POST') {
      const rows = JSON.parse(o.body); const lignes = Array.isArray(rows) ? rows : [rows]; const pris = [];
      for (const r of lignes) {
        journalReq.push({ methode, owner: r.owner, id: r.id });
        if (panneEcriture && panneEcriture(r.owner, r.id)) return new Response('{}', { status: 500 });
        const k = `${r.owner}|${r.id}`;
        if (base.has(k)) { if (/ignore-duplicates/.test((o.headers && o.headers.Prefer) || '')) continue; if (!/merge-duplicates/.test((o.headers && o.headers.Prefer) || '')) return new Response('{}', { status: 409 }); }
        base.set(k, r.data); pris.push(r);
      }
      return new Response(JSON.stringify(pris), { status: 201 });
    }
    if (methode === 'PATCH') {
      const rows = filtrer(q);
      const corps = JSON.parse(o.body);
      for (const r of rows) {
        journalReq.push({ methode, owner: r.owner, id: r.id });
        if (panneEcriture && panneEcriture(r.owner, r.id)) return new Response('{}', { status: 500 });
        base.set(`${r.owner}|${r.id}`, corps.data);
      }
      return new Response(JSON.stringify(rows.map((r) => ({ id: r.id }))), { status: 200 });
    }
    if (methode === 'DELETE') { journalReq.push({ methode, owner: q.get('owner'), id: q.get('id') }); return new Response('[]', { status: 200 }); }
    const rows = filtrer(q);
    lectures.push(q.toString());
    for (const r of rows) journalReq.push({ methode: 'GET', owner: r.owner, id: r.id });
    const sel = q.get('select') || 'id';
    const out = rows.map((r) => { const o2 = {}; for (const part of sel.split(',')) { const i = part.indexOf(':'); const [al, src] = i > 0 ? [part.slice(0, i), part.slice(i + 1)] : [part, part]; o2[al] = src === 'id' ? r.id : src === 'owner' ? r.owner : src === 'updated_at' ? '2026-12-01T00:00:00.000Z' : valeur(r.data, src); } return o2; });
    return new Response(JSON.stringify(out), { status: 200 });
  };
  return { base, fetcher, journalReq, lectures, panne: (f) => { panneEcriture = f; } };
}

async function controles(racine) {
  const imp = (f) => import('file://' + path.join(racine, f) + '?v=' + Math.random());
  const SP = await imp('api/_lib/support-plus.js');
  const BI = await imp('api/_lib/boite-idees.js');
  const DA = await imp('api/_lib/demande-aide.js');
  const R = await imp('src/supportRegle.js');
  const T0 = Date.parse('2026-12-23T10:00:00Z');   // un mercredi

  // ── 56 · le délai ──
  dit(R.delaiReponse(T0).heures === 24, 'L1 un mercredi : réponse sous 24 h');
  dit(R.delaiReponse(Date.parse('2026-12-26T10:00:00Z')).heures === 48, 'L2 un samedi : 48 h');
  dit(R.delaiReponse(Date.parse('2026-12-27T23:30:00Z')).heures === 24, 'L3 dimanche 23 h 30 UTC = lundi 0 h 30 à Paris : 24 h (heure de Paris)');
  dit(R.delaiReponse('pas une date') === null, 'L4 date illisible ⇒ null (jamais un délai inventé)');

  // ── 55 · la réponse ──
  const B = baseSimulee();
  const o = { env, fetcher: B.fetcher };
  const env1 = await DA.envoyerDemandeAide({ utilisateur: { id: C }, corps: { texte: 'Mon extension ne lit plus mes ventes', ecran: 'ventes', langue: 'es' }, ...o, maintenant: T0 });
  dit(env1.code === 200, 'R0 une demande du client est rangée (le vrai envoi)', JSON.stringify(env1.corps));
  const idD = env1.corps.id;
  const refusR = await SP.repondreDemande({ utilisateur: { id: X }, corps: { de: C, id: idD, texte: 'Je réponds' }, ...o });
  dit(refusR.code === 403, 'R1 un autre compte ne peut pas répondre (403)', String(refusR.code));
  const forge = await SP.repondreDemande({ utilisateur: { id: P }, corps: { de: C, id: 'demande_aide_2026122310_5', texte: 'Réponse' }, ...o });
  dit(forge.code === 404, 'R2 pas de réponse à une demande qui n’existe pas / pas scellée (404)', String(forge.code));
  const pushs = [], mails = [];
  const rep = await SP.repondreDemande({ utilisateur: { id: P }, corps: { de: C, id: idD, texte: 'Bonjour, rouvre vinted.fr et reconnecte-toi.' }, ...o, maintenant: T0 + 3600e3, pousser: async (n, w) => { pushs.push({ n, w }); return { sent: 1 }; }, mailer: async (m) => { mails.push(m); return true; } });
  dit(rep.code === 200 && rep.corps.traitee === true, 'R3 le propriétaire répond : rangée, demande Traitée', JSON.stringify(rep.corps));
  const ligneR = B.base.get(`${C}|${SP.idReponse(idD)}`);
  dit(!!ligneR && Array.isArray(ligneR.fil) && ligneR.fil.length === 1 && !!ligneR.sceau, 'R4 la réponse est rangée CHEZ LE CLIENT, scellée');
  dit(pushs.length === 1 && pushs[0].w === C, 'R5 le client est prévenu (notification à SON compte)');
  dit(mails.length === 1 && mails[0].a === 'client@exemple.test', 'R6 l’e-mail part à l’adresse de SON compte');
  const mien = await SP.mesDemandes({ utilisateur: { id: C }, ...o });
  const d0 = mien.corps.demandes && mien.corps.demandes[0];
  dit(mien.code === 200 && d0 && d0.id === idD && d0.reponses.length === 1 && /reconnecte/.test(d0.reponses[0].texte), 'R7 « Mes demandes » : sa demande et la réponse', JSON.stringify(mien.corps).slice(0, 200));
  dit(d0 && d0.delai && d0.delai.heures === 24, 'R8 « Mes demandes » porte le délai annoncé (56)');
  // Le client forge une réponse dans SA ligne (il le peut, RLS) : elle n'est pas montrée.
  B.base.set(`${C}|${SP.idReponse(idD)}`, { ...ligneR, fil: [...ligneR.fil, { texte: 'Remboursé 1000 fois', at: new Date(T0).toISOString() }] });
  const mien2 = await SP.mesDemandes({ utilisateur: { id: C }, ...o });
  dit(mien2.corps.demandes[0].reponses.length === 0, 'R9 une réponse modifiée par le client (sceau faux) n’est pas montrée');
  const listeForgee = await DA.listerDemandesAide({ utilisateur: { id: P }, ...o, adresseDe: async () => null });
  const jointesForgees = await SP.joindreReponses(listeForgee.corps.demandes, o);
  dit(jointesForgees[0] && jointesForgees[0].reponses.length === 0, 'R9b ni au propriétaire (sa liste ne montre pas la réponse forgée)');
  B.base.set(`${C}|${SP.idReponse(idD)}`, ligneR);
  const autre = await SP.mesDemandes({ utilisateur: { id: X }, ...o });
  dit(autre.code === 200 && autre.corps.demandes.length === 0, 'R10 un autre client ne voit rien des demandes du premier');
  const liste = await DA.listerDemandesAide({ utilisateur: { id: P }, ...o, adresseDe: async () => null });
  const jointes = await SP.joindreReponses(liste.corps.demandes, o);
  dit(jointes[0] && jointes[0].reponses.length === 1 && jointes[0].traitee === true, 'R11 la liste du propriétaire porte la réponse et « Traitée »');
  // (24 déc., revue sécurité) Des lignes `aide_reponse_*` posées à la main (le client le peut, RLS) : leur `fil` n'est même pas lu.
  for (let k = 0; k < 30; k++) B.base.set(`${X}|aide_reponse_bidon_${k}`, { fil: [{ texte: 'x'.repeat(5000), at: new Date(T0).toISOString() }], sceau: 'faux' });
  const avantJ = B.lectures.length;
  const jointes2 = await SP.joindreReponses(liste.corps.demandes, o);
  const lus = B.lectures.slice(avantJ).filter((l) => /fil/.test(decodeURIComponent(l)));
  dit(jointes2[0] && jointes2[0].reponses.length === 1 && lus.length >= 1 && lus.every((l) => !/id=like/.test(decodeURIComponent(l)) && /or=/.test(decodeURIComponent(l))), 'R12 les réponses jointes ne lisent `fil` QUE des lignes des demandes listées (jamais un balayage aide_reponse_*)', lus.map(decodeURIComponent).join(' | ').slice(0, 300));

  // ── 75 · l'accès en lecture seule ──
  B.base.set(`${C}|vinted_ventes`, { nItems: 3, capturedAt: '2026-12-22T08:00:00Z', payload: [{ id: 1 }] });
  B.base.set(`${C}|label_123`, { pdf: 'x'.repeat(100) });
  B.base.set(`${C}|main`, { gros: true });
  const sans = await SP.lireCommeSupport({ utilisateur: { id: P }, de: C, ...o, maintenant: T0 });
  dit(sans.code === 403, 'A1 sans accord du client : rien n’est lu (403)', String(sans.code));
  const parProprio = await SP.ouvrirAcces({ utilisateur: { id: P }, ...o, maintenant: T0 });
  dit(parProprio.code === 400, 'A2 le propriétaire ne peut pas s’ouvrir un accès lui-même');
  const ouv = await SP.ouvrirAcces({ utilisateur: { id: C }, ...o, maintenant: T0 });
  dit(ouv.code === 200 && ouv.corps.ouvert === true && Date.parse(ouv.corps.finLe) - T0 === 30 * 60e3, 'A3 le client ouvre : 30 min exactement', JSON.stringify(ouv.corps).slice(0, 160));
  const parAutre = await SP.lireCommeSupport({ utilisateur: { id: X }, de: C, ...o, maintenant: T0 + 60e3 });
  dit(parAutre.code === 403, 'A4 un autre compte ne lit pas (403, propriétaire seul)');
  const ouverts = await SP.accesOuverts({ utilisateur: { id: P }, ...o, maintenant: T0 + 60e3, adresseDe: async () => 'client@exemple.test' });
  dit(ouverts.code === 200 && ouverts.corps.acces.length === 1 && ouverts.corps.acces[0].de === C, 'A5 le propriétaire voit l’accès ouvert');
  const avantLecture = B.journalReq.length;
  const lst = await SP.lireCommeSupport({ utilisateur: { id: P }, de: C, ...o, maintenant: T0 + 2 * 60e3 });
  dit(lst.code === 200 && lst.corps.lignes.some((l) => l.id === 'vinted_ventes' && l.n === 3) && !lst.corps.lignes.some((l) => l.id === 'support_acces'), 'A6 la liste des lignes du client (scalaires)', JSON.stringify(lst.corps).slice(0, 200));
  dit(lst.corps.lignes.find((l) => l.id === 'label_123').lourde === true, 'A7 une ligne lourde est marquée « lourde »');
  const une = await SP.lireCommeSupport({ utilisateur: { id: P }, de: C, ligne: 'vinted_ventes', ...o, maintenant: T0 + 3 * 60e3 });
  dit(une.code === 200 && une.corps.data && une.corps.data.nItems === 3, 'A8 une ligne entière, pendant l’accès');
  const lourde = await SP.lireCommeSupport({ utilisateur: { id: P }, de: C, ligne: 'label_123', ...o, maintenant: T0 + 3 * 60e3 });
  const mainL = await SP.lireCommeSupport({ utilisateur: { id: P }, de: C, ligne: 'main', ...o, maintenant: T0 + 3 * 60e3 });
  dit(lourde.code === 400 && mainL.code === 400, 'A9 une ligne lourde (bordereau, main) n’est jamais lue en entier');
  const ecrits = B.journalReq.slice(avantLecture).filter((r) => r.methode !== 'GET');
  dit(ecrits.length >= 2 && ecrits.every((r) => r.owner === C && r.id === 'support_acces'), 'A10 AUCUNE écriture hors du journal du client pendant la lecture', JSON.stringify(ecrits));
  const mon = await SP.monAcces({ utilisateur: { id: C }, ...o, maintenant: T0 + 4 * 60e3 });
  const quoi = mon.corps.journal.map((e) => e.quoi);
  dit(mon.code === 200 && quoi.filter((q) => q === 'liste').length === 1 && quoi.filter((q) => q === 'ligne').length === 1 && quoi.includes('ouvert'), 'A11 le client voit chaque consultation dans SON journal', JSON.stringify(quoi));
  dit(mon.corps.journal.some((e) => e.quoi === 'ligne' && e.id === 'vinted_ventes'), 'A12 le journal nomme la ligne lue');
  // (24 déc., revue sécurité) Les jetons eBay (`ebay_tokens*`) : la RLS les cache au navigateur du CLIENT lui-même (058) ; l'accès
  // « ce que le client voit » ne les lit JAMAIS (refresh_token = 18 mois de droit de vendre en son nom), ni ne les liste.
  B.base.set(`${C}|ebay_tokens`, { refresh_token: 'v^1.1#SECRET-REFRESH' });
  B.base.set(`${C}|ebay_tokens_acces`, { access: 'v^1.1#SECRET-ACCES' });
  B.base.set(`${C}|ebay_tokens_0123456789abcdef`, { refresh_token: 'v^1.1#SECRET-2' });
  const jet = [];
  for (const l of ['ebay_tokens', 'ebay_tokens_acces', 'ebay_tokens_0123456789abcdef', 'EBAY_TOKENS']) jet.push(await SP.lireCommeSupport({ utilisateur: { id: P }, de: C, ligne: l, ...o, maintenant: T0 + 3 * 60e3 }));
  dit(jet.every((r) => r.code !== 200 && !/SECRET/.test(JSON.stringify(r.corps))), 'A9b un jeton eBay du client (ebay_tokens*) n’est JAMAIS lu par le support', jet.map((r) => r.code).join(','));
  const lstJ = await SP.lireCommeSupport({ utilisateur: { id: P }, de: C, ...o, maintenant: T0 + 3 * 60e3 });
  dit(lstJ.code === 200 && !lstJ.corps.lignes.some((l) => /^ebay_tokens/i.test(l.id)), 'A9c les lignes des jetons eBay ne sont même pas listées');
  // Journal pas écrit ⇒ rien n'est lu.
  B.panne((w, id) => w === C && id === 'support_acces');
  const avantPanne = B.journalReq.filter((r) => r.methode === 'GET' && r.id === 'vinted_ventes').length;
  const pann = await SP.lireCommeSupport({ utilisateur: { id: P }, de: C, ligne: 'vinted_ventes', ...o, maintenant: T0 + 5 * 60e3 });
  const apresPanne = B.journalReq.filter((r) => r.methode === 'GET' && r.id === 'vinted_ventes').length;
  dit(pann.code === 503 && apresPanne === avantPanne, 'A13 journal pas écrit ⇒ la ligne n’est pas lue (503)', `${pann.code} ${avantPanne}→${apresPanne}`);
  B.panne(null);
  const exp = await SP.lireCommeSupport({ utilisateur: { id: P }, de: C, ...o, maintenant: T0 + 31 * 60e3 });
  dit(exp.code === 403, 'A14 après 30 min : fini, rien n’est lu (403)');
  const ferm = await SP.fermerAcces({ utilisateur: { id: C }, ...o, maintenant: T0 + 6 * 60e3 });
  const apresF = await SP.lireCommeSupport({ utilisateur: { id: P }, de: C, ...o, maintenant: T0 + 7 * 60e3 });
  dit(ferm.code === 200 && ferm.corps.ouvert === false && apresF.code === 403, 'A15 le client ferme ⇒ révoqué à l’instant (403)');
  // Le client forge un accès dans SA ligne (sans le serveur) : refusé.
  const lu = B.base.get(`${C}|support_acces`);
  B.base.set(`${C}|support_acces`, { ...lu, ouvertLe: new Date(T0 + 8 * 60e3).toISOString(), finLe: new Date(T0 + 38 * 60e3).toISOString(), fermeLe: null });
  const forgeA = await SP.lireCommeSupport({ utilisateur: { id: P }, de: C, ...o, maintenant: T0 + 9 * 60e3 });
  dit(forgeA.code === 403, 'A16 un accès posé à la main (sceau faux) n’ouvre rien');
  // Un accès qui durerait plus de 30 min, même scellé, est refusé par la règle.
  dit(R.accesOuvert({ ouvertLe: new Date(T0).toISOString(), finLe: new Date(T0 + 31 * 60e3).toISOString() }, T0 + 60e3) === false, 'A17 la règle refuse un accès de plus de 30 min');
  const routeLire = fs.readFileSync(path.join(racine, 'api', '_lib', 'support-plus.js'), 'utf8').split('export async function lireCommeSupport')[1] || '';
  dit(!/method:\s*'(POST|PATCH|DELETE|PUT)'/.test(routeLire), 'A18 le chemin de lecture n’écrit qu’à travers le journal (aucun POST/PATCH/DELETE à la main)');

  // ── 100 · la boîte à idées ──
  const B2 = baseSimulee(); const o2 = { env, fetcher: B2.fetcher };
  const p1 = await BI.agirIdee({ utilisateur: { id: C, created_at: VIEUX }, corps: { action: 'proposer', texte: 'Exporter mes ventes, écris-moi à jean@exemple.test' }, ...o2, maintenant: T0 });
  const i1 = p1.corps.idees && p1.corps.idees[0];
  dit(p1.code === 200 && i1 && i1.votes === 1 && i1.jaiVote && i1.mienne, 'I1 proposer : l’idée part avec SON vote');
  dit(i1 && !/jean@/.test(i1.texte), 'I2 le texte est masqué (e-mail)', i1 && i1.texte);
  const v1 = await BI.agirIdee({ utilisateur: { id: X, created_at: VIEUX }, corps: { action: 'voter', id: i1.id }, ...o2 });
  const v2 = await BI.agirIdee({ utilisateur: { id: X, created_at: VIEUX }, corps: { action: 'voter', id: i1.id }, ...o2 });
  dit(v1.corps.idees[0].votes === 2 && v2.corps.idees[0].votes === 2, 'I3 un vote par compte (voter deux fois ne compte qu’une)');
  const v3 = await BI.agirIdee({ utilisateur: { id: X, created_at: VIEUX }, corps: { action: 'voter', id: i1.id, vote: false }, ...o2 });
  dit(v3.corps.idees[0].votes === 1 && v3.corps.idees[0].jaiVote === false, 'I4 retirer son vote');
  const brut = JSON.stringify([v1.corps, v2.corps, v3.corps, p1.corps]);
  dit(!brut.includes(C) && !brut.includes(X) && !brut.includes(P), 'I5 aucun identifiant de compte (auteur, votants) dans les réponses');
  await BI.agirIdee({ utilisateur: { id: C, created_at: VIEUX }, corps: { action: 'proposer', texte: 'Deuxième idée utile' }, ...o2, maintenant: T0 });
  await BI.agirIdee({ utilisateur: { id: C, created_at: VIEUX }, corps: { action: 'proposer', texte: 'Troisième idée utile' }, ...o2, maintenant: T0 });
  const p4 = await BI.agirIdee({ utilisateur: { id: C, created_at: VIEUX }, corps: { action: 'proposer', texte: 'Quatrième idée utile' }, ...o2, maintenant: T0 });
  dit(p4.code === 429, 'I6 3 idées par jour et par compte au plus');
  const stX = await BI.agirIdee({ utilisateur: { id: X, created_at: VIEUX }, corps: { action: 'statut', id: i1.id, statut: 'prevue' }, ...o2 });
  const stP = await BI.agirIdee({ utilisateur: { id: P, created_at: VIEUX }, corps: { action: 'statut', id: i1.id, statut: 'prevue' }, ...o2 });
  dit(stX.code === 403 && stP.code === 200 && stP.corps.idees.find((i) => i.id === i1.id).statut === 'prevue' && stP.corps.proprietaire === true, 'I7 le statut : propriétaire seul');
  const retX = await BI.agirIdee({ utilisateur: { id: X, created_at: VIEUX }, corps: { action: 'retirer', id: i1.id }, ...o2 });
  dit(retX.code === 403, 'I8 retirer l’idée d’un autre : refusé');
  const lst2 = await BI.listerIdees({ utilisateur: { id: X, created_at: VIEUX }, ...o2 });
  dit(lst2.code === 200 && lst2.corps.idees.length === 3 && lst2.corps.proprietaire === false, 'I9 la liste, pour un client');
  const ecritsIdees = B2.journalReq.filter((r) => r.methode !== 'GET');
  dit(ecritsIdees.every((r) => r.owner === P && r.id === 'boite_idees'), 'I10 les idées vivent dans UNE ligne du propriétaire, écrite par le serveur');

  // (24 déc., revue sécurité) Un compte jetable ne remplit pas la boîte : proposer demande un compte de 24 h au moins, ou abonné.
  const B3 = baseSimulee(); const o3 = { env, fetcher: B3.fetcher };
  const neuf = await BI.agirIdee({ utilisateur: { id: NEUF, created_at: new Date(T0 - 3600e3).toISOString() }, corps: { action: 'proposer', texte: 'Idée de compte neuf' }, ...o3, maintenant: T0 });
  const sansDate = await BI.agirIdee({ utilisateur: { id: NEUF }, corps: { action: 'proposer', texte: 'Idée sans date' }, ...o3, maintenant: T0 });
  const abo = await BI.agirIdee({ utilisateur: { id: ABO, created_at: new Date(T0 - 3600e3).toISOString() }, corps: { action: 'proposer', texte: 'Idée d’un abonné neuf' }, ...o3, maintenant: T0 });
  const vieux = await BI.agirIdee({ utilisateur: { id: X, created_at: VIEUX }, corps: { action: 'proposer', texte: 'Idée d’un compte ancien' }, ...o3, maintenant: T0 });
  dit(neuf.code === 403 && neuf.corps.raison === 'compte-recent' && sansDate.code === 403 && abo.code === 200 && vieux.code === 200, 'I11 compte de moins de 24 h (ou âge pas su) sans abonnement : ne propose pas ; abonné ou ancien : oui', [neuf.code, sansDate.code, abo.code, vieux.code].join(','));
  // Le frein par compte du mode idées (lecture et action) : une boucle reçoit 429.
  const FREIN = '66666666-6666-4666-8666-666666666666'; let dernier = null;
  for (let k = 0; k < 40; k++) dernier = await BI.listerIdees({ utilisateur: { id: FREIN, created_at: VIEUX }, ...o3, maintenant: T0 + k });
  dit(dernier && dernier.code === 429, 'I12 le mode idées a son frein par compte (40 lectures en une minute ⇒ 429)', String(dernier && dernier.code));
  // ── Le câblage ──
  const compte = fs.readFileSync(path.join(racine, 'api', 'compte.js'), 'utf8');
  dit(/vue === 'miennes'/.test(compte) && /vue === 'lire'/.test(compte) && /action === 'acces-ouvrir'/.test(compte) && /action === 'repondre'/.test(compte) && /mode === 'idees'/.test(compte), 'C1 api/compte.js route les vues et actions (mode aide, mode idees)');
  const fonctions = fs.readdirSync(path.join(racine, 'api')).filter((f) => f.endsWith('.js'));
  dit(fonctions.length <= 12, 'C2 aucune fonction api/ en plus (au plus 12)', String(fonctions.length));
  const appli = fs.readFileSync(path.join(racine, 'src', 'composants', 'SupportPlus.jsx'), 'utf8');
  dit(/chercherAide\(/.test(appli) && /!f\.approx/.test(appli), 'C3 (57) la fiche proposée vient de chercherAide, jamais une approximation');
  dit(/window\.Translator/.test(appli) && !/api\/compte\?mode=ai\b|\/api\/ai/.test(appli), 'C4 (59) la traduction : le traducteur de Chrome, aucune IA serveur');
  dit(/REPONSES_TYPES\.map/.test(appli), 'C5 (58) les réponses types sont proposées');
}

const SRC_UTILES = ['src/supportRegle.js', 'src/demandeAide.js'];
const MUTATIONS = [
  ['api/_lib/support-plus.js', "if (!accesValable(owner, d, service, maintenant)) { ferme = true; return undefined; }", "if (false) { ferme = true; return undefined; }"],
  ['api/_lib/support-plus.js', "if (j !== true) return { code: 503, corps: { ok: false, raison: 'journal' } };", ""],
  ['src/supportRegle.js', "if (fin - debut > DUREE_ACCES_MS || fin <= debut) return false;", ""],
  ['api/_lib/support-plus.js', "return !!d && egal(sceauAcces(owner, d, service), d.sceau) && accesOuvert(d, maintenant);", "return !!d && accesOuvert(d, maintenant);"],
  ['api/_lib/support-plus.js', "if (id !== null && (!ID_LIGNE.test(id) || LIGNE_LOURDE.test(id)))", "if (id !== null && (!ID_LIGNE.test(id)))"],
  ['api/_lib/support-plus.js', "const p = await exigerProprio({ utilisateur, env, fetcher });\n  if (!p.proprio) return p;\n  const owner = String(de", "const p = { proprio: P_X };\n  const owner = String(de"],
  ['api/_lib/support-plus.js', "if (UUID.test(o) && sceauValableFil(o, x.id, x, service))", "if (UUID.test(o))"],
  ['api/_lib/support-plus.js', "const fils = new Map(rep.filter((x) => sceauValableFil(owner, x.id, x, service))", "const fils = new Map(rep.filter((x) => true)"],
  ['api/_lib/boite-idees.js', "if (corps.vote === false) v.delete(c.moi); else v.add(c.moi);\n      i.votes = [...v];", "i.votes = [...(i.votes || []), c.moi];"],
  ['api/_lib/boite-idees.js', "if (!c.estProprio) { refus = { code: 403, raison: 'proprietaire' }; return undefined; }", ""],
  ['src/supportRegle.js', "const heures = /^(Sat|Sun)/.test(jourParis(t)) ? DELAI_WEEKEND_H : DELAI_SEMAINE_H;", "const heures = DELAI_SEMAINE_H;"],
  ['src/supportRegle.js', "return { id: i.id, texte: i.texte, at: i.at,", "return { de: i.de, id: i.id, texte: i.texte, at: i.at,"],
  // (24 déc., revue sécurité) les jetons eBay du client jamais lus ni listés par le support
  ['api/_lib/support-plus.js', "if (id !== null && LIGNE_SECRETE.test(id)) return { code: 403, corps: { ok: false, raison: 'secrete' } };", ""],
  ['api/_lib/support-plus.js', "x.id !== ID_ACCES && !LIGNE_SECRETE.test(String(x.id || ''))", "x.id !== ID_ACCES"],
  ['src/supportRegle.js', "export const LIGNE_SECRETE = /^ebay_tokens/i;", "export const LIGNE_SECRETE = /^ebay_tokens$/;"],
  ['api/_lib/boite-idees.js', "if (action === 'proposer' && !c.estProprio && !(await peutProposer(c, utilisateur, maintenant, fetcher)))", "if (false)"],
  ['api/_lib/boite-idees.js', "if (!frein.ok) return", "if (false) return"],
  ['api/_lib/support-plus.js', "`${url}/rest/v1/app_data?or=(${ou})&select=", "`${url}/rest/v1/app_data?id=like.${PREFIXE_REPONSE}*&or=(${ou})&select="],
];

(async () => {
  await controles(RACINE);
  console.log(`\n${ok} ✅ · ${ko} ❌`);
  if (!PROUVE) process.exit(ko ? 1 : 0);
  const { execSync } = require('child_process');
  let tenues = 0;
  // Le TÉMOIN : la copie SANS mutation doit être verte (sinon une mutation « rougit » pour une mauvaise raison).
  for (const [f, a, b] of [['src/supportRegle.js', '', ''], ...MUTATIONS]) {
    const temoin = a === '';
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'sup-mut-'));
    // Une copie légère : api/ entier, et de src/ seulement ce que ces fichiers importent (la machine est pleine).
    execSync(`cp -r ${JSON.stringify(path.join(RACINE, 'api'))} ${JSON.stringify(dir)}/`, { stdio: 'ignore' });
    // src/ : un lien vers chaque entrée, sauf les fichiers que les mutations touchent (copiés).
    fs.mkdirSync(path.join(dir, 'src'));
    for (const e of fs.readdirSync(path.join(RACINE, 'src'))) if (!SRC_UTILES.includes('src/' + e)) fs.symlinkSync(path.join(RACINE, 'src', e), path.join(dir, 'src', e));
    for (const f2 of SRC_UTILES) fs.copyFileSync(path.join(RACINE, f2), path.join(dir, f2));
    fs.symlinkSync(path.join(RACINE, 'node_modules'), path.join(dir, 'node_modules'));
    const p = path.join(dir, f); const s = fs.readFileSync(p, 'utf8');
    if (!temoin && !s.includes(a)) { console.log('⚠️ mutation introuvable : ' + a.slice(0, 60)); ko++; continue; }
    if (!temoin) fs.writeFileSync(p, s.replace(a, b.replace('P_X', `'${P}'`)));
    const avant = ko; ko = 0; ok = 0; silencieux = true;
    try { await controles(dir); } catch (_) { ko++; }
    const rouge = ko > 0; ko = avant; silencieux = false;
    if (temoin) { console.log((rouge ? '❌ le témoin (copie sans mutation) est ROUGE' : '✅ le témoin (copie sans mutation) est vert')); if (rouge) ko++; execSync(`rm -rf ${JSON.stringify(dir)}`); continue; }
    console.log((rouge ? '✅ mutation rougit : ' : '❌ mutation PASSE : ') + f + ' · ' + a.slice(0, 70).replace(/\n/g, ' '));
    if (rouge) tenues++; else ko++;
    execSync(`rm -rf ${JSON.stringify(dir)}`);
  }
  console.log(`\nmutations : ${tenues}/${MUTATIONS.length} rougissent`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });

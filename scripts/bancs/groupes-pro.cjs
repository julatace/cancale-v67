require(require('path').join(__dirname, '..', '_horloge-notif.cjs'));   // heures calmes : midi (Paris)
require('./_porte-banc.cjs');
// ════════════════════════════════════════════════════════════════════════════
//  BANC « GROUPES PRO » (1er déc. 2026, migration 051) — RENDU à 390 px tactile et 1512 px,
//  clair et sombre, sur un groupe INVENTÉ de 2 000 membres (+ 37 demandes).
//  BANC_PORT=7991 CHROMIUM_PATH=/opt/pw-browsers/chromium node scripts/bancs/groupes-pro.cjs
//  (CAPTURES=dossier : les captures ; BANC_MUTATION=… : l'écran ou le faux réaffaibli ⇒ ROUGE)
//
//  Le VRAI api/compte.js (`?mode=communaute`, actions `pro-…`) est EXÉCUTÉ ; le faux PostgREST
//  applique les règles de la 051 (prouvées sur un vrai Postgres par audit-groupes-pro-sql.cjs).
//  Ce que le banc juge :
//   · CRÉER : quatre étapes nommées ; « Continuer » sans nom ⇒ erreur dite sous le champ, focus
//     dessus, rien créé ; public / invitation ; modèle de règles ; récapitulatif ; la base reçoit
//     exactement ce qui a été saisi ; le lien et le code s'affichent ;
//   · ÉCHELLE : 2 037 personnes ⇒ 50 rangées dans le DOM, « 1–50 sur 2 037 », page suivante,
//     recherche qui trouve UN membre parmi 2 000, temps mesurés (premier rendu, recherche) ;
//   · PODIUM : l'ordre recalculé À LA MAIN ici (depuis les données semées, pas depuis l'écran) ;
//     rang 1 au centre ; « pas su » jamais 0 (hors classement, « — ») ; « ≥ » d'une publication
//     ancienne ; bénéfice avec sa couverture ; vitesse croissante ;
//   · COURBES : chaque cellule de la vue en tableau = la valeur recalculée à la main ;
//   · ANALYSES : prix médian, quartiles, délai médian recalculés à la main ; une marque à 2
//     vendeurs n'apparaît pas ;
//   · VIE PRIVÉE : aucun e-mail, aucun identifiant de compte, aucun champ non partagé rendu (le
//     faux en glisse exprès dans ses réponses) ; un membre ne voit au classement que ceux qui
//     l'ont allumé ; ne voit pas la liste des membres ; les analyses ne nomment personne ;
//   · 44 px, aucun débordement à 390 px, aucune erreur de page.
// ════════════════════════════════════════════════════════════════════════════
const path = require('path'), http = require('http'), fs = require('fs');
const RACINE = path.join(__dirname, '..', '..');
let chromium;
try { ({ chromium } = require(path.join(RACINE, 'node_modules', 'playwright'))); } catch (_) { ({ chromium } = require('playwright')); }
const DIST = path.join(RACINE, 'dist');
const PORT = Number(process.env.BANC_PORT || 7991);
const CHROME = process.env.CHROMIUM_PATH || '/opt/pw-browsers/chromium';
const MUTATION = process.env.BANC_MUTATION || '';
const CAPTURES = process.env.CAPTURES || '';
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json', '.woff2': 'font/woff2' };

let ko = 0, ok = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '  ✅ ' : '  ❌ ') + m + (d !== undefined && !c ? ' — ' + String(d).slice(0, 260) : '')); };
const essaie = async (nom, f) => { try { await f(); } catch (e) { dit(false, nom, String(e && e.message || e).split('\n')[0].slice(0, 220)); } };

// ── Les personnes (inventées) ────────────────────────────────────────────────
const A = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', Bu = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
const b64u = (o) => Buffer.from(JSON.stringify(o)).toString('base64').replace(/=+$/, '').replace(/\+/g, '-').replace(/\//g, '_');
const jwt = (id, email) => `${b64u({ alg: 'HS256', typ: 'JWT' })}.${b64u({ sub: id, email, role: 'authenticated', exp: Math.floor(Date.now() / 1000) + 3600 })}.c2ln`;
const USERS = { [A]: { id: A, email: 'alice.secret@exemple.test', login: 'alice_vinted_secret' }, [Bu]: { id: Bu, email: 'bruno.secret@exemple.test', login: 'bruno_vinted_secret' } };
const JETONS = {}; for (const u of Object.values(USERS)) JETONS[jwt(u.id, u.email)] = u;
const jetonDe = (id) => Object.keys(JETONS).find((k) => JETONS[k].id === id);
const session = (id) => ({ access_token: jetonDe(id), refresh_token: 'r-' + id, expires_at: Date.now() + 3600e3, user: { id, email: USERS[id].email } });

// ── Le temps (heure locale du banc = celle du navigateur) ───────────────────
const ICI = new Date();
const deux = (n) => String(n).padStart(2, '0');
const MOIS = `${ICI.getFullYear()}-${deux(ICI.getMonth() + 1)}`;
const MOIS_AV = (() => { const d = new Date(ICI.getFullYear(), ICI.getMonth() - 1, 1); return `${d.getFullYear()}-${deux(d.getMonth() + 1)}`; })();
const AN = String(ICI.getFullYear());
const DEBUT_MOIS = new Date(ICI.getFullYear(), ICI.getMonth(), 1).getTime();
const DEBUT_AN = new Date(ICI.getFullYear(), 0, 1).getTime();
const JOUR = Math.floor(Date.now() / 86400000);
// La semaine ISO (écrite ici, indépendante de l'app) : jeudi de la semaine, puis son numéro.
const semaineIso = (d0) => { const d = new Date(Date.UTC(d0.getFullYear(), d0.getMonth(), d0.getDate())); const j = d.getUTCDay() || 7; d.setUTCDate(d.getUTCDate() + 4 - j);
  const an = d.getUTCFullYear(); return `${an}-W${deux(Math.ceil(((d - Date.UTC(an, 0, 1)) / 86400000 + 1) / 7))}`; };
const SEM = semaineIso(ICI), SEM_AV = semaineIso(new Date(ICI.getTime() - 7 * 86400000));

// ── LE GROUPE SEMÉ : 2 000 membres + 37 demandes + Bruno ────────────────────
// Membre i (1..2000) : i % 5 === 0 ⇒ « Discret i », partage RIEN (et une fausse ligne de chiffres
// en base, 987654 ventes, qui ne doit JAMAIS s'afficher) ; sinon « Membre i », partage chiffres.
// Ventes du mois = i (sauf i % 7 === 0 : rien publié ⇒ pas su) ; i % 11 === 0 : publié le 15 janvier
// (avant le mois ⇒ pas su pour le mois, « ≥ » pour l'année) ; perf : nCout = i - (i % 3), coût connu.
// Vitrine « classement » : i % 4 === 0. Coachs : 10 et 20.
const SECRET_VENTES = 987654;
let B;
function semer() {
  B = { installe: true, groupes: [], membres: [], partages: {}, pro: {}, roles: {}, vitrine: {}, perf: {}, analyses: {}, n: 100, creations: [], reponses: [] };
  const G = { id: '11111111-0000-4000-8000-000000000001', nom: 'Académie Revente — Promo 2026', description: 'Le groupe des élèves : chiffres, classement, analyses.', code: 'KRT7M2QX', cree_par: A, createur: 'Coach Alice', cree_le: '2026-09-01T10:00:00Z' };
  B.groupes.push(G); B.pro[G.id] = { visibilite: 'invitation', regles: '1. Respect entre membres.\n2. Les échanges se font sur Discord.', plafond: 5000 };
  const now = Date.now();
  for (let i = 1; i <= 2000; i++) {
    const rien = i % 5 === 0;
    const o = `00000000-0000-4000-9000-${String(i).padStart(12, '0')}`;
    const id = `00000000-0000-4000-a000-${String(i).padStart(12, '0')}`;
    B.membres.push({ id, groupe: G.id, owner: o, nom: (rien ? 'Discret ' : 'Membre ') + i, statut: 'accepte', partage: rien ? 'rien' : 'chiffres', demande_le: new Date(now - i * 60000).toISOString(), decide_le: new Date(now - i * 60000).toISOString(), i });
    if (rien) { B.partages[o] = { chiffres: { v: 1, ventes: true, achats: true, semaines: {}, mois: { [MOIS]: [SECRET_VENTES, 1, 0, 0] }, at: now }, chiffres_le: new Date(now).toISOString() }; continue; }
    if (i % 7 === 0) continue;   // partage, mais rien publié
    const at = i % 11 === 0 ? new Date(ICI.getFullYear(), 0, 15).getTime() : now - 3600e3;
    B.partages[o] = { chiffres: { v: 1, ventes: true, achats: true, semaines: { [SEM]: [i % 9, (i % 9) * 4200, 0, 0], [SEM_AV]: [i % 8, (i % 8) * 4200, 0, 0] }, mois: { [MOIS]: [i, i * 4200, 0, 0], [MOIS_AV]: [i % 13, (i % 13) * 4000, 0, 0] }, at }, chiffres_le: new Date(at).toISOString() };
    const nCout = i - (i % 3);
    B.perf[o] = { perf: { v: 1, semaines: {}, mois: { [MOIS]: [nCout, nCout * 4200, nCout * 2500, i % 4 === 0 ? 2 : 5, 30 + (i % 40)] }, annees: { [AN]: [nCout, nCout * 4200, nCout * 2500, 5, 30 + (i % 40)] }, at }, perf_le: new Date(at).toISOString() };
    if (i % 4 === 0) B.vitrine[id] = { classement: true, analyses: false };
  }
  B.roles['00000000-0000-4000-a000-000000000010'] = 'coach';
  B.roles['00000000-0000-4000-a000-000000000020'] = 'coach';
  for (let k = 1; k <= 37; k++) B.membres.push({ id: `00000000-0000-4000-b000-${String(k).padStart(12, '0')}`, groupe: G.id, owner: `00000000-0000-4000-c000-${String(k).padStart(12, '0')}`, nom: 'Demande ' + k, statut: 'attente', partage: 'rien', demande_le: new Date(now - k * 1000).toISOString(), decide_le: null });
  // Bruno : membre, partage ses chiffres, a allumé « classement ».
  const mB = { id: '00000000-0000-4000-d000-000000000001', groupe: G.id, owner: Bu, nom: 'Bruno', statut: 'accepte', partage: 'chiffres', demande_le: new Date(now - 86400e3).toISOString(), decide_le: new Date(now - 86400e3).toISOString() };
  B.membres.push(mB); B.vitrine[mB.id] = { classement: true, analyses: true };
  B.partages[Bu] = { chiffres: { v: 1, ventes: true, achats: true, semaines: {}, mois: { [MOIS]: [12, 50400, 0, 0] }, at: now - 3600e3 }, chiffres_le: new Date(now).toISOString() };
  // Analyses : 5 vendeurs de Nike Dunk Low (prix 80 → 120 €, délais 2 → 10 j) ; 2 vendeurs d'Asics (masqués).
  const an = (o, rows) => { B.analyses[o] = { v: 1, l: rows }; };
  [8000, 9000, 10000, 11000, 12000].forEach((p, k) => { const m = B.membres[k * 4 + 3]; B.vitrine[m.id] = { ...(B.vitrine[m.id] || { classement: false }), analyses: true }; an(m.owner, [[JOUR - 3, 'nike', 'Nike', 'nike|dunk low', 'Nike Dunk Low', p, 20 + k * 20]]); });
  [B.membres[40], B.membres[41]].forEach((m) => { B.vitrine[m.id] = { ...(B.vitrine[m.id] || { classement: false }), analyses: true }; an(m.owner, [[JOUR - 5, 'asics', 'Asics', 'asics|gel 1130', 'Asics Gel 1130', 7000, 40]]); });
  return G;
}
const niveau = (p) => (p === 'detail' ? 2 : p === 'chiffres' ? 1 : 0);
const gDe = (id) => B.groupes.find((g) => g.id === id);
const roleDe = (gid, uid) => {
  const g = gDe(gid); if (!g || g.ferme) return null;
  if (g.cree_par === uid) return 'proprietaire';
  const m = B.membres.find((x) => x.groupe === gid && x.owner === uid && x.statut === 'accepte');
  return m ? (B.roles[m.id] === 'coach' ? 'coach' : 'membre') : null;
};
const equipe = (gid, uid) => ['proprietaire', 'coach'].includes(roleDe(gid, uid));
const periodeDe = (p, cle) => {
  if (!p) return null;
  if (/^\d{4}-\d{2}$/.test(cle)) return p.mois && p.mois[cle] ? p.mois[cle] : null;
  if (/^\d{4}$/.test(cle)) { if (p.annees) return p.annees[cle] || null; const l = Object.entries(p.mois || {}).filter(([k]) => k.startsWith(cle + '-')); return l.length ? [l.reduce((s, [, v]) => s + v[0], 0), l.reduce((s, [, v]) => s + v[1], 0)] : null; }
  return p.semaines && p.semaines[cle] ? p.semaines[cle] : null;
};
const visible = (gid, uid, m) => m.groupe === gid && m.statut === 'accepte' && niveau(m.partage) >= 1
  && (MUTATION === 'membre-voit-tous' || equipe(gid, uid) || m.owner === uid || (B.vitrine[m.id] && B.vitrine[m.id].classement));
const mediane = (s) => { const t = s.slice().sort((a, b) => a - b); const n = t.length; if (!n) return null; return n % 2 ? t[(n - 1) / 2] : (t[n / 2 - 1] + t[n / 2]) / 2; };
const quantile = (s, q) => { const t = s.slice().sort((a, b) => a - b); const p = (t.length - 1) * q, b = Math.floor(p); return t[b] + (t[Math.min(b + 1, t.length - 1)] - t[b]) * (p - b); };

function rpc(fn, a, uid) {
  if (fn === 'vrm_communaute_carte') return { acces: true, moi: null, profils: [], groupes: [] };
  if (fn === 'vrm_communaute_conversations') return [];
  if (!fn.startsWith('vrm_accomp_') || !B.installe) return undefined;
  const now = new Date().toISOString();
  if (fn === 'vrm_accomp_pro_lire') {
    const compte = (g, f) => B.membres.filter((m) => m.groupe === g.id && f(m)).length;
    return { acces: true,
      equipe: B.groupes.filter((g) => !g.ferme && equipe(g.id, uid)).map((g) => ({ id: g.id, nom: g.nom, description: g.description, code: g.code, createur: g.createur, cree_le: g.cree_le, role: roleDe(g.id, uid),
        visibilite: (B.pro[g.id] || {}).visibilite || 'invitation', regles: (B.pro[g.id] || {}).regles || '', plafond: (B.pro[g.id] || {}).plafond || 200, pro: !!B.pro[g.id],
        membres: compte(g, (m) => m.statut === 'accepte'), attente: compte(g, (m) => m.statut === 'attente'),
        partagent: compte(g, (m) => m.statut === 'accepte' && niveau(m.partage) >= 1), coachs: compte(g, (m) => m.statut === 'accepte' && B.roles[m.id] === 'coach') })),
      rejoints: B.membres.filter((m) => m.owner === uid && m.statut !== 'parti').map((m) => { const g = gDe(m.groupe); return { id: m.id, groupe: g.id, nom: g.nom, description: g.description, createur: g.createur, moi: m.nom, statut: m.statut, partage: m.partage,
        role: B.roles[m.id] === 'coach' ? 'coach' : 'membre', demande_le: m.demande_le, decide_le: m.decide_le, ferme: !!g.ferme, visibilite: (B.pro[g.id] || {}).visibilite || 'invitation', regles: (B.pro[g.id] || {}).regles || '',
        classement: !!(B.vitrine[m.id] && B.vitrine[m.id].classement), analyses: !!(B.vitrine[m.id] && B.vitrine[m.id].analyses), membres: B.membres.filter((x) => x.groupe === g.id && x.statut === 'accepte').length }; }),
      niveau: Math.max(0, ...B.membres.filter((m) => m.owner === uid && ['attente', 'accepte'].includes(m.statut)).map((m) => niveau(m.partage))), analyses: false, publie: null };
  }
  if (fn === 'vrm_accomp_pro_creer') {
    B.creations.push({ ...a });
    const g = { id: '11111111-0000-4000-8000-0000000000' + String(B.n++).padStart(2, '0'), nom: a.p_nom, description: a.p_description, code: 'NEWC' + 'ODE2'.slice(0, 4), cree_par: uid, createur: a.p_createur, cree_le: now };
    B.groupes.push(g); B.pro[g.id] = { visibilite: a.p_visibilite, regles: a.p_regles, plafond: 5000 };
    return { ok: true, id: g.id, code: g.code, nom: g.nom, visibilite: a.p_visibilite };
  }
  if (fn === 'vrm_accomp_pro_membres') {
    if (!equipe(a.p_groupe, uid) && MUTATION !== 'membre-lit-liste') return { acces: true, erreur: 'pas-equipe' };
    const q = String(a.p_recherche || '').toLowerCase();
    let l = B.membres.filter((m) => m.groupe === a.p_groupe && ['attente', 'accepte'].includes(m.statut) && (!q || m.nom.toLowerCase().includes(q)))
      .map((m) => ({ id: m.id, nom: m.nom, statut: m.statut, partage: m.partage, role: B.roles[m.id] === 'coach' && m.statut === 'accepte' ? 'coach' : 'membre', demande_le: m.demande_le, decide_le: m.decide_le,
        actif_le: m.statut === 'accepte' && niveau(m.partage) >= 1 && B.partages[m.owner] ? B.partages[m.owner].chiffres_le : null,
        owner: m.owner, email: 'fuite-' + m.nom.replace(/\s/g, '') + '@exemple.test' }));   // ⚠️ des champs que l'écran ne doit JAMAIS rendre
    const f = a.p_filtre;
    l = l.filter((m) => f === 'attente' ? m.statut === 'attente' : f === 'accepte' ? m.statut === 'accepte' : f === 'coachs' ? m.role === 'coach' : f === 'partagent' ? m.statut === 'accepte' && niveau(m.partage) >= 1 : f === 'silencieux' ? m.statut === 'accepte' && niveau(m.partage) === 0 : true);
    l.sort((x, y) => (a.p_tri === 'nom' ? x.nom.toLowerCase().localeCompare(y.nom.toLowerCase()) : 0) || ((y.statut === 'attente') - (x.statut === 'attente')) || String(y.decide_le || y.demande_le).localeCompare(String(x.decide_le || x.demande_le)) || x.id.localeCompare(y.id));
    const t = a.p_taille, p = a.p_page;
    const tous = B.membres.filter((m) => m.groupe === a.p_groupe);
    return { acces: true, total: l.length, page: p, taille: t, lignes: l.slice(p * t, (p + 1) * t),
      compte: { accepte: tous.filter((m) => m.statut === 'accepte').length, attente: tous.filter((m) => m.statut === 'attente').length, partagent: tous.filter((m) => m.statut === 'accepte' && niveau(m.partage) >= 1).length, coachs: tous.filter((m) => m.statut === 'accepte' && B.roles[m.id] === 'coach').length } };
  }
  if (fn === 'vrm_accomp_pro_vue') {
    const m = B.membres.find((x) => x.id === a.p_membre); if (!m || !equipe(m.groupe, uid)) return { acces: true, erreur: 'pas-equipe' };
    const v = { id: m.id, nom: m.nom, statut: m.statut, partage: m.partage, demande_le: m.demande_le, decide_le: m.decide_le, role: B.roles[m.id] === 'coach' ? 'coach' : 'membre', owner: m.owner };
    if (m.statut === 'accepte' && niveau(m.partage) >= 1) { v.chiffres = (B.partages[m.owner] || {}).chiffres || null; v.chiffres_le = (B.partages[m.owner] || {}).chiffres_le || null; v.perf = (B.perf[m.owner] || {}).perf || null; }
    return { acces: true, vue: v };
  }
  if (fn === 'vrm_accomp_pro_classement') {
    const r = roleDe(a.p_groupe, uid); if (!r) return { acces: true, erreur: 'pas-membre' };
    const tous = B.membres.filter((m) => m.groupe === a.p_groupe && m.statut === 'accepte');
    return { acces: true, role: r, cle: a.p_cle, membres: tous.length, partagent: tous.filter((m) => niveau(m.partage) >= 1).length,
      lignes: tous.filter((m) => visible(a.p_groupe, uid, m)).map((m) => {
        const s = B.partages[m.owner], q = B.perf[m.owner];
        const c = s && s.chiffres ? periodeDe(s.chiffres, a.p_cle) : null;
        return { id: m.id, nom: m.nom, moi: m.owner === uid, role: B.roles[m.id] === 'coach' ? 'coach' : 'membre',
          ventes: s && s.chiffres && s.chiffres.ventes ? (c ? c[0] : 0) : (MUTATION === 'pas-su-zero' ? 0 : null),
          ca: s && s.chiffres && s.chiffres.ventes ? (c ? c[1] : 0) : (MUTATION === 'pas-su-zero' ? 0 : null), at: s && s.chiffres ? s.chiffres.at : null,
          perf: q && q.perf ? (periodeDe(q.perf, a.p_cle) || [0, 0, 0, 0, 0]) : null, perf_at: q && q.perf ? q.perf.at : null,
          email: 'fuite-' + m.nom.replace(/\s/g, '') + '@exemple.test', owner: m.owner };   // ⚠️ jamais rendus
      }) };
  }
  if (fn === 'vrm_accomp_pro_courbes') {
    if (!roleDe(a.p_groupe, uid)) return { acces: true, erreur: 'pas-membre' };
    const ms = B.membres.filter((m) => (a.p_membres || []).includes(m.id) && visible(a.p_groupe, uid, m));
    const partageurs = B.membres.filter((m) => m.groupe === a.p_groupe && m.statut === 'accepte' && niveau(m.partage) >= 1 && B.partages[m.owner] && B.partages[m.owner].chiffres && B.partages[m.owner].chiffres.ventes);
    return { acces: true,
      series: ms.map((m) => { const s = B.partages[m.owner]; return { id: m.id, nom: m.nom, moi: m.owner === uid, at: s && s.chiffres ? s.chiffres.at : null,
        points: a.p_cles.map((k) => (s && s.chiffres && s.chiffres.ventes ? ((p) => (p ? [p[0], p[1]] : [0, 0]))(periodeDe(s.chiffres, k)) : null)) }; }),
      mediane: a.p_cles.map((k) => { const v = partageurs.map((m) => (periodeDe(B.partages[m.owner].chiffres, k) || [0, 0])); return v.length >= 5 ? [mediane(v.map((x) => x[0])), mediane(v.map((x) => x[1])), v.length] : null; }) };
  }
  if (fn === 'vrm_accomp_pro_analyses') {
    if (!roleDe(a.p_groupe, uid)) return { acces: true, erreur: 'pas-membre' };
    const ix = a.p_axe === 'marque' ? 1 : 3;
    const contrib = B.membres.filter((m) => m.groupe === a.p_groupe && m.statut === 'accepte' && B.vitrine[m.id] && B.vitrine[m.id].analyses && B.analyses[m.owner]);
    const ventes = []; for (const m of contrib) for (const l of B.analyses[m.owner].l) if (l[0] >= a.p_debut && l[0] <= a.p_fin) ventes.push({ o: m.owner, cle: l[ix], nom: l[ix + 1], prix: l[5], delai: l[6] });
    const par = {}; for (const v of ventes) if (v.cle) (par[v.cle] || (par[v.cle] = [])).push(v);
    const K = MUTATION === 'analyses-un-vendeur' ? 1 : 3;
    const lignes = Object.entries(par).map(([cle, l]) => ({ cle, nom: l[0].nom, ventes: l.length, vendeurs: new Set(l.map((x) => x.o)).size, prix: Math.round(mediane(l.map((x) => x.prix))), p25: Math.round(quantile(l.map((x) => x.prix), 0.25)), p75: Math.round(quantile(l.map((x) => x.prix), 0.75)),
      delai: l.filter((x) => x.delai != null).length >= 3 ? Math.round(mediane(l.filter((x) => x.delai != null).map((x) => x.delai))) : null, n_delai: l.filter((x) => x.delai != null).length,
      vendeursNoms: l.map((x) => B.membres.find((m) => m.owner === x.o).nom) }));   // ⚠️ jamais rendus
    return { acces: true, axe: a.p_axe, membres: B.membres.filter((m) => m.groupe === a.p_groupe && m.statut === 'accepte').length, contributeurs: new Set(contrib.map((m) => m.owner)).size, ventes: ventes.length, sans: ventes.filter((v) => !v.cle).length,
      masquees: lignes.filter((x) => x.vendeurs < K).reduce((s, x) => s + x.ventes, 0), lignes: lignes.filter((x) => x.vendeurs >= K).sort((x, y) => y.ventes - x.ventes) };
  }
  if (fn === 'vrm_accomp_pro_decider') {
    const m = B.membres.find((x) => x.id === a.p_membre); if (!m || !equipe(m.groupe, uid)) return { ok: false, raison: 'pas-equipe' };
    if (m.statut !== 'attente') return { ok: false, raison: 'etat' }; m.statut = a.p_oui ? 'accepte' : 'refuse'; m.decide_le = now; return { ok: true, statut: m.statut };
  }
  if (fn === 'vrm_accomp_coucou_lire') return undefined;
  return undefined;
}

function fauxSupabase(urlBrut, methode, entetes, corps) {
  const u = decodeURIComponent(String(urlBrut));
  const h = {}; for (const [k, v] of Object.entries(entetes || {})) h[k.toLowerCase()] = v;
  const tok = String(h.authorization || '').replace(/^Bearer\s+/i, '');
  const qui = JETONS[tok]; const uid = qui ? qui.id : null;
  const json = (b, status = 200, hh = {}) => ({ status, body: b === undefined ? '' : JSON.stringify(b), headers: { 'content-type': 'application/json', ...hh } });
  const [chemin] = u.split('?');
  if (/\/auth\/v1\/user/.test(chemin)) return qui ? json({ id: qui.id, email: qui.email, email_confirmed_at: '2026-10-01T00:00:00Z' }) : json({ msg: 'invalid' }, 401);
  if (/\/auth\/v1\//.test(chemin)) return json(qui ? { access_token: tok, refresh_token: 'r', expires_in: 3600, user: { id: qui.id, email: qui.email } } : {});
  const rest = /\/rest\/v1\/(.+)$/.exec(chemin);
  if (!rest) return json({}, 404);
  const cible = rest[1];
  if (cible.startsWith('rpc/')) {
    const fn = cible.slice(4);
    if (fn === 'vrm_acces') return json({ obligatoire: false, proprietaire: false, acces: true });
    if (!uid) return json({ message: 'permission denied' }, 401);
    const r = rpc(fn, (corps && corps.json) || {}, uid);
    if (r === undefined) return json({ code: 'PGRST202', message: `Could not find the function public.${fn}` }, 404);
    return json(r);
  }
  if (cible.startsWith('vinted_accounts') && /owner\.neq\./.test(u)) return json([]);
  if (cible.startsWith('vinted_accounts')) return json(uid ? [{ vinted_user_id: '1' + uid.slice(0, 3), login: USERS[uid].login, owner: uid }] : []);
  return json([], 200, { 'content-range': '0-0/0' });
}
const fetchReel = global.fetch;
global.fetch = async (url, opts = {}) => {
  const s = String(url);
  if (/supabase\.co\//.test(s)) {
    const r = fauxSupabase(s, opts.method || 'GET', opts.headers || {}, { json: (() => { try { return JSON.parse(opts.body || '{}'); } catch (_) { return {}; } })() });
    return new Response(r.body === '' ? null : r.body, { status: r.status, headers: r.headers });
  }
  if (/api\.stripe\.com|discord/.test(s)) return new Response('{}', { status: 404 });
  return fetchReel(url, opts);
};

const srv = http.createServer((q, r) => {
  let f = q.url.split('?')[0]; if (f === '/' || !path.extname(f)) f = '/index.html';
  const p = path.join(DIST, f);
  if (!fs.existsSync(p)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream' }); r.end(fs.readFileSync(p));
});

let compte = null;
async function ouvrir(nav, { qui, largeur = 1512, sombre = false, chemin = '/?tab=communaute' }) {
  const mobile = largeur < 600;
  const ctx = await nav.newContext({ viewport: { width: largeur, height: mobile ? 844 : 950 }, isMobile: mobile, hasTouch: mobile, deviceScaleFactor: mobile ? 2 : 1, serviceWorkers: 'block' });
  await ctx.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: `http://localhost:${PORT}` }).catch(() => {});
  const pg = await ctx.newPage();
  const erreurs = []; pg.on('pageerror', (e) => erreurs.push(e.message));
  await pg.addInitScript(({ s, sombre }) => {
    try { localStorage.setItem('vinted_dark', sombre ? 'true' : 'false'); localStorage.setItem('vrm_apparence', sombre ? 'sombre' : 'clair'); localStorage.setItem('vrm_bascule_mineral_v1', '1'); localStorage.setItem('vrm_session', JSON.stringify(s)); } catch (_) {}
    try { const at = '2026-11-01T10:00:00.000Z';
      localStorage.setItem('vrm_bienvenue_vue', JSON.stringify({ at: 'banc' })); localStorage.setItem('vrm_visite_vue', JSON.stringify({ at: 'banc' }));
      localStorage.setItem('vrm_configuration', JSON.stringify({ etat: 'fait', at, statut: null, version: 1 }));
      localStorage.setItem('vrm_parcours_nouveau', JSON.stringify({ etape: 'fin', fini: true, at }));
      localStorage.setItem('vrm_je_vends', JSON.stringify({ choix: 'sneakers', at, vu: at }));
      localStorage.setItem('vrm_mfa_plus_tard_' + s.user.id, String(Date.now())); } catch (_) {}
  }, { s: session(qui), sombre });
  await pg.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/i, async (r) => {
    const rq = r.request(), u = rq.url();
    if (/supabase\.co\//.test(u)) {
      const x = fauxSupabase(u, rq.method(), rq.headers(), { json: (() => { try { return JSON.parse(rq.postData() || '{}'); } catch (_) { return {}; } })() });
      return r.fulfill({ status: x.status, headers: x.headers, body: x.body });
    }
    return r.abort();
  });
  await pg.route('**/api/**', async (r) => {
    const rq = r.request(), u = new URL(rq.url());
    const mode = u.searchParams.get('mode');
    if (u.pathname === '/api/compte' && (mode === 'communaute' || mode === 'abonnement' || mode === 'confidentialite')) {
      let corps = null; try { corps = rq.postData() ? JSON.parse(rq.postData()) : null; } catch (_) {}
      const res = { code: 200, corps: null, setHeader() {}, status(n) { this.code = n; return this; }, json(o) { this.corps = o; return this; }, end() { return this; } };
      const lecteur = corps ? (async function* () { yield Buffer.from(JSON.stringify(corps)); })() : null;
      const req = { method: rq.method(), query: Object.fromEntries(u.searchParams), headers: rq.headers(), body: corps || undefined, [Symbol.asyncIterator]() { return lecteur ? lecteur[Symbol.asyncIterator]() : (async function* () {})(); } };
      await compte(req, res);
      const body = JSON.stringify(res.corps);
      if (mode === 'communaute') B.reponses.push({ qui, action: corps && corps.action, body });
      return r.fulfill({ status: res.code, contentType: 'application/json', body });
    }
    return r.fulfill({ status: 200, contentType: 'application/json', body: '{"ok":true}' });
  });
  await pg.goto(`http://localhost:${PORT}${chemin}`, { waitUntil: 'domcontentloaded' });
  await pg.waitForFunction(() => { const e = document.querySelector('[data-communaute-etat]'); return e && e.getAttribute('data-communaute-etat') !== 'charge'; }, null, { timeout: 30000 }).catch(() => {});
  if (!(await pg.$('[data-cm-vue-active="groupes"]'))) await pg.click('[data-cm-vue="groupes"]');
  await pg.waitForSelector('[data-gp]:not([data-gp="charge"]), [data-cm-accomp]', { timeout: 15000 });
  await pg.waitForTimeout(250);
  return { ctx, pg, erreurs };
}
const attr = (pg, sel, a) => pg.evaluate(([s, x]) => { const e = document.querySelector(s); return e ? e.getAttribute(x) : null; }, [sel, a]);
const texte = (pg) => pg.evaluate(() => document.body.innerText);
// Le HTML de l'onglet Groupes et de ses feuilles (la coque de l'app montre, elle, le compte connecté).
const html = (pg) => pg.evaluate(() => [...document.querySelectorAll('[data-gp], .gp-voile')].map((e) => e.innerHTML).join('\n'));
const capture = async (pg, nom, plein = false) => { if (CAPTURES) { fs.mkdirSync(CAPTURES, { recursive: true }); await pg.waitForTimeout(350); await pg.screenshot({ path: path.join(CAPTURES, nom + '.png'), fullPage: plein }); } };
const cibles = (pg, portee) => pg.$$eval(portee, (e) => e.filter((b) => b.offsetParent && !b.disabled).map((b) => { const r = b.getBoundingClientRect(); const cs = getComputedStyle(b, '::after'); const ext = cs && cs.content !== 'none' ? 8 : 0; return { t: (b.textContent || b.getAttribute('aria-label') || '').trim().slice(0, 24), h: Math.round(r.height + ext) }; }).filter((x) => x.h < 44));
const deborde = (pg) => pg.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
const FUITES = /fuite-|alice\.secret|bruno\.secret|_vinted_secret|00000000-0000-4000-9000|00000000-0000-4000-c000|bbbbbbbb-bbbb|aaaaaaaa-aaaa/;

// ── Le classement attendu, recalculé À LA MAIN depuis les données semées ────
// (jamais depuis l'écran ni depuis src/communaute/groupesPro.js)
function attenduVentesMois() {
  const l = [];
  for (let i = 1; i <= 2000; i++) {
    if (i % 5 === 0 || i % 7 === 0 || i % 11 === 0) continue;   // ne partage pas · rien publié · publié avant le mois
    l.push({ nom: 'Membre ' + i, v: i });
  }
  l.push({ nom: 'Bruno', v: 12 });
  return l.sort((a, b) => b.v - a.v);
}

(async () => {
  try { compte = (await import('file://' + path.join(RACINE, 'api', 'compte.js'))).default; }
  catch (e) { console.log('❌ api/compte.js ne se charge pas : ' + e.message); process.exit(1); }
  await new Promise((res, rej) => { srv.once('error', rej); srv.listen(PORT, res); }).catch((e) => { console.log('❌ le port ' + PORT + ' est pris (' + e.code + ')'); process.exit(1); });
  const nav = await chromium.launch({ executablePath: CHROME, args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
  if (MUTATION) console.log(`(mutation « ${MUTATION} »)`);
  try {
    // ── 1. CRÉER (Alice n'a encore aucun groupe) ──
    for (const [largeur, sombre] of [[390, false], [1512, true]]) {
      const tag = `${largeur}-${sombre ? 'sombre' : 'clair'}`;
      console.log(`\n── Créer un groupe · ${tag}`);
      B = { installe: true, groupes: [], membres: [], partages: {}, pro: {}, roles: {}, vitrine: {}, perf: {}, analyses: {}, n: 1, creations: [], reponses: [] };
      await essaie('créer ' + tag, async () => {
        const { ctx, pg, erreurs } = await ouvrir(nav, { qui: A, largeur, sombre });
        dit(await attr(pg, '[data-gp]', 'data-gp') === 'lu' && !!(await pg.$('[data-gp-vide]')), 'la 051 répond : l’onglet pro s’ouvre, vide, sans rien inventer');
        await capture(pg, `apres-groupes-vide-${tag}`);
        await pg.click('[data-gp-creer]');
        await pg.waitForSelector('[data-gp-assistant="identite"]', { timeout: 5000 });
        dit(await pg.$$eval('.gp-etapes .gp-etape-t', (l) => l.map((x) => x.textContent.trim()).join('|')) === 'Identité|Accès|Règles|Vérifier', 'quatre étapes NOMMÉES : Identité · Accès · Règles · Vérifier');
        await capture(pg, `apres-creer-1-identite-${tag}`);
        await pg.click('[data-gp-continuer]');
        await pg.waitForTimeout(150);
        dit(await attr(pg, '#gp-nom', 'aria-invalid') === 'true' && /obligatoire/.test(await texte(pg)), '« Continuer » sans nom : l’erreur est DITE sous le champ (aria-invalid)');
        dit(await pg.evaluate(() => document.activeElement && document.activeElement.id) === 'gp-nom', 'et le focus va au champ en erreur');
        dit(B.creations.length === 0 && await attr(pg, '[data-gp-assistant]', 'data-gp-assistant') === 'identite', 'rien n’est créé, on reste à l’étape 1');
        await capture(pg, `apres-creer-1-erreur-${tag}`);
        await pg.fill('#gp-nom', 'Académie Revente — Promo 2026');
        await pg.fill('#gp-description', 'Le groupe des élèves : chiffres, classement, analyses.');
        await pg.click('[data-gp-continuer]');
        await pg.waitForSelector('[data-gp-assistant="acces"]', { timeout: 3000 });
        dit(!!(await pg.$('[data-gp-acces="invitation"]:checked')), 'accès « sur invitation » choisi par défaut');
        dit((await pg.$$('[data-gp-role-def]')).length === 3, 'les trois rôles (propriétaire, coach, membre) sont expliqués');
        await pg.click('[data-gp-acces="public"]');
        await pg.fill('#gp-moi', '');
        await pg.click('[data-gp-continuer]');
        dit(await attr(pg, '#gp-moi', 'aria-invalid') === 'true', 'ton nom vide : refusé, dit');
        await pg.fill('#gp-moi', 'Coach Alice');
        await capture(pg, `apres-creer-2-acces-${tag}`);
        await pg.click('[data-gp-continuer]');
        await pg.waitForSelector('[data-gp-assistant="regles"]', { timeout: 3000 });
        await pg.click('[data-gp-modele]');
        dit(/Respect et bienveillance/.test(await pg.inputValue('#gp-regles')), 'le modèle de règles s’insère (modifiable)');
        dit(!!(await pg.$('[data-gp-garantie="rien"]')), 'la garantie « rien par défaut » est dite (pas réglable ici)');
        await capture(pg, `apres-creer-3-regles-${tag}`);
        await pg.click('[data-gp-continuer]');
        await pg.waitForSelector('[data-gp-assistant="verifier"]', { timeout: 3000 });
        dit(await attr(pg, '[data-gp-recap-acces]', 'data-gp-recap-acces') === 'public' && /Académie Revente/.test(await pg.innerText('[data-gp-recap-nom]')), 'le récapitulatif reprend nom, accès, règles');
        await capture(pg, `apres-creer-4-verifier-${tag}`);
        await pg.click('[data-gp-modifier="acces"]');
        await pg.waitForSelector('[data-gp-assistant="acces"]', { timeout: 3000 });
        dit(!!(await pg.$('[data-gp-acces="public"]:checked')), '« Modifier » ramène à l’étape, la saisie gardée');
        await pg.click('[data-gp-continuer]'); await pg.click('[data-gp-continuer]');
        await pg.click('[data-gp-valider]');
        await pg.waitForSelector('[data-gp-assistant="fait"] [data-gp-code]', { timeout: 8000 });
        const c = B.creations[0] || {};
        dit(c.p_nom === 'Académie Revente — Promo 2026' && c.p_visibilite === 'public' && c.p_createur === 'Coach Alice' && /Respect et bienveillance/.test(c.p_regles || ''), 'la base reçoit exactement ce qui a été saisi', JSON.stringify(c).slice(0, 200));
        dit(!!(await pg.$('[data-gp-copier-lien]')) && !!(await pg.$('[data-gp-copier-code]')) && !!(await pg.$('[data-gp-qr]')), 'ensuite : lien, code, QR');
        const horsEcran = await pg.$$eval('[data-gp-copier-lien], [data-gp-copier-code]', (l) => l.map((b) => Math.round(b.getBoundingClientRect().right)).filter((r) => r > window.innerWidth));
        dit(horsEcran.length === 0, '« Copier » (lien et code) reste dans l’écran, même avec un long lien', JSON.stringify(horsEcran));
        await capture(pg, `apres-creer-5-inviter-${tag}`);
        const pc = await cibles(pg, '.gp-feuille button, .gp-feuille input[type=radio]');
        dit(pc.filter((x) => !/^$/.test(x.t)).length === 0, 'cibles ≥ 44 px dans la feuille', JSON.stringify(pc));
        dit(await deborde(pg) <= 0, 'aucun débordement horizontal', await deborde(pg));
        dit(erreurs.length === 0, 'aucune erreur de page', erreurs.join(' | '));
        await ctx.close();
      });
    }

    // ── 2. LE GROUPE DE 2 000 MEMBRES, vu par Alice (propriétaire) ──
    const attendu = attenduVentesMois();
    const combos = [[1512, false], [390, true], [1512, true], [390, false]];
    for (const [largeur, sombre] of combos) {
      const tag = `${largeur}-${sombre ? 'sombre' : 'clair'}`;
      console.log(`\n── Groupe de 2 000 membres · propriétaire · ${tag}`);
      const G = semer();
      await essaie('groupe ' + tag, async () => {
        const { ctx, pg, erreurs } = await ouvrir(nav, { qui: A, largeur, sombre });
        dit(await attr(pg, '[data-gp-a-valider]', 'data-gp-a-valider') === '37', 'la liste des groupes dit « 37 à valider »');
        await capture(pg, `apres-groupes-liste-${tag}`);
        const t0 = Date.now();
        await pg.click('[data-gp-groupe-ouvrir]');
        await pg.waitForSelector('[data-gp-membre]', { timeout: 10000 });
        const tPremier = Date.now() - t0;
        dit(await attr(pg, '[data-gp-kpi-membres]', 'data-gp-kpi-membres') === '2001' && await attr(pg, '[data-gp-kpi-attente]', 'data-gp-kpi-attente') === '37', 'chiffres clés : 2 001 membres, 37 à valider');
        // Les demandes d'abord (filtre « À valider » ouvert d'office quand il y en a).
        dit((await pg.$$('[data-gp-membre]')).length === 37 && await attr(pg, '[data-gp-filtre="attente"]', 'aria-checked') === 'true', 'les 37 demandes d’abord, chacune avec Accepter / Refuser');
        await pg.click('[data-gp-filtre="tous"]');
        await pg.waitForFunction(() => document.querySelectorAll('[data-gp-membre]').length === 50, null, { timeout: 8000 });
        const n = await pg.$$eval('[data-gp-membre]', (l) => l.length);
        dit(n === 50, '2 038 personnes : 50 rangées dans le DOM, pas 2 038', n);
        dit(/1–50 sur 2\s?038/.test(await pg.innerText('[data-gp-pagination]')), 'la pagination dit « 1–50 sur 2 038 »', await pg.innerText('[data-gp-pagination]').catch(() => ''));
        await pg.click('[data-gp-page-apres]');
        await pg.waitForFunction(() => /51–100/.test((document.querySelector('[data-gp-pagination]') || {}).innerText || ''), null, { timeout: 8000 });
        dit(true, 'page suivante : 51–100');
        const t1 = Date.now();
        await pg.fill('[data-gp-chercher]', 'Membre 1999');
        await pg.waitForFunction(() => { const l = document.querySelectorAll('[data-gp-membre]'); return l.length === 1 && /Membre 1999/.test(l[0].innerText); }, null, { timeout: 8000 });
        const tCherche = Date.now() - t1;
        dit(true, 'chercher « Membre 1999 » parmi 2 000 le trouve');
        console.log(`     (mesuré : groupe ouvert → 1res rangées ${tPremier} ms · recherche ${tCherche} ms, saisie différée 220 ms comprise)`);
        dit(tPremier < 4000 && tCherche < 3000, 'temps : premier rendu < 4 s, recherche < 3 s (banc, CPU partagé)', `${tPremier} / ${tCherche} ms`);
        await pg.fill('[data-gp-chercher]', '');
        await pg.waitForFunction(() => document.querySelectorAll('[data-gp-membre]').length === 50, null, { timeout: 8000 });
        const h1 = await html(pg);
        dit(!FUITES.test(h1), 'la liste ne rend NI e-mail NI identifiant de compte (le faux en glisse dans ses réponses)', (h1.match(FUITES) || [])[0]);
        const haut = await pg.evaluate(() => { window.scrollTo(0, 0); const r = document.querySelector('[data-gp-membre]').getBoundingClientRect(); return Math.round(r.top); });
        console.log(`     (mesuré : 1re rangée de membre à ${haut} px du haut, écran de ${largeur < 600 ? 844 : 950} px)`);
        await capture(pg, `apres-membres-${tag}`);
        if (largeur === 1512 && !sombre) {
          await pg.click('[data-gp-membre-ouvrir]');
          await pg.waitForSelector('[data-gp-fiche] [data-cm-accomp-vue]', { timeout: 8000 });
          await pg.waitForTimeout(600);
          const hf = await html(pg);
          dit(!FUITES.test(hf), 'la fiche d’un membre ne rend ni compte ni e-mail');
          await capture(pg, `apres-fiche-${tag}`);
          await pg.click('[data-gp-fiche] .gp-rond');
        }

        // ── Classement ──
        const t2 = Date.now();
        await pg.click('[data-gp-onglet="classement"]');
        await pg.waitForSelector('[data-gp-classement="lu"]', { timeout: 10000 });
        const tClass = Date.now() - t2;
        const podium = await pg.$$eval('[data-gp-marche]', (l) => l.map((x) => ({ r: x.getAttribute('data-gp-marche'), v: Number(x.getAttribute('data-gp-valeur')), n: x.querySelector('.gp-marche-nom').innerText.split(' · ')[0], ordre: getComputedStyle(x).order })));
        const p1 = podium.find((x) => x.r === '1'), p2 = podium.find((x) => x.r === '2'), p3 = podium.find((x) => x.r === '3');
        dit(p1 && p2 && p3 && p1.n === attendu[0].nom && p1.v === attendu[0].v && p2.n === attendu[1].nom && p3.n === attendu[2].nom,
          `podium recalculé à la main : 1. ${attendu[0].nom} (${attendu[0].v}) · 2. ${attendu[1].nom} · 3. ${attendu[2].nom}`, JSON.stringify(podium));
        dit(p1 && p1.ordre === '2' && p2.ordre === '1' && p3.ordre === '3', 'le 1er au centre, le 2e à gauche, le 3e à droite');
        const liste = await pg.$$eval('[data-gp-ligne]', (l) => l.map((x) => ({ r: Number(x.getAttribute('data-gp-rang')), v: Number(x.getAttribute('data-gp-valeur')), n: x.querySelector('b').textContent })));
        const faux = liste.findIndex((x, k) => !(x.n === attendu[k + 3].nom && x.v === attendu[k + 3].v && x.r === k + 4));
        if (faux >= 0) console.log('     1re différence', faux, JSON.stringify(liste[faux]), JSON.stringify(attendu[faux + 3]), liste.length);
        const juste = liste.slice(0, 47).every((x, k) => x.n === attendu[k + 3].nom && x.v === attendu[k + 3].v && x.r === k + 4);
        dit(liste.length === 47 && juste, 'les rangs 4 à 50 : chaque nom, chaque valeur, chaque rang = le calcul à la main ; 50 lignes rendues sur ' + attendu.length, JSON.stringify(liste.slice(0, 3)));
        dit(await attr(pg, '[data-gp-couv]', 'data-gp-couv') === `${attendu.length}/2001/1601`, 'couverture : classés / membres / partagent', await attr(pg, '[data-gp-couv]', 'data-gp-couv'));
        const hors = Number(await attr(pg, '[data-gp-hors]', 'data-gp-hors'));
        const horsAttendu = 1600 - (attendu.length - 1);   // partagent (hors Bruno) − classés (hors Bruno)
        dit(hors === horsAttendu, `non classés : ${horsAttendu} (rien publié, ou publié avant le mois) — jamais rangés à 0`, hors);
        await capture(pg, `apres-classement-${tag}`);
        await pg.click('[data-gp-hors] summary');
        const pasSu = await pg.$$eval('[data-gp-hors-ligne]', (l) => l.slice(0, 50).map((x) => x.querySelector('.gp-ligne-valeur').textContent));
        dit(pasSu.length > 0 && pasSu.every((x) => x === '—'), 'un « pas su » s’écrit « — », jamais 0');
        await pg.click('[data-gp-hors] summary');
        const h2 = await html(pg);
        dit(!/Discret \d/.test(await pg.innerText('[data-gp-classement]')) && !h2.includes(String(SECRET_VENTES)) && !h2.includes('987 654'), 'un membre qui ne partage RIEN n’est pas au classement, et ses chiffres stockés ne s’affichent nulle part');
        dit(!FUITES.test(h2), 'le classement ne rend ni e-mail ni compte');
        dit((await pg.$$('[data-gp-ligne], [data-gp-marche]')).length <= 53, 'rendu fenêtré : au plus 53 lignes classées dans le DOM pour ' + attendu.length + ' classés');
        console.log(`     (mesuré : classement ${attendu.length} lignes → rendu ${tClass} ms)`);
        dit(tClass < 5000, 'classement de 2 000 membres rendu en < 5 s (banc)', tClass);
        // La courbe : chaque cellule = calcul à la main (semaine en cours et précédente, et la médiane du groupe).
        await pg.waitForSelector('[data-gp-courbe]', { timeout: 10000 });
        await pg.click('[data-gp-tableau-ouvrir]');
        const id1 = B.membres.find((m) => m.nom === attendu[0].nom).id, i1 = Number(attendu[0].nom.split(' ')[1]);
        const val = (k) => pg.innerText(`[data-gp-cellule="${id1}:${k}"]`).then((x) => x.replace(/\s/g, ''));
        const vCur = await val(SEM), vPrec = await val(SEM_AV);
        dit(vCur === String(i1 % 9) && vPrec === String(i1 % 8), `courbe de ${attendu[0].nom} : semaine en cours ${i1 % 9}, précédente ${i1 % 8} (à la main)`, vCur + ' / ' + vPrec);
        const qual = []; for (let i = 1; i <= 2000; i++) if (i % 5 !== 0 && i % 7 !== 0) qual.push(i);
        const medCur = (() => { const t = qual.map((i) => i % 9).concat([0]).sort((a, b) => a - b); const n = t.length; return n % 2 ? t[(n - 1) / 2] : (t[n / 2 - 1] + t[n / 2]) / 2; })();
        const lignesMed = await pg.$$eval('[data-gp-tableau] tbody tr', (l) => l.map((r) => r.lastElementChild.innerText.replace(/\s/g, '')));
        dit(lignesMed[lignesMed.length - 1] === String(medCur).replace('.', ','), `médiane du groupe, semaine en cours : ${medCur} (sur ${qual.length + 1} membres qui publient, à la main)`, lignesMed.slice(-2).join(' / '));
        await capture(pg, `apres-courbe-${tag}`, true);
        // Le mois → l'année : partiel « ≥ » pour les publications de janvier.
        await pg.click('[data-gp-periodes] [data-gp-seg="annee"]');
        await pg.waitForSelector('[data-gp-classement="lu"][data-gp-periode="annee"]', { timeout: 10000 });
        await pg.click('[data-gp-plus]').catch(() => {});
        const partiel = await pg.$$eval('[data-gp-ligne]', (l) => l.filter((x) => /Membre (\d+)/.test(x.innerText) && Number(/Membre (\d+)/.exec(x.innerText)[1]) % 11 === 0).map((x) => /≥|au moins/.test(x.querySelector('.gp-ligne-valeur').textContent)));
        dit(partiel.length > 0 && partiel.every(Boolean), 'année : une publication de janvier s’affiche « au moins », jamais comme complète', JSON.stringify(partiel.slice(0, 5)));
        // Bénéfice : couverture dite ; vitesse : croissante.
        await pg.click('[data-gp-periodes] [data-gp-seg="mois"]');
        await pg.click('[data-gp-metriques] [data-gp-seg="benefice"]');
        await pg.waitForSelector('[data-gp-classement="lu"][data-gp-metrique="benefice"]', { timeout: 8000 });
        const b1 = await attr(pg, '[data-gp-marche="1"]', 'data-gp-valeur');
        const meilleurB = (() => { let best = null; for (let i = 1; i <= 2000; i++) { if (i % 5 === 0 || i % 7 === 0 || i % 11 === 0) continue; const nC = i - (i % 3); const v = (nC * 4200 - nC * 2500) / 100; if (!best || v > best.v) best = { i, v }; } return best; })();
        dit(Number(b1) === meilleurB.v, `bénéfice : 1er = ${meilleurB.v} € (vendu − coût sur les ventes au coût connu, à la main)`, b1);
        dit(!!(await pg.$('[data-gp-couverture]')), 'bénéfice : la couverture « sur N ventes de M » est dite quand des coûts manquent');
        await pg.click('[data-gp-metriques] [data-gp-seg="vitesse"]');
        await pg.waitForSelector('[data-gp-classement="lu"][data-gp-metrique="vitesse"]', { timeout: 8000 });
        const vit = await pg.$$eval('[data-gp-ligne]', (l) => l.map((x) => Number(x.getAttribute('data-gp-valeur'))));
        dit(vit.length > 5 && vit.every((v, k) => k === 0 || v >= vit[k - 1]), 'vitesse : du plus rapide au plus lent');
        const vit1 = Number(await attr(pg, '[data-gp-marche="1"]', 'data-gp-valeur'));
        dit(vit1 === 3.1, 'vitesse : 1er = 3,1 j (le plus court délai médian parmi ≥ 3 ventes datées, à la main)', vit1);
        await capture(pg, `apres-classement-vitesse-${tag}`);

        // ── Analyses ──
        await pg.click('[data-gp-onglet="analyses"]');
        await pg.waitForSelector('[data-gp-analyses="lu"]', { timeout: 8000 });
        const nike = await pg.$('[data-gp-an-ligne="nike"]');
        dit(!!nike && await attr(pg, '[data-gp-an-ligne="nike"]', 'data-gp-an-prix') === '10000' && await attr(pg, '[data-gp-an-ligne="nike"]', 'data-gp-an-delai') === '60' && await attr(pg, '[data-gp-an-ligne="nike"]', 'data-gp-an-ventes') === '5',
          'Nike : 5 ventes, prix médian 100 € (80, 90, 100, 110, 120), délai médian 6 j (2 → 10 j) — à la main');
        dit(/100\s?€/.test(await pg.innerText('[data-gp-an-ligne="nike"]')) && /90\s?€\s?–\s?110\s?€/.test(await pg.innerText('[data-gp-an-ligne="nike"]')), 'l’intervalle (moitié des ventes) dit 90 € – 110 €', await pg.innerText('[data-gp-an-ligne="nike"]'));
        dit(!(await pg.$('[data-gp-an-ligne="asics"]')) && (await attr(pg, '[data-gp-an-couv]', 'data-gp-an-couv') || '').split('/')[3] === '2',
          'Asics (2 vendeurs) n’est PAS montrée : ses 2 ventes sont dites « masquées »', await attr(pg, '[data-gp-an-couv]', 'data-gp-an-couv'));
        const h3 = await pg.innerText('[data-gp-analyses]');
        dit(!/Membre \d|Discret \d|Bruno/.test(h3), 'les analyses ne nomment personne');
        await capture(pg, `apres-analyses-${tag}`);
        const pc = await cibles(pg, '[data-gp] button, [data-gp] select, [data-gp] input');
        dit(pc.length === 0, 'cibles ≥ 44 px (zone comprise)', JSON.stringify(pc.slice(0, 6)));
        dit(await deborde(pg) <= 0, 'aucun débordement horizontal', await deborde(pg));
        dit(erreurs.length === 0, 'aucune erreur de page', erreurs.join(' | '));
        await ctx.close();
      });
      void G;
    }

    // ── 3. LE MÊME GROUPE, vu par Bruno (simple membre) ──
    for (const [largeur, sombre] of [[390, true], [1512, false]]) {
      const tag = `${largeur}-${sombre ? 'sombre' : 'clair'}`;
      console.log(`\n── Le même groupe vu par un membre · ${tag}`);
      semer();
      await essaie('membre ' + tag, async () => {
        const { ctx, pg, erreurs } = await ouvrir(nav, { qui: Bu, largeur, sombre });
        dit(!(await pg.$('[data-gp-groupe-ouvrir]')) && !!(await pg.$('[data-gp-rejoint-ouvrir]')), 'un membre voit le groupe dans « rejoints », pas dans « que tu animes »');
        await pg.click('[data-gp-rejoint-ouvrir]');
        await pg.waitForSelector('[data-gp-classement="lu"]', { timeout: 10000 });
        dit(!(await pg.$('[data-gp-onglet="membres"]')), 'pas d’onglet « Membres » pour un membre');
        await pg.click('[data-gp-plus]').catch(() => {});
        await pg.click('[data-gp-plus]').catch(() => {});
        const noms = await pg.$$eval('[data-gp-ligne] b, [data-gp-marche] .gp-marche-nom', (l) => l.map((x) => x.textContent.split(' · ')[0].replace(/Toi$/, '').trim()));
        const bons = noms.every((n) => n === 'Bruno' || n === 'Toi' || (/^Membre (\d+)$/.test(n) && Number(/\d+/.exec(n)[0]) % 4 === 0));
        dit(noms.length > 3 && bons, 'il ne voit que ceux qui ont allumé « classement » (et lui-même)', noms.filter((n) => !(n === 'Toi' || /^Membre (\d+)$/.test(n) && Number(/\d+/.exec(n)[0]) % 4 === 0)).slice(0, 4).join(', '));
        const h = await html(pg);
        dit(!/Membre 1999\b/.test(h) && !h.includes(String(SECRET_VENTES)) && !FUITES.test(h), 'jamais un membre qui ne l’a pas allumé, ni un compte, ni un e-mail');
        await capture(pg, `apres-membre-classement-${tag}`);
        await pg.click('[data-gp-onglet="partage"]');
        await pg.waitForSelector('[data-gp-vitrine-classement]', { timeout: 5000 });
        dit(await attr(pg, '[data-gp-vitrine-classement]', 'data-gp-vitrine-classement') === 'oui' && !!(await pg.$('[data-gp-niveau="chiffres"]:checked')), 'son partage et sa vitrine sont dits, et modifiables');
        await capture(pg, `apres-membre-partage-${tag}`);
        dit(await deborde(pg) <= 0, 'aucun débordement horizontal', await deborde(pg));
        dit(erreurs.length === 0, 'aucune erreur de page', erreurs.join(' | '));
        await ctx.close();
      });
    }
  } finally {
    await nav.close(); srv.close();
  }
  console.log(`\n${ok} vert(s), ${ko} rouge(s).`);
  process.exit(ko ? 1 : 0);
})();

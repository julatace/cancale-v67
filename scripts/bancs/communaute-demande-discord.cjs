require(require('path').join(__dirname, '..', '_horloge-notif.cjs'));
require('./_porte-banc.cjs');
// ════════════════════════════════════════════════════════════════════════════
//  BANC « COMMUNAUTÉ : VEUX-TU M'AJOUTER SUR DISCORD ? » (18 déc., brouillon 066)
//  BANC_PORT=7993 CHROMIUM_PATH=/opt/pw-browsers/chromium node scripts/bancs/communaute-demande-discord.cjs
//  (CAPTURES=dossier ; BANC_THEME=390-sombre ; BANC_MUTATION=discord-avant-oui | sans-blocage |
//   repondre-par-autrui : le faux base réaffaiblit une règle ⇒ ROUGE)
//
//  Julien (18 déc.) : « les gens pouvaient se parler. Évite de faire ça. Mets
//  simplement des messages genre "veux-tu m'ajouter sur Discord ?". Et après la
//  personne dit oui ou non. » Le VRAI api/compte.js est exécuté ; le faux
//  PostgREST applique les règles de la 018 (carte) et du 066 (demandes).
//  Juge, à 390 px tactile SOMBRE (et 390 clair, 1512) :
//   · dans TOUTES les vues de Communauté : AUCUN champ de message (ni zone de
//     texte, ni « Écrire » / « Envoyer », ni conversation) ;
//   · AVANT le Oui : aucun pseudo Discord d'un autre n'est montré (carte, feuille
//     d'un endroit, « Près de toi », demandes reçues), ni compte, ni e-mail ;
//   · DEMANDE : « M'ajouter sur Discord ? » sur une personne ; la requête ne porte
//     que le pid public ; le bouton devient « Demandé » ;
//   · OUI : Bruno répond Oui ⇒ chacun voit le Discord de l'autre, « Ouvrir dans
//     Discord » vers SON profil (relié) ou « Copier et ouvrir Discord » ;
//   · NON : Carla répond Non ⇒ l'autre voit « Pas pour l'instant », aucun Discord ;
//   · BLOQUER : « ⋯ » ⇒ Bloquer ⇒ la personne disparaît de la carte, sa demande
//     aussi, et elle ne peut plus demander ; signaler sans texte libre ;
//   · sans le 066 : « bientôt », et toujours aucun champ de message.
const path = require('path'), http = require('http'), fs = require('fs');
const RACINE = path.join(__dirname, '..', '..');
let chromium;
try { ({ chromium } = require(path.join(RACINE, 'node_modules', 'playwright'))); } catch (_) { ({ chromium } = require('playwright')); }
const DIST = path.join(RACINE, 'dist');
const PORT = Number(process.env.BANC_PORT || 7993);
const CHROME = process.env.CHROMIUM_PATH || '/opt/pw-browsers/chromium';
const MUTATION = process.env.BANC_MUTATION || '';
const CAPTURES = process.env.CAPTURES || '';
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json' };
process.env.SUPABASE_SERVICE_KEY = 'eyJ.cle-de-service-du-banc';
process.env.DISCORD_CLIENT_SECRET = 'secret-discord-du-banc';

let ko = 0, ok = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '  ✅ ' : '  ❌ ') + m + (d !== undefined && !c ? ' — ' + String(d).slice(0, 240) : '')); };
const essaie = async (nom, f) => { try { await f(); } catch (e) { dit(false, nom, String(e && e.message || e).split('\n').slice(0, 3).join(' / ').slice(0, 400)); } };

// ── Les personnes (inventées) ────────────────────────────────────────────────
const A = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', Bu = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', Ca = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc';
const b64u = (o) => Buffer.from(JSON.stringify(o)).toString('base64').replace(/=+$/, '').replace(/\+/g, '-').replace(/\//g, '_');
const jwt = (id, email) => `${b64u({ alg: 'HS256', typ: 'JWT' })}.${b64u({ sub: id, email, role: 'authenticated', exp: Math.floor(Date.now() / 1000) + 3600 })}.c2ln`;
const USERS = { [A]: { id: A, email: 'alice.secret@exemple.test', login: 'alice_vinted_secret' }, [Bu]: { id: Bu, email: 'bruno.secret@exemple.test', login: 'bruno_vinted_secret' }, [Ca]: { id: Ca, email: 'carla.secret@exemple.test', login: 'carla_vinted_secret' } };
const JETONS = {}; for (const u of Object.values(USERS)) JETONS[jwt(u.id, u.email)] = u;
const jetonDe = (id) => Object.keys(JETONS).find((k) => JETONS[k].id === id);
const session = (id) => ({ access_token: jetonDe(id), refresh_token: 'r-' + id, expires_at: Date.now() + 3600e3, user: { id, email: USERS[id].email } });
const DID_A = '123456789012345678';
// Une petite image (PNG 8×8, inventée) pour la photo du groupe.
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAGAAAABgCAIAAABt+uBvAAACiElEQVR4nO3aV0oDURTG8XvFxdgbQRD00W6KLiAgYi/P7kPdhZiMKcZYUnQJ6hLcxvgwIIJmvkjuOTMZvh95EJLAuYc/YcbEDp1/Gups0Bo/6hlibdBaLigMCwJYEMCCABYEsCCABQEsCGBBAAsCWBDAggAWBLAggAUBLAhgQQALAlgQwIIAFgSwIIAFASwIYEEACwJiUdBD7qbTU4vFLc1JfouyoHquAF/zvbul4qbwOH+LpqD7bPG/bwm2uezlnA8TTrugWtbr5e3BZle8rJtpujBgra/26HE732pZT23mAWt8ncdd5tbJdgJ3mVudsZUKqmZKDrcTqGZKCSmoki47306gki73fUHldEVoO4FyutLHBZU2qqLbCZQ2qnJHiMWVdO/kTiFYkLdeExr6N2+9xoIAoYNIFVRYq0uMG6KwVmdBgMRZEvX/IImziFwHXa8+OR+0G9erT87PkqiCjEBEifoMMgIfQywIYEEACwJYEMCCABYEiNyL5R/n3E7ZpfzjHO/FwvBeDOibezFr/e3nWeezhtt+npU4SHIKEjqI4LcaO42UxMR/2mmkhE6RkILkTiH7vdhuc0Zo7p92mzNyRxD/ZnWvOS26nb3mtOj8Gt/N77emhLaz35qSHl7p1x0HrUnn2zloTSpMrvf7oMP2hMPtHLYndMbW+32QNf5Re9zJdo7a42oza9+LHb+MGWOuFt56ebvmzNFcB528jBpjLhfe//sW/WmjvJs/fR0J/riY/4CviWrOWFxJn70Od3oq8vES9f8gCbEoKM5YEMCCABYEsCCABQEsCGBBAAsCWBDAggAWBLAggAUBLAhgQQALAlgQwIIAFgSwIIAFASwIYEEACwK+ALTiKwLH0xBuAAAAAElFTkSuQmCC', 'base64');

// ── La base : les RÈGLES de la 025 et de la 046, en JS ───────────────────────
let B;
const reset = (o = {}) => { B = { g20: [], m20: [], d20: [], dd066: true, demandes: [], blocages: [], signalements: [], carte47: true, profils: {}, ccarte: [], msgs: 0, installe: true, coucou: true, groupes: [], membres: [], partages: {}, habillage: {}, coucous: [], sourdines: [], ouverts: {}, discordComptes: {}, n: 1, reponses: [], envois: [], lectures: [], inscrits: [], pm: {}, partage: {}, p068: true, argsPalmares: [], sonnes: [], ...o }; };
const uuid = () => `00000000-0000-4000-8000-${String(B.n++).padStart(12, '0')}`;
const ALPHA = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const codeNeuf = () => { let c = ''; for (let i = 0; i < 8; i++) c += ALPHA[(B.n * 7 + i * 13 + B.groupes.length * 3) % 32]; B.n++; return c; };
const niveau = (p) => (p === 'detail' ? 2 : p === 'chiffres' ? 1 : 0);
const gDe = (id) => B.groupes.find((g) => g.id === id);
const vue = (m) => ({ id: m.id, nom: m.nom, statut: m.statut, partage: m.partage, demande_le: m.demande_le, decide_le: m.decide_le, partage_le: m.partage_le, ...(m.statut === 'accepte' && niveau(m.partage) >= 1 ? { chiffres: null, chiffres_le: null } : {}) });
const H24 = 24 * 3600e3;
const role = (g, o) => { const x = gDe(g); if (!x || x.ferme) return null; if (x.cree_par === o) return 'createur'; return B.membres.some((m) => m.groupe === g && m.owner === o && m.statut === 'accepte') ? 'membre' : null; };
const ouvert = (mid) => B.ouverts[mid] === true;
const recent = (x, y) => B.coucous.some((c) => (MUTATION === 'paire-un-sens' ? (c.de === x && c.a === y) : ((c.de === x && c.a === y) || (c.de === y && c.a === x))) && Date.now() - c.t < H24);
const nomDans = (g, o) => { const x = gDe(g); if (x && x.cree_par === o) return x.createur; const m = B.membres.find((y) => y.groupe === g && y.owner === o); return m ? m.nom : ''; };
const muet = (qui, de) => B.sourdines.some((s) => s.owner === qui && s.muet === de && s.actif);
const bloque1 = (qui, b) => B.blocages.some((x) => x.qui === qui && x.bloque === b);
const P0 = (o) => (B.profils[o] || {}).pseudo;
function rpc(fn, a, uid, service) {
  if (fn === 'vrm_communaute_carte') {
    // Comme la PRODUCTION du 18 déc. (020) : le Discord de chacun est rendu à tous — la route doit le retirer.
    const pr = (o) => ({ ...B.profils[o], moi: o === uid, premier: false });
    const monPid = B.profils[uid] && B.profils[uid].pid;
    const gs = B.g20.filter((g) => B.m20.some((m) => m.groupe === g.id && m.pid === monPid)).map((g) => ({ id: g.id, nom: g.nom, code: g.code, createur: g.cree_par === monPid, membres: B.m20.filter((m) => m.groupe === g.id).map((m) => m.pid) }));
    return { acces: true, moi: B.profils[uid] ? { ...B.profils[uid] } : null, profils: Object.keys(B.profils).filter((o) => !bloque1(uid, o)).map(pr), groupes: gs };
  }
  // (18 déc., communauté-suite) Le classement (019) et le palmarès (068), comptés par la « base » : PM[owner] = { sold, purchased }
  // où chaque côté vaut { nb, lus, somme } ; la règle de la 068 (partage pour tout sauf « ventes », NULL sans prix lu).
  if (fn === 'vrm_communaute_classement') {
    const ins = Object.keys(B.profils).filter((o) => B.inscrits.includes(o));
    const lignes = ins.map((o) => ({ pid: B.profils[o].pid, pseudo: B.profils[o].pseudo, ville: B.profils[o].ville, pays: 'FR', ventes: (B.pm[o] && B.pm[o].sold.nb) || 0, moi: o === uid }))
      .sort((x, y) => y.ventes - x.ventes);
    lignes.forEach((l) => { l.rang = 1 + lignes.filter((x) => x.ventes > l.ventes).length; });
    const m = lignes.find((l) => l.moi);
    return { acces: true, periode: a.p_periode, debut: null, fin: null, n: lignes.length, inscrit: B.inscrits.includes(uid), visible: !!B.profils[uid], moi: m ? { rang: m.rang, ventes: m.ventes } : null, lignes };
  }
  if (fn === 'vrm_communaute_classement_inscrire') { if (a.p_oui) B.inscrits.push(uid); else B.inscrits = B.inscrits.filter((o) => o !== uid); return { ok: true, classement: !!a.p_oui }; }
  if (fn === 'vrm_communaute_groupe_creer') { const g = { id: uuid(), nom: a.p_nom, code: 'MNPQRS23', cree_par: B.profils[uid].pid }; B.g20.push(g); B.m20.push({ groupe: g.id, pid: g.cree_par }); return { ok: true, id: g.id, code: g.code, nom: g.nom }; }
  if (fn === 'vrm_communaute_palmares' || fn === 'vrm_communaute_partage' || fn === 'vrm_communaute_discord_a_sonner') {
    if (!B.p068) return undefined;
    if (fn === 'vrm_communaute_discord_a_sonner') { if (!service) return 'refus'; B.sonnes.push(a); const d = B.demandes.find((x) => x.id === a.p_demande && x.de === a.p_de && x.etat === 'attente'); return d ? { a: d.a } : null; }
    if (fn === 'vrm_communaute_partage') { if (a.p_oui && !B.inscrits.includes(uid)) return { ok: false, raison: 'classement-dabord' }; B.partage[uid] = !!a.p_oui; return { ok: true, partage: !!a.p_oui }; }
    B.argsPalmares.push(a);
    const cr = a.p_critere, montants = cr !== 'ventes', cote = /vente|vendu/.test(cr) ? 'sold' : 'purchased';
    const membres = Object.keys(B.profils).filter((o) => B.inscrits.includes(o));
    const retenus = membres.filter((o) => !montants || B.partage[o] || MUTATION === 'palmares-sans-partage');
    const lignes = retenus.map((o) => {
      const t = (B.pm[o] && B.pm[o][cote]) || { nb: 0, lus: 0, somme: 0 };
      const valeur = cr === 'ventes' || cr === 'achats' ? t.nb : /panier/.test(cr) ? (t.lus ? Math.round(t.somme / t.lus * 100) / 100 : null) : (t.nb === 0 ? 0 : t.lus === 0 ? null : t.somme);
      return { pid: B.profils[o].pid, pseudo: B.profils[o].pseudo, ville: B.profils[o].ville, pays: 'FR', valeur, nb: t.nb, manque: t.nb - t.lus, moi: o === uid };
    });
    lignes.forEach((l) => { l.rang = l.valeur === null ? null : 1 + lignes.filter((x) => x.valeur !== null && x.valeur > l.valeur).length; });
    lignes.sort((x, y) => (x.rang === null) - (y.rang === null) || (x.rang || 0) - (y.rang || 0));
    const m = lignes.find((l) => l.moi);
    return { acces: true, periode: a.p_periode, critere: cr, n: lignes.length, masques: montants ? membres.filter((o) => !B.partage[o]).length : 0, inscrit: B.inscrits.includes(uid),
      visible: !!B.profils[uid], partage: !!B.partage[uid], groupe: a.p_groupe || null, moi: m ? { rang: m.rang, valeur: m.valeur, nb: m.nb, manque: m.manque } : null, lignes };
  }
  // (18 déc.) Les groupes de la carte avec le 067 : un code dépose une DEMANDE, le créateur confirme.
  if (/^vrm_communaute_groupe_(rejoindre|attente|decider|retirer|mes_demandes)$/.test(fn)) {
    const monPid = B.profils[uid] && B.profils[uid].pid;
    const pseudoDe = (pid) => Object.values(B.profils).find((p) => p.pid === pid) || {};
    const createur = (gid) => { const g = B.g20.find((x) => x.id === gid); return g && g.cree_par === monPid; };
    if (fn === 'vrm_communaute_groupe_rejoindre') {
      const g = B.g20.find((x) => x.code === a.p_code); if (!g) return { ok: false, raison: 'code' };
      if (B.m20.some((m) => m.groupe === g.id && m.pid === monPid)) return { ok: true, id: g.id, nom: g.nom, statut: 'membre', deja: true };
      if (MUTATION === 'code-fait-entrer') { B.m20.push({ groupe: g.id, pid: monPid }); return { ok: true, id: g.id, nom: g.nom }; }
      if (!B.d20.some((d) => d.groupe === g.id && d.pid === monPid)) B.d20.push({ groupe: g.id, pid: monPid, etat: 'attente' });
      return { ok: true, id: g.id, nom: g.nom, statut: 'attente' };
    }
    if (fn === 'vrm_communaute_groupe_attente') return { acces: true, demandes: B.d20.filter((d) => d.etat === 'attente' && createur(d.groupe)).map((d) => ({ groupe: d.groupe, groupe_nom: B.g20.find((g) => g.id === d.groupe).nom, pid: d.pid, pseudo: pseudoDe(d.pid).pseudo, ville: pseudoDe(d.pid).ville, le: new Date().toISOString() })) };
    if (fn === 'vrm_communaute_groupe_mes_demandes') return B.d20.filter((d) => d.pid === monPid).map((d) => ({ groupe: d.groupe, nom: B.g20.find((g) => g.id === d.groupe).nom, etat: d.etat }));
    if (fn === 'vrm_communaute_groupe_decider') {
      if (!createur(a.p_groupe)) return { ok: false, raison: 'pas-createur' };
      const d = B.d20.find((x) => x.groupe === a.p_groupe && x.pid === a.p_pid && x.etat === 'attente'); if (!d) return { ok: false, raison: 'demande' };
      d.etat = a.p_oui ? 'accepte' : 'refuse'; if (a.p_oui) B.m20.push({ groupe: a.p_groupe, pid: a.p_pid }); return { ok: true, statut: d.etat };
    }
    if (fn === 'vrm_communaute_groupe_retirer') { if (!createur(a.p_groupe)) return { ok: false, raison: 'pas-createur' }; B.m20 = B.m20.filter((m) => !(m.groupe === a.p_groupe && m.pid === a.p_pid)); return { ok: true, retire: true }; }
  }
  if (/^vrm_communaute_(discord_(demander|repondre|demandes|ouverts|effacer)|bloquer_pid|signaler_pid)$/.test(fn)) {
    if (!B.dd066) return undefined;
    const ownerDe = (pid) => Object.keys(B.profils).find((o) => B.profils[o].pid === pid);
    const bl = (x, y) => MUTATION !== 'sans-blocage' && (bloque1(x, y) || bloque1(y, x));
    if (fn === 'vrm_communaute_discord_ouverts') { if (!service) return 'refus'; return B.demandes.filter((d) => (d.de === a.p_a || d.a === a.p_a) && d.etat === 'oui').map((d) => ({ id: d.id, de: d.de === a.p_a ? d.a : d.de })); }
    if (service) return 'refus';
    if (fn === 'vrm_communaute_discord_demander') {
      B.envois.push({ uid, a, dd: true });
      if (!B.profils[uid]) return { ok: false, raison: 'invisible' };
      const cible = ownerDe(a.p_pid); if (!cible) return { ok: false, raison: 'introuvable' };
      if (cible === uid) return { ok: false, raison: 'soi' };
      if (bl(uid, cible)) return { ok: false, raison: 'introuvable' };
      if (B.demandes.some((d) => d.de === uid && d.a === cible)) return { ok: false, raison: 'deja' };
      if (B.demandes.some((d) => d.de === cible && d.a === uid)) return { ok: false, raison: 'il-a-demande' };
      if (B.demandes.filter((d) => d.de === uid).length >= 10) return { ok: false, raison: 'plafond' };
      const d = { id: uuid(), de: uid, a: cible, etat: 'attente', t: Date.now() }; B.demandes.push(d); return { ok: true, id: d.id };
    }
    if (fn === 'vrm_communaute_discord_repondre') {
      const d = B.demandes.find((x) => x.id === a.p_id && (MUTATION === 'repondre-par-autrui' || x.a === uid) && x.etat === 'attente' && !bl(x.de, x.a));
      if (!d) return { ok: false, raison: 'demande' };
      d.etat = a.p_oui ? 'oui' : 'non'; d.r = Date.now(); return { ok: true, etat: d.etat };
    }
    if (fn === 'vrm_communaute_discord_demandes') {
      const P = (o) => B.profils[o] || {};
      const iso = (t) => new Date(t).toISOString();
      const autre = (d) => (d.de === uid ? d.a : d.de);
      return { acces: true, plafond: 10, envoyees24h: B.demandes.filter((d) => d.de === uid).length,
        recues: B.demandes.filter((d) => d.a === uid && d.etat === 'attente' && !bl(d.de, uid)).map((d) => ({ id: d.id, pid: P(d.de).pid, pseudo: P(d.de).pseudo, ville: P(d.de).ville, le: iso(d.t) })),
        envoyees: B.demandes.filter((d) => d.de === uid && d.etat !== 'oui' && !bl(d.a, uid)).map((d) => ({ id: d.id, pid: P(d.a).pid, pseudo: P(d.a).pseudo, etat: d.etat, le: iso(d.t) })),
        contacts: B.demandes.filter((d) => (d.de === uid || d.a === uid) && (MUTATION === 'discord-avant-oui' || d.etat === 'oui') && !bl(d.de, d.a)).map((d) => ({ id: d.id, pid: P(autre(d)).pid, pseudo: P(autre(d)).pseudo, ville: P(autre(d)).ville, discord: P(autre(d)).discord || null, le: iso(d.r || d.t) })),
        bloques: B.blocages.filter((b) => b.qui === uid).map((b) => ({ pid: P(b.bloque).pid, pseudo: P(b.bloque).pseudo })),
        deja: B.demandes.filter((d) => d.de === uid || d.a === uid).map((d) => P(autre(d)).pid) };
    }
    if (fn === 'vrm_communaute_bloquer_pid') {
      const c = ownerDe(a.p_pid); if (!c) return { ok: false, raison: 'introuvable' };
      B.blocages = B.blocages.filter((b) => !(b.qui === uid && b.bloque === c));
      if (a.p_oui !== false) B.blocages.push({ qui: uid, bloque: c });
      return { ok: true, bloque: a.p_oui !== false };
    }
    if (fn === 'vrm_communaute_signaler_pid') {
      if (!['insulte', 'spam', 'arnaque', 'autre'].includes(a.p_raison)) return { ok: false, raison: 'motif' };
      const c = ownerDe(a.p_pid); if (!c) return { ok: false, raison: 'introuvable' };
      B.signalements.push({ par: uid, contre: c, raison: a.p_raison }); return { ok: true, pseudo: P0(c) };
    }
    return undefined;
  }
  if (fn === 'vrm_communaute_conversations' || fn === 'vrm_communaute_fil') return [];
  if (fn === 'vrm_communaute_ecrire') { B.msgs++; return { ok: true, conv: uuid() }; }
  if (/^vrm_carte_coucou/.test(fn)) {
    if (!B.carte47) return undefined;
    const ownerDe = (pid) => Object.keys(B.profils).find((o) => B.profils[o].pid === pid);
    const recentC = (x, y) => recent(x, y) || B.ccarte.some((c) => (MUTATION === 'paire-un-sens' ? (c.de === x && c.a === y) : ((c.de === x && c.a === y) || (c.de === y && c.a === x))) && Date.now() - c.t < H24);
    if (fn === 'vrm_carte_coucou_a_sonner') { if (!service) return 'refus'; const c = B.ccarte.find((x) => x.id === a.p_coucou && x.de === a.p_de); return c ? { a: c.a, de_nom: B.profils[c.de].pseudo } : null; }
    if (fn === 'vrm_carte_coucou_auteurs') { if (!service) return 'refus'; return B.ccarte.filter((c) => c.a === a.p_a).map((c) => ({ id: c.id, de: c.de })); }
    if (service) return 'refus';
    if (fn === 'vrm_carte_coucou') {
      B.envois.push({ uid, a, carte: true });
      if (!B.profils[uid]) return { ok: false, raison: 'carte' };
      const cible = ownerDe(a.p_pid); if (!cible) return { ok: false, raison: 'cible' };
      if (cible === uid) return { ok: false, raison: 'soi' };
      if (MUTATION !== 'sans-sourdine' && muet(cible, uid)) return { ok: false, raison: 'indisponible' };
      if (recentC(uid, cible)) return { ok: false, raison: 'deja' };
      const c = { id: uuid(), de: uid, a: cible, t: Date.now() }; B.ccarte.push(c); return { ok: true, id: c.id };
    }
    if (fn === 'vrm_carte_coucou_lire') return { acces: true, envoyes24h: B.ccarte.filter((c) => c.de === uid && Date.now() - c.t < H24).length, plafond: 20,
      deja: Object.keys(B.profils).filter((o) => o !== uid && recentC(uid, o)).map((o) => B.profils[o].pid),
      recus: B.ccarte.filter((c) => c.a === uid && B.profils[c.de] && !muet(uid, c.de)).map((c) => ({ id: c.id, de_pid: B.profils[c.de].pid, de_nom: B.profils[c.de].pseudo, le: new Date(c.t).toISOString() })), sourdines: [] };
    if (fn === 'vrm_carte_coucou_sourdine') { const c = B.ccarte.find((x) => x.id === a.p_coucou && x.a === uid); if (!c) return { ok: false, raison: 'coucou' };
      let s = B.sourdines.find((x) => x.owner === uid && x.muet === c.de); if (!s) { s = { owner: uid, muet: c.de }; B.sourdines.push(s); } s.actif = a.p_oui === true; return { ok: true }; }
    return undefined;
  }
  const now = new Date().toISOString();
  if (/^vrm_(coucou_|accomp_habiller)/.test(fn)) {
    if (!B.coucou) return undefined;
    if (fn === 'vrm_coucou_a_sonner') { if (!service) return 'refus'; const c = B.coucous.find((x) => x.id === a.p_coucou && x.de === a.p_de); return c ? { a: c.a, de_nom: nomDans(c.groupe, c.de), groupe_nom: gDe(c.groupe).nom } : null; }
    if (fn === 'vrm_coucou_auteurs') { if (!service) return 'refus'; return B.coucous.filter((c) => c.a === a.p_a).map((c) => ({ id: c.id, de: c.de })); }
    if (service) return 'refus';
    if (fn === 'vrm_coucou_lire') {
      const mes = [...B.groupes.filter((g) => g.cree_par === uid && !g.ferme).map((g) => ({ g, r: 'createur' })),
        ...B.membres.filter((m) => m.owner === uid && m.statut === 'accepte' && !gDe(m.groupe).ferme).map((m) => ({ g: gDe(m.groupe), r: 'membre', adh: m.id }))];
      return { acces: true, envoyes24h: B.coucous.filter((c) => c.de === uid && Date.now() - c.t < H24).length, plafond: 20,
        groupes: mes.map(({ g, r, adh }) => ({ groupe: g.id, discord: (B.habillage[g.id] || {}).discord || null, photo: (B.habillage[g.id] || {}).photo || null, ouvert: r === 'membre' ? ouvert(adh) : null,
          cibles: r === 'createur' ? B.membres.filter((m) => m.groupe === g.id && m.statut === 'accepte').map((m) => ({ cible: m.id, role: 'membre', nom: m.nom, deja: recent(uid, m.owner) }))
            : [{ cible: null, role: 'createur', nom: g.createur, deja: recent(uid, g.cree_par) }, ...(ouvert(adh) ? B.membres.filter((m) => m.groupe === g.id && m.statut === 'accepte' && m.owner !== uid && ouvert(m.id)).map((m) => ({ cible: m.id, role: 'membre', nom: m.nom, deja: recent(uid, m.owner) })) : [])] })),
        recus: B.coucous.filter((c) => c.a === uid && role(c.groupe, uid) && !(MUTATION !== 'sourdine-visible' && muet(uid, c.de))).sort((x, y) => y.t - x.t).map((c) => ({ id: c.id, groupe: c.groupe, groupe_nom: gDe(c.groupe).nom, de_nom: nomDans(c.groupe, c.de), le: new Date(c.t).toISOString(), discord_groupe: (B.habillage[c.groupe] || {}).discord || null })),
        sourdines: B.sourdines.filter((s) => s.owner === uid && s.actif).map((s) => { const c = B.coucous.find((x) => x.de === s.muet && x.a === uid); return { coucou: c.id, nom: nomDans(c.groupe, c.de) }; }) };
    }
    if (fn === 'vrm_coucou_envoyer') {
      B.envois.push({ uid, a });
      const r = role(a.p_groupe, uid); if (!r && MUTATION !== 'hors-groupe') return { ok: false, raison: 'groupe' };
      let cible;
      if (a.p_membre == null) { if (r === 'createur') return { ok: false, raison: 'soi' }; cible = gDe(a.p_groupe).cree_par; }
      else {
        const m = B.membres.find((x) => x.id === a.p_membre && x.groupe === a.p_groupe && x.statut === 'accepte'); if (!m) return { ok: false, raison: 'cible' };
        if (m.owner === uid) return { ok: false, raison: 'soi' };
        if (r === 'membre') { const moiM = B.membres.find((x) => x.groupe === a.p_groupe && x.owner === uid); if (!(ouvert(moiM.id) && ouvert(m.id))) return { ok: false, raison: 'cible' }; }
        cible = m.owner;
      }
      if (MUTATION !== 'sans-sourdine' && muet(cible, uid)) return { ok: false, raison: 'indisponible' };
      if (recent(uid, cible)) return { ok: false, raison: 'deja' };
      if (B.coucous.filter((c) => c.de === uid && Date.now() - c.t < H24).length >= 20) return { ok: false, raison: 'plafond' };
      const c = { id: uuid(), de: uid, a: cible, groupe: a.p_groupe, t: Date.now() }; B.coucous.push(c);
      return { ok: true, id: c.id };
    }
    if (fn === 'vrm_coucou_sourdine') { const c = B.coucous.find((x) => x.id === a.p_coucou && x.a === uid); if (!c) return { ok: false, raison: 'coucou' };
      let s = B.sourdines.find((x) => x.owner === uid && x.muet === c.de); if (!s) { s = { owner: uid, muet: c.de }; B.sourdines.push(s); } s.actif = a.p_oui === true; return { ok: true, sourdine: s.actif }; }
    if (fn === 'vrm_coucou_ouvrir') { const m = B.membres.find((x) => x.id === a.p_adhesion && x.owner === uid); if (!m) return { ok: false, raison: 'adhesion' }; B.ouverts[m.id] = a.p_oui === true; return { ok: true, ouvert: a.p_oui === true }; }
    if (fn === 'vrm_accomp_habiller') { const g = gDe(a.p_groupe); if (!g || g.cree_par !== uid) return { ok: false, raison: 'pas-createur' }; B.habillage[g.id] = { discord: a.p_discord || null, photo: a.p_photo || null }; return { ok: true }; }
    return undefined;
  }
  if (!fn.startsWith('vrm_accomp_') || !B.installe || service) return undefined;
  if (fn === 'vrm_accomp_lire') return { acces: true,
    crees: B.groupes.filter((g) => g.cree_par === uid && !g.ferme).map((g) => ({ id: g.id, nom: g.nom, description: g.description, code: g.code, createur: g.createur, cree_le: g.cree_le, membres: B.membres.filter((m) => m.groupe === g.id && ['attente', 'accepte'].includes(m.statut)).map(vue) })),
    rejoints: B.membres.filter((m) => m.owner === uid && m.statut !== 'parti').map((m) => { const g = gDe(m.groupe); return { id: m.id, groupe: g.id, nom: g.nom, description: g.description, createur: g.createur, moi: m.nom, statut: m.statut, partage: m.partage, demande_le: m.demande_le, decide_le: m.decide_le, ferme: !!g.ferme, membres: B.membres.filter((x) => x.groupe === g.id && x.statut === 'accepte').length }; }),
    niveau: 0, publie: null };
  if (fn === 'vrm_accomp_creer') { const g = { id: uuid(), nom: a.p_nom, description: a.p_description, code: codeNeuf(), cree_par: uid, createur: a.p_createur, cree_le: now }; B.groupes.push(g); return { ok: true, id: g.id, code: g.code, nom: g.nom }; }
  if (fn === 'vrm_accomp_apercu') { const g = B.groupes.find((x) => x.code === a.p_code && !x.ferme); if (!g) return { ok: false, raison: 'code' }; const m = B.membres.find((x) => x.groupe === g.id && x.owner === uid); return { ok: true, nom: g.nom, description: g.description, createur: g.createur, membres: B.membres.filter((x) => x.groupe === g.id && x.statut === 'accepte').length, createur_moi: g.cree_par === uid, statut: m ? m.statut : null }; }
  if (fn === 'vrm_accomp_demander') { const g = B.groupes.find((x) => x.code === a.p_code && !x.ferme); if (!g) return { ok: false, raison: 'code' }; const m = { id: uuid(), groupe: g.id, owner: uid, nom: a.p_nom, statut: 'attente', partage: a.p_partage, demande_le: now }; B.membres.push(m); return { ok: true, id: m.id, nom: g.nom, statut: 'attente' }; }
  if (fn === 'vrm_accomp_decider') { const m = B.membres.find((x) => x.id === a.p_membre); if (!m || gDe(m.groupe).cree_par !== uid) return { ok: false, raison: 'pas-createur' }; m.statut = a.p_oui === true ? 'accepte' : 'refuse'; m.decide_le = now; return { ok: true, statut: m.statut }; }
  if (fn === 'vrm_accomp_ce_que_voit') { const m = B.membres.find((x) => x.id === a.p_adhesion && x.owner === uid); return m ? { acces: true, vue: vue(m) } : { acces: true, erreur: 'adhesion' }; }
  if (fn === 'vrm_accomp_partage') { const m = B.membres.find((x) => x.id === a.p_adhesion && x.owner === uid); if (!m) return { ok: false, raison: 'adhesion' }; m.partage = a.p_partage; return { ok: true, partage: m.partage, niveau: niveau(m.partage) }; }
  return { ok: true };
}

function fauxSupabase(urlBrut, methode, entetes, corps) {
  const u = decodeURIComponent(String(urlBrut));
  const h = {}; for (const [k, v] of Object.entries(entetes || {})) h[k.toLowerCase()] = v;
  const tok = String(h.authorization || '').replace(/^Bearer\s+/i, '');
  const service = tok === process.env.SUPABASE_SERVICE_KEY;
  const qui = JETONS[tok]; const uid = qui ? qui.id : null;
  const json = (b, status = 200, hh = {}) => ({ status, body: b === undefined ? '' : JSON.stringify(b), headers: { 'content-type': 'application/json', ...hh } });
  const [chemin] = u.split('?');
  if (/\/auth\/v1\/admin\//.test(chemin)) return json({ id: 'x', user_metadata: {} });
  if (/\/auth\/v1\/user/.test(chemin)) return qui ? json({ id: qui.id, email: qui.email, email_confirmed_at: '2026-10-01T00:00:00Z', identities: [] }) : json({ msg: 'invalid' }, 401);
  if (/\/auth\/v1\//.test(chemin)) return json(qui ? { access_token: tok, refresh_token: 'r', expires_in: 3600, user: { id: qui.id, email: qui.email } } : {});
  const rest = /\/rest\/v1\/(.+)$/.exec(chemin);
  if (!rest) return json({}, 404);
  const cible = rest[1];
  if (cible.startsWith('rpc/')) {
    const fn = cible.slice(4);
    if (fn === 'vrm_acces' || fn === 'vrm_acces_pour') return json(fn === 'vrm_acces' ? { obligatoire: false, proprietaire: false, acces: true } : true);
    if (!uid && !service) return json({ message: 'permission denied' }, 401);
    const r = rpc(fn, (corps && corps.json) || {}, uid, service);
    if (r === undefined) return json({ code: 'PGRST202', message: `Could not find the function public.${fn}` }, 404);
    if (r === 'refus') return json({ message: 'permission denied' }, 403);
    return json(r);
  }
  if (service) B.lectures.push(u);
  if (service && cible.startsWith('app_data') && /id=eq\.vrm_discord/.test(u)) {
    const m = /owner=in\.\(([^)]*)\)/.exec(u); const ow = m ? m[1].split(',') : [];
    return json(ow.filter((o) => B.discordComptes[o]).map((o) => ({ owner: o, ...B.discordComptes[o] })));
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
  if (/api\.stripe\.com|discord|push|fcm|mozilla/.test(s)) return new Response('{}', { status: 404 });
  return fetchReel(url, opts);
};

const srv = http.createServer((q, r) => {
  let f = q.url.split('?')[0]; if (f === '/' || !path.extname(f)) f = '/index.html';
  const p = path.join(DIST, f);
  if (!fs.existsSync(p)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream' }); r.end(fs.readFileSync(p));
});

let compte = null;
async function ouvrir(nav, { qui, largeur = 1512, sombre = false, chemin = '/?tab=communaute', partage = false }) {
  const mobile = largeur < 600;
  const ctx = await nav.newContext({ viewport: { width: largeur, height: mobile ? 844 : 950 }, isMobile: mobile, hasTouch: mobile, serviceWorkers: 'block' });
  await ctx.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: `http://localhost:${PORT}` }).catch(() => {});
  const pg = await ctx.newPage();
  const erreurs = []; pg.on('pageerror', (e) => erreurs.push(e.message));
  pg.on('dialog', (d) => d.accept());
  await pg.addInitScript(({ s, sombre, partage }) => {
    try { localStorage.setItem('vinted_dark', sombre ? 'true' : 'false'); localStorage.setItem('vrm_bascule_mineral_v1', '1'); localStorage.setItem('vrm_session', JSON.stringify(s)); } catch (_) {}
    // Un vendeur déjà installé : ni Bienvenue, ni parcours, ni « Tu vends quoi ? » par-dessus l'écran.
    try { const at = '2026-11-01T10:00:00.000Z';
      localStorage.setItem('vrm_bienvenue_vue', JSON.stringify({ at: 'banc' })); localStorage.setItem('vrm_visite_vue', JSON.stringify({ at: 'banc' }));
      localStorage.setItem('vrm_configuration', JSON.stringify({ etat: 'fait', at, statut: null, version: 1 }));
      localStorage.setItem('vrm_parcours_nouveau', JSON.stringify({ etape: 'fin', fini: true, at }));
      localStorage.setItem('vrm_je_vends', JSON.stringify({ choix: 'sneakers', at, vu: at }));
      localStorage.setItem('vrm_mfa_plus_tard_' + s.user.id, String(Date.now())); } catch (_) {}
    // La feuille de partage d'iOS : un faux qui note ce qu'on lui donne (le banc ne quitte pas la page).
    if (partage) { window.__partages = []; navigator.share = (d) => { window.__partages.push(d); return Promise.resolve(); }; }
    else { try { delete Navigator.prototype.share; } catch (_) {} try { Object.defineProperty(navigator, 'share', { value: undefined, configurable: true }); } catch (_) {} }
  }, { s: session(qui), sombre, partage });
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
      if (mode === 'communaute') B.reponses.push({ qui, action: corps && corps.action, corps, body });
      return r.fulfill({ status: res.code, contentType: 'application/json', body });
    }
    return r.fulfill({ status: 200, contentType: 'application/json', body: '{"ok":true}' });
  });
  await pg.goto(`http://localhost:${PORT}${chemin}`, { waitUntil: 'domcontentloaded' });
  await pg.waitForFunction(() => { const e = document.querySelector('[data-communaute-etat]'); return e && e.getAttribute('data-communaute-etat') !== 'charge'; }, null, { timeout: 25000 }).catch(() => {});
  await pg.waitForTimeout(400);
  if (process.env.BANC_DEBUG) { await pg.screenshot({ path: process.env.BANC_DEBUG }); console.log('DEBUG', erreurs.join(' | ').slice(0, 300)); }
  return { ctx, pg, erreurs };
}
const aller = async (pg) => {
  if (!(await pg.$('[data-cm-vue-active="groupes"]'))) await pg.click('[data-cm-vue="groupes"]');
  await pg.waitForSelector('[data-cm-accomp]:not([data-cm-accomp="charge"])', { timeout: 10000 });
  await pg.waitForFunction(() => { const e = document.querySelector('[data-cm-coucou-etat]'); return !e || e.getAttribute('data-cm-coucou-etat') !== 'charge'; }, null, { timeout: 8000 }).catch(() => {});
  await pg.waitForTimeout(250);
};
const recharger = async (pg) => { await pg.goto(`http://localhost:${PORT}/?tab=communaute`, { waitUntil: 'domcontentloaded' }); await pg.waitForFunction(() => { const e = document.querySelector('[data-communaute-etat]'); return e && e.getAttribute('data-communaute-etat') !== 'charge'; }, null, { timeout: 25000 }).catch(() => {}); await aller(pg); };
const attr = (pg, sel, a) => pg.evaluate(([s, x]) => { const e = document.querySelector(s); return e ? e.getAttribute(x) : null; }, [sel, a]);
const texte = (pg) => pg.evaluate(() => document.body.innerText);
const capture = async (pg, nom) => { if (CAPTURES) { fs.mkdirSync(CAPTURES, { recursive: true }); await pg.waitForTimeout(350); await pg.screenshot({ path: path.join(CAPTURES, nom + '.png'), fullPage: false }); } };
const cibles = (pg) => pg.$$eval('[data-cm-vue-active="groupes"] button, [data-cm-vue-active="groupes"] a, .vrm-gc-feuille button, .vrm-gc-feuille a, .vrm-cm-partage-option', (e) => e.filter((b) => b.offsetParent && !b.closest('.vrm-cm-onglets, .vrm-cm-tableau')).map((b) => { const r = b.getBoundingClientRect(); return { t: (b.textContent || b.getAttribute('aria-label') || '').trim().slice(0, 24), h: Math.round(r.height), w: Math.round(r.width) }; }).filter((x) => x.h < 44 || x.w < 44));
const deborde = (pg) => pg.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
const pleins = (pg, portee) => pg.$$eval(portee + ' .vrm-cm-primaire', (e) => e.filter((b) => b.offsetParent).length);
const air = (pg) => pg.evaluate(() => {
  const cartes = [...document.querySelectorAll('.vrm-gc-groupe')].filter((e) => e.offsetParent).map((e) => { const s = getComputedStyle(e); return Math.min(parseFloat(s.paddingLeft), parseFloat(s.paddingTop), parseFloat(s.paddingRight)); });
  const rangees = [...document.querySelectorAll('.vrm-gc-liste > li')].filter((e) => e.offsetParent).map((e) => Math.round(e.getBoundingClientRect().height));
  return { carte: cartes.length ? Math.min(...cartes) : null, rangee: rangees.length ? Math.min(...rangees) : null };
});
const secretsDans = (s, autre) => [autre, USERS[autre].email, USERS[autre].login].filter((x) => s.includes(x));


// Les champs de FORMULAIRE permis (jamais un message) : tout autre champ visible est un rouge.
const PERMIS = ['data-cm-pseudo', 'data-cm-ville', 'data-cm-discord-champ', 'data-cm-discord-saisie', 'data-cm-accomp-nom', 'data-cm-accomp-description', 'data-cm-accomp-createur',
  'data-cm-accomp-code-tape', 'data-cm-accomp-moi', 'data-cm-accomp-discord-champ', 'data-cm-accomp-photo', 'data-cm-accomp-niveau', 'data-cm-coucou-ouvrir'];
const champsMessage = (pg) => pg.evaluate((permis) => {
  const zone = [...document.querySelectorAll('.vrm-communaute')];
  const champs = zone.flatMap((z) => [...z.querySelectorAll('textarea, input, [contenteditable=""], [contenteditable="true"]')]).filter((e) => e.offsetParent || e.type === 'file');
  const mauvais = champs.filter((e) => e.tagName === 'TEXTAREA' && !e.hasAttribute('data-cm-accomp-description') || e.isContentEditable || !permis.some((a) => e.hasAttribute(a)));
  const boutons = zone.flatMap((z) => [...z.querySelectorAll('button, a')]).filter((b) => b.offsetParent && /^(Écrire|Envoyer|Répondre)\b/.test((b.textContent || '').trim()));
  const fils = zone.flatMap((z) => [...z.querySelectorAll('[data-cm-conv], [data-cm-nonlus], [data-cm-fil], [data-cm-texte], [data-cm-ecrire], [data-cm-premier-message]')]);
  return [...mauvais.map((e) => e.outerHTML.slice(0, 90)), ...boutons.map((b) => 'bouton ' + b.textContent.trim()), ...fils.map((e) => e.outerHTML.slice(0, 90))];
}, PERMIS);
const toutesLesVues = async (pg, etq) => {
  const trouves = [];
  for (const vue of ['carte', 'classement', 'groupes']) {
    if (await pg.$(`[data-cm-vue="${vue}"]`)) { await pg.click(`[data-cm-vue="${vue}"]`); await pg.waitForTimeout(700); }
    trouves.push(...(await champsMessage(pg)).map((x) => vue + ' : ' + x));
  }
  await pg.click('[data-cm-vue="carte"]'); await pg.waitForTimeout(600);
  return trouves;
};
const ouvrirPersonnes = async (pg) => {
  await pg.waitForTimeout(800);
  if (await pg.$('[data-cm-pin]')) await pg.click('[data-cm-pin]', { force: true });
  else if (await pg.$('[data-cm-liste-secours] button')) await pg.click('[data-cm-liste-secours] button');
  await pg.waitForSelector('[data-cm-personnes]', { timeout: 8000 });
};

(async () => {
  try { compte = (await import('file://' + path.join(RACINE, 'api', 'compte.js'))).default; }
  catch (e) { console.log('❌ api/compte.js ne se charge pas : ' + e.message); process.exit(1); }
  const AV = await import('file://' + path.join(RACINE, 'api', '_lib', 'avatar-discord.js')).catch(() => ({}));
  await new Promise((res, rej) => { srv.once('error', rej); srv.listen(PORT, res); }).catch((e) => { console.log('❌ le port ' + PORT + ' est pris (' + e.code + ')'); process.exit(1); });
  const nav = await chromium.launch({ executablePath: CHROME, args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
  if (MUTATION) console.log(`(mutation « ${MUTATION} »)`);
  const surCarte = () => {
    B.profils[A] = { pid: '11111111-aaaa-4aaa-8aaa-111111111111', pseudo: 'alice_carte', ville: 'Cancale', pays: 'FR', lat: 48.7, lon: -1.85, depuis: '2026-11-01T00:00:00Z', discord: null };
    B.profils[Bu] = { pid: '22222222-bbbb-4bbb-8bbb-222222222222', pseudo: 'bruno_carte', ville: 'Cancale', pays: 'FR', lat: 48.7, lon: -1.85, depuis: '2026-11-02T00:00:00Z', discord: null };
  };
  // Carla : une troisième personne de Cancale (pour le Non et le blocage).
  const avecCarla = () => { B.profils[Ca] = { pid: '33333333-cccc-4ccc-8ccc-333333333333', pseudo: 'carla_carte', ville: 'Cancale', pays: 'FR', lat: 48.7, lon: -1.85, depuis: '2026-11-03T00:00:00Z', discord: 'carla.discord' }; };
  const DISCORDS = ['alice.discord', 'bruno.discord', 'carla.discord'];
  const discordsVus = async (pg) => { const t = await texte(pg); const h = await pg.content(); return DISCORDS.filter((d) => t.includes(d) || h.includes(d)); };
  const attendreDd = (pg) => pg.waitForFunction(() => { const e = document.querySelector('[data-dd-carte]'); return !!e; }, null, { timeout: 10000 }).catch(() => {});
  const ddReponses = (action) => B.reponses.filter((r) => r.action === action);
  try {
    for (const [largeur, sombre, nomTheme] of [[390, true, '390-sombre'], [390, false, '390-clair'], [1512, false, '1512-clair']].filter((x) => !process.env.BANC_THEME || x[2] === process.env.BANC_THEME)) {
      console.log(`\n── ${nomTheme} · Alice demande à Bruno ; Bruno dit Oui`);
      reset(); surCarte(); avecCarla();
      B.profils[A].discord = 'alice.discord'; B.profils[Bu].discord = 'bruno.discord';
      await essaie(`demande ${nomTheme}`, async () => {
        const { ctx, pg, erreurs } = await ouvrir(nav, { qui: A, largeur, sombre });
        await attendreDd(pg);
        const trouves = await toutesLesVues(pg, nomTheme);
        dit(trouves.length === 0, 'Carte, Classement, Groupes : AUCUN champ de message, aucun « Écrire », aucune conversation', trouves.slice(0, 4).join(' | '));
        const avant = (await discordsVus(pg)).filter((d) => d !== 'alice.discord');
        dit(avant.length === 0, 'AVANT tout Oui : aucun Discord d’un autre n’est montré', avant.join(', '));
        await ouvrirPersonnes(pg);
        const f = await champsMessage(pg);
        dit(f.length === 0 && await attr(pg, `[data-cm-personnes] [data-dd-bouton="${B.profils[Bu].pid}"]`, 'data-etat') === 'pret', 'la feuille d’un endroit : « M’ajouter sur Discord ? », aucun champ de message', f.join(' | '));
        dit((await discordsVus(pg)).filter((d) => d !== 'alice.discord').length === 0, 'la feuille d’un endroit : aucun Discord d’un autre');
        await capture(pg, '1-demande-personnes-' + nomTheme);
        await pg.click(`[data-cm-personnes] [data-dd-bouton="${B.profils[Bu].pid}"]`);
        await pg.waitForFunction((pid) => { const e = document.querySelector(`[data-dd-bouton="${pid}"]`); return e && e.getAttribute('data-etat') === 'demande'; }, B.profils[Bu].pid, { timeout: 8000 }).catch(() => {});
        const req = ddReponses('dd-demander');
        dit(B.demandes.length === 1 && req.length === 1 && Object.keys(req[0].corps).sort().join() === 'action,pid', 'la demande part : la requête ne porte que le pid public', req[0] && JSON.stringify(req[0].corps));
        dit(await attr(pg, `[data-dd-bouton="${B.profils[Bu].pid}"]`, 'data-etat') === 'demande', 'le bouton devient « Demandé »', await attr(pg, `[data-dd-bouton="${B.profils[Bu].pid}"]`, 'data-etat'));
        dit(B.msgs === 0 && !B.reponses.some((r) => ['ecrire', 'fil'].includes(r.action)), 'aucun message écrit, aucune conversation lue');
        // (18 déc., 068) UNE notification chez celui qui reçoit : la route demande qui sonner à la CLÉ DE SERVICE, avec l'identité vérifiée.
        const so = B.sonnes[0] || {};
        dit(B.sonnes.length === 1 && so.p_de === A && B.demandes.some((d) => d.id === so.p_demande && d.a === Bu), 'la demande sonne chez Bruno (une fois, identité vérifiée de celle qui demande)', JSON.stringify(B.sonnes));
        dit('sonne' in JSON.parse(req[0].body), 'la route dit si la notification est partie (« sonne »)', req[0].body);
        await capture(pg, '2-demandee-' + nomTheme);
        dit(erreurs.length === 0, 'aucune erreur de page', erreurs.join(' | '));
        await ctx.close();
      });
      await essaie(`oui ${nomTheme}`, async () => {
        const { ctx, pg, erreurs } = await ouvrir(nav, { qui: Bu, largeur, sombre });
        await pg.waitForSelector('[data-dd-recue]', { timeout: 10000 });
        const t = await texte(pg);
        dit(/alice_carte : veux-tu m’ajouter sur Discord \?/.test(t), 'Bruno lit « alice_carte : veux-tu m’ajouter sur Discord ? »');
        dit((await discordsVus(pg)).filter((d) => d !== 'bruno.discord').length === 0 && secretsDans(await pg.content(), A).length === 0, 'AVANT son Oui : ni le Discord d’Alice, ni son compte, ni son e-mail');
        await capture(pg, '3-recue-' + nomTheme);
        if (AV.signerIdDiscord) B.discordComptes[A] = { discord: 'alice.discord', did: DID_A, signatureId: AV.signerIdDiscord(A, 'alice.discord', DID_A), avatar: null, pid: '', signatureAvatar: null };
        await pg.click('[data-dd-oui]');
        await pg.waitForSelector('[data-dd-contact]', { timeout: 8000 });
        dit(B.demandes[0].etat === 'oui', 'Oui est rangé');
        dit(await attr(pg, '[data-dd-discord]', 'data-dd-discord') === 'alice.discord', 'APRÈS le Oui : Bruno voit le Discord d’Alice', await attr(pg, '[data-dd-discord]', 'data-dd-discord'));
        const href = await attr(pg, '[data-dd-ouvrir="profil"]', 'href');
        dit(href === `https://discord.com/users/${DID_A}`, '« Ouvrir dans Discord » vers SON profil (relié, signé)', href);
        await capture(pg, '4-oui-' + nomTheme);
        dit(erreurs.length === 0, 'aucune erreur de page', erreurs.join(' | '));
        await ctx.close();
      });
      await essaie(`alice voit ${nomTheme}`, async () => {
        const { ctx, pg } = await ouvrir(nav, { qui: A, largeur, sombre });
        await pg.waitForSelector('[data-dd-contact]', { timeout: 10000 });
        dit(await attr(pg, '[data-dd-discord]', 'data-dd-discord') === 'bruno.discord' && await attr(pg, '[data-dd-contact]', 'data-ouvrir') === 'pseudo', 'Alice voit le Discord de Bruno (pas relié : « Copier et ouvrir Discord »)');
        await ctx.close();
      });

      console.log(`\n── ${nomTheme} · Carla demande à Alice ; Alice dit Non, puis bloque`);
      await essaie(`non ${nomTheme}`, async () => {
        B.demandes.push({ id: uuid(), de: Ca, a: A, etat: 'attente', t: Date.now() });
        const { ctx, pg, erreurs } = await ouvrir(nav, { qui: A, largeur, sombre });
        await pg.waitForSelector('[data-dd-recue]', { timeout: 10000 });
        dit(!(await discordsVus(pg)).includes('carla.discord'), 'la demande de Carla : son Discord n’est pas montré');
        await pg.click('[data-dd-non]');
        await pg.waitForFunction(() => !document.querySelector('[data-dd-recue]'), null, { timeout: 8000 }).catch(() => {});
        dit(B.demandes[1].etat === 'non' && !(await pg.$('[data-dd-recue]')), 'Non : rangé, la demande disparaît');
        dit(!(await discordsVus(pg)).includes('carla.discord'), 'Non : rien de Carla n’apparaît');
        await capture(pg, '5-non-' + nomTheme);
        dit(erreurs.length === 0, 'aucune erreur de page', erreurs.join(' | '));
        await ctx.close();
      });
      await essaie(`carla voit non ${nomTheme}`, async () => {
        const { ctx, pg } = await ouvrir(nav, { qui: Ca, largeur, sombre });
        await attendreDd(pg);
        await ouvrirPersonnes(pg);
        await pg.waitForFunction((pid) => { const e = document.querySelector(`[data-dd-bouton="${pid}"]`); return e && e.getAttribute('data-etat') !== 'charge'; }, B.profils[A].pid, { timeout: 8000 }).catch(() => {});
        dit(await attr(pg, `[data-cm-personnes] [data-dd-bouton="${B.profils[A].pid}"]`, 'data-etat') === 'non' && /Pas pour l’instant/.test(await texte(pg)), 'Carla voit « Pas pour l’instant », rien d’autre');
        dit(!(await discordsVus(pg)).includes('alice.discord'), 'Carla ne voit pas le Discord d’Alice');
        await capture(pg, '6-pas-pour-linstant-' + nomTheme);
        await ctx.close();
      });
      await essaie(`bloquer ${nomTheme}`, async () => {
        B.demandes = B.demandes.filter((d) => d.de !== Ca);   // une nouvelle demande de Carla, à bloquer
        B.demandes.push({ id: uuid(), de: Ca, a: A, etat: 'attente', t: Date.now() });
        const { ctx, pg, erreurs } = await ouvrir(nav, { qui: A, largeur, sombre });
        await pg.waitForSelector('[data-dd-recue]', { timeout: 10000 });
        await pg.click(`[data-dd-recue] [data-dd-plus="${B.profils[Ca].pid}"]`);
        await pg.waitForSelector('[data-dd-feuille]', { timeout: 5000 });
        await capture(pg, '7-bloquer-feuille-' + nomTheme);
        await pg.click('[data-dd-signaler]'); await pg.waitForSelector('[data-dd-motif="insulte"]', { timeout: 4000 });
        const champs = await pg.$$eval('[data-dd-feuille] textarea, [data-dd-feuille] input', (e) => e.length);
        dit(champs === 0, 'signaler : une raison de la liste, aucun texte libre');
        await pg.click('[data-dd-motif="insulte"]');
        await pg.waitForFunction(() => !document.querySelector('[data-dd-feuille]'), null, { timeout: 5000 }).catch(() => {});
        dit(B.signalements.length === 1 && B.signalements[0].raison === 'insulte', 'le signalement est rangé (raison « insulte »)');
        await pg.click(`[data-dd-recue] [data-dd-plus="${B.profils[Ca].pid}"]`);
        await pg.waitForSelector('[data-dd-bloquer]', { timeout: 5000 });
        await pg.click('[data-dd-bloquer]');
        await pg.waitForFunction(() => !document.querySelector('[data-dd-recue]'), null, { timeout: 8000 }).catch(() => {});
        dit(B.blocages.some((b) => b.qui === A && b.bloque === Ca) && !(await pg.$('[data-dd-recue]')), 'bloquer : sa demande disparaît');
        await pg.waitForTimeout(600);
        dit(!(await pg.evaluate(() => document.body.innerText)).includes('carla_carte') || !!(await pg.$('[data-dd-voir-bloques]')), 'Carla n’est plus sur la carte d’Alice (seulement dans « bloquées »)');
        await capture(pg, '8-bloquee-' + nomTheme);
        const x = await pg.evaluate(async ([pid, jeton]) => { const r = await fetch('/api/compte?mode=communaute', { method: 'POST', headers: { 'content-type': 'application/json', authorization: 'Bearer ' + jeton }, body: JSON.stringify({ action: 'dd-demander', pid }) }); return [r.status, (await r.json()).erreur]; }, [B.profils[A].pid, jetonDe(Ca)]);
        dit(x[0] === 404 && x[1] === 'introuvable', 'Carla bloquée ne peut plus demander (même refus que « introuvable »)', JSON.stringify(x));
        const y = await pg.evaluate(async (jeton) => { const r = await fetch('/api/compte?mode=communaute', { method: 'POST', headers: { 'content-type': 'application/json', authorization: 'Bearer ' + jeton }, body: JSON.stringify({ action: 'ecrire', pid: '22222222-bbbb-4bbb-8bbb-222222222222', texte: 'Salut' }) }); return r.status; }, jetonDe(A));
        dit(y === 410 && B.msgs === 0, 'écrire un message par la route : retiré (410), rien n’est écrit', y);
        // Une demande NEUVE, en attente, de Bruno à Carla : Alice (pas la destinataire) tente d'y répondre Oui.
        const autrui = { id: uuid(), de: Bu, a: Ca, etat: 'attente', t: Date.now() }; B.demandes.push(autrui);
        const z = await pg.evaluate(async ([id, jeton]) => { const r = await fetch('/api/compte?mode=communaute', { method: 'POST', headers: { 'content-type': 'application/json', authorization: 'Bearer ' + jeton }, body: JSON.stringify({ action: 'dd-repondre', id, oui: true }) }); return r.status; }, [autrui.id, jetonDe(A)]);
        dit(z === 404 && autrui.etat === 'attente', 'Alice ne répond pas à une demande adressée à Carla (elle reste en attente)', z + ' ' + autrui.etat);
        dit(erreurs.length === 0, 'aucune erreur de page', erreurs.join(' | '));
        await ctx.close();
      });
    }

    console.log('\n── 390 px sombre · groupe de la carte : un code ne fait plus entrer, la créatrice confirme');
    reset(); surCarte();
    B.g20.push({ id: '55555555-eeee-4eee-8eee-555555555555', nom: 'Cancale vend', code: 'ABCDEFGH', cree_par: B.profils[A].pid });
    B.m20.push({ groupe: '55555555-eeee-4eee-8eee-555555555555', pid: B.profils[A].pid });
    await essaie('groupe confirme', async () => {
      const { ctx, pg, erreurs } = await ouvrir(nav, { qui: Bu, largeur: 390, sombre: true });
      // (20 déc.) Entrer et créer vivent dans l'onglet Groupes seul (plus sur la carte).
      await pg.waitForSelector('[data-cm-vue="groupes"]', { timeout: 10000 });
      await pg.click('[data-cm-vue="groupes"]');
      await pg.waitForSelector('[data-cm-groupe-entrer]', { timeout: 10000 });
      await pg.click('[data-cm-groupe-entrer]');
      await pg.fill('[data-cm-groupe-champ]', 'ABCD-EFGH');
      await pg.click('[data-cm-groupe-valider]');
      await pg.waitForSelector('[data-gc-mes-demandes]', { timeout: 8000 }).catch(() => {});
      dit(!B.m20.some((m) => m.pid === B.profils[Bu].pid) && B.d20.length === 1, 'Bruno tape le code : il N’ENTRE PAS, sa demande attend', JSON.stringify(B.m20));
      dit(!!(await pg.$('[data-gc-mes-demandes]')), 'Bruno voit « En attente d’accord : Cancale vend »');
      await capture(pg, 'g1-demande-groupe-390-sombre');
      dit(erreurs.length === 0, 'aucune erreur de page', erreurs.join(' | '));
      await ctx.close();
    });
    await essaie('groupe accepte', async () => {
      const { ctx, pg, erreurs } = await ouvrir(nav, { qui: A, largeur: 390, sombre: true });
      // (20 déc.) La carte dit la demande dans son lien « Gérer mes groupes › » ; on la tranche dans l'onglet Groupes.
      await pg.waitForSelector('[data-cm-groupes-a-confirmer="1"]', { timeout: 10000 }).catch(() => {});
      dit(!!(await pg.$('[data-cm-groupes-a-confirmer="1"]')), 'la carte compte la demande à confirmer dans « Gérer mes groupes › »');
      await pg.click('[data-cm-groupes-gerer]');
      await pg.waitForSelector('[data-gc-demande]', { timeout: 10000 });
      dit(/bruno_carte veut entrer dans « Cancale vend »/.test(await texte(pg)), 'Alice (créatrice) : « bruno_carte veut entrer dans « Cancale vend » »');
      await capture(pg, 'g2-a-confirmer-390-sombre');
      await pg.click('[data-gc-accepter]');
      await pg.waitForFunction(() => !document.querySelector('[data-gc-demande]'), null, { timeout: 8000 }).catch(() => {});
      dit(B.m20.some((m) => m.pid === B.profils[Bu].pid), 'Alice accepte : Bruno est membre');
      dit(erreurs.length === 0, 'aucune erreur de page', erreurs.join(' | '));
      await ctx.close();
    });

    // ── (18 déc., communauté-suite) LE PALMARÈS, LE GROUPE CRÉÉ, LA SONNERIE ────────────────────────────────
    const PM = () => ({ [A]: { sold: { nb: 2, lus: 2, somme: 80 }, purchased: { nb: 2, lus: 2, somme: 30 } },
      [Bu]: { sold: { nb: 3, lus: 2, somme: 120 }, purchased: { nb: 1, lus: 0, somme: 0 } },
      [Ca]: { sold: { nb: 5, lus: 5, somme: 900 }, purchased: { nb: 0, lus: 0, somme: 0 } } });
    const versClassement = async (pg) => { await pg.click('[data-cm-vue="classement"]'); await pg.waitForSelector('[data-pm-criteres]', { timeout: 10000 }); await pg.waitForTimeout(300); };
    const valeurDe = (pg, pid) => attr(pg, `[data-pm-ligne="${pid}"] [data-pm-valeur]`, 'data-pm-valeur');
    for (const [largeur, sombre, nomTheme] of [[390, true, '390-sombre'], [1512, false, '1512-clair']].filter((x) => !process.env.BANC_THEME || x[2] === process.env.BANC_THEME)) {
      console.log(`\n── ${nomTheme} · palmarès : six critères, partage, « — », « au moins »`);
      reset(); surCarte(); avecCarla(); B.inscrits = [A, Bu, Ca]; B.partage = { [Bu]: true }; B.pm = PM();
      await essaie('palmares ' + nomTheme, async () => {
        const { ctx, pg, erreurs } = await ouvrir(nav, { qui: A, largeur, sombre });
        const [alice, bruno, carla] = [A, Bu, Ca].map((o) => B.profils[o].pid);
        await versClassement(pg);
        const crit = await pg.$$eval('[data-pm-critere]', (e) => e.map((x) => x.getAttribute('data-pm-critere')));
        dit(crit.join() === 'ventes,vendu,panier_vente,achats,depense,panier_achat', 'six critères : ventes, vendu, panier vente, achats, dépensé, panier achat', crit.join());
        dit((await pg.$$('[data-cm-ligne]')).length === 3, '« Ventes » : le classement de la 019, comme avant (3 membres)');
        await pg.evaluate(() => document.querySelector('[data-pm-criteres]').scrollIntoView({ block: 'start' })); await pg.evaluate(() => window.scrollBy(0, -70)); await capture(pg, 's1-classement-' + nomTheme);
        await pg.click('[data-pm-critere="vendu"]');
        await pg.waitForSelector('[data-pm="lu"][data-pm-de="vendu"]', { timeout: 8000 });
        dit(!!(await pg.$('[data-pm-partage="non"]')), 'Alice ne partage pas : « Tes montants sont cachés » + « Partager mes montants »');
        dit(!(await pg.$(`[data-pm-ligne="${carla}"]`)) && !/900/.test(await texte(pg)), 'Carla ne partage pas : ni sa ligne, ni ses 900 € à l’écran');
        dit(await valeurDe(pg, bruno) === '120' && await attr(pg, `[data-pm-ligne="${bruno}"] [data-pm-valeur]`, 'data-pm-manque') === '1' && !!(await pg.$(`[data-pm-ligne="${bruno}"] .vrm-pm-aumoins`)), 'Bruno : « au moins » 120 €, 1 vente sans prix lu, nommée');
        dit(await attr(pg, '[data-pm]', 'data-pm-masques') === '2' && !!(await pg.$('[data-pm-masques-dit="2"]')), '« 2 membres gardent leurs montants » (Alice, Carla) : dit');
        const args = B.argsPalmares[B.argsPalmares.length - 1] || {};
        dit(Object.keys(args).sort().join() === 'p_critere,p_groupe,p_periode' && args.p_critere === 'vendu' && args.p_periode === 'semaine', 'le navigateur envoie la période et le critère — jamais un chiffre', JSON.stringify(args));
        await pg.evaluate(() => document.querySelector('[data-pm-criteres]').scrollIntoView({ block: 'start' })); await pg.evaluate(() => window.scrollBy(0, -70)); await capture(pg, 's2-vendu-cache-' + nomTheme);
        await pg.click('[data-pm-partager]');   // la confirmation est acceptée (dialogue)
        await pg.waitForSelector(`[data-pm-ligne="${alice}"]`, { timeout: 8000 }).catch(() => {});
        dit(B.partage[A] === true && await valeurDe(pg, alice) === '80', 'Alice partage (après confirmation) : elle entre avec 80 €', await valeurDe(pg, alice));
        dit(!!(await pg.$('[data-pm-partage="oui"] [data-pm-ne-plus]')), '« Tu partages tes montants · Ne plus partager »');
        await pg.click('[data-pm-critere="panier_achat"]');
        await pg.waitForSelector('[data-pm="lu"][data-pm-de="panier_achat"]', { timeout: 8000 });
        const bv = await pg.$eval(`[data-pm-ligne="${bruno}"] [data-pm-valeur] b`, (e) => e.textContent).catch(() => '');
        dit(await attr(pg, `[data-pm-ligne="${bruno}"]`, 'data-pm-rang') === 'sans' && await valeurDe(pg, bruno) === 'pas-su' && bv === '—', 'panier d’achat de Bruno sans prix lu : « — », sans rang — jamais 0 €', bv);
        dit(await valeurDe(pg, alice) === '15' && await attr(pg, `[data-pm-ligne="${alice}"]`, 'data-pm-rang') === '1', 'panier d’achat d’Alice : 15 €, 1re');
        await pg.evaluate(() => document.querySelector('[data-pm-criteres]').scrollIntoView({ block: 'start' })); await pg.evaluate(() => window.scrollBy(0, -70)); await capture(pg, 's3-panier-achat-' + nomTheme);
        await pg.click('[data-cm-periode="jour"]');
        await pg.waitForFunction(() => document.querySelector('[data-pm="lu"]'), null, { timeout: 8000 }).catch(() => {});
        await pg.waitForTimeout(400);
        dit((B.argsPalmares[B.argsPalmares.length - 1] || {}).p_periode === 'jour', '« Aujourd’hui » : la période part avec le critère');
        dit(await deborde(pg) <= 0, 'aucun débordement horizontal', await deborde(pg));
        if (largeur < 600) {
          const petits = await pg.$$eval('[data-pm-criteres] button, .vrm-pm button', (bs) => bs.filter((b) => b.offsetParent && b.getBoundingClientRect().height < 43.5).map((b) => b.textContent.trim()));
          dit(petits.length === 0, 'au doigt : chaque bouton du palmarès fait au moins 44 px', petits.join(' | '));
        }
        dit(erreurs.length === 0, 'aucune erreur de page', erreurs.join(' | '));
        await ctx.close();
      });
    }

    console.log('\n── 390 px sombre · sans le 068 : « Ventes » marche, le reste « bientôt »');
    reset({ p068: false }); surCarte(); B.inscrits = [A, Bu]; B.pm = PM();
    await essaie('sans 068', async () => {
      const { ctx, pg, erreurs } = await ouvrir(nav, { qui: A, largeur: 390, sombre: true });
      await versClassement(pg);
      dit((await pg.$$('[data-cm-ligne]')).length === 2, '« Ventes » : le classement de la 019 marche sans le 068');
      await pg.click('[data-pm-critere="depense"]');
      await pg.waitForSelector('[data-pm="non-installe"]', { timeout: 8000 }).catch(() => {});
      dit(!!(await pg.$('[data-pm="non-installe"]')) && !(await pg.$('[data-pm-ligne]')), '« Dépensé » : « Ce classement arrive bientôt », aucun chiffre inventé');
      await pg.evaluate(() => document.querySelector('[data-pm-criteres]').scrollIntoView({ block: 'start' })); await pg.evaluate(() => window.scrollBy(0, -70)); await capture(pg, 's4-sans-068-390-sombre');
      dit(erreurs.length === 0, 'aucune erreur de page', erreurs.join(' | '));
      await ctx.close();
    });

    console.log('\n── 390 px sombre · créer un groupe : la célébration');
    for (const reduit of [false, true]) {
      reset(); surCarte();
      await essaie('groupe cree ' + (reduit ? 'mouvement réduit' : 'animé'), async () => {
        const { ctx, pg, erreurs } = await ouvrir(nav, { qui: A, largeur: 390, sombre: true });
        if (reduit) await pg.emulateMedia({ reducedMotion: 'reduce' });
        await pg.waitForSelector('[data-cm-vue="groupes"]', { timeout: 10000 });
        await pg.click('[data-cm-vue="groupes"]');
        await pg.waitForSelector('[data-cm-groupe-creer]', { timeout: 10000 });
        await pg.click('[data-cm-groupe-creer]');
        await pg.fill('[data-cm-groupe-champ]', 'Les voisins');
        await pg.click('[data-cm-groupe-valider]');
        await pg.waitForSelector('[data-gc-cree]', { timeout: 8000 });
        await pg.evaluate(() => document.querySelector('[data-gc-cree]').scrollIntoView({ block: 'center' }));
        if (CAPTURES && !reduit) { fs.mkdirSync(CAPTURES, { recursive: true }); await pg.waitForTimeout(90); await pg.screenshot({ path: path.join(CAPTURES, 'g3-cree-naissance-390-sombre.png') }); }
        const anim = await pg.$eval('.vrm-gc-cree-badge', (e) => getComputedStyle(e).animationName);
        dit(reduit ? anim === 'vrm-gc-fondu' : anim === 'vrm-gc-naissance', reduit ? 'mouvement réduit : un fondu seul' : 'le badge du groupe naît (animation)', anim);
        const eclat = await pg.$eval('.vrm-gc-cree-eclat', (e) => getComputedStyle(e).display);
        dit(reduit ? eclat === 'none' : eclat !== 'none', reduit ? 'mouvement réduit : pas d’éclat' : 'un éclat s’ouvre autour', eclat);
        const g = B.g20.find((x) => x.nom === 'Les voisins');
        const lettres = await pg.$$eval('[data-gc-cree-code] span', (e) => e.map((x) => x.textContent).join(''));
        dit(g && lettres === g.code.slice(0, 4) + '-' + g.code.slice(4) && await pg.$eval('.vrm-gc-cree-badge', (e) => e.textContent) === 'LV', 'le code s’écrit lettre à lettre, le badge porte « LV »', lettres);
        if (!reduit) { await pg.waitForTimeout(1100); await capture(pg, 'g4-cree-390-sombre'); }
        const petits = await pg.$$eval('[data-gc-cree] button', (bs) => bs.filter((b) => b.getBoundingClientRect().height < 43.5).map((b) => b.textContent.trim()));
        dit(petits.length === 0, 'Copier · Partager · C’est bon : 44 px au doigt', petits.join(' | '));
        await pg.click('[data-gc-cree-fini]');
        await pg.waitForFunction(() => !document.querySelector('[data-gc-cree]'), null, { timeout: 4000 }).catch(() => {});
        dit(!(await pg.$('[data-gc-cree]')) && !!(await pg.$(`[data-cm-groupe-actif="${g && g.id}"]`)), '« C’est bon » : la célébration se ferme, le groupe est choisi');
        dit(erreurs.length === 0, 'aucune erreur de page', erreurs.join(' | '));
        await ctx.close();
      });
    }

    console.log('\n── la notification d’une demande Discord : sans le pseudo de celle qui demande');
    reset(); surCarte();
    await essaie('sonnerie', async () => {
      const S = await import('file://' + path.join(RACINE, 'api', '_lib', 'demande-discord-sonner.js'));
      B.demandes.push({ id: '99999999-9999-4999-8999-999999999999', de: A, a: Bu, etat: 'attente', t: Date.now() });
      const parties = [];
      const r = await S.sonnerDemandeDiscord('99999999-9999-4999-8999-999999999999', A, { cle: process.env.SUPABASE_SERVICE_KEY, envoyer: async (p) => { parties.push(p); return { sent: 1 }; }, langue: async () => 'fr' });
      const p = parties[0] || {};
      dit(r === true && parties.length === 1 && p.cat === 'coucou', 'une notification part, famille « Coucous de la communauté »', JSON.stringify(parties));
      dit(!/alice/i.test(JSON.stringify(p)) && /Discord/.test(p.title || ''), 'ni pseudo ni compte de celle qui demande (avant le Oui, rien d’elle ne sort)', JSON.stringify(p));
      const autre = await S.sonnerDemandeDiscord('99999999-9999-4999-8999-999999999999', Ca, { cle: process.env.SUPABASE_SERVICE_KEY, envoyer: async (x) => { parties.push(x); return { sent: 1 }; }, langue: async () => 'fr' });
      dit(autre === false && parties.length === 1, 'au nom de quelqu’un d’autre : rien ne sonne');
      B.p068 = false;
      const sans = await S.sonnerDemandeDiscord('99999999-9999-4999-8999-999999999999', A, { cle: process.env.SUPABASE_SERVICE_KEY, envoyer: async (x) => { parties.push(x); return { sent: 1 }; }, langue: async () => 'fr' });
      dit(sans === false && parties.length === 1, 'sans le 068 : rien ne sonne, sans erreur');
      dit(['en', 'es', 'it', 'de'].every((l) => S.texteDemandeDiscord(l).title !== S.texteDemandeDiscord('fr').title), 'le texte dans la langue de celui qui reçoit (5 langues)');
    });

    console.log('\n── 390 px sombre · sans le 066');
    reset({ dd066: false }); surCarte();
    await essaie('sans 066', async () => {
      const { ctx, pg, erreurs } = await ouvrir(nav, { qui: A, largeur: 390, sombre: true });
      await pg.waitForSelector('[data-dd-carte="non-installe"]', { timeout: 8000 }).catch(() => {});
      dit(!!(await pg.$('[data-dd-carte="non-installe"]')), 'la carte dit « Les demandes Discord arrivent bientôt »');
      await ouvrirPersonnes(pg);
      dit(await attr(pg, `[data-dd-bouton="${B.profils[Bu].pid}"]`, 'data-etat') === 'bientot', 'la personne : « Bientôt », aucun bouton');
      const f = await champsMessage(pg);
      dit(f.length === 0 && B.msgs === 0, 'et AUCUN repli vers un message', f.join(' | '));
      await capture(pg, '9-sans-066-390-sombre');
      dit(erreurs.length === 0, 'aucune erreur de page', erreurs.join(' | '));
      await ctx.close();
    });
  } finally { await nav.close(); srv.close(); }
  console.log(`\n${ok} vert(s), ${ko} rouge(s).`);
  process.exit(ko ? 1 : 0);
})();

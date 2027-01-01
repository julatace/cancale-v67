// ═══════════════════════════════════════════════════════════════════════════
// MODE VACANCES PARTOUT EN UN GESTE — LA FORME (9 déc. 2026, lot mode-vacances)
// ═══════════════════════════════════════════════════════════════════════════
// Réglages → Mode vacances. La règle : src/vacancesPartout.js (pure). Ici on LIT (projections, jamais `select=data` sur
// une ligne lourde), on montre, et on n'envoie que sur SON toucher confirmé (une feuille qui dit, site par site, ce qui
// va arriver). Chaque site : « Fait · À faire · Pas su » (pas su n'est jamais « fait »).
//   · Vinted : la file (`envoyerGeste` ⇒ l'extension, compte de l'onglet, garde, plafonds) — la porte `peutAgir` d'abord ;
//   · Leboncoin : la demande `vacances_lbc.demandes` (l'extension 5.537 l'exécute, une annonce à la fois) ;
//   · eBay : `/api/ebay` actions `vacancespartir` / `vacancesrentrer` (le délai d'envoi, l'avant lu chez eBay) ;
//   · Vestiaire : à faire à la main (le lien, SON message à coller), l'état lu par l'extension fait foi.
// Textes : tr('vacp.*'). Une phrase par bloc, UN bouton plein.
import React from 'react';
import { tr, localeCourante } from '../i18n/index.js';
import { Groupe, Rangee, Pastille, Bouton, Feuille } from '../natif/index.js';
import { IaClair } from '../ia/IaClair.jsx';   // (27 déc.) ce que l'IA fait, dit partout pareil
import { Pourquoi } from '../natif/Actions.jsx';
import { AUTH, CLOISONNE, SUPABASE_URL, sbAuth, withOwner, load, save, appelEbay, corpsCompteEbay, useComptesAutresSites, lireBaseRelue, Icon, fetchVintedConversations } from '../App.jsx';
import { agirMaintenant, envoyerGeste, usePeutAgir, useSuiviCommande } from '../agir/porte.js';
import { modifierLigne } from '../ligneCas.js';
import { InterrupteurVacances, usePauseVacances } from './PauseVacances.jsx';   // (22 déc., bilan-vacances) « Tout en pause » en un toucher
import { nomCompteLie } from '../comptesLies.js';
import { SELECT_PROFIL_VACANCES, SELECT_ETAT_VACANCES, etatVacances } from '../modeVacances.js';
import { CLE_SEJOUR, LIGNE_LBC, LIENS_MAIN, MESSAGE_MAX, normaliserSejour, datesInvalides, jourLocal, phase, rappelRetour, nombreCoches,
  etatVinted, avantVinted, departVinted, retourVinted, avecDemandesLbc, etatLbc, raisonLbc, etatEbay, etatVestiaire, cleMain, resume,
  texteAbsence, repriseDue, annoncesRemises, messagesEnAttente, relancesAFaire } from '../vacancesPartout.js';

// (22 déc.) Un seul retour automatique à la fois (l'écran Réglages et la porte de la coque peuvent être montés ensemble).
let _repriseLancee = false;
// (22 déc.) Les relances de favoris en vol (compte Vinted) : un double rendu ne dépose jamais deux fois.
const _relanceEnVol = new Set();

const ctxLigne = () => ({ url: SUPABASE_URL, entetes: sbAuth, avecOwner: withOwner, owner: AUTH.user && AUTH.user.id, cloisonne: CLOISONNE });
const moi = () => (CLOISONNE && AUTH.user && AUTH.user.id ? `&owner=eq.${encodeURIComponent(AUTH.user.id)}` : '');
const ligne = async (id, sel) => { try { const r = await lireBaseRelue(`${SUPABASE_URL}/rest/v1/app_data?id=eq.${id}${moi()}&select=${sel}`); return Array.isArray(r) ? (r[0] || {}) : null; } catch (_) { return null; } };
const dateLongue = (j) => { try { return new Date(j + 'T12:00:00').toLocaleDateString(localeCourante(), { day: 'numeric', month: 'long' }); } catch (_) { return j; } };
const ETAT_CLE = { fait: 'vacp.etat.fait', afaire: 'vacp.etat.afaire', passu: 'vacp.etat.passu' };

// Les LECTURES : état Vinted (profils + état relu), demandes/états Leboncoin, santé Vestiaire, état eBay par compte.
function useLectures(ebayRefs, tour) {
  const [L, setL] = React.useState({ vinted: undefined, lbc: undefined, vc: undefined, ebay: {} });
  const refs = ebayRefs.join(',');
  React.useEffect(() => {
    let mort = false;
    (async () => {
      const [profils, etatV, lbc, vc] = await Promise.all([
        lireBaseRelue(`${SUPABASE_URL}/rest/v1/app_data?id=like.harvest_*_profile${moi()}&select=${SELECT_PROFIL_VACANCES}`).catch(() => null),
        ligne('vinted_vacances_etat', SELECT_ETAT_VACANCES),
        ligne(LIGNE_LBC, 'et:data->etats'),
        ligne('sante_sites', 'v:data->vestiaire'),
      ]);
      const vinted = {};
      if (Array.isArray(profils) || etatV) {
        const parUid = {};
        for (const r of Array.isArray(profils) ? profils : []) { const m = /^harvest_(\d{1,20})_profile$/.exec(String((r && r.id) || '')); if (m) parUid[m[1]] = r; }
        const etats = etatV && etatV.c && typeof etatV.c === 'object' ? etatV.c : {};
        for (const u of new Set([...Object.keys(parUid), ...Object.keys(etats)])) vinted[u] = etatVacances(parUid[u] || null, etats[u] || null).vacances;
      }
      const ebay = {};
      for (const ref of refs ? refs.split(',') : []) {
        const r = await appelEbay({ action: 'vacanceslire', ...corpsCompteEbay(ref) });
        ebay[ref] = r && r.code === 200 && r.j && r.j.ok ? r.j : null;
      }
      if (mort) return;
      setL({ vinted: Array.isArray(profils) || etatV ? vinted : null, lbc: lbc ? (lbc.et && typeof lbc.et === 'object' ? lbc.et : {}) : null,
        vc: vc ? (vc.v && typeof vc.v === 'object' ? vc.v : {}) : null, ebay });
    })();
    return () => { mort = true; };
  }, [refs, tour]);
  return L;
}

function PastilleEtat({ etat }) {
  return <span data-vacp-etat={etat}><Pastille ton="neutre">{tr(ETAT_CLE[etat] || 'vacp.etat.passu')}</Pastille></span>;
}

// UNE rangée Vinted : son état (lu, ou l'issue relue de SA commande), et, s'il reste à faire, le bouton tenu par la porte.
function RangeeVinted({ uid, nom, lu, voulu, cmdId, actif, onEnvoyer, retour }) {
  const suivi = useSuiviCommande(cmdId || null);
  const v = usePeutAgir('vinted', uid, 'vacances', 'file');
  const s = suivi && typeof suivi === 'object' ? { etat: suivi.etat } : suivi === null ? { etat: 'passu' } : null;
  const etat = retour === 'laisser' ? 'fait' : retour === 'verifier' ? 'passu' : etatVinted({ lu, suivi: s, voulu });
  const sous = !actif ? '' : retour === 'laisser' ? tr('vacp.vinted.laisse') : retour === 'verifier' ? tr('vacp.vinted.verifier')
    : etat === 'fait' ? '' : cmdId && (!s || s.etat === 'attente' || s.etat === 'pris') ? tr('vacp.vinted.parti') : '';   // porte fermée : la raison est dite UNE fois, sous le bouton
  const relancer = actif && etat !== 'fait' && retour !== 'laisser' && retour !== 'verifier' && (!cmdId || (s && ['refuse', 'perimee', 'annulee'].includes(s.etat)));
  return (
    <Rangee titre={nom} sousTitre={sous} sousLignes={2} pastille={actif ? <PastilleEtat etat={etat}/> : null}
      attrs={{ 'data-vacp-ligne': 'vinted:' + uid, 'data-vacp-ligne-etat': actif ? etat : '' }}
      pied={relancer ? <Bouton indisponible={!v.ok} raison={v.ok ? '' : tr('vacp.vinted.ouvrir')} onClick={v.ok ? () => onEnvoyer(uid) : undefined}
        attrs={{ 'data-vacp-vinted-envoyer': uid, 'data-agir': v.ok ? 'ok' : 'lecture' }}>{tr(voulu ? 'agir.vacances.on' : 'agir.vacances.off')}</Bouton> : null}/>
  );
}

export default function VacancesPartout({ comptes = [], auto = false }) {
  const [pause, poserPause] = usePauseVacances();
  const [sejour, setSejour] = React.useState(() => normaliserSejour(load(CLE_SEJOUR, null)));
  const ecrire = (s) => { const n = normaliserSejour(s); setSejour(n); try { save(CLE_SEJOUR, n); } catch (_) {} return n; };
  React.useEffect(() => { const f = (e) => { if (e && e.detail && e.detail.k === CLE_SEJOUR) setSejour(normaliserSejour(load(CLE_SEJOUR, null))); }; window.addEventListener('vrm:save', f); return () => window.removeEventListener('vrm:save', f); }, []);
  const [autres] = useComptesAutresSites(true);
  const [tour, setTour] = React.useState(0);
  const [feuille, setFeuille] = React.useState(null);   // 'depart' | 'retour' | null
  const [enCours, setEnCours] = React.useState('');
  const P = phase(sejour);
  const aujourdhui = jourLocal();

  const vinted = (Array.isArray(comptes) ? comptes : []).filter((a) => a && /^\d{1,20}$/.test(String(a.vinted_user_id || ''))).map((a) => ({ id: String(a.vinted_user_id), nom: a.label || a.login || String(a.vinted_user_id) }));
  const lbc = (autres && Array.isArray(autres.leboncoin) ? autres.leboncoin : []).filter((c) => /^[0-9a-f-]{8,64}$/i.test(String(c.id))).map((c) => ({ id: String(c.id), nom: nomCompteLie(c) }));
  const vc = (autres && Array.isArray(autres.vestiaire) ? autres.vestiaire : []).filter((c) => !c.nonIdentifie && /^[\w-]{1,40}$/.test(String(c.id))).map((c) => ({ id: String(c.id), nom: nomCompteLie(c) || tr('vacp.site.vestiaire') }));
  const ebay = (autres && Array.isArray(autres.ebay) ? autres.ebay : []).map((c) => ({ id: String(c.ref || c.id), nom: nomCompteLie(c), domaine: /^www\.ebay\.[a-z.]{2,6}$/.test(String(c.domaine || '')) ? String(c.domaine) : 'www.ebay.fr' }));
  const tous = { vinted, leboncoin: lbc, ebay, vestiaire: vc };
  const ebayLus = P === 'brouillon' ? [] : sejour.sites.ebay;
  const L = useLectures(ebayLus, tour);
  React.useEffect(() => {
    const f = (e) => { const d = e && e.detail; if (d && d.type === 'maj' && /vacances|sante|profil/.test(String(d.quoi || ''))) setTour((t) => t + 1); };
    window.addEventListener('vrm:ext', f);
    const iv = P === 'brouillon' ? null : setInterval(() => { if (document.visibilityState === 'visible') setTour((t) => t + 1); }, 30000);
    return () => { window.removeEventListener('vrm:ext', f); if (iv) clearInterval(iv); };
  }, [P]);

  // Le brouillon : sans choix posé, chaque compte connu est coché (un geste pour tout).
  const [brouillon, setBrouillon] = React.useState(null);
  const B = brouillon || { du: sejour.du || aujourdhui, au: sejour.au || '', message: sejour.message || '', sites: null, repondre: sejour.repondre !== false, reprendreSeul: sejour.reprendreSeul === true, relancer: sejour.relancer === true, texteRelance: sejour.texteRelance || '' };
  const cochesB = B.sites || Object.fromEntries(Object.entries(tous).map(([k, l]) => [k, l.map((c) => c.id)]));
  const poserB = (m) => setBrouillon({ ...B, sites: cochesB, ...m });
  const basculer = (site, id, oui) => { const l = new Set(cochesB[site] || []); if (oui) l.add(id); else l.delete(id); poserB({ sites: { ...cochesB, [site]: [...l] } }); };
  const probleme = datesInvalides(B.du, B.au, aujourdhui);
  const nCoches = nombreCoches({ sites: cochesB });

  // ── LE DÉPART (SON toucher confirmé) ──
  const partir = async () => {
    setFeuille(null); setEnCours('depart');
    const at = Date.now();
    const msg = String(B.message || '').slice(0, MESSAGE_MAX);
    // (22 déc.) Le texte d'absence est RANGÉ ici, dans SA langue VRM : l'extension l'envoie tel quel (Vinted, une fois par conversation).
    const s0 = normaliserSejour({ du: B.du, au: B.au, message: msg, sites: cochesB, repondre: B.repondre !== false, reprendreSeul: B.reprendreSeul === true,
      relancer: B.relancer === true, texteRelance: texteAbsence({ message: B.texteRelance, defaut: tr('vacp.relance.defaut') }),
      texteAbsence: texteAbsence({ message: msg, defaut: tr('vacp.absence.defaut', { au: dateLongue(B.au) }) }) });
    // (22 déc.) En partant, TOUT se met en pause (offres auto, baisses, favoris, publications programmées, agent) : « Tout en pause », motif vacances.
    if (!pause.on) poserPause(true);
    const avantV = {}, cmd = {};
    for (const uid of s0.sites.vinted) {
      const lu = L.vinted ? (typeof L.vinted[uid] === 'boolean' ? L.vinted[uid] : null) : null;
      avantV[uid] = avantVinted(lu);
      if (departVinted({ lu, porteOk: agirMaintenant('vinted', uid, 'vacances', 'file').ok }) !== 'envoyer') continue;
      const r = await envoyerGeste({ site: 'vinted', compte: uid, geste: 'vacances', distGeste: 'vacances', args: { vacances: true }, confirme: true });
      if (r && r.ok && r.id) cmd[uid] = String(r.id);
    }
    const lbcAt = {};
    if (s0.sites.leboncoin.length) {
      const w = await modifierLigne(LIGNE_LBC, (d) => avecDemandesLbc(d, s0.sites.leboncoin, 'pause', at), ctxLigne());
      if (w && w.ok) for (const c of s0.sites.leboncoin) lbcAt[c] = at;
    }
    ecrire({ ...s0, parti: { at, avant: { vinted: avantV }, lbc: lbcAt, cmd } });
    setBrouillon(null);
    for (const ref of s0.sites.ebay) await boucleEbay('vacancespartir', ref, s0.au);
    setEnCours(''); setTour((t) => t + 1);
  };
  // eBay : l'appel est borné (5 annonces) ; on rappelle tant qu'il en reste et que ça avance (60 appels au plus).
  const boucleEbay = async (action, ref, au) => {
    let avant = -1;
    for (let i = 0; i < 60; i++) {
      const r = await appelEbay({ action, confirme: true, au, ...corpsCompteEbay(ref) });
      if (!r || r.code !== 200 || !r.j || !r.j.ok) return;
      const k = r.j.compteurs || {};
      const reste = action === 'vacancespartir' ? Number(k.restent) : Number(k.retourRestent);
      if (!(reste > 0) || reste === avant) return;
      avant = reste;
    }
  };

  // ── LE RETOUR (UN geste, confirmé) : remet l'état d'avant, mémorisé par site ──
  const rentrer = async () => {
    setFeuille(null); setEnCours('retour');
    const at = Date.now();
    const cmd = {};
    for (const uid of sejour.sites.vinted) {
      if (retourVinted(sejour.parti.avant.vinted[uid]) !== 'rouvrir') continue;
      if (L.vinted && L.vinted[uid] === false) continue;   // LU déjà ouvert : rien à envoyer
      if (!agirMaintenant('vinted', uid, 'vacances', 'file').ok) continue;
      const r = await envoyerGeste({ site: 'vinted', compte: uid, geste: 'vacances', distGeste: 'vacances', args: { vacances: false }, confirme: true });
      if (r && r.ok && r.id) cmd[uid] = String(r.id);
    }
    const lbcAt = {};
    const lbcPartis = sejour.sites.leboncoin.filter((c) => sejour.parti.lbc[c]);
    if (lbcPartis.length) {
      const w = await modifierLigne(LIGNE_LBC, (d) => avecDemandesLbc(d, lbcPartis, 'reprise', at), ctxLigne());
      if (w && w.ok) for (const c of lbcPartis) lbcAt[c] = at;
    }
    ecrire({ ...sejour, rentre: { at, cmd, lbc: lbcAt } });
    // (22 déc.) Ce que les vacances avaient mis en pause reprend — un « Tout arrêter » posé à part reste posé.
    if (pause.on && pause.vacances) poserPause(false);
    for (const ref of sejour.sites.ebay) await boucleEbay('vacancesrentrer', ref, sejour.au);
    setEnCours(''); setTour((t) => t + 1);
  };
  const envoyerUn = async (uid) => {
    const voulu = P !== 'rentre';
    const r = await envoyerGeste({ site: 'vinted', compte: uid, geste: 'vacances', distGeste: 'vacances', args: { vacances: voulu }, confirme: true });
    if (r && r.ok && r.id) {
      const k = voulu ? 'parti' : 'rentre';
      ecrire({ ...sejour, [k]: { ...sejour[k], cmd: { ...(sejour[k].cmd || {}), [uid]: String(r.id) } } });
    }
  };
  const direFait = (site, id) => { const sens = P === 'rentre' ? 'retour' : 'depart'; ecrire({ ...sejour, mains: { ...sejour.mains, [cleMain(site, id, sens)]: Date.now() } }); };
  const relancerLbc = async (c) => {
    const voulu = P === 'rentre' ? 'reprise' : 'pause', at = Date.now();
    const w = await modifierLigne(LIGNE_LBC, (d) => avecDemandesLbc(d, [c], voulu, at), ctxLigne());
    if (w && w.ok) { const k = P === 'rentre' ? 'rentre' : 'parti'; ecrire({ ...sejour, [k]: { ...sejour[k], lbc: { ...(sejour[k].lbc || {}), [c]: at } } }); }
  };
  const nouveau = () => { ecrire({ ...sejour, parti: null, rentre: null, mains: {} }); setBrouillon(null); };

  // (22 déc.) LE RETOUR SEUL, le jour choisi (SA case) : la porte de la coque monte cet écran en `auto`, invisible ; on
  // attend la lecture des états (jamais un retour « à l'aveugle »), puis le MÊME retour que son toucher, une fois.
  React.useEffect(() => {
    if (!auto || _repriseLancee || enCours || L.vinted === undefined || !repriseDue(sejour, aujourdhui)) return;
    _repriseLancee = true;
    rentrer();
  }, [auto, L.vinted, sejour, enCours]); // eslint-disable-line react-hooks/exhaustive-deps
  // (22 déc.) LA RELANCE DES FAVORIS AU RETOUR (SA case, éteinte par défaut) : une commande « favoris » de la file
  // existante par compte Vinted du séjour, UNE fois (`relancesAFaire`), quand « Tout en pause » est levé et que la porte
  // dit oui (sinon on attend qu'elle le dise, dans la fenêtre de 3 jours). La file garde TOUTES ses règles.
  React.useEffect(() => {
    if (P !== 'rentre' || enCours) return;
    const uids = relancesAFaire(sejour, { pauseOn: pause.on }).filter((u) => !_relanceEnVol.has(u) && agirMaintenant('vinted', u, 'favoris', 'file').ok);
    if (!uids.length) return;
    (async () => {
      const notes = {};
      for (const uid of uids) {
        _relanceEnVol.add(uid);
        const r = await envoyerGeste({ site: 'vinted', compte: uid, geste: 'favoris', distGeste: 'favoris', args: { texte: sejour.texteRelance }, confirme: true });
        notes[uid] = r && (r.ok || r.id) ? { at: Date.now(), id: String(r.id) } : { at: Date.now(), raison: String((r && r.raison) || 'base') };
      }
      ecrire({ ...sejour, relance: { ...(sejour.relance || {}), ...notes } });
    })();
  }, [P, enCours, pause.on, sejour, tour]); // eslint-disable-line react-hooks/exhaustive-deps
  // (22 déc.) Le bilan du retour : les messages non lus arrivés pendant l'absence (comptes Vinted du séjour).
  const [enAttente, setEnAttente] = React.useState(undefined);
  React.useEffect(() => {
    if (auto || P !== 'rentre' || !sejour.parti) return;
    let mort = false;
    (async () => {
      const cpt = (Array.isArray(comptes) ? comptes : []).filter((a) => a && sejour.sites.vinted.includes(String(a.vinted_user_id)));
      const listes = await Promise.all(cpt.map((a) => fetchVintedConversations(a, 1).catch(() => null)));
      if (!mort) setEnAttente(cpt.length ? messagesEnAttente(listes, sejour.parti.at) : 0);
    })();
    return () => { mort = true; };
  }, [auto, P, tour]); // eslint-disable-line react-hooks/exhaustive-deps

  // ── LES ÉTATS par site (la phase en cours) ──
  const voulu = P !== 'rentre';
  const sens = voulu ? 'depart' : 'retour';
  const nomDe = (site, id) => { const c = (tous[site] || []).find((x) => x.id === id); return c ? c.nom : id; };
  const lignesEtat = [];
  if (P !== 'brouillon') {
    for (const uid of sejour.sites.vinted) {
      const lu = L.vinted === undefined ? undefined : L.vinted === null ? null : (typeof L.vinted[uid] === 'boolean' ? L.vinted[uid] : null);
      const rv = voulu ? '' : retourVinted(sejour.parti.avant.vinted[uid]);
      lignesEtat.push({ site: 'vinted', id: uid, lu, retour: rv, cmd: (voulu ? sejour.parti.cmd : (sejour.rentre && sejour.rentre.cmd) || {})[uid] || '' });
    }
    for (const c of sejour.sites.leboncoin) {
      const at = voulu ? sejour.parti.lbc[c] : sejour.rentre && sejour.rentre.lbc[c];
      const e = !at ? (voulu ? 'afaire' : sejour.parti.lbc[c] ? 'afaire' : 'fait') : etatLbc(L.lbc, c, { at, voulu: voulu ? 'pause' : 'reprise' });
      lignesEtat.push({ site: 'leboncoin', id: c, etat: e, raison: raisonLbc(L.lbc, c), relancer: !at && (voulu || !!sejour.parti.lbc[c]) });
    }
    for (const ref of sejour.sites.ebay) lignesEtat.push({ site: 'ebay', id: ref, etat: L.ebay[ref] === undefined ? 'passu' : etatEbay(L.ebay[ref], voulu), lu: L.ebay[ref] });
    for (const c of sejour.sites.vestiaire) {
      const s = L.vc && L.vc[c] ? L.vc[c] : null;
      lignesEtat.push({ site: 'vestiaire', id: c, etat: etatVestiaire({ lu: s && typeof s.vacances === 'boolean' ? s.vacances : null, dit: sejour.mains[cleMain('vestiaire', c, sens)], voulu }) });
    }
  }
  const R = resume(lignesEtat.map((l) => (l.site === 'vinted' ? (l.retour === 'laisser' ? 'fait' : l.retour === 'verifier' ? 'passu' : etatVinted({ lu: l.lu, suivi: null, voulu })) : l.etat)));
  const rappel = rappelRetour(sejour, aujourdhui);
  const remises = annoncesRemises({ sejour, lbcEtats: L.lbc, ebay: L.ebay });

  const sousEbay = (l) => {
    const k = l.lu && l.lu.compteurs;
    if (!k) return l.lu === null ? tr('vacp.ebay.passu') : '';
    if (voulu) return tr('vacp.ebay.depart', { n: k.faits, total: k.n, delai: l.lu.delai || '—' });
    return tr('vacp.ebay.retour', { n: k.remis, touches: k.touches });
  };
  const sousLbc = (l) => (l.etat === 'fait' ? '' : l.raison === 'onglet' || !l.raison ? tr('vacp.lbc.ouvrir') : tr('vacp.lbc.attend', { raison: l.raison }));

  // ── CE QUI VA ARRIVER (la feuille de confirmation) ──
  const quoiDepart = () => {
    const l = [];
    const s = { sites: cochesB };
    if (s.sites.vinted.length) l.push({ cle: 'vinted', t: tr('vacp.conf.vinted', { n: s.sites.vinted.length }) });
    if (s.sites.leboncoin.length) l.push({ cle: 'leboncoin', t: tr('vacp.conf.lbc', { n: s.sites.leboncoin.length }) });
    if (s.sites.ebay.length) l.push({ cle: 'ebay', t: tr('vacp.conf.ebay', { au: B.au ? dateLongue(B.au) : '—' }) });
    if (s.sites.ebay.length) l.push({ cle: 'ebay-absence', t: tr('ebp23.vac.confAbsence') });   // (23 déc.) Seller Hub : SON « C'est fait »
    if (s.sites.vestiaire.length) l.push({ cle: 'vestiaire', t: tr('vacp.conf.vc') });
    l.push({ cle: 'pause', t: tr('vacp.conf.pause') });
    if (B.repondre !== false && s.sites.vinted.length) l.push({ cle: 'absence', t: tr('vacp.conf.absence') });
    return l;
  };
  const quoiRetour = () => {
    const l = [];
    const rouvrir = sejour.sites.vinted.filter((u) => retourVinted(sejour.parti.avant.vinted[u]) === 'rouvrir').length;
    const verifier = sejour.sites.vinted.filter((u) => retourVinted(sejour.parti.avant.vinted[u]) === 'verifier').length;
    if (rouvrir) l.push({ cle: 'vinted', t: tr('vacp.confr.vinted', { n: rouvrir }) });
    if (verifier) l.push({ cle: 'vinted-verifier', t: tr('vacp.confr.verifier', { n: verifier }) });
    if (sejour.sites.leboncoin.some((c) => sejour.parti.lbc[c])) l.push({ cle: 'leboncoin', t: tr('vacp.confr.lbc') });
    if (sejour.sites.ebay.length) l.push({ cle: 'ebay', t: tr('vacp.confr.ebay') });
    if (sejour.sites.vestiaire.length) l.push({ cle: 'vestiaire', t: tr('vacp.confr.vc') });
    if (pause.on && pause.vacances) l.push({ cle: 'pause', t: tr('vacp.confr.pause') });
    return l;
  };
  const copier = () => { try { navigator.clipboard.writeText(sejour.message); } catch (_) {} return tr('vacp.message.copie'); };
  const nomSite = (k) => tr('vacp.site.' + k);

  if (auto) return null;
  return (
    <div className="vrm-vacp" data-vacances-partout={P} data-vacp-rappel={rappel ? '1' : '0'} data-vacp-resume={`${R.fait}/${R.afaire}/${R.passu}`} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <InterrupteurVacances second={P === 'parti'}/>
      {P === 'brouillon' ? (<>
        <Groupe titre={tr('vacp.dates')} pied={probleme && B.au ? tr('vacp.date.' + probleme) : ''}>
          <div className="vrm-vacp-dates" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 12, padding: '12px 16px' }}>
            <label className="n-champ" style={{ minWidth: 0 }}><span className="n-champ-libelle">{tr('vacp.du')}</span>
              <span className="n-champ-ligne"><input className="n-champ-saisie" type="date" value={B.du} min={aujourdhui} onChange={(e) => poserB({ du: e.target.value })} data-vacp-du=""/></span></label>
            <label className="n-champ" style={{ minWidth: 0 }}><span className="n-champ-libelle">{tr('vacp.au')}</span>
              <span className="n-champ-ligne"><input className="n-champ-saisie" type="date" value={B.au} min={B.du || aujourdhui} onChange={(e) => poserB({ au: e.target.value })} data-vacp-au=""/></span></label>
          </div>
        </Groupe>
        <Groupe titre={tr('vacp.message')}>
          <label className="n-champ" style={{ display: 'block', padding: '12px 16px' }}>
            <span className="vrm-sr">{tr('vacp.message')}</span>
            <textarea className="n-champ-saisie" rows={3} maxLength={MESSAGE_MAX} value={B.message} placeholder={tr('vacp.message.vide')} onChange={(e) => poserB({ message: e.target.value })}
              data-vacp-message="" style={{ width: '100%', resize: 'vertical', minHeight: 72, font: 'inherit', background: 'transparent', border: 0, color: 'inherit' }}/>
          </label>
        </Groupe>
        <Groupe attrs={{ 'data-ia-clair': '' }}><div style={{ padding: '4px 16px' }}><IaClair lieu="absence" actif={B.repondre !== false}/></div></Groupe>
        <Groupe titre={tr('vacp.absence.titre')} pied={tr('vacp.absence.pied')} attrs={{ 'data-vacp-absence': '' }}>
          <Rangee titre={tr('vacp.absence.repondre')} sousTitre={tr('vacp.absence.repondre.sous')} sousLignes={2}
            interrupteur={{ actif: B.repondre !== false, onChange: (oui) => poserB({ repondre: oui }), attrs: { 'data-vacp-repondre': '', 'aria-label': tr('vacp.absence.repondre') } }}/>
          <Rangee titre={tr('vacp.absence.seul')} sousTitre={B.au ? tr('vacp.absence.seul.sous', { au: dateLongue(B.au) }) : ''} sousLignes={2}
            interrupteur={{ actif: B.reprendreSeul === true, onChange: (oui) => poserB({ reprendreSeul: oui }), attrs: { 'data-vacp-seul': '', 'aria-label': tr('vacp.absence.seul') } }}/>
          <Rangee titre={tr('vacp.relance')} sousTitre={tr('vacp.relance.sous')} sousLignes={2}
            interrupteur={{ actif: B.relancer === true, onChange: (oui) => poserB({ relancer: oui }), attrs: { 'data-vacp-relancer': '', 'aria-label': tr('vacp.relance') } }}/>
          {B.relancer === true ? (
            <label className="n-champ" style={{ display: 'block', padding: '12px 16px' }}>
              <span className="vrm-sr">{tr('vacp.relance.texte')}</span>
              <textarea className="n-champ-saisie" rows={2} maxLength={MESSAGE_MAX} value={B.texteRelance} placeholder={tr('vacp.relance.defaut')} onChange={(e) => poserB({ texteRelance: e.target.value })}
                data-vacp-relance-texte="" style={{ width: '100%', resize: 'vertical', minHeight: 56, font: 'inherit', background: 'transparent', border: 0, color: 'inherit' }}/>
            </label>) : null}
        </Groupe>
        {Object.entries(tous).map(([site, l]) => (l.length ? (
          <Groupe key={site} titre={nomSite(site)} attrs={{ 'data-vacp-site': site }}>
            {l.map((c) => <Rangee key={c.id} titre={c.nom} interrupteur={{ actif: (cochesB[site] || []).includes(c.id), onChange: (oui) => basculer(site, c.id, oui), attrs: { 'data-vacp-coche': site + ':' + c.id, 'aria-label': nomSite(site) + ' · ' + c.nom } }}/>)}
          </Groupe>) : null))}
        {!vinted.length && !lbc.length && !ebay.length && !vc.length ? <p className="vrm-vacp-vide" data-vacp-aucun="">{tr('vacp.aucun')}</p> : null}
        <Bouton variante="plein" icone={<Icon name="sun" size={20}/>} indisponible={!!probleme || !nCoches || !!enCours} raison={probleme ? tr('vacp.date.' + probleme) : !nCoches ? tr('vacp.rien') : ''}
          onClick={!probleme && nCoches && !enCours ? () => setFeuille('depart') : undefined} attrs={{ 'data-vacp-partir': '' }}>{tr('vacp.partir')}</Bouton>
      </>) : (<>
        {P === 'rentre' ? (
          <Groupe titre={tr('vacp.bilan.titre')} attrs={{ 'data-vacp-bilan': '' }}
            pied={<Pourquoi attrs={{ 'data-vacp-bilan-pourquoi': '' }}>{tr('vacp.bilan.pourquoi')}{remises.manque.length ? ' ' + tr('vacp.bilan.manque', { n: remises.manque.length }) : ''}</Pourquoi>}>
            <Rangee titre={tr('vacp.bilan.annonces')} valeur={remises.n == null ? '—' : (remises.partiel ? tr('vacp.bilan.aumoins', { n: remises.n }) : String(remises.n))}
              attrs={{ 'data-vacp-bilan-ligne': 'annonces', 'data-vacp-bilan-v': remises.n == null ? '' : String(remises.n), 'data-vacp-bilan-partiel': remises.partiel ? '1' : '0' }}/>
            {remises.comptesVinted ? <Rangee titre={tr('vacp.bilan.vinted')} valeur={String(remises.comptesVinted)} attrs={{ 'data-vacp-bilan-ligne': 'vinted', 'data-vacp-bilan-v': String(remises.comptesVinted) }}/> : null}
            <Rangee titre={tr('vacp.bilan.messages')} valeur={enAttente == null ? '—' : String(enAttente)}
              attrs={{ 'data-vacp-bilan-ligne': 'messages', 'data-vacp-bilan-v': enAttente == null ? '' : String(enAttente) }}/>
            {sejour.relancer ? (() => {
              const l = Object.values(sejour.relance || {}), ok = l.filter((x) => x.id).length;
              return <Rangee titre={tr('vacp.bilan.relance')} sousTitre={l.length > ok ? tr('vacp.bilan.relance.pas', { n: l.length - ok }) : ''}
                valeur={l.length ? String(ok) : '—'} attrs={{ 'data-vacp-bilan-ligne': 'relance', 'data-vacp-bilan-v': l.length ? String(ok) : '' }}/>;
            })() : null}
          </Groupe>) : null}
        <Groupe titre={P === 'rentre' ? tr('vacp.titre.rentre') : tr('vacp.titre.parti', { au: dateLongue(sejour.au) })} attrs={{ 'data-vacp-etats': sens }}
          pied={tr('vacp.resume', { fait: R.fait, total: R.total })}>
          {lignesEtat.map((l) => {
            if (l.site === 'vinted') return <RangeeVinted key={'v' + l.id} uid={l.id} nom={nomSite('vinted') + ' · ' + nomDe('vinted', l.id)} lu={l.lu} voulu={voulu} cmdId={l.cmd} actif retour={l.retour} onEnvoyer={envoyerUn}/>;
            const titre = nomSite(l.site) + ' · ' + nomDe(l.site, l.id);
            const sous = l.site === 'ebay' ? sousEbay(l) : l.site === 'leboncoin' ? sousLbc(l) : l.etat === 'fait' ? '' : tr('vacp.vc.main');
            const pied = l.site === 'vestiaire' && l.etat !== 'fait'
              ? <span style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}><a className="sb-lien" style={{ minHeight: 44, display: 'flex', alignItems: 'center' }} href={LIENS_MAIN.vestiaire} target="_blank" rel="noreferrer" data-vacp-lien="vestiaire">{tr('vacp.vc.ouvrir')}</a>
                <Bouton onClick={() => direFait('vestiaire', l.id)} attrs={{ 'data-vacp-dit': 'vestiaire:' + l.id }}>{tr('vacp.cestfait')}</Bouton></span>
              // (23 déc., ebay-parite) L'ABSENCE eBAY (« Time away » de Seller Hub) : eBay a retiré son appel le 30 sept. 2022 ⇒
              // le lien et SON « C'est fait » (gardé par sens, comme Vestiaire). Le délai d'envoi, lui, part par l'API (ci-dessus).
              : l.site === 'ebay' ? (sejour.mains[cleMain('ebay', l.id, sens)]
                ? <span className="n-rangee-sous" data-vacp-ebay-absence-dit={l.id}>{tr(voulu ? 'ebp23.vac.absenceDite' : 'ebp23.vac.absenceCoupeeDite')}</span>
                : <span style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}><a className="sb-lien" style={{ minHeight: 44, display: 'flex', alignItems: 'center' }} href={`https://${((tous.ebay || []).find((c) => c.id === l.id) || {}).domaine || 'www.ebay.fr'}/sh/settings/time-away`} target="_blank" rel="noreferrer" data-vacp-lien={'ebay:' + l.id}>{tr(voulu ? 'ebp23.vac.absence' : 'ebp23.vac.absenceCouper')}</a>
                  <Bouton onClick={() => direFait('ebay', l.id)} attrs={{ 'data-vacp-dit': 'ebay:' + l.id }}>{tr('vacp.cestfait')}</Bouton></span>)
              : l.site === 'leboncoin' && l.relancer ? <Bouton onClick={() => relancerLbc(l.id)} attrs={{ 'data-vacp-lbc': l.id }}>{tr(voulu ? 'vacp.lbc.pause' : 'vacp.lbc.reprise')}</Bouton> : null;
            return <Rangee key={l.site + l.id} titre={titre} sousTitre={sous} sousLignes={2} pastille={<PastilleEtat etat={l.etat}/>} pied={pied}
              attrs={{ 'data-vacp-ligne': l.site + ':' + l.id, 'data-vacp-ligne-etat': l.etat }}/>;
          })}
        </Groupe>
        {sejour.message ? (
          <Groupe titre={tr('vacp.message')}>
            <Rangee titre={sejour.message} lignes={3} attrs={{ 'data-vacp-message-pose': '' }}
              pied={<Bouton icone={<Icon name="copy" size={16}/>} onClick={copier} attrs={{ 'data-vacp-copier': '' }}>{tr('vacp.message.copier')}</Bouton>}/>
          </Groupe>) : null}
        {P === 'parti'
          ? <Bouton variante="plein" icone={<Icon name="home" size={20}/>} indisponible={!!enCours} onClick={enCours ? undefined : () => setFeuille('retour')} attrs={{ 'data-vacp-rentrer': '', 'data-vacp-rappel-du-jour': rappel ? '1' : '0' }}>{tr('vacp.rentrer')}</Bouton>
          : <Bouton variante="teinte" onClick={nouveau} attrs={{ 'data-vacp-nouveau': '' }}>{tr('vacp.nouveau')}</Bouton>}
      </>)}
      <Pourquoi attrs={{ 'data-vacp-pourquoi': '' }}><p>{tr('vacp.pourquoi')}</p></Pourquoi>
      <Feuille ouverte={!!feuille} onFermer={() => setFeuille(null)} titre={feuille === 'retour' ? tr('vacp.conf.titreRetour') : tr('vacp.conf.titre')}
        attrs={{ 'data-vacp-feuille': feuille || '' }}
        pied={<Bouton variante="plein" onClick={feuille === 'retour' ? rentrer : partir} attrs={{ 'data-vacp-oui': feuille || '' }}>{feuille === 'retour' ? tr('vacp.conf.ouiRetour') : tr('vacp.conf.oui')}</Bouton>}>
        <Groupe attrs={{ 'data-vacp-conf': feuille || '' }}>
          {(feuille === 'retour' ? quoiRetour() : feuille ? quoiDepart() : []).map((x) => <Rangee key={x.cle} titre={x.t} lignes={3} attrs={{ 'data-vacp-conf-ligne': x.cle }}/>)}
        </Groupe>
        <p className="vrm-vacp-jamais" style={{ padding: '0 16px' }}>{tr('vacp.conf.jamais')}</p>
      </Feuille>
    </div>
  );
}

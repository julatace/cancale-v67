// ── src/favorisPilote/PiloteFavoris.jsx — LES MESSAGES AUX FAVORIS, PILOTÉS DEPUIS VRM (5 déc., ext. 5.560.0 `favorispilote`) ──
// Julien : « je veux aussi pouvoir contrôler depuis VRM les envois de messages aux favoris » ; aucun texte d'explication.
// Choisir, envoyer, suivre en direct (le favori en cours, n/N, l'état de chaque rangée, la pause de Vinted et son compte à
// rebours), Pause / Reprendre, Tout arrêter, Relancer les « Pas parti ». La règle : ./pilote.js (pure).
//
// L'app n'écrit JAMAIS à Vinted : chaque geste est UNE commande de la file « À distance » (`envoyerGeste` → `cmd_dist_*`),
// exécutée par l'extension de CE compte (ce navigateur, ou son ordinateur allumé) par les chemins de la fenêtre de vinted.fr
// et toutes ses gardes (15/h, 50/h, pause 429/403, arrêt au captcha, compte de l'onglet). Lancer et Relancer gardent SA
// confirmation (`favoris` : ADIST_CONFIRMER). La porte (`peutAgir`, geste `favorisPilote`) dit non ⇒ boutons visibles,
// éteints, UNE pastille de raison ; rien n'est déposé. Lectures : la file du serveur (GET) et l'aperçu (POST `apercu`,
// lecture seule) — jamais `lancer`, `suivant` ni `terminer` (audit-favoris-sans-vente).
import React from 'react';
import { tr, localeCourante } from '../i18n/index.js';
import { Icon, askConfirm, sbAuth, load } from '../App.jsx';
import { DuoCases, BoutonBlanc, Lab, VignetteV4, titreTaille } from '../natif/v4.jsx';   // (9 déc.) la maquette v4 21 au téléphone
import { ListeGroupee, LigneListe } from '../natif/v3.jsx';
import { Feuille } from '../natif/Feuille.jsx';
import { Groupe as GroupeNatif } from '../natif/Groupe.jsx';
import { Rangee as RangeeNatif } from '../natif/Rangee.jsx';
import { Actions } from '../natif/Actions.jsx';
import { useFaitsAgir, usePeutAgir, envoyerGeste, useSuiviCommande } from '../agir/porte.js';
import { issueTexte } from '../agir/Agir.jsx';   // (7 déc., revue n° 53) un geste refusé DIT pourquoi et quoi faire
import { requeteJsonBornee } from '../requeteJsonBornee.js';
import { relireSiVisible } from '../rythmeLectures.js';
import { vuePilote, rebours, heureCourte, PILOTE_MAX } from './pilote.js';
import './pilote.css';
import { useOrdinateur } from '../natif/Coque.jsx';
import FavorisTableau from './FavorisTableau.jsx';
import RobotAgent from './RobotAgent.jsx';   // (15 déc., `robotfavoris`) la phrase du robot de vinted.fr, dite ici aussi
import { lazySur } from '../chargementSur.js';
import { useFeuilleEtat } from '../reprise/useReprise.js';   // (15 déc., reprise-partout)
// (8 déc., ext. 5.580 `modelestirage`) SES modèles de messages (plusieurs, au hasard ; variables au curseur ; aperçu vrai).
const ModelesFavoris = lazySur(() => import('./ModelesFavoris.jsx'));   // un morceau qui rate : relancé, jamais un écran blanc (audit-ouverture)

const PAGE = 40;
const IcPause = () => <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true"><rect x="6.5" y="5" width="3.6" height="14" rx="1.2"/><rect x="13.9" y="5" width="3.6" height="14" rx="1.2"/></svg>;
const IcStop = () => <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true"><rect x="6" y="6" width="12" height="12" rx="2.2"/></svg>;
const euros = (n) => (n == null ? '' : `${Number(n).toLocaleString(localeCourante(), { minimumFractionDigits: Number.isInteger(n) ? 0 : 2, maximumFractionDigits: 2 })} €`);

async function lireFile(uid) {
  try {
    const r = await requeteJsonBornee(`/api/compte?mode=favoris&uid=${encodeURIComponent(uid)}`, { headers: sbAuth(), cache: 'no-store' }, 12000);
    return r.ok && r.json && r.json.vue ? r.json.vue : null;
  } catch (_) { return null; }
}
async function lireApercu(uid) {
  try {
    const r = await requeteJsonBornee(`/api/compte?mode=favoris&uid=${encodeURIComponent(uid)}`, { method: 'POST', headers: { ...sbAuth(), 'Content-Type': 'application/json' }, cache: 'no-store', body: JSON.stringify({ action: 'apercu' }) }, 20000);
    return r.ok && r.json && r.json.apercu ? r.json.apercu : null;
  } catch (_) { return null; }
}

// Le 1er favori de SA liste (l'ordre de l'aperçu : du plus récent au plus ancien) pour l'aperçu des modèles ; null sinon.
function premierFavori(apercu) {
  const l = apercu && Array.isArray(apercu.tous) && apercu.tous.length ? apercu.tous : apercu && Array.isArray(apercu.lus) ? apercu.lus : [];
  const x = l.find((y) => y && (y.pseudo || y.titre));
  if (!x) return null;
  return { pseudo: String(x.pseudo || ''), titre: String(x.titre || ''), prix: Number(x.prix) > 0 ? Number(x.prix) : null, offre: Number(x.offre) > 0 ? Number(x.offre) : null, marque: String(x.marque || ''), taille: String(x.taille || '') };
}

function Rangee({ l, coche, onCoche }) {
  const pastille = l.etat === 'envoye' ? <><span className="vfp-ic" aria-hidden="true">✓</span>{tr('fp.etat.envoye')}{l.heure ? <span className="vfp-heure">{' · ' + heureCourte(l.heure)}</span> : null}</>
    : l.etat === 'choisir' ? null : tr('fp.etat.' + l.etat);
  const Tag = l.cochable ? 'label' : 'div';
  return (
    <li className="vfp-rangee" data-fp-rangee={l.id} data-fp-etat={l.etat} data-fp-coche={l.cochable ? (coche ? 'oui' : 'non') : undefined}>
      <Tag className="vfp-rangee-in">
        {l.cochable ? <input type="checkbox" className="vfp-case" checked={!!coche} onChange={() => onCoche(l.id)} aria-label={l.titre || l.pseudo || l.id}/> : <span className="vfp-case-vide" aria-hidden="true"/>}
        <span className="vfp-photo" aria-hidden="true">{l.photo ? <img src={l.photo} alt="" loading="lazy" referrerPolicy="no-referrer"/> : <Icon name="heart" size={16}/>}</span>
        <span className="vfp-texte">
          <span className="vfp-titre">{l.titre || '—'}</span>
          <span className="vfp-sous">{[l.pseudo, euros(l.prix)].filter(Boolean).join(' · ')}</span>
        </span>
        {pastille ? <span className="vfp-pastille" data-fp-pastille={l.etat}>{pastille}</span> : null}
      </Tag>
    </li>
  );
}

// (9 déc., maquette v4 21) Depuis quand : « 12 min », « 2 h », « 3 j » (la date du favori LUE, sinon rien).
const depuis = (t, maintenant) => { if (!(t > 0)) return ''; const m = Math.max(0, Math.round((maintenant - t) / 60000)); return m < 60 ? tr('v4.fav.min', { n: m }) : m < 1440 ? tr('v4.fav.h', { n: Math.round(m / 60) }) : tr('v4.fav.j', { n: Math.round(m / 1440) }); };
const SEMAINE_MS = 7 * 86400000;

export default function PiloteFavoris({ comptes = [], uidInitial = '', v4 = false, feuilleV4 = false, fermerFeuilleV4 = null, piedFeuille = null }) {
  const faits = useFaitsAgir();
  const presences = faits ? faits.presences : undefined;
  const liste = (comptes || []).filter((c) => c && /^\d{1,20}$/.test(String(c.uid)));
  const [uidChoisi, setUid] = React.useState('');
  // Le compte : SON choix, sinon celui de l'onglet (Messages), sinon celui que mène un ordinateur allumé, sinon le premier.
  const uid = React.useMemo(() => {
    if (uidChoisi && liste.some((c) => String(c.uid) === uidChoisi)) return uidChoisi;
    if (uidInitial && liste.some((c) => String(c.uid) === String(uidInitial))) return String(uidInitial);
    const p = Array.isArray(presences) ? presences.find((x) => x && x.allume && x.favoris && liste.some((c) => String(c.uid) === x.favoris.uid)) : null;
    if (p) return p.favoris.uid;
    return liste[0] ? String(liste[0].uid) : '';
  }, [uidChoisi, uidInitial, liste.map((c) => c.uid).join(','), presences]);
  const porte = usePeutAgir('vinted', uid, 'favorisPilote', 'file');
  const [apercu, setApercu] = React.useState(undefined);
  const [vue, setVue] = React.useState(undefined);
  const [choix, setChoix] = React.useState(() => new Set());
  const [montre, setMontre] = React.useState(PAGE);
  const [maintenant, setMaintenant] = React.useState(Date.now());
  const [cmd, setCmd] = React.useState('');
  const [modelesOuverts, setModelesOuverts] = React.useState(false);
  // (7 déc., tableaux-de-bord) À l'ordinateur, les favoris en TABLEAU (./FavorisTableau.jsx) ; « Mis à jour il y a N min » = la
  // dernière lecture de l'aperçu ARRIVÉE (undefined : on lit · null : pas su).
  const ordinateur = useOrdinateur();
  const [luLe, setLuLe] = React.useState(undefined);
  const [refus, setRefus] = React.useState(null);   // (7 déc., revue n° 53) le dernier geste REFUSÉ : sa raison, dite
  const suivi = useSuiviCommande(cmd);
  // (15 déc., reprise-partout) Le compte choisi et l'envoi SUIVI reviennent après un rechargement : la commande est RELUE dans la
  // file (`useSuiviCommande`), jamais redéposée.
  const listeIds = liste.map((c) => String(c.uid)).join(',');
  useFeuilleEtat('favoris', uid && (uidChoisi || cmd) ? { uid: String(uid), cmd: cmd || '' } : null, (p) => {
    if (!listeIds.split(',').includes(p.uid)) return false;
    setUid(p.uid); if (p.cmd) setCmd(p.cmd); return true; }, { pret: liste.length > 0 });

  // ⚠️ (7 déc., lot reglages-donnees) Le compte AFFICHÉ, lu après chaque attente : une réponse arrivée pour l'ANCIEN compte
  //    (il a touché une autre pastille entre-temps) est jetée — jamais les favoris d'un compte sous le nom d'un autre.
  const uidRef = React.useRef(uid);
  uidRef.current = uid;
  const relireFile = React.useCallback(async () => { if (!uid) return; const pour = uid; const v = await lireFile(pour); if (uidRef.current !== pour) return; setVue((x) => (v === null && x ? x : v)); }, [uid]);
  const relireApercu = React.useCallback(async () => { if (!uid) return; const pour = uid; const a = await lireApercu(pour); if (uidRef.current !== pour) return; setApercu((x) => (a === null && x ? x : a)); setLuLe((t) => (a === null ? (t === undefined ? null : t) : Date.now())); }, [uid]);
  React.useEffect(() => { setApercu(undefined); setVue(undefined); setChoix(new Set()); setMontre(PAGE); setLuLe(undefined); setRefus(null); relireFile(); relireApercu(); }, [uid, relireFile, relireApercu]);

  const p = vuePilote({ apercu, vue, presences, uid, porte, choix, maintenant });
  // En direct : la file relue toutes les 8 s pendant un envoi (écran visible), 60 s sinon ; tout de suite quand la présence
  // de l'ordinateur change (un favori parti, une pause posée) ; l'aperçu relu à la fin d'un envoi.
  const actif = p.actif;
  React.useEffect(() => relireSiVisible(relireFile, actif ? 8000 : 60000), [relireFile, actif]);
  React.useEffect(() => relireSiVisible(relireApercu, 120000), [relireApercu]);
  const sigLive = p.live ? [p.live.maj, p.live.fait, p.live.cours, p.live.pause, p.live.actif, p.live.vintedJusqua].join('|') : '';
  React.useEffect(() => { if (sigLive) relireFile(); }, [sigLive, relireFile]);
  const avantActif = React.useRef(actif);
  React.useEffect(() => { if (avantActif.current && !actif) relireApercu(); avantActif.current = actif; }, [actif, relireApercu]);
  React.useEffect(() => { if (!p.jusqua && !actif) return undefined; const t = setInterval(() => setMaintenant(Date.now()), 1000); return () => clearInterval(t); }, [p.jusqua, actif]);
  React.useEffect(() => { if (suivi && ['fait', 'refuse', 'incertain', 'perimee'].includes(suivi.etat)) { relireFile(); setTimeout(relireApercu, 1500); } }, [suivi && suivi.etat]);   // eslint-disable-line react-hooks/exhaustive-deps

  const basculer = (id) => setChoix((s) => { const n = new Set(s); if (n.has(id)) n.delete(id); else if (n.size < PILOTE_MAX) n.add(id); return n; });
  // Le tableau coche par paquets (Maj + clic, « tout cocher ») : la MÊME borne de 15, dans l'ordre reçu.
  const cocher = (ids, on) => setChoix((s) => { const n = new Set(s); for (const id of ids) { if (!on) n.delete(id); else if (n.size < PILOTE_MAX) n.add(id); } return n; });
  // UN geste = UNE commande (la porte relue au moment du geste, `envoyerGeste` ; un double toucher ne double rien).
  const deposer = async (distGeste, args, confirme = false) => {
    const r = await envoyerGeste({ site: 'vinted', compte: uid, geste: distGeste === 'favoris' ? 'favoris' : 'favorisPilote', distGeste, args, confirme });
    // (7 déc., revue n° 53) Refusé (extension partie, base qui refuse, déjà en file) : la raison et le geste DITS sous les
    // boutons — jamais un écran figé qui laisse croire que l'envoi (ou l'arrêt) est fait. « Déjà en file » ⇒ on suit CETTE commande.
    if (r && r.ok) { setRefus(null); setCmd(r.id); setTimeout(relireFile, 2500); }
    else if (r && r.raison === 'deja' && r.id) { setRefus(null); setCmd(r.id); }
    else setRefus({ ...(r || { ok: false, raison: 'base' }), quoi: distGeste === 'favoris' ? 'envoyer' : String((args && args.quoi) || '') });
    return r;
  };
  const lancer = async (ids, cle) => {
    const pour = uid;
    const ok = await askConfirm({ title: tr(cle, { n: ids.length }), ok: tr('fp.confirmer.oui'), cancel: tr('fp.confirmer.non') });
    if (!ok || uidRef.current !== pour) return;   // (7 déc.) le compte a changé pendant la question : rien ne part
    const r = await deposer('favoris', { ids }, true);
    if (r && r.ok) setChoix(new Set());
  };
  const g = p.gestes;
  const actions = [
    { cle: 'envoyer', plein: g.envoyer.permis, icone: <Icon name="send" size={18}/>, libelle: g.envoyer.n ? tr('fp.envoyerN', { n: g.envoyer.n }) : tr('fp.envoyer'), indisponible: !g.envoyer.permis,
      onClick: () => lancer(p.choisis, 'fp.confirmer.envoyer'), attrs: { 'data-fp-geste': 'envoyer', 'data-fp-permis': g.envoyer.permis ? 'oui' : 'non' } },
    g.reprendre.visible
      ? { cle: 'reprendre', icone: <Icon name="play" size={18}/>, libelle: tr('fp.reprendre'), indisponible: !g.reprendre.permis, onClick: () => deposer('favorisPilote', { quoi: 'reprendre' }), attrs: { 'data-fp-geste': 'reprendre', 'data-fp-permis': g.reprendre.permis ? 'oui' : 'non' } }
      : { cle: 'pause', icone: <IcPause/>, libelle: tr('fp.pause'), indisponible: !g.pause.permis, onClick: () => deposer('favorisPilote', { quoi: 'pause' }), attrs: { 'data-fp-geste': 'pause', 'data-fp-permis': g.pause.permis ? 'oui' : 'non' } },
    { cle: 'arreter', icone: <IcStop/>, libelle: tr('fp.arreter'), indisponible: !g.arreter.permis, onClick: () => deposer('favorisPilote', { quoi: 'arreter' }), attrs: { 'data-fp-geste': 'arreter', 'data-fp-permis': g.arreter.permis ? 'oui' : 'non' } },
    g.relancer.visible ? { cle: 'relancer', icone: <Icon name="sync" size={18}/>, libelle: tr('fp.relancerN', { n: g.relancer.n }), indisponible: !g.relancer.permis,
      onClick: () => lancer(p.relance, 'fp.confirmer.relancer'), attrs: { 'data-fp-geste': 'relancer', 'data-fp-permis': g.relancer.permis ? 'oui' : 'non' } } : null,
  ];
  const etatTexte = p.etat === 'vinted' ? <><IcPause/>{tr('fp.tete.vinted', { heure: heureCourte(p.jusqua) })}</>
    : p.etat === 'pause' ? <><IcPause/>{tr('fp.tete.pause')}</>
    : p.etat === 'pauseApres' ? <><IcPause/>{tr('fp.tete.pauseApres')}</>
    : p.etat === 'prochain' ? <><Icon name="clock" size={15}/>{tr('fp.tete.prochain')}</>
    : p.etat === 'rien' ? null : tr('fp.tete.' + p.etat);
  const enCommande = suivi && ['attente', 'pris'].includes(suivi.etat);
  const lignes = p.lignes.slice(0, montre);
  if (v4 && !ordinateur) {
    // ⚠️⚠️ (9 déc., maquette v4 21 VALIDÉE) Au téléphone : deux cases (favoris reçus cette semaine · écrits), LE bouton blanc
    // « Écrire à N personnes », la liste « À écrire ». Le bouton écrit à SA sélection (toucher une rangée la coche), sinon aux
    // premiers de la liste (15 au plus, PILOTE_MAX) — toujours après SA confirmation, par la même commande (`lancer`) ; la porte
    // dit non ⇒ le bouton est là, éteint. Le reste (compte, état de l'envoi, Pause, Arrêter, Relancer, modèles, mode automatique)
    // est dans la feuille du « ⋯ ».
    const aEcrire = p.lignes.filter((l) => l.cochable);
    const cibles = p.choisis.length ? p.choisis : aEcrire.slice(0, PILOTE_MAX).map((l) => l.id);
    const nSemaine = p.lecture ? undefined : p.pasSu ? null : p.lignes.filter((l) => l.recu && maintenant - l.recu <= SEMAINE_MS).length;
    const nEcrits = p.lecture ? undefined : p.pasSu ? null : p.lignes.filter((l) => l.etat === 'envoye').length;
    const nums = (() => { try { return load('vinted_annonce_numeros', {}) || {}; } catch (_) { return {}; } })();
    const peutEcrire = !!(p.porte === '' && cibles.length);
    const vus = aEcrire.slice(0, montre);
    return (
      <section className="vfp vfp-v4" data-favoris-pilote={uid} data-fp-etat={p.etat} data-fp-porte={p.porte || 'ok'} data-fp-lecture={p.lecture ? 'oui' : 'non'} aria-busy={p.lecture ? 'true' : undefined}>
        <DuoCases cases={[{ cle: 'semaine', valeur: nSemaine, libelle: tr('v4.fav.semaine'), attrs: { 'data-fp-v4-case': 'semaine' } }, { cle: 'ecrits', valeur: nEcrits, libelle: tr('v4.fav.ecrits'), attrs: { 'data-fp-v4-case': 'ecrits' } }]}/>
        <BoutonBlanc icone={<Icon name="send" size={19}/>} onClick={peutEcrire ? () => lancer(cibles, 'fp.confirmer.envoyer') : null}
          attrs={{ 'data-fp-geste': 'envoyer', 'data-fp-permis': peutEcrire ? 'oui' : 'non', 'data-fp-v4-ecrire': String(cibles.length) }}>{cibles.length ? tr('v4.fav.ecrire', { n: cibles.length }) : tr('fp.envoyer')}</BoutonBlanc>
        {/* (14 déc., simplifier 2) Un bouton éteint reste FINI (contour, texte lisible : pilote.css) et dit pourquoi, en une ligne courte. */}
        {!peutEcrire && !p.lecture ? <p className="vfp-v4-raison" data-fp-raison={p.porte || (p.pasSu ? 'passu' : 'personne')}>{p.porte ? tr('fp.raison.' + p.porte) : p.pasSu ? tr('v4.fav.pasLus') : tr('v4.fav.personne')}</p> : null}
        <RobotAgent presences={presences} uid={uid} Icon={Icon}/>
        {/* (14 déc., simplifier) Le titre « À écrire » ne se pose que sur une liste (ou pendant sa lecture) : jamais sur du vide. */}
        {vus.length || p.lecture ? <Lab>{tr('v4.fav.aEcrire')}</Lab> : null}
        {p.lecture && !vus.length ? <ListeGroupee attrs={{ 'data-fp-v4-squelette': '', 'aria-hidden': 'true' }}>{[0, 1, 2].map((i) => <LigneListe key={i} image={<VignetteV4/>} titre={<span className="n-v4-os n-v4-os-sous"/>} sous={<span className="n-v4-os n-v4-os-sous"/>}/>)}</ListeGroupee>
          : vus.length ? <ListeGroupee attrs={{ 'data-fp-liste': '' }}>{vus.map((l) => {
            const num = (nums[l.itemId] && nums[l.itemId].numero) || '';
            const remise = l.offre && l.prix ? Math.round((1 - l.offre / l.prix) * 100) : null;
            const coche = choix.has(l.id);
            return <LigneListe key={l.id} className={coche ? 'is-choisie' : undefined} image={<VignetteV4 src={l.photo}/>} titre={l.titre ? titreTaille(l.titre, l.taille) : '—'}
              sous={<>{num ? <span className="n-v3-n" data-fp-v4-num="">{num}</span> : null}<span>{[l.pseudo, depuis(l.recu, maintenant)].filter(Boolean).join(' · ')}</span></>}
              valeur={<span className="vfp-v4-val"><b>{euros(l.prix)}</b>{remise > 0 ? <small>{'−' + remise + ' %'}</small> : null}</span>}
              onClick={() => basculer(l.id)} attrs={{ 'data-fp-rangee': l.id, 'data-fp-etat': l.etat, 'data-fp-coche': coche ? 'oui' : 'non' }} attrsCorps={{ 'aria-pressed': coche ? 'true' : 'false' }}/>;
          })}</ListeGroupee> : null}
        {aEcrire.length > montre ? <button type="button" className="vfp-plus" data-fp-plus="" onClick={() => setMontre((m) => m + PAGE)}>{tr('fp.plus', { n: aEcrire.length - montre })}</button> : null}
        <Feuille ouverte={!!feuilleV4} onFermer={() => fermerFeuilleV4 && fermerFeuilleV4()} titre={tr('menu.favorisCourt')} detente="moitie" detentes={['moitie', 'pleine']} attrs={{ 'data-fp-v4-feuille': '' }}>
          {liste.length > 1 ? (
            <div className="vfp-comptes" role="group" aria-label={tr('fp.comptes')}>
              {liste.map((c) => <button key={c.uid} type="button" className="vfp-compte" aria-pressed={String(c.uid) === uid} data-fp-compte={c.uid} onClick={() => setUid(String(c.uid))}>{c.nom || c.uid}</button>)}
            </div>
          ) : null}
          <div className="vfp-tete" role="status" aria-live="polite">
            {/* (15 déc., revue parfaite C) Favoris pas lus (ou en lecture) : jamais « 0 à contacter » — « rien lu » ne vaut pas « rien » (§5). */}
            {p.total || !(p.pasSu || p.lecture) ? <span className="vfp-pilule vfp-compteur" data-fp-compteur={`${p.fait}/${p.total}`}>{p.total ? tr('fp.compteur', { fait: p.fait, n: p.total }) : tr('fp.compteurVide', { n: p.cochables })}</span> : null}
            {etatTexte ? <span className="vfp-pilule" data-fp-tete={p.etat}>{etatTexte}</span> : null}
            {p.jusqua > maintenant ? <span className="vfp-pilule vfp-rebours" data-fp-rebours="">{rebours(p.jusqua - maintenant)}</span> : null}
            {enCommande ? <span className="vfp-pilule" data-fp-commande={suivi.etat}><span className="vfp-roue" aria-hidden="true"/>{tr('fp.commande.' + suivi.etat)}</span> : null}
            {suivi && suivi.etat === 'refuse' ? <span className="vfp-pilule" data-fp-commande="refuse">{tr('fp.commande.refuse')}</span> : null}
            {p.porte ? <span className="vfp-pilule" data-fp-raison={p.porte}>{tr('fp.raison.' + p.porte)}</span> : null}
          </div>
          <Actions elements={actions.filter((a) => a && a.cle !== 'envoyer')} className="vfp-actions"/>
          <button type="button" className="vfp-compte vfm-ouvrir" aria-expanded={modelesOuverts} aria-pressed={modelesOuverts} data-fpm-ouvrir="" onClick={() => setModelesOuverts((o) => !o)}>
            <Icon name="chat" size={16}/>{tr('fpm.ouvrir')}
          </button>
          {modelesOuverts ? <React.Suspense fallback={<div className="vfm vfm-squelette" aria-hidden="true"/>}><ModelesFavoris uid={uid} favori={premierFavori(apercu)}/></React.Suspense> : null}
          {piedFeuille}
          <GroupeNatif>
            <RangeeNatif titre={tr('v4.menu')} icone={<Icon name="grid" size={20}/>} fin="chevron" onClick={() => { if (fermerFeuilleV4) fermerFeuilleV4(); try { window.dispatchEvent(new CustomEvent('vrm:v4-menu')); } catch (_) {} }} attrs={{ 'data-fp-v4-menu': '' }}/>
          </GroupeNatif>
        </Feuille>
      </section>
    );
  }
  const comptesNoeud = liste.length > 1 ? (
    <div className="vfp-comptes" role="group" aria-label={tr('fp.comptes')}>
      {liste.map((c) => (
        <button key={c.uid} type="button" className="vfp-compte" aria-pressed={String(c.uid) === uid} data-fp-compte={c.uid} onClick={() => setUid(String(c.uid))}>{c.nom || c.uid}</button>
      ))}
    </div>
  ) : null;
  // L'état de l'envoi : seulement s'il y en a un (au téléphone d'avant, le compteur vide reste) ; la raison d'un geste éteint, UNE fois.
  const etatNoeud = (
    <div className="vfp-tete" role="status" aria-live="polite">
      {p.total || (!ordinateur && !(p.pasSu || p.lecture)) ? <span className="vfp-pilule vfp-compteur" data-fp-compteur={`${p.fait}/${p.total}`}>{p.total ? tr('fp.compteur', { fait: p.fait, n: p.total }) : tr('fp.compteurVide', { n: p.cochables })}</span> : null}
      {etatTexte ? <span className="vfp-pilule" data-fp-tete={p.etat}>{etatTexte}</span> : null}
      {p.jusqua > maintenant ? <span className="vfp-pilule vfp-rebours" data-fp-rebours="">{rebours(p.jusqua - maintenant)}</span> : null}
      {enCommande ? <span className="vfp-pilule" data-fp-commande={suivi.etat}><span className="vfp-roue" aria-hidden="true"/>{tr('fp.commande.' + suivi.etat)}</span> : null}
      {suivi && suivi.etat === 'refuse' ? <span className="vfp-pilule" data-fp-commande="refuse">{tr('fp.commande.refuse')}</span> : null}
      {p.porte ? <span className="vfp-pilule vfp-raison" data-fp-raison={p.porte}><Icon name="alert" size={14}/>{tr('fp.raison.' + p.porte)}</span> : null}
    </div>
  );
  const gestesNoeud = <Actions elements={[...actions, { cle: 'modeles', icone: <Icon name="chat" size={18}/>, libelle: tr('fpm.ouvrir'), onClick: () => setModelesOuverts((o) => !o),
    attrs: { 'data-fpm-ouvrir': '', 'aria-expanded': modelesOuverts ? 'true' : 'false' } }]} className="vfp-actions" attrs={{ 'data-fp-gestes': '' }}/>;
  const refusNoeud = refus ? <p className="vfp-refus" role="alert" data-fp-refus={refus.raison || 'non'} data-fp-refus-geste={refus.quoi}><Icon name="alert" size={14}/><span>{tr('popups.fp.refus.' + (['envoyer', 'pause', 'reprendre', 'arreter'].includes(refus.quoi) ? refus.quoi : 'envoyer'))} {issueTexte(refus)}</span></p> : null;
  const modelesNoeud = modelesOuverts ? <React.Suspense fallback={<div className="vfm vfm-squelette" aria-hidden="true"/>}>
    <ModelesFavoris uid={uid} favori={premierFavori(apercu)}/>
  </React.Suspense> : null;
  const robotNoeud = RobotAgent({ presences, uid, Icon }) ? <RobotAgent presences={presences} uid={uid} Icon={Icon}/> : null;
  if (ordinateur) {
    // ⚠️ (14 déc., simplifier 2 — Julien : « corrige absolument tout ce que tu vois ») À l'ordinateur, UNE tête : la rangée des comptes
    // (l'état de l'envoi et la raison d'un geste éteint au bout, à droite), puis LA barre d'outils du tableau — « Choisir une action »,
    // la recherche, la période, et les gestes (Envoyer · Pause · Tout arrêter · Messages) à droite, sur la même ligne. Plus de
    // rangées empilées. Le refus d'un geste et les modèles s'ouvrent sous la tête.
    return (
      <section className="vfp vfp-ordi" data-favoris-pilote={uid} data-fp-etat={p.etat} data-fp-porte={p.porte || 'ok'} data-fp-lecture={p.lecture ? 'oui' : 'non'} aria-busy={p.lecture ? 'true' : undefined}>
        <div className="vfp-ligne-comptes">{comptesNoeud}<span className="vfp-espace"/>{etatNoeud}</div>
        <FavorisTableau vue={p} choix={choix} onCocher={cocher} onRepondre={(ids) => lancer(ids, 'fp.confirmer.envoyer')} majLe={luLe}
          onRafraichir={() => { relireFile(); relireApercu(); }} Icon={Icon} outils={gestesNoeud} haut={robotNoeud || refusNoeud || modelesNoeud ? <div className="vfp-sous-tete">{robotNoeud}{refusNoeud}{modelesNoeud}</div> : null}/>
      </section>
    );
  }
  return (
    <section className="vfp" data-favoris-pilote={uid} data-fp-etat={p.etat} data-fp-porte={p.porte || 'ok'} data-fp-lecture={p.lecture ? 'oui' : 'non'} aria-busy={p.lecture ? 'true' : undefined}>
      {comptesNoeud}
      {etatNoeud}
      {robotNoeud}
      <div className="vfp-gestes">{gestesNoeud}{refusNoeud}</div>
      {modelesNoeud}
      {p.pasSu && !p.lignes.length ? <div className="vfp-vide" data-fp-vide="passu"><Icon name="cloudOff" size={18}/><span className="vfp-pilule">—</span></div> : null}
      {p.lecture && !p.lignes.length ? <ul className="vfp-liste vfp-squelette" aria-hidden="true">{[0, 1, 2].map((i) => <li key={i} className="vfp-rangee"><span className="vfp-rangee-in"/></li>)}</ul> : null}
      {!p.lecture && !p.pasSu && !p.lignes.length ? <div className="vfp-vide" data-fp-vide="rien"><Icon name="heart" size={18}/><span className="vfp-pilule">0</span></div> : null}
      {lignes.length ? <ul className="vfp-liste" data-fp-liste="">{lignes.map((l) => <Rangee key={l.id} l={l} coche={choix.has(l.id)} onCoche={basculer}/>)}</ul> : null}
      {p.lignes.length > montre ? <button type="button" className="vfp-plus" data-fp-plus="" onClick={() => setMontre((m) => m + PAGE)}>{tr('fp.plus', { n: p.lignes.length - montre })}</button> : null}
    </section>
  );
}

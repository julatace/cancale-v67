// ════════════════════════════════════════════════════════════════════════════
//  « CLOUD » — les annonces gardées dans VRM, et « Remettre en vente » en un toucher (22 déc. 2026, chantier `cloud-annonces`)
// ════════════════════════════════════════════════════════════════════════════
// Règles : src/cloud/cloud.js (états par IDENTITÉ, geste permis par état). Ici le rendu seulement :
//   · une phrase, le nombre d'annonces gardées, le reste sous « Pourquoi ? » (CLAUDE.md §7) ;
//   · trois vues : « À remettre » (revenues, vendues, plus en ligne) · « Tout » · « En ligne » ; une recherche ;
//   · un groupe par compte (le logo du site, le nom du compte), une rangée par annonce : photo, titre, prix, son état, le N° ;
//   · le bouton de la rangée : « Remettre en vente » (revenue, vendue : la porte `remettreEnVente`, SA confirmation, l'avertissement
//     une fois pour une vendue) · « À la main » (plus en ligne : « Republier à la main » depuis ce coffre) · rien sinon ;
//     l'extension ne peut pas agir ⇒ le bouton éteint ET la raison (`texteRaison`), jamais un toucher où rien ne se passe ;
//   · après l'envoi : l'état RELU de SA commande (en file · en cours · faite · refusée + raison) — jamais « faite » supposée ;
//   · toucher la rangée ⇒ l'article : ses photos et sa description, lues À LA DEMANDE (une ligne), jamais pour toute la liste.
// Lecture ratée ⇒ « — » et la raison (pas su ≠ rien). Rien n'écrit dans la base d'ici.
// Audit : scripts/audit-cloud-annonces.cjs · banc : scripts/bancs/cloud-annonces.cjs.
import React from 'react';
import { tr, date } from '../i18n/index.js';
import { Feuille, Groupe, Rangee, Vignette, Plaque, Bouton, Pourquoi, Segmente, ChampRecherche, LogoSite, Vide, TIRET } from '../natif/index.js';
import { useJugerCibles, envoyerGeste, useSuiviCommande, dire } from '../agir/porte.js';
import { texteRaison } from '../agir/Agir.jsx';
import './cloud.css';   // (23 déc., budget de vitesse) ses styles viennent avec elle
import { REQUETE_CLOUD, requeteDescription, ligneCloud, listeCloud, parCompte, comptesCloud, republications, commandeRemise, ventesParAnnonce, dejaAverti, noterAverti, FILTRES_CLOUD } from './cloud.js';

export const Z_CLOUD = 19000;

export function useLignesCloud(lireTout, ouverte) {
  const [lignes, setLignes] = React.useState(undefined);   // undefined lecture · null pas su · [] lu
  const [tick, setTick] = React.useState(0);
  React.useEffect(() => {
    if (!ouverte) return undefined;
    if (typeof lireTout !== 'function') { setLignes(null); return undefined; }
    let vivant = true;
    lireTout(REQUETE_CLOUD, { strict: true })
      .then((r) => { if (vivant) setLignes(Array.isArray(r) ? r.map(ligneCloud).filter(Boolean) : null); }, () => { if (vivant) setLignes(null); });
    return () => { vivant = false; };
  }, [lireTout, ouverte, tick]);
  React.useEffect(() => {
    const f = (e) => { const d = e && e.detail; if (d && d.type === 'maj' && (d.quoi === 'repub' || d.quoi === 'brouillons')) setTick((t) => t + 1); };
    window.addEventListener('vrm:ext', f);
    return () => window.removeEventListener('vrm:ext', f);
  }, []);
  return { lignes, relire: () => setTick((t) => t + 1) };
}

const libelleEtat = (e) => tr('cloud.etat.' + e);

// L'état relu de SA commande, sur la rangée.
function EtatEnvoi({ cmd }) {
  const vue = useSuiviCommande(cmd);
  const etat = vue === undefined ? 'attente' : (!vue || typeof vue !== 'object' || vue.absente) ? 'passu' : (vue.etat === 'annulee' ? 'refuse' : vue.etat);
  const raison = vue && typeof vue === 'object' && etat === 'refuse' && vue.raison ? String(vue.raison) : '';
  return <span data-cloud-suivi={etat}>{tr('cloud.suivi.' + (['attente', 'pris', 'fait', 'refuse', 'incertain', 'perimee'].includes(etat) ? etat : 'passu'))}{raison ? ' · ' + raison : ''}</span>;
}

// La raison d'un bouton éteint. Une version « 9999.0.0 » veut dire : aucune extension servie ne sait encore le faire
// (`capExigee`) — on le dit tel quel, jamais « installe la 9999.0.0 ».
const raisonRemise = (v) => (v && v.raison === 'retard' && v.vars && v.vars.attendue === '9999.0.0' ? tr('cloud.extAVenir') : texteRaison(v));

function BoutonRemise({ l, onRemettre, onMain, envoi }) {
  const j = useJugerCibles([{ site: 'vinted', compte: l.compte }], 'remettreEnVente');
  if (l.remise.voie === 'main') {
    return <Bouton variante="teinte" ajuste onClick={() => onMain(l)} attrs={{ 'data-cloud-main': l.cle }}>{tr('cloud.aLaMain')}</Bouton>;
  }
  if (l.remise.voie !== 'auto') return null;
  const ok = j.ok && !envoi;
  return (
    <Bouton variante="teinte" ajuste indisponible={!ok} raison={!j.ok ? raisonRemise(j.verdict) : ''} onClick={ok ? () => onRemettre(l) : null}
      attrs={{ 'data-cloud-remettre': l.cle, ...(ok ? {} : { 'data-agir': 'lecture' }) }}>{tr('cloud.remettre')}</Bouton>
  );
}

function LigneCloud({ l, euros, onRemettre, onMain, onOuvrir, envoi }) {
  const j = useJugerCibles([{ site: 'vinted', compte: l.compte }], 'remettreEnVente');
  const sous = [l.prix != null && euros ? euros(l.prix) : '', libelleEtat(l.etat)].filter(Boolean).join(' · ');
  const note = envoi ? <EtatEnvoi cmd={envoi}/> : '';
  return (
    <Rangee titre={l.titre || tr('cloud.sansTitre')} lignes={2} sousTitre={sous} note={note}
      vignette={<Vignette src={l.photo} alt="" taille={44}/>} plaque={l.num ? <Plaque numero={l.num}/> : null}
      onClick={() => onOuvrir(l)}
      // Le geste dans le PIED (jamais un bouton dans le bouton de la rangée, qui ouvre la fiche).
      pied={l.remise.voie === 'auto' || l.remise.voie === 'main' ? <BoutonRemise l={l} onRemettre={onRemettre} onMain={onMain} envoi={envoi}/> : null}
      attrs={{ 'data-cloud-ligne': l.cle, 'data-cloud-etat': l.etat, 'data-cloud-voie': l.remise.voie || '' }}/>
  );
}

// L'article : ses photos et sa description, lues pour CETTE annonce seulement.
function FicheCloud({ l, lireTout, euros, onFermer, onRemettre, onMain, envoi }) {
  const [plus, setPlus] = React.useState(undefined);
  React.useEffect(() => {
    if (!l || typeof lireTout !== 'function') return undefined;
    let vivant = true; setPlus(undefined);
    lireTout(requeteDescription(l.compte, l.id), { strict: true }).then((r) => {
      if (!vivant) return;
      const x = Array.isArray(r) && r[0] ? r[0] : null;
      setPlus(Array.isArray(r) ? { desc: x && typeof x.d === 'string' ? x.d : '', photos: x && Array.isArray(x.photos) ? x.photos.filter((u) => typeof u === 'string' && /^https:\/\//i.test(u)).slice(0, 20) : [] } : null);
    }, () => { if (vivant) setPlus(null); });
    return () => { vivant = false; };
  }, [l, lireTout]);
  if (!l) return null;
  const attributs = [l.marque, l.taille, l.etatArticle].filter(Boolean).join(' · ');
  return (
    <Feuille ouverte onFermer={onFermer} titre={l.titre || tr('cloud.sansTitre')} detente="grande" z={Z_CLOUD + 10} attrs={{ 'data-cloud-fiche': l.cle }}>
      {/* Les photos gardées (lues pour CETTE annonce) ; aucune adresse lue ⇒ pas de bandeau vide. */}
      {(() => { const ph = plus && plus.photos && plus.photos.length ? plus.photos : (l.photo ? [l.photo] : []); return ph.length ? (
        <Groupe titre={tr('cloud.fiche.photos', { n: Math.max(l.nPhotos || 0, ph.length) })}>
          <div className="vrm-cloud-photos" data-cloud-photos={String(ph.length)}>
            {ph.map((u, i) => <Vignette key={u + i} src={u} alt="" taille={64}/>)}
          </div>
        </Groupe>) : null; })()}
      <Groupe titre={tr('cloud.fiche.annonce')}>
        <Rangee titre={tr('cloud.fiche.prix')} valeur={l.prix != null && euros ? euros(l.prix) : TIRET}/>
        <Rangee titre={tr('cloud.fiche.attributs')} valeur={attributs || TIRET}/>
        <Rangee titre={tr('cloud.fiche.etat')} valeur={libelleEtat(l.etat)} note={envoi ? <EtatEnvoi cmd={envoi}/> : ''}/>
        {l.gardeeLe ? <Rangee titre={tr('cloud.fiche.gardee')} valeur={date(l.gardeeLe)}/> : null}
      </Groupe>
      <Groupe titre={tr('cloud.fiche.description')}>
        <p className="vrm-cloud-desc" data-cloud-desc={plus === undefined ? 'lecture' : plus === null ? 'passu' : (plus.desc ? 'lue' : 'vide')}>
          {plus === undefined ? TIRET : plus === null ? tr('cloud.fiche.descPasSu') : (plus.desc || tr('cloud.fiche.descVide'))}
        </p>
      </Groupe>
      <div className="vrm-cloud-fiche-action"><BoutonRemise l={l} onRemettre={onRemettre} onMain={onMain} envoi={envoi}/></div>
    </Feuille>
  );
}

// `lireTout`, `askConfirm`, `euros`, `nomCompte(uid)`, `presentes` (Set | null), `ventes` (Map), `numeroDe(id)`, `ecarte(uid)`,
// `onMain(l)` (« Republier à la main » depuis le coffre) : les outils et les faits de l'écran Annonces (aucun import d'App.jsx).
export function FeuilleCloud({ ouverte = true, onFermer, lireTout, askConfirm, euros = null, nomCompte = null, presentes = null, ventes: ventesDonnees = null, ventesLues = null, regleVentes = null, numeroDe = null, ecarte = null, onMain = null }) {
  const { lignes } = useLignesCloud(lireTout, ouverte);
  const [filtre, setFiltre] = React.useState('remettre');
  const [cherche, setCherche] = React.useState('');
  const [fiche, setFiche] = React.useState(null);
  const [envois, setEnvois] = React.useState(() => ({}));
  const recrees = React.useMemo(() => republications(lignes || []), [lignes]);
  // (23 déc., budget de vitesse) Les ventes par IDENTITÉ se calculent ICI (`ventesParAnnonce`, la même règle), sur les ventes lues et
  // la règle que passe Annonces — src/cloud/cloud.js ne charge qu'avec la feuille. `ventes` (une Map déjà faite) reste accepté.
  const ventes = React.useMemo(() => (ventesDonnees instanceof Map ? ventesDonnees
    : Array.isArray(ventesLues) && regleVentes ? ventesParAnnonce(ventesLues, regleVentes) : ventesDonnees),
    [ventesDonnees, ventesLues, regleVentes]);
  const ctx = { presentes, ventes, recrees, ecarte };
  const liste = React.useMemo(() => (Array.isArray(lignes) ? listeCloud(lignes, { ...ctx, filtre, cherche, numeroDe }) : null),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [lignes, presentes, ventes, recrees, filtre, cherche, numeroDe, ecarte]);
  const n = React.useMemo(() => (Array.isArray(lignes) ? comptesCloud(lignes, ctx) : null),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [lignes, presentes, ventes, recrees, ecarte]);
  const nGardees = Array.isArray(lignes) ? lignes.filter((l) => !(typeof ecarte === 'function' && ecarte(l.compte))).length : null;

  const remettre = async (l) => {
    const c = commandeRemise(l);
    if (!c) return;
    const avertir = l.remise.avertir && !dejaAverti();
    const oui = typeof askConfirm === 'function' ? await askConfirm({
      title: tr('cloud.confirmer.titre'),
      desc: [tr('cloud.confirmer.desc'), avertir ? tr('cloud.confirmer.avertir') : ''].filter(Boolean).join('\n\n'),
      ok: tr('cloud.confirmer.oui'),
    }).catch(() => false) : false;
    if (!oui) return;
    if (avertir) noterAverti();
    const r = await envoyerGeste({ ...c, confirme: true });
    if (r && r.ok) { setEnvois((e) => ({ ...e, [l.cle]: r.id || 'envoye' })); dire(tr('agir.envoi.ici')); return; }
    const t = r && r.verdict ? texteRaison(r.verdict) : (r && r.raison === 'deja' ? tr('cloud.deja') : '');
    if (t) dire(t);
  };
  const main = (l) => { if (typeof onMain === 'function') { setFiche(null); onMain(l); } };

  const options = FILTRES_CLOUD.map((k) => ({ cle: k, libelle: tr('cloud.filtre.' + k), n: n ? (k === 'remettre' ? n.revenue + n.vendue + n.absente : k === 'en-ligne' ? n['en-ligne'] : n.total) : undefined }));
  const groupes = liste ? parCompte(liste) : [];
  return (
    <Feuille ouverte={ouverte} onFermer={onFermer} titre={tr('cloud.titre')} detente="pleine" z={Z_CLOUD} attrs={{ 'data-cloud': lignes === undefined ? 'lecture' : lignes === null ? 'passu' : String(lignes.length), 'data-cloud-presentes': presentes instanceof Set ? 'lu' : 'passu' }}>
      <p className="vrm-cloud-phrase" data-cloud-n={nGardees == null ? '' : String(nGardees)}>
        {nGardees == null ? (lignes === undefined ? TIRET : tr('cloud.passu')) : tr('cloud.phrase', { n: nGardees })}
      </p>
      <Pourquoi>
        <p>{tr('cloud.pourquoi.1')}</p>
        <p>{tr('cloud.pourquoi.2')}</p>
        <p>{tr('cloud.pourquoi.3')}</p>
      </Pourquoi>
      {!(presentes instanceof Set) && Array.isArray(lignes) ? <p className="vrm-cloud-note" data-cloud-attente="">{tr('cloud.presentesPasSu')}</p> : null}
      <Segmente options={options} valeur={filtre} onChange={setFiltre} libelle={tr('cloud.filtre.libelle')}/>
      <div className="vrm-cloud-cherche"><ChampRecherche valeur={cherche} onChange={setCherche} placeholder={tr('cloud.chercher')} libelle={tr('cloud.chercher')} micro={false}/></div>
      {Array.isArray(liste) && !liste.length ? <Vide phrase={cherche ? tr('cloud.vide.cherche') : tr('cloud.vide.' + filtre)}/> : null}
      {groupes.map((g) => (
        <Groupe key={g.compte} titre={<span className="vrm-cloud-compte"><LogoSite site="vinted" taille={16}/> {(typeof nomCompte === 'function' && nomCompte(g.compte)) || tr('cloud.compte')}</span>} attrs={{ 'data-cloud-groupe': g.compte }}>
          {g.lignes.slice(0, 200).map((l) => <LigneCloud key={l.cle} l={l} euros={euros} onRemettre={remettre} onMain={main} onOuvrir={setFiche} envoi={envois[l.cle] || ''}/>)}
        </Groupe>
      ))}
      {fiche ? <FicheCloud l={fiche} lireTout={lireTout} euros={euros} onFermer={() => setFiche(null)} onRemettre={remettre} onMain={main} envoi={envois[fiche.cle] || ''}/> : null}
    </Feuille>
  );
}
export default FeuilleCloud;

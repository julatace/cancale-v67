// ════════════════════════════════════════════════════════════════════════════
//  « ME MONTRER » (26 déc.) — les deux choix de la Communauté : la carte, le classement
//  Julien : « au moment de son inscription, il doit dire est-ce que tu voudrais t'afficher dans la carte… et après il
//  peut remodifier dans les paramètres ». Les MÊMES deux interrupteurs dans l'étape d'un nouveau compte et dans Paramètres.
//   · éteints par défaut ; rien ne part avant SON geste ;
//   · la carte : une ville choisie, un point au hasard dedans (./pointAuHasard.js), jamais une adresse ;
//   · le classement : il montre un pseudo, une ville et, partagés avec lui, les ventes, montants et achats — dit sur la ligne.
//     La base (019) demande d'être sur la carte : l'allumer allume la carte, éteindre la carte l'éteint ;
//   · trois états dans Paramètres : `undefined` en cours · `null` pas su (interrupteur au milieu) · oui/non.
//  Aucune route nouvelle : `rejoindre`, `quitter`, `inscrire`, `partage` (api/_lib/communaute.js).
// ════════════════════════════════════════════════════════════════════════════
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { tr } from '../i18n/index.js';
import { confirmer } from '../confirmer.js';   // (31 déc.) la feuille de VRM, jamais la boîte du navigateur
import { useLangue } from '../i18n/react.js';
import { Feuille, Groupe, Rangee, Bouton } from '../natif/index.js';
import { useChoixVille } from './choixVille.js';
import { appelerCommunaute } from './appelCommunaute.js';
import { CHOIX_DEPART, changerChoix } from './accueilCommunaute.js';
import './visibilite.css';

// Le pseudo et la ville, demandés seulement quand la carte s'allume.
function MaVille({ v, pseudo, setPseudo }) {
  return <div className="rc-ville" data-rc-ville="">
    <label className="rc-champ"><span>{tr('l13.cm.tonPseudo')}</span>
      <input className="rc-champ-saisie" value={pseudo} maxLength={30} onChange={(e) => setPseudo(e.target.value)} placeholder={tr('td.nomRevendeur')} data-rc-pseudo=""/></label>
    <label className="rc-champ"><span>{tr('l13.cm.taVille')}</span>
      <input className="rc-champ-saisie" value={v.q} maxLength={80} autoComplete="off" onChange={(e) => v.taper(e.target.value)} placeholder={tr('td.commenceTaperLyonNantes')} data-rc-ville-q=""/></label>
    {v.cherche ? <p className="rc-note" role="status">{tr('l13.cm.recherche')}</p> : null}
    {v.villes && v.villes.length > 0 && !v.choix ? <ul className="rc-villes" role="listbox" aria-label={tr('td.villesTrouvees')}>
      {v.villes.slice(0, 5).map((x) => <li key={`${x.nom}|${x.lat}|${x.lon}`}><button type="button" role="option" aria-selected="false" onClick={() => v.choisir(x)} data-rc-ville-choix={x.nom}>
        <b>{x.nom}</b><span>{[x.region, x.pays].filter(Boolean).join(' · ')}</span></button></li>)}
    </ul> : null}
  </div>;
}

// Applique les choix, dans l'ordre de la base. Rend { ok, carte, classement, message } : ce qui est VRAIMENT fait.
export async function appliquerChoix(api, choix, { pseudo = '', ville = null } = {}) {
  let carte = false, classement = false;
  if (choix.carte) {
    if (!ville) return { ok: false, carte, classement, message: tr('l13.cm.choisisVilleListe') };
    const r = await api({ action: 'rejoindre', pseudo, ville: ville.nom, pays: ville.pays, lat: ville.lat, lon: ville.lon });
    if (!r.ok) return { ok: false, carte, classement, message: r.message || tr('cmc.pasSu') };
    carte = true;
  }
  if (choix.classement) {
    const r = await classer(api, true);
    if (!r.ok) return { ok: false, carte, classement, message: r.message };
    classement = true;
  }
  return { ok: true, carte, classement, message: '' };
}
// Le classement ET le partage des montants vont ensemble ici (dit sur la ligne) ; une base sans le palmarès (068) garde le
// classement des ventes. Éteindre retire les deux. Dans Classement, le partage se règle encore seul.
async function classer(api, oui) {
  const r = await api({ action: 'inscrire', oui });
  if (!r.ok) return { ok: false, message: r.message || tr('cmc.pasSu') };
  const p = await api({ action: 'partage', oui });
  if (!p.ok && p.erreur !== 'non-installe') return { ok: false, message: p.message || tr('cmc.pasSu') };
  return { ok: true };
}

const DeuxChoix = ({ carte, classement, onCarte, onClassement, occupe = false }) => <Groupe attrs={{ 'data-rc-choix': '' }}>
  <Rangee titre={tr('rc.carte.t')} sousTitre={tr('rc.carte.d')} sousLignes={2} interrupteur={{ actif: carte, indisponible: occupe || carte == null, onChange: onCarte, attrs: { 'data-rc-carte': carte == null ? 'pas-su' : carte ? 'oui' : 'non' } }}/>
  <Rangee titre={tr('rc.cl.t')} sousTitre={tr('rc.cl.d')} sousLignes={2} interrupteur={{ actif: classement, indisponible: occupe || classement == null, onChange: onClassement, attrs: { 'data-rc-classement': classement == null ? 'pas-su' : classement ? 'oui' : 'non' } }}/>
</Groupe>;

// ── L'ÉTAPE D'UN NOUVEAU COMPTE : montrée une fois (./accueilCommunaute.js), jamais bloquante ──
export function EtapeCommunaute({ headers, prenom = '', onFini }) {
  useLangue();
  const api = useMemo(() => (corps) => appelerCommunaute(headers, corps), [headers]);
  const [choix, setChoix] = useState(CHOIX_DEPART), [pseudo, setPseudo] = useState(prenom), [envoi, setEnvoi] = useState(false);
  const v = useChoixVille(api);
  const changer = (cle) => (oui) => { v.setMsg(''); setChoix((c) => changerChoix(c, cle, oui)); };
  const rien = !choix.carte && !choix.classement;
  const valider = async () => {
    setEnvoi(true);
    const r = await appliquerChoix(api, choix, { pseudo: pseudo.trim(), ville: v.choix });
    setEnvoi(false);
    if (!r.ok) { v.setMsg(r.message); return; }
    onFini({ choix: 'oui', carte: r.carte, classement: r.classement });
  };
  return <Feuille ouverte onFermer={() => onFini({ choix: 'plus-tard' })} titre={tr('rc.etape.titre')} attrs={{ 'data-rc-etape': '' }}
    pied={<div className="rc-pied">
      <Bouton variante="plein" large indisponible={envoi || rien || !v.choix || !pseudo.trim()} chargement={envoi} onClick={valider} attrs={{ 'data-rc-valider': '' }}>{tr('rc.etape.valider')}</Bouton>
      <Bouton variante="texte" large onClick={() => onFini({ choix: 'plus-tard' })} attrs={{ 'data-rc-plus-tard': '' }}>{tr('rc.etape.plusTard')}</Bouton>
    </div>}>
    <p className="rc-note rc-intro">{tr('rc.etape.phrase')}</p>
    <DeuxChoix carte={choix.carte} classement={choix.classement} onCarte={changer('carte')} onClassement={changer('classement')} occupe={envoi}/>
    {choix.classement ? <p className="rc-note" data-rc-avec-carte="">{tr('rc.cl.avecCarte')}</p> : null}
    {choix.carte ? <MaVille v={v} pseudo={pseudo} setPseudo={setPseudo}/> : null}
    {v.msg ? <p className="rc-alerte" role="alert">{v.msg}</p> : null}
  </Feuille>;
}

// ── PARAMÈTRES → MON COMPTE → « ME MONTRER » : l'état LU, changé d'un toucher ──
export default function ReglagesVisibilite({ headers, prenom = '' }) {
  useLangue();
  const api = useMemo(() => (corps) => appelerCommunaute(headers, corps), [headers]);
  const [lu, setLu] = useState(undefined);   // undefined · null pas su · { moi, classement }
  const [ville, setVille] = useState(null);   // null · { classement } : la ville est demandée avant d'allumer
  const [msg, setMsg] = useState(''), [occupe, setOccupe] = useState(false), [pseudo, setPseudo] = useState(prenom);
  const v = useChoixVille(api);
  const lire = useCallback(async () => {
    const [c, p] = await Promise.all([api(), api({ action: 'palmares', periode: 'jour', critere: 'ventes' })]);
    if (!c.ok || !c.carte) { setLu(null); setMsg(c.message || tr('cmc.pasSu')); return; }
    setMsg('');
    setLu({ moi: c.carte.moi || null, classement: !c.carte.moi ? false : p.ok && p.palmares ? p.palmares.inscrit === true : null });
  }, [api]);
  useEffect(() => { lire(); }, [lire]);
  const faire = async (f) => { setOccupe(true); setMsg(''); const r = await f(); setOccupe(false); if (!r.ok) setMsg(r.message || tr('cmc.pasSu')); else setVille(null); await lire(); if (!r.ok) setMsg(r.message || tr('cmc.pasSu')); };
  const surCarte = async (oui) => {
    if (oui) { setVille({ classement: false }); return; }
    if (ville && !(lu && lu.moi)) { setVille(null); return; }
    if (!(await confirmer(tr('td.teRetirerCartePlus'), { ok: tr('conf.retirer'), danger: true }))) return;
    faire(() => api({ action: 'quitter' }));
  };
  const surClassement = async (oui) => {
    if (oui && !(lu && lu.moi)) { setVille({ classement: true }); return; }
    if (!oui && ville) { setVille({ classement: false }); return; }
    if (oui && !(await confirmer(tr('rc.cl.confirmer'), { ok: tr('l13.cm.entrerClassement') }))) return;
    faire(() => classer(api, oui));
  };
  const carte = lu === undefined || lu === null ? null : !!lu.moi || !!ville;
  const classement = lu === undefined || lu === null ? null : ville ? ville.classement : lu.classement;
  return <div className="rc-reglage" data-rc-reglage={lu === undefined ? 'charge' : lu === null ? 'pas-su' : 'lu'}>
    <DeuxChoix carte={carte} classement={classement} onCarte={surCarte} onClassement={surClassement} occupe={occupe}/>
    {lu && lu.moi ? <p className="rc-note" data-rc-ou={lu.moi.ville}>{tr('l13.cm.surCarteA', { ville: lu.moi.ville })} {tr('l13.cm.sousPseudo', { pseudo: lu.moi.pseudo })}</p> : null}
    {ville ? <>
      {ville.classement ? <p className="rc-note" data-rc-avec-carte="">{tr('rc.cl.avecCarte')}</p> : null}
      <MaVille v={v} pseudo={pseudo} setPseudo={setPseudo}/>
      <div className="rc-pied"><Bouton variante="plein" large indisponible={occupe || !v.choix || !pseudo.trim()} chargement={occupe}
        onClick={() => faire(() => appliquerChoix(api, { carte: true, classement: ville.classement }, { pseudo: pseudo.trim(), ville: v.choix }))} attrs={{ 'data-rc-valider': '' }}>{tr('rc.activer')}</Bouton></div>
    </> : null}
    {msg || v.msg ? <p className="rc-alerte" role="alert">{msg || v.msg}</p> : null}
    {lu === null ? <Bouton variante="teinte" onClick={() => { setLu(undefined); lire(); }} attrs={{ 'data-rc-relire': '' }}>{tr('acc.reessayer')}</Bouton> : null}
  </div>;
}

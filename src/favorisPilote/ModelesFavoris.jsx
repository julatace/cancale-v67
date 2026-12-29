// ── src/favorisPilote/ModelesFavoris.jsx — SES MODÈLES DE MESSAGES AUX FAVORIS, DANS L'APP (8 déc., ext. 5.580 `modelestirage`) ──
// Julien (8 déc.) : « je veux que les messages soient mieux personnalisables ». Plusieurs modèles (un tiré au hasard à chaque
// envoi, jamais le même deux fois de suite) ; sous la case où il écrit, les boutons Pseudo · Article · Taille · Marque · Prix ·
// Remise · Prix de l'offre insèrent la variable AU CURSEUR ; dessous, l'aperçu VRAI pour son 1er favori (la chaîne de l'envoi).
// Des boutons et des nombres, pas de phrases. La règle : ../favorisModeles.js ; la ligne : ../favorisModelesLigne.js (la même
// valeur que le panneau de l'extension). Rien ne part d'ici : on range ses textes, sur SON toucher « Enregistrer ».
import React from 'react';
import { tr, localeCourante } from '../i18n/index.js';
import { Icon, AUTH, SUPABASE_URL, sbAuth, load } from '../App.jsx';
import { Bouton, BoutonIcone } from '../natif/Bouton.jsx';
import { messageAutoPermis } from '../messageSur.js';
import { risqueDit } from './risqueDit.js';
import { MODELES_MAX, MODELE_TEXTE_MAX, VARIABLES_MODELE, modelesInitiaux, insererVariable, apercuModele, verifierModeles, variablesDe, nouvelIdModele } from '../favorisModeles.js';
import { lireModelesFavoris, rangerModelesFavoris } from '../favorisModelesLigne.js';
import { iaOuverte } from '../abonnement/porteIa.js';   // (24 déc., favoris-ia) 19,99 € et plus : chaque message écrit par l'IA

const sur = (t) => messageAutoPermis(t, 'vinted');
const euros = (n) => (Number(n) > 0 ? `${Number(n).toLocaleString(localeCourante(), { minimumFractionDigits: Number.isInteger(Number(n)) ? 0 : 2, maximumFractionDigits: 2 })} €` : '');
// Le nom HUMAIN d'une variable ({prenom} = Pseudo ; une inconnue : son nom nu, jamais d'accolades à l'écran).
const nomVariable = (k) => { const c = (VARIABLES_MODELE.find(([n]) => n === (k === 'prenom' ? 'pseudo' : k)) || [])[1]; return c ? tr(c) : String(k); };
const optsLigne = (uid) => ({ base: SUPABASE_URL, headers: sbAuth(), owner: AUTH.user?.id, ownerActuel: () => AUTH.user?.id, uid, local: load('vinted_bleam', null) });

// `favori` : le 1er favori de sa liste ({ pseudo, titre, prix, offre, marque, taille }) ou null.
export default function ModelesFavoris({ uid = '', favori = null }) {
  const [lu, setLu] = React.useState(undefined);   // undefined : on lit · null : pas su · { source }
  const [modeles, setModeles] = React.useState([]);
  const [actif, setActif] = React.useState(0);
  const [modifie, setModifie] = React.useState(false);
  const champs = React.useRef([]);
  const curseur = React.useRef(null);   // { i, pos } posé après une insertion
  const uidRef = React.useRef(uid);
  uidRef.current = uid;

  const [essai, setEssai] = React.useState(0);   // (29 déc., revue messages) « Réessayer » relit les modèles
  React.useEffect(() => {
    let vivant = true; setLu(undefined); setModeles([]); setActif(0); setModifie(false);
    if (!uid) { setLu(null); return undefined; }
    lireModelesFavoris(optsLigne(uid)).then((r) => {
      if (!vivant || uidRef.current !== uid) return;
      if (!r) { setLu(null); return; }
      const m = modelesInitiaux(r.fm, r.ancien);
      setModeles(m.modeles.length ? m.modeles : [{ id: 'm1', texte: '' }]);
      setLu({ source: m.source });
    });
    return () => { vivant = false; };
  }, [uid, essai]);

  React.useLayoutEffect(() => {
    const c = curseur.current; if (!c) return;
    curseur.current = null;
    const el = champs.current[c.i];
    if (el) { try { el.focus(); el.setSelectionRange(c.pos, c.pos); } catch (_) {} }
  });

  const changer = (i, texte) => { setModeles((l) => l.map((v, j) => (j === i ? { ...v, texte: texte.slice(0, MODELE_TEXTE_MAX) } : v))); setModifie(true); };
  const inserer = (nom) => {
    const i = actif >= 0 && actif < modeles.length ? actif : modeles.length - 1;
    if (i < 0) return;
    const el = champs.current[i], v = modeles[i];
    const debut = el && el.selectionStart != null ? el.selectionStart : String(v.texte).length;
    const fin = el && el.selectionEnd != null ? el.selectionEnd : debut;
    const r = insererVariable(v.texte, debut, fin, nom);
    curseur.current = { i, pos: r.curseur };
    changer(i, r.texte);
  };
  const ajouter = () => { if (modeles.length >= MODELES_MAX) return; const id = nouvelIdModele(modeles.map((v) => v.id)); setModeles((l) => l.concat([{ id, texte: '' }])); curseur.current = { i: modeles.length, pos: 0 }; setActif(modeles.length); setModifie(true); };
  const retirer = (i) => { if (modeles.length <= 1) return; setModeles((l) => l.filter((_, j) => j !== i)); setActif((a) => Math.max(0, a >= i ? a - 1 : a)); setModifie(true); };
  const verif = verifierModeles(modeles, sur);
  const enregistrer = async () => {
    const pour = uid;
    if (!verif.ok) throw new Error(tr('fpm.err.' + verif.code, { n: verif.index + 1 }));
    const r = await rangerModelesFavoris(optsLigne(pour), modeles);
    if (uidRef.current !== pour) return '';
    if (!r.ok) throw new Error(tr('fpm.err.' + (['sure', 'lecture', 'session'].includes(r.code) ? r.code : 'ecriture')));
    setModifie(false); setLu({ source: 'perso' });
    return tr('fpm.enregistre');
  };

  if (lu === undefined) return <section className="vfm" data-fpm-editeur="" data-fpm-lecture="oui" aria-busy="true"><div className="vfm-squelette" aria-hidden="true"/></section>;
  if (lu === null) return <section className="vfm" data-fpm-editeur="" data-fpm-passu=""><p className="vfp-pilule" role="status"><Icon name="cloudOff" size={14}/>{tr('fpm.passu')}</p>
    {uid ? <Bouton variante="texte" icone={<Icon name="sync" size={18}/>} onClick={() => setEssai((n) => n + 1)} attrs={{ 'data-fpm-relire': '' }}>{tr('fpm.relire')}</Bouton> : null}</section>;

  const pleins = modeles.filter((v) => String(v.texte).trim()).length;
  const i0 = actif >= 0 && actif < modeles.length ? actif : 0;
  const ap = favori ? apercuModele(modeles[i0] ? modeles[i0].texte : '', favori, favori.offre > 0 ? { prix: favori.offre } : null, sur) : null;
  const utilisees = new Set(variablesDe(modeles[i0] ? modeles[i0].texte : '').map((k) => (k === 'prenom' ? 'pseudo' : k)));
  const puces = (
    <div className="vfm-puces" role="group" aria-label={tr('fpm.inserer')} data-fpm-puces="">
      {VARIABLES_MODELE.map(([k, cle]) => (
        <button key={k} type="button" className="vfm-puce" data-fpm-inserer={k} aria-pressed={utilisees.has(k)}
          onMouseDown={(e) => e.preventDefault()} onClick={() => inserer(k)}>
          <span aria-hidden="true">+</span>{tr(cle)}
        </button>
      ))}
    </div>
  );
  return (
    <section className="vfm" data-fpm-editeur="" data-fpm-source={lu.source} data-fpm-n={pleins} data-fpm-modifie={modifie ? 'oui' : 'non'}>
      <div className="vfp-tete">
        <span className="vfp-pilule vfp-compteur" data-fpm-compteur={pleins}><Icon name="chat" size={14}/>{tr('fpm.compteur', { n: pleins })}</span>
        {pleins >= 2 ? <span className="vfp-pilule" data-fpm-hasard=""><Icon name="sync" size={14}/>{tr('fpm.hasard')}</span> : null}
        {/* (24 déc., favoris-ia) Tout VRM : l'IA écrit chaque message pour CE favori, ses modèles donnent le ton ; sinon rien ne change */}
        {iaOuverte() ? <span className="vfp-pilule" data-fpm-ia="" title={tr('fpm.iaPourquoi')}><Icon name="spark" size={14}/>{tr('fpm.ia')}</span> : null}
      </div>
      <ol className="vfm-liste">
        {modeles.map((v, i) => (
          <li key={v.id} className="vfm-modele" data-fpm-modele={i + 1} data-fpm-actif={i === i0 ? 'oui' : 'non'}>
            <div className="vfm-ligne">
              <span className="vfm-n" aria-hidden="true">{i + 1}</span>
              <textarea ref={(el) => { champs.current[i] = el; }} className="vfm-texte" rows={3} maxLength={MODELE_TEXTE_MAX} value={v.texte}
                aria-label={tr('fpm.modeleN', { n: i + 1 })} data-fpm-texte={i + 1}
                onFocus={() => setActif(i)} onChange={(e) => changer(i, e.target.value)}/>
              {modeles.length > 1 ? <BoutonIcone libelle={tr('fpm.retirerN', { n: i + 1 })} icone={<Icon name="close" size={18}/>} onClick={() => retirer(i)} attrs={{ 'data-fpm-retirer': i + 1 }}/> : null}
            </div>
            {i === i0 ? puces : null}
            {!verif.ok && verif.index === i && verif.code !== 'sure' && verif.code !== 'aucun' && String(v.texte).trim() ? <span className="vfp-pilule vfp-pilule-ambre" data-fpm-faute={verif.code}><Icon name="alert" size={14}/>{(verif.code === 'interdit' && risqueDit(v.texte)) || tr('fpm.faute.' + verif.code)}</span> : null}
          </li>
        ))}
      </ol>
      {modeles.length < MODELES_MAX ? <Bouton variante="texte" icone={<Icon name="plus" size={18}/>} onClick={ajouter} attrs={{ 'data-fpm-ajouter': '' }}>{tr('fpm.ajouter')}</Bouton> : null}
      <div className="vfm-apercu" data-fpm-apercu={ap ? (ap.ok ? 'texte' : ap.raison) : 'aucun'} aria-live="polite">
        <div className="vfp-tete">
          <span className="vfp-pilule" data-fpm-apercu-n={i0 + 1}><Icon name="eye" size={14}/>{tr('fpm.apercuN', { n: i0 + 1 })}</span>
          {favori ? <span className="vfp-pilule" data-fpm-favori="">{[favori.pseudo ? '@' + favori.pseudo : '', euros(favori.prix)].filter(Boolean).join(' · ') || '—'}</span> : null}
          {favori && favori.offre > 0 ? <span className="vfp-pilule" data-fpm-offre={favori.offre}>{tr('fpm.offre', { p: euros(favori.offre) })}</span> : null}
        </div>
        {!favori ? <p className="vfm-bulle vfm-bulle-vide" data-fpm-apercu-vide="">—</p>
          : ap.ok ? <p className="vfm-bulle" data-fpm-apercu-texte="">{ap.texte}</p>
          : ap.raison === 'variable' ? <p className="vfm-bulle vfm-bulle-vide" data-fpm-apercu-manque={ap.manque.join(',')}>{tr('fpm.nePartPas', { v: ap.manque.map(nomVariable).join(' · ') })}</p>
          : ap.raison === 'interdit' ? <p className="vfm-bulle vfm-bulle-vide" data-fpm-apercu-interdit="">{risqueDit(modeles[i0] ? modeles[i0].texte : '') || tr('fpm.faute.interdit')}</p>
          : <p className="vfm-bulle vfm-bulle-vide">—</p>}
      </div>
      <div className="vfm-pied">
        {!verif.ok && (verif.code === 'sure' || verif.code === 'aucun') && pleins ? <span className="vfp-pilule vfp-pilule-ambre" data-fpm-faute={verif.code}><Icon name="alert" size={14}/>{tr('fpm.faute.' + verif.code)}</span> : null}
        <Bouton variante="teinte" icone={<Icon name="check" size={18}/>} onClick={enregistrer} indisponible={!modifie || !verif.ok} raison="" attrs={{ 'data-fpm-enregistrer': '', 'data-fpm-pret': modifie && verif.ok ? 'oui' : 'non' }}>{tr('fpm.enregistrer')}</Bouton>
      </div>
    </section>
  );
}

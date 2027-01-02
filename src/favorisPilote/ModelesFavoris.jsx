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

// (1er janv. 2027, Julien : « quand je sélectionne un nouveau compte, il y a un écran de chargement assez bizarre qui arrive, sur les réponses »)
// SES messages de chaque compte, gardés le temps de la page (compte VRM + compte Vinted) : y revenir les montre tout de suite — ses lignes pas
// encore enregistrées comprises — puis les relit. Un compte jamais lu garde la FORME de l'éditeur, cases fermées ; jamais les messages d'un autre.
const MEMOIRE = new Map();
const cleMemoire = (uid) => String(AUTH.user?.id || '') + ':' + String(uid || '');
const VIDE = [{ id: 'm1', texte: '' }];

// `favori` : le 1er favori de sa liste ({ pseudo, titre, prix, offre, marque, taille }) ou null.
// Le texte EST la carte : le cadre que les feuilles donnent à toute case (`!important` en couche, src/natif/refonte-messages.css) ferait un cadre
// dans un cadre. Le contour de la carte dit la case où l'on écrit. Posé sur l'élément : la seule écriture qui passe devant une couche.
const nu = (el) => { if (el && !el.dataset.nu) { el.dataset.nu = '1'; for (const [k, v] of [['border', '0'], ['padding', '0'], ['background', 'transparent'], ['box-shadow', 'none'], ['border-radius', '0'], ['outline', 'none']]) el.style.setProperty(k, v, 'important'); } };
export default function ModelesFavoris({ uid = '', favori = null }) {
  const gardes = MEMOIRE.get(cleMemoire(uid)) || {};   // l'appelant monte un éditeur par compte (`key`)
  const [lu, setLu] = React.useState(gardes.lu);   // undefined : on lit · null : pas su · { source }
  const [modeles, setModeles] = React.useState(gardes.modeles || VIDE);
  const [actif, setActif] = React.useState(0);
  const [modifie, setModifie] = React.useState(gardes.modifie === true);
  React.useEffect(() => { if (lu && uid) MEMOIRE.set(cleMemoire(uid), { lu, modeles, modifie }); }, [lu, modeles, modifie, uid]);
  const champs = React.useRef([]);
  const curseur = React.useRef(null);   // { i, pos } posé après une insertion
  const uidRef = React.useRef(uid);
  uidRef.current = uid;
  const modifieRef = React.useRef(modifie); modifieRef.current = modifie;

  const [essai, setEssai] = React.useState(0);   // (29 déc., revue messages) « Réessayer » relit les modèles
  React.useEffect(() => {
    let vivant = true; setLu((x) => x || undefined);
    if (!uid) { setLu(null); return undefined; }
    lireModelesFavoris(optsLigne(uid)).then((r) => {
      if (!vivant || uidRef.current !== uid) return;
      if (!r) { setLu((x) => x || null); return; }   // relecture ratée : ce qui était lu pour CE compte reste
      const m = modelesInitiaux(r.fm, r.ancien);
      if (!modifieRef.current) setModeles(m.modeles.length ? m.modeles : VIDE);   // ses lignes en cours d'écriture ne sont jamais remplacées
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

  const attente = lu === undefined;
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
    <section className="vfm vfm-msg" data-fpm-editeur="" data-fpm-lecture={attente ? 'oui' : undefined} data-fpm-source={attente ? undefined : lu.source} data-fpm-n={pleins} data-fpm-modifie={modifie ? 'oui' : 'non'} aria-busy={attente ? 'true' : undefined}>
      <div className="vfm-tete">
        <h3>{tr('eva.m.titre')}</h3>
        <p><span data-fpm-compteur={pleins}>{attente ? tr('eva.m.lecture') : tr('fpm.compteur', { n: pleins })}</span>
          {pleins >= 2 ? <span data-fpm-hasard="">{tr('eva.m.hasard')}</span> : null}
          {/* (24 déc., favoris-ia) Tout VRM : l'IA écrit chaque message pour CE favori, ses modèles donnent le ton ; sinon rien ne change */}
          {!attente && iaOuverte() && lu.source !== 'perso' ? <span data-fpm-ia="" title={tr('fpm.iaPourquoi')}><Icon name="spark" size={14}/>{tr('fpm.ia')}</span> : null}</p>
      </div>
      {/* Ce que la personne reçoit, comme dans sa conversation : l'article, son pseudo, la bulle, l'offre. */}
      <div className="vfm-apercu" data-fpm-apercu={ap ? (ap.ok ? 'texte' : ap.raison) : 'aucun'} aria-live="polite">
        <div className="vfm-recu">
          <b data-fpm-apercu-n={i0 + 1}>{favori && favori.pseudo ? <>{tr('eva.m.recoit', { p: '@' + favori.pseudo })}</> : tr('fpm.apercuN', { n: i0 + 1 })}</b>
          {favori ? <small data-fpm-favori="">{[favori.titre, euros(favori.prix)].filter(Boolean).join(' · ') || '—'}</small> : null}
        </div>
        {!favori ? <p className="vfm-bulle vfm-bulle-vide" data-fpm-apercu-vide="">—</p>
          : ap.ok ? <p className="vfm-bulle" data-fpm-apercu-texte="">{ap.texte}</p>
          : ap.raison === 'variable' ? <p className="vfm-bulle vfm-bulle-vide" data-fpm-apercu-manque={ap.manque.join(',')}>{tr('fpm.nePartPas', { v: ap.manque.map(nomVariable).join(' · ') })}</p>
          : ap.raison === 'interdit' ? <p className="vfm-bulle vfm-bulle-vide" data-fpm-apercu-interdit="">{risqueDit(modeles[i0] ? modeles[i0].texte : '') || tr('fpm.faute.interdit')}</p>
          : <p className="vfm-bulle vfm-bulle-vide">—</p>}
        {favori && favori.offre > 0 ? <span className="vfm-offre" data-fpm-offre={favori.offre}>{tr('fpm.offre', { p: euros(favori.offre) })}</span> : null}
      </div>
      <ol className="vfm-liste">
        {modeles.map((v, i) => (
          <li key={v.id} className="vfm-modele" data-fpm-modele={i + 1} data-fpm-actif={i === i0 ? 'oui' : 'non'}>
            <div className="vfm-modele-h"><span>{tr('fpm.modeleN', { n: i + 1 })}</span>
              {modeles.length > 1 ? <BoutonIcone libelle={tr('fpm.retirerN', { n: i + 1 })} icone={<Icon name="close" size={16}/>} onClick={() => retirer(i)} attrs={{ 'data-fpm-retirer': i + 1 }}/> : null}</div>
            <textarea ref={(el) => { champs.current[i] = el; nu(el); }} className="vfm-texte" rows={3} maxLength={MODELE_TEXTE_MAX} value={v.texte} disabled={attente} placeholder={attente ? '…' : tr('eva.m.ecris')}
              aria-label={tr('fpm.modeleN', { n: i + 1 })} data-fpm-texte={i + 1}
              onFocus={() => setActif(i)} onChange={(e) => changer(i, e.target.value)}/>
            {i === i0 && !attente ? puces : null}
            {!verif.ok && verif.index === i && verif.code !== 'sure' && verif.code !== 'aucun' && String(v.texte).trim() ? <span className="vfp-pilule vfp-pilule-ambre" data-fpm-faute={verif.code}><Icon name="alert" size={14}/>{(verif.code === 'interdit' && risqueDit(v.texte)) || tr('fpm.faute.' + verif.code)}</span> : null}
          </li>
        ))}
      </ol>
      <div className="vfm-pied">
        {modeles.length < MODELES_MAX ? <Bouton variante="texte" ajuste icone={<Icon name="plus" size={18}/>} onClick={ajouter} indisponible={attente} attrs={{ 'data-fpm-ajouter': '' }}>{tr('eva.m.ajouter')}</Bouton> : null}
        {!verif.ok && (verif.code === 'sure' || verif.code === 'aucun') && pleins ? <span className="vfp-pilule vfp-pilule-ambre" data-fpm-faute={verif.code}><Icon name="alert" size={14}/>{tr('fpm.faute.' + verif.code)}</span> : null}
        <Bouton variante="teinte" ajuste icone={<Icon name="check" size={18}/>} onClick={enregistrer} indisponible={attente || !modifie || !verif.ok} raison="" attrs={{ 'data-fpm-enregistrer': '', 'data-fpm-pret': modifie && verif.ok ? 'oui' : 'non' }}>{tr('fpm.enregistrer')}</Bouton>
      </div>
    </section>
  );
}

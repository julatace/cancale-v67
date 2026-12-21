// (7 déc., ext. 5.577 `kopscapte`) LE TABLEAU « Kops : N comptes, N achats lus, N à relier » — Mes comptes.
// Les nombres viennent des lignes que l'extension a rangées (src/kopsCapte.js `resumeTiers`) ; « à relier » = les rangées
// vues SANS identité (« ouvre la commande pour la relier ») ; pas su ⇒ « — ». « Tout lire » se lance sur l'outil (la
// pastille VRM y est posée par l'extension allumée) : ce bouton l'ouvre, rien d'autre.
import React from 'react';
import { tr, date as dateLoc, heure as heureLoc } from '../i18n/index.js';
import { Groupe, Rangee } from '../natif/index.js';
import { Pourquoi } from '../natif/Actions.jsx';
import { appareilSansExtension } from '../appareilExtension.js';

// (12 déc., parametres-propres) Un vrai téléchargement (la barre du navigateur le montre), plus un onglet vide qui se ferme.
const telechargerKops = () => { try { const a = document.createElement('a'); a.href = '/VRM-Kops.zip'; a.download = 'VRM-Kops.zip'; document.body.appendChild(a); a.click(); a.remove(); } catch (_) {} };
export function KopsResume({ resume, lecteur, Icon, sansExtension = appareilSansExtension() }) {
  if (resume === undefined) return null;
  // (13 déc., constat 28) Rien lu ET un appareil qui ne peut pas installer d'extension (iPhone, Android, tactile) :
  // « Installer VRM Kops » (un zip d'extension Chrome) y serait un geste impossible ⇒ le groupe se tait.
  if (resume && !resume.lignes && !resume.comptes && sansExtension) return null;
  // (8 déc., Julien : « quand on clique sur le pop-up ça nous redirige… sur l'info qu'il dit ») rien lu encore ⇒ la seule
  // rangée « VRM Kops » (le copieur), pour que la nouveauté qui l'annonce mène à quelque chose de réel ; aucun chiffre inventé.
  if (resume && !resume.lignes && !resume.comptes) return (
    <Groupe titre={tr('kops.titre')} attrs={{ 'data-kops-resume': 'vide' }}>
      <Rangee icone={Icon ? <Icon name="save" size={20}/> : null} titre={tr('kops.petite.installer')} sousTitre={tr('kops.petite.pourquoi')} fin="chevron"
        onClick={telechargerKops} attrs={{ 'data-kops-petite': '' }}/>
    </Groupe>
  );
  const n = (v) => (resume == null ? '—' : String(v));
  return (
    <Groupe titre={tr('kops.titre')} attrs={{ 'data-kops-resume': resume == null ? 'passu' : 'lu', 'data-kops-comptes': resume ? String(resume.comptes) : '', 'data-kops-achats': resume ? String(resume.achats) : '', 'data-kops-relier': resume ? String(resume.aRelier) : '' }}>
      <div className="n-kops-chiffres" style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 8, padding: '8px 16px' }}>
        {[['comptes', resume && resume.comptes], ['achats', resume && resume.achats], ['relier', resume && resume.aRelier]].map(([k, v]) => (
          <div key={k} data-kops-chiffre={k} style={{ display: 'flex', flexDirection: 'column', gap: 2, minWidth: 0 }}>
            <b style={{ fontSize: 22, fontVariantNumeric: 'tabular-nums' }}>{n(v)}</b>
            <small style={{ opacity: 0.75 }}>{tr('kops.n.' + k)}</small>
          </div>))}
      </div>
      {/* (7 déc., « si email pour dire quoi est relier a quoi ») compte ↔ adresse ↔ N achats ; une adresse sur deux comptes : rien relié, dit. */}
      {resume && Array.isArray(resume.adresses) ? resume.adresses.map((a) => (
        <Rangee key={a.adresse} titre={a.pseudo || a.id} sousTitre={a.adresse} valeur={tr('kops.adresse.n', { n: a.nAchats })}
          attrs={{ 'data-kops-adresse': a.adresse, 'data-kops-compte': a.id || a.pseudo, 'data-kops-n': String(a.nAchats) }}/>)) : null}
      {resume && Array.isArray(resume.doubles) && resume.doubles.length ? (
        <Rangee titre={tr('kops.adresse.double', { n: resume.doubles.length })} sousTitre={resume.doubles.join(', ')} attrs={{ 'data-kops-doubles': String(resume.doubles.length) }}/>) : null}
      {resume && Array.isArray(resume.comptesDoubles) && resume.comptesDoubles.length ? (
        <Rangee titre={tr('kops.adresse.deux', { n: resume.comptesDoubles.length })} sousTitre={resume.comptesDoubles.join(', ')} attrs={{ 'data-kops-comptes-doubles': String(resume.comptesDoubles.length) }}/>) : null}
      {/* (7 déc., « fait une intermediaire ») qui lit : la grande ou la petite ; le secours qui a pris le relais ; personne. */}
      {lecteur ? (
        <Rangee titre={lecteur.lit ? tr('kops.lecteur.' + lecteur.qui) : tr('kops.lecteur.personne')}
          sousTitre={lecteur.secours ? tr('kops.lecteur.secours') : (!lecteur.lit && lecteur.bat ? tr('kops.lecteur.dernier', { quand: heureLoc(lecteur.bat) }) : undefined)}
          attrs={{ 'data-kops-lecteur': lecteur.lit ? lecteur.qui : 'personne', 'data-kops-secours': lecteur.secours ? 'oui' : 'non' }}/>) : null}
      {resume && resume.maj ? <Rangee titre={tr('kops.maj', { quand: dateLoc(resume.maj, { day: 'numeric', month: 'long' }) + ' ' + heureLoc(resume.maj) })} attrs={{ 'data-kops-maj': '' }}/> : null}
      {/* (8 déc., « juste capter tout le site ») la petite « VRM Kops » : un COPIEUR (vrm-kops-copieur/), un zip, un dossier. */}
      {/* (13 déc., constat 28) un appareil sans extension possible : pas d'« Installer » (geste impossible), ici non plus. */}
      {sansExtension ? null : <Rangee icone={Icon ? <Icon name="save" size={20}/> : null} titre={tr('kops.petite.installer')} sousTitre={tr('kops.petite.pourquoi')} fin="chevron"
        onClick={telechargerKops} attrs={{ 'data-kops-petite': '' }}/>}
      <Rangee icone={Icon ? <Icon name="link" size={20}/> : null} titre={tr('kops.ouvrir')} fin="chevron"
        onClick={() => { try { window.open('https://kops.gg/purchases', '_blank', 'noopener'); } catch (_) {} }} attrs={{ 'data-kops-ouvrir': '' }}/>
      <Pourquoi attrs={{ 'data-kops-pourquoi': '' }}><p>{tr('kops.pourquoi1')}</p><p>{tr('kops.pourquoi2')}</p><p>{tr('kops.pourquoi3')}</p></Pourquoi>
    </Groupe>
  );
}
export default KopsResume;

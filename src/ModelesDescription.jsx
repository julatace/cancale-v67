// ── MES MODÈLES DE DESCRIPTION (3 nov.) — règle : src/modelesDescription.js ─
// `MesModeles` : Paramètres → Annonces → « Mes modèles » (liste éditable).
// `InsererModele` : la rangée de chips au-dessus d'une description ; un tap
// insère le modèle (variables remplacées) au curseur.
import React from 'react';
import { lireModeles, remplirModele, insererDans, nouveauModele, VARIABLES } from './modelesDescription.js';
import { tr } from './i18n/index.js';
import { vendReel } from './profilVendeur.js';   // (11 déc.) les fonctions et exemples de Sneakers : ce qu'il vend VRAIMENT (le mot est « article » pour tous)   // (26 nov.) exemples de Sneakers seulement chez qui vend des sneakers
import { VARIABLES_MODELE, modeleValide } from './depot/regles.js';
import './styles-annonces-outils.css';
// (9 déc., lot modeles-fiche-photo) Un modèle par défaut PAR SITE, et les champs de l'article (src/modelesSite.js).
import { SITES_MODELE, NOM_SITE_MODELE, VARIABLES_ARTICLE, poserDefautSite, descriptionACreation, remplirArticle } from './modelesSite.js';

export function MesModeles({ modeles, onChange, confirmer }) {
  const liste = lireModeles(modeles);
  const [ouvert, setOuvert] = React.useState(null);
  const champs = React.useRef({});
  const poser = (l) => onChange(lireModeles(l));
  const maj = (id, patch) => poser(liste.map((m) => (m.id === id ? { ...m, ...patch, majAt: new Date().toISOString() } : m)));
  const ajouter = () => {
    const id = 'm' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    const m = nouveauModele('', '{taille} · {marque} · {N°}', id);
    onChange([...liste, m]); setOuvert(id);
  };
  const retirer = async (m) => { if (confirmer && !(await confirmer(m))) return; poser(liste.filter((x) => x.id !== m.id)); };
  const variable = (id, v) => {
    const el = champs.current[id]; const m = liste.find((x) => x.id === id); if (!m) return;
    const pos = el && typeof el.selectionStart === 'number' ? el.selectionStart : m.texte.length;
    const tag = `{${v}}`;
    maj(id, { texte: m.texte.slice(0, pos) + tag + m.texte.slice(pos) });
    setTimeout(() => { try { el.focus(); el.setSelectionRange(pos + tag.length, pos + tag.length); } catch (_) {} }, 0);
  };
  return (
    <div className="vrm-ao-modeles" data-mes-modeles={liste.length}>
      {liste.length ? null : <p className="vrm-ao-note" style={{ font: '400 16px/22px var(--n-police)', margin: '0 0 12px' }} data-modeles-vide="">{tr('r20.modeles.vide')}</p>}
      {liste.map((m) => (
        <div key={m.id} className="vrm-ao-modele" data-modele={m.id}>
          {ouvert === m.id ? (
            <>
              <input aria-label={tr('crm.reponses.nom')} value={m.nom} placeholder={tr('aox.nom')} maxLength={40} onChange={(e) => maj(m.id, { nom: e.target.value })} data-modele-nom=""/>
              <textarea aria-label={tr('td.texteModele')} ref={(el) => { champs.current[m.id] = el; }} value={m.texte} maxLength={2000} onChange={(e) => maj(m.id, { texte: e.target.value })} data-modele-texte=""/>
              <div className="vrm-ao-vars">{[...new Set([...VARIABLES_ARTICLE, ...VARIABLES, ...VARIABLES_MODELE])].map((v) => <button key={v} type="button" onClick={() => variable(m.id, v)} data-modele-var={v}>{`{${v}}`}</button>)}</div>
              {/* 5.429 : la PORTÉE — « à insérer » (comme avant), ou choisi tout seul pour une fiche préparée (modèle > marque > défaut). */}
              <div className="vrm-ao-vars" role="radiogroup" aria-label={tr('modeles.portee')} data-modele-portee={m.portee || ''}>
                {['', 'defaut', 'marque', 'modele'].map((k) => <button key={k || 'inserer'} type="button" role="radio" aria-checked={(m.portee || '') === k} onClick={() => maj(m.id, { portee: k })} data-modele-portee-choix={k || 'inserer'}>{tr('modeles.portee.' + (k || 'inserer'))}</button>)}
              </div>
              {m.portee === 'marque' || m.portee === 'modele' ? <input aria-label={tr('modeles.marque')} placeholder={tr('modeles.marque')} value={m.marque || ''} maxLength={40} onChange={(e) => maj(m.id, { marque: e.target.value })} data-modele-marque=""/> : null}
              {m.portee === 'modele' ? <input aria-label={tr('modeles.modele')} placeholder={vendReel() === 'sneakers' ? tr('modeles.modeleEx') : tr('modeles.modeleEx.neutre')} value={m.modele || ''} maxLength={60} onChange={(e) => maj(m.id, { modele: e.target.value })} data-modele-modele=""/> : null}
              {/* (9 déc.) « Par défaut sur » : il se pose seul à la création d'une fiche de CE site (un seul par site). */}
              <div className="vrm-ao-vars" role="group" aria-label={tr('mfs.defautSur')} data-modele-defaut={(m.defautPour || []).join(' ')}>
                <span className="vrm-ao-chips-libelle">{tr('mfs.defautSur')}</span>
                {SITES_MODELE.map((site) => { const oui = (m.defautPour || []).includes(site); return <button key={site} type="button" aria-pressed={oui} onClick={() => poser(poserDefautSite(liste, m.id, site, !oui).map((x) => (x.id === m.id ? { ...x, majAt: new Date().toISOString() } : x)))} data-modele-defaut-site={site}>{NOM_SITE_MODELE[site]}</button>; })}
              </div>
              {modeleValide(m) && m.portee ? <p className="vrm-ao-note" data-modele-invalide={modeleValide(m)}>{tr('modeles.invalide.' + modeleValide(m))}</p> : null}
              <div className="vrm-ao-modele-pied">
                <button type="button" className="vrm-ao-second" onClick={() => setOuvert(null)} data-modele-ok="">OK</button>
                <button type="button" className="vrm-ao-second" onClick={() => retirer(m)} data-modele-retirer="">{tr('r20.modeles.supprimer')}</button>
              </div>
            </>
          ) : (
            <button type="button" className="vrm-ao-chip" style={{ maxWidth: 'none', textAlign: 'left', border: 0, padding: 0, background: 'transparent' }} onClick={() => setOuvert(m.id)} data-modele-ouvrir="">
              {m.nom}{(m.defautPour || []).length ? <span className="vrm-ao-note" data-modele-defaut-resume=""> · {tr('mfs.defautResume', { l: m.defautPour.map((x) => NOM_SITE_MODELE[x]).join(', ') })}</span> : null}
            </button>
          )}
        </div>
      ))}
      <button type="button" className="vrm-ao-second" onClick={ajouter} data-modele-ajouter="">{tr('per.nouveauModele')}</button>
    </div>
  );
}

// `valeur`/`surChange` : la description ; `champ` : la ref du textarea (curseur) ;
// `vars` : { taille, marque, numero, titre, prix } de l'article préparé.
// (9 déc.) `site` : la fiche est créée pour CE site — une description VIDE reçoit son modèle par défaut, une fois, rempli
// avec ce que l'article sait (`vars`) ; un champ inconnu reste écrit « {défauts} » et la ligne le nomme.
export function InsererModele({ modeles, valeur, surChange, champ, vars, site = '' }) {
  const liste = lireModeles(modeles);
  const [pose, setPose] = React.useState(null);
  // Ce que NOUS avons posé : tant que la description est encore exactement ce texte (il n'y a pas touché), elle suit
  // l'article (une paire choisie après coup remplit {taille}) ; dès qu'il l'a modifiée, plus rien ne la change.
  const posee = React.useRef(null);
  const cleVars = JSON.stringify(vars || {});
  React.useEffect(() => {
    if (!site || !liste.length) return;
    const libre = !String(valeur || '').trim() || (posee.current != null && valeur === posee.current);
    if (!libre) return;
    const d = descriptionACreation(liste, vars || {}, site, '');
    if (!d) return;
    posee.current = d.texte; setPose(d);
    if (d.texte !== valeur) surChange(d.texte);
  }, [site, liste.length, cleVars]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!liste.length) return null;
  const inserer = (m) => {
    const el = champ && champ.current;
    const pos = el && typeof el.selectionStart === 'number' && document.activeElement === el ? el.selectionStart : null;
    const r = insererDans(valeur, remplirArticle(remplirModele(m.texte, vars || {}), vars || {}).texte, pos);   // (9 déc.) {état} {défauts} {modèle}… aussi
    surChange(r.texte);
    setTimeout(() => { try { if (el) { el.focus(); el.setSelectionRange(r.curseur, r.curseur); } } catch (_) {} }, 0);
  };
  // (19 nov., photo de son Mac : une puce « {taille} · {marque} · {N°} » affichée brute) Un modèle sans nom porte
  // sa première ligne pour nom : la puce montre alors ce qui SERA inséré pour cet article (« 39,5 · Adidas · 234 »),
  // et une variable sans valeur se lit en clair (« taille »), jamais entre accolades. Un libellé dit ce que sont ces puces.
  const lisible = (m) => (/[{}]/.test(m.nom) ? remplirModele(m.nom, vars || {}).replace(/\{\s*([^{}]+?)\s*\}/g, '$1') : m.nom);
  return (
    <>{pose ? <p className="vrm-ao-note" role="status" data-modele-pose={pose.modeleId} data-modele-manques={pose.manques.join('|')}>{pose.manques.length ? tr('mfs.poseManques', { s: NOM_SITE_MODELE[site] || site, l: pose.manques.map((x) => '{' + x + '}').join(' ') }) : tr('mfs.pose', { s: NOM_SITE_MODELE[site] || site })}</p> : null}
    <div className="vrm-ao-chips" role="group" aria-label={tr('modeles.inserer')} data-inserer-modele={liste.length}>
      <span className="vrm-ao-chips-libelle" data-inserer-libelle="">{tr('modeles.inserer')}</span>
      {liste.map((m) => <button key={m.id} type="button" className="vrm-ao-chip" onMouseDown={(e) => e.preventDefault()} onClick={() => inserer(m)} data-inserer={m.id} title={m.texte.slice(0, 200)}>{lisible(m)}</button>)}
    </div></>
  );
}

// ══════════════════════════════════════════════════════════════════════════════════════════════════════════════════
//  « MES MODÈLES D'ANNONCE » (24 déc. 2026, publier-masse) — l'écran. La règle : src/masse/modelesAnnonce.js.
//  Une famille à la fois (Par défaut, Chaussures, Vêtements, Sacs, Accessoires) ; le titre, la description, SES mentions ;
//  les emplacements s'insèrent d'un toucher ; l'APERÇU se remplit en direct sur un article INVENTÉ (dit « Exemple »).
//  Enregistré à chaque frappe (aucun bouton « Enregistrer » : pratique, pas chiant) dans `vrm_modeles_annonce` (synchronisé).
// ══════════════════════════════════════════════════════════════════════════════════════════════════════════════════
import React from 'react';
import { Feuille, Glyphe, Segmente, Pourquoi, Bouton } from '../natif/index.js';
import { tr } from '../i18n/index.js';
import { CLE_MODELES_ANNONCE, FAMILLES, EMPLACEMENTS, lireModelesAnnonce, poserModele, remplirTitre, remplirDescription, mentionsSures, EXEMPLE_APERCU, MODELE_DEPART } from './modelesAnnonce.js';
import { titreVinted, descriptionVinted } from '../publier/annonceVinted.js';
import './masse.css';

function Puces({ onInserer, cible }) {
  return (
    <div className="ms-mod-puces" data-ms-puces={cible}>
      {EMPLACEMENTS.map((e) => <button key={e} type="button" className="ms-mod-puce" onMouseDown={(ev) => ev.preventDefault()} onClick={() => onInserer('{' + e + '}')} aria-label={tr('pmasse.mod.inserer', { e })} data-ms-puce={e}><span>{'{' + e + '}'}</span></button>)}
    </div>);
}

export default function ModelesAnnonce({ M, ouverte = true, onFermer, familleDepart = 'defaut' }) {
  const [v, setV] = React.useState(() => lireModelesAnnonce(M && M.load ? M.load(CLE_MODELES_ANNONCE, null) : null));
  const [famille, setFamille] = React.useState(FAMILLES.includes(familleDepart) ? familleDepart : 'defaut');
  const [garde, setGarde] = React.useState('');
  const refs = { titre: React.useRef(null), description: React.useRef(null) };
  const m = v.familles[famille] || { titre: '', description: '', mentions: '' };
  const changer = (champ, texte) => {
    const n = poserModele(v, famille, champ, texte); setV(n);
    try { if (M && M.save) { M.save(CLE_MODELES_ANNONCE, n); setGarde('ok'); } } catch (_) { setGarde('rate'); }
  };
  const inserer = (champ, bout) => {
    const el = refs[champ].current; const x = m[champ] || '';
    const a = el ? el.selectionStart : x.length, b = el ? el.selectionEnd : x.length;
    const n = x.slice(0, a) + bout + x.slice(b); changer(champ, n);
    requestAnimationFrame(() => { try { if (el) { el.focus(); el.setSelectionRange(a + bout.length, a + bout.length); } } catch (_) {} });
  };
  const ex = EXEMPLE_APERCU[famille] || EXEMPLE_APERCU.defaut;
  const titreAp = (m.titre && remplirTitre(m.titre, ex)) || titreVinted(ex);
  const descAp = [(m.description && remplirDescription(m.description, ex)) || descriptionVinted(ex), ...(m.mentions ? ['', ...mentionsSures(m.mentions, ex)] : [])].join('\n').trim();
  const vide = !m.titre && !m.description && !m.mentions;
  return (
    <Feuille ouverte={ouverte} onFermer={onFermer} titre={tr('pmasse.mod.titre')} detente="pleine" attrs={{ 'data-ms-modeles': famille }}>
      <div className="ms-modeles">
        <div className="ms-mod-famille">
          <Segmente forme="pilules" libelle={tr('pmasse.mod.famille')} valeur={famille} onChange={setFamille}
            options={FAMILLES.map((f) => ({ cle: f, libelle: tr('pmasse.mod.f.' + f), attrs: { 'data-ms-famille': f, 'data-ms-rempli': v.familles[f] ? '1' : '0' } }))}/>
        </div>
        <div className="ms-modeles-cols">
          <div>
            {vide ? <div className="ms-mod-bloc"><Bouton variante="teinte" icone={<Glyphe nom="gabarit" taille={18}/>} onClick={() => { const n = poserModele(poserModele(poserModele(v, famille, 'titre', MODELE_DEPART.titre), famille, 'description', MODELE_DEPART.description), famille, 'mentions', MODELE_DEPART.mentions); setV(n); if (M && M.save) M.save(CLE_MODELES_ANNONCE, n); setGarde('ok'); }} attrs={{ 'data-ms-depart': famille }}>{tr('pmasse.mod.depart')}</Bouton></div> : null}
            <label className="ms-mod-bloc"><b>{tr('pmasse.mod.champ.titre')}</b>
              <input ref={refs.titre} className="ms-mod-champ" value={m.titre} onChange={(e) => changer('titre', e.target.value)} placeholder={MODELE_DEPART.titre} data-ms-champ="titre"/></label>
            <div className="ms-mod-bloc"><Puces cible="titre" onInserer={(x) => inserer('titre', x)}/></div>
            <label className="ms-mod-bloc"><b>{tr('pmasse.mod.champ.description')}</b>
              <textarea ref={refs.description} className="ms-mod-champ" value={m.description} onChange={(e) => changer('description', e.target.value)} placeholder={MODELE_DEPART.description} rows={6} data-ms-champ="description"/></label>
            <div className="ms-mod-bloc"><Puces cible="description" onInserer={(x) => inserer('description', x)}/></div>
            <label className="ms-mod-bloc"><b>{tr('pmasse.mod.champ.mentions')}</b>
              <textarea className="ms-mod-champ" value={m.mentions} onChange={(e) => changer('mentions', e.target.value)} placeholder={MODELE_DEPART.mentions} rows={3} data-ms-champ="mentions"/></label>
          </div>
          <div>
            <section className="ms-mod-apercu" aria-label={tr('pmasse.mod.apercu')} data-ms-apercu="">
              <div className="ms-mod-apercu-tete"><span>{tr('pmasse.mod.apercu')}</span><span>{tr('pmasse.mod.exemple')}</span></div>
              <p className="ms-mod-apercu-titre" data-ms-apercu-titre="">{titreAp}</p>
              <p className="ms-mod-apercu-desc" data-ms-apercu-desc="">{descAp}</p>
            </section>
            <p className="ms-mod-etat" role="status" data-ms-garde-modele={garde || 'rien'}>{garde === 'ok' ? <><Glyphe nom="check" taille={14}/>{tr('pmasse.mod.garde')}</> : garde === 'rate' ? tr('pmasse.mod.rate') : tr('pmasse.mod.sous')}</p>
            <div className="ms-mod-bloc"><Pourquoi attrs={{ 'data-ms-mod-pourquoi': '' }}>{tr('pmasse.mod.pourquoi')}</Pourquoi></div>
          </div>
        </div>
      </div>
    </Feuille>);
}

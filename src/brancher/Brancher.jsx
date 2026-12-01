// ═══════════════════════════════════════════════════════════════════════════
// « BRANCHER VRM » — LE VERDICT ET LA CHECKLIST (1er déc., lot brancher-vrm)
// ═══════════════════════════════════════════════════════════════════════════
// La forme seulement : la règle est src/brancher/etatBrancher.js (pure). En tête, UN état (une icône, trois mots, un
// bouton verbe) ; dessous, quatre étapes cochées sur les VRAIS états, chacune avec son bouton et, sous « Pourquoi ? »,
// le détail technique (versions, navigateurs, lectures, profils). Aucun orange, ambre, bleu ni violet : « à faire » =
// l'encre et le gras, « fait » = l'étiquette verte, « pas su » = « Pas su » écrit (jamais un point gris muet).
// ═══════════════════════════════════════════════════════════════════════════
import React from 'react';
import { tr, dateRelative } from '../i18n/index.js';
import { Groupe, Rangee, Bouton, Feuille } from '../natif/index.js';
import { Pourquoi } from '../natif/Actions.jsx';
import { texteVerdict, BOUTONS } from './etatBrancher.js';
import '../extension/extension.css';

export const NOMS_SITES = { vinted: 'Vinted', leboncoin: 'Leboncoin', vestiaire: 'Vestiaire Collective', ebay: 'eBay' };
export const URLS_SITES = { vinted: 'https://www.vinted.fr', leboncoin: 'https://www.leboncoin.fr/compte/part/mes-annonces', vestiaire: 'https://www.vestiairecollective.com/' };

export function ilYa(ms, maintenant = Date.now()) {
  const t = Number(ms); if (!Number.isFinite(t) || t <= 0) return '';
  const min = Math.round((t - maintenant) / 60000);
  if (Math.abs(min) < 60) return dateRelative(Math.min(0, min), 'minute');
  const h = Math.round(min / 60);
  if (Math.abs(h) < 48) return dateRelative(h, 'hour');
  return dateRelative(Math.round(h / 24), 'day');
}

// L'étiquette d'état : un mot, une teinte pastel (vert = fait / branché ; le reste neutre, « à faire » en gras).
export function Etiquette({ etat, attrs = null }) {
  if (!etat) return null;
  return <span className="n-br-etiq" data-br-etiq={etat} {...(attrs || {})}>{tr('br.e.' + etat)}</span>;
}

// L'icône du verdict, dessinée par l'icône de l'app (passée par l'écran : `Icon`).
const ICONE = { pret: 'check', afaire: 'alert', passu: 'help', lecture: 'sync' };

// Les variables d'une phrase : le nom du site, « Sur un autre navigateur » quand le nom n'est pas connu.
function sousEtape(e) {
  if (e.etat === 'lecture') return tr('br.s.lecture');
  const v = e.vars || {};
  if (e.cle === 'comptes') {
    if (e.etat === 'fait') return tr('br.s.comptes.fait', { n: e.n || 0 });
    const jamais = e.raison === 'aouvrir' && e.compte && !e.compte.lu;   // jamais lu ≠ « pas lu depuis 24 h »
    return tr('br.s.comptes.' + (jamais ? 'jamais' : e.raison || 'aucun'), { compte: v.compte || '' });
  }
  if (e.cle === 'serveur') return tr('br.s.serveur.' + (e.etat === 'fait' ? 'fait' : e.etat === 'afaire' ? 'arret' : e.etat === 'passu' ? 'presences' : 'facultatif'), { n: e.n || 0 });
  const r = (e.raison === 'ailleurs' && !v.ou) ? 'ailleursSans' : e.raison;
  return tr('br.s.' + e.cle + '.' + r, v);
}

// LE VERDICT. `onGeste(geste, verdict)` joue le bouton ; `attrsBouton` : des attributs de banc d'avant (data-ext-plein).
export function TeteBrancher({ etat, onGeste, Icon, attrsBouton = null }) {
  const g = etat && etat.global;
  if (!g) return null;
  const t = texteVerdict(g);
  const vars = { ...(g.vars || {}) };
  const titre = tr(t.titre, vars);
  const bouton = t.bouton && g.geste !== 'extensions' ? t.bouton : null;
  return (
    <div className="n-br-tete" data-br-global={g.code} data-br-verdict-etape={g.etape || ''} data-br-geste={g.geste || ''} role="status" aria-live="polite">
      <span className="n-br-tete-icone" data-br-ton={g.code} aria-hidden="true">{Icon ? <Icon name={ICONE[g.code] || 'help'} size={22}/> : null}</span>
      <p className="n-br-tete-titre">{titre}</p>
      {bouton ? <Bouton variante="plein" onClick={() => onGeste && onGeste(g.geste, g)} attrs={{ 'data-br-bouton': g.geste || '', ...(attrsBouton || {}) }}>{tr(bouton)}</Bouton> : null}
    </div>
  );
}

// LA CHECKLIST. `details` : { installer, connecter, comptes, serveur } — les lignes techniques sous « Pourquoi ? ».
export function ChecklistBrancher({ etat, onGeste, Icon, details = {}, plus = {} }) {
  if (!etat) return null;
  const premier = etat.global && etat.global.etape;
  return (
    <Groupe titre={tr('br.groupe.etapes')} attrs={{ 'data-br-etapes': String(etat.etapes.length) }}>
      {etat.etapes.map((e, i) => {
        const fait = e.etat === 'fait';
        // Une étape qui attend la précédente dit « Ensuite » (gris), sans bouton ni « Pourquoi ? » : un seul geste à la fois.
        const etiquette = e.attend && e.etat === 'afaire' ? 'attente' : e.cle === 'serveur' && !fait && e.etat !== 'afaire' && e.etat !== 'passu' ? 'facultatif' : e.etat;
        const k = BOUTONS[e.geste];
        // Un bouton par étape à régler (jamais sur une étape qui attend la précédente) ; l'étape 4 a toujours le sien.
        // Le bouton de l'étape que le verdict nomme est DÉJÀ en tête (le plein) : jamais deux fois le même geste à l'écran.
        const bouton = k && !e.attend && e.cle !== premier && e.geste !== 'extensions' && (e.etat === 'afaire' || e.etat === 'passu' || e.cle === 'serveur') ? (
          <Bouton variante="teinte" onClick={() => onGeste && onGeste(e.geste, e)} attrs={{ 'data-br-etape-bouton': e.cle }}>{tr(k)}</Bouton>
        ) : null;
        // « Pourquoi ? » seulement là où il y a quelque chose à comprendre (une étape pas faite, ou la facultative) ; le détail
        // des étapes faites est rangé UNE fois, en bas du groupe (jamais quatre « Pourquoi ? » empilés).
        const lignes = (!fait && !e.attend) || e.cle === 'serveur' ? details[e.cle] || [] : [];
        const extra = e.attend ? null : plus[e.cle] || null;
        const pied = (bouton || lignes.length || extra) ? (
          <div className="n-br-pied">
            {bouton || extra ? <div className="n-br-gestes">{bouton}{extra}</div> : null}
            {lignes.length ? <Pourquoi attrs={{ 'data-br-pourquoi': e.cle }}>{lignes.map((l) => <p key={l}>{l}</p>)}</Pourquoi> : null}
          </div>
        ) : null;
        return (
          <Rangee key={e.cle} titre={tr('br.etape.' + e.cle)} sousTitre={sousEtape(e)} sousLignes={2}
            icone={<span className="n-br-num" data-br-fait={fait ? '1' : '0'} aria-hidden="true">{fait && Icon ? <Icon name="check" size={16}/> : i + 1}</span>}
            valeur={<Etiquette etat={etiquette}/>} pied={pied}
            attrs={{ 'data-br-etape': e.cle, 'data-br-etat': e.etat, 'data-br-raison': e.raison || '' }}/>
        );
      })}
      {(() => { const faits = etat.etapes.filter((e) => e.etat === 'fait' && e.cle !== 'serveur').flatMap((e) => details[e.cle] || []);
        return faits.length ? <div className="n-br-details"><Pourquoi libelle={tr('br.details')} attrs={{ 'data-br-pourquoi': 'faites' }}>{faits.map((l) => <p key={l}>{l}</p>)}</Pourquoi></div> : null; })()}
    </Groupe>
  );
}

// « Sur ton ordinateur » : les quatre gestes, pour le téléphone (aucune installation possible ici).
export function FeuilleOrdinateur({ ouverte, onFermer }) {
  return (
    <Feuille ouverte={ouverte} onFermer={onFermer} titre={tr('br.ordi.titre')} attrs={{ 'data-br-feuille-ordi': '' }}>
      <Groupe>
        {[1, 2, 3, 4].map((i) => <Rangee key={i} icone={<span className="n-br-num" aria-hidden="true">{i}</span>} titre={tr('br.ordi.' + i)} lignes={2}/>)}
      </Groupe>
    </Feuille>
  );
}

// Les lignes « Pourquoi ? » de chaque étape (le détail technique, une phrase par ligne).
export function detailsBrancher({ etat, vm, faits, attendue = '', maintenant = Date.now() }) {
  const d = { installer: [tr('br.p.installer')], connecter: [tr('br.p.connecter')], comptes: [tr('br.p.comptes')], serveur: [tr('br.p.serveur')] };
  const ver = faits && faits.ext && faits.ext.version;
  if (ver || attendue) d.installer.push(tr('br.p.version', { v: ver || '—', attendue: attendue || '—' }));
  const autres = vm && Array.isArray(vm.autres) ? vm.autres.slice(0, 4) : [];
  if (autres.length) d.installer.push(tr('br.p.autres', { liste: autres.map((a) => tr('br.p.autre', { nom: a.nom || '—', ver: a.ver || '?', age: ilYa(a.atMs, maintenant) })).join(' ; ') }));
  if (vm && vm.navigateur && vm.navigateur.cle) d.connecter.push(tr(vm.navigateur.cle, vm.navigateur.vars || {}));
  for (const c of (etat && etat.comptes) || []) {
    const lu = c.lu ? ilYa(c.lu, maintenant) : '';
    d.comptes.push(tr(lu ? 'br.p.compteLu' : 'br.p.compte', { compte: c.nom || c.id, site: NOMS_SITES[c.site] || c.site, etat: tr('br.e.' + c.etat), age: lu }));
  }
  for (const e of (etat && etat.etapes) || []) if (e.etat === 'passu' && d[e.cle]) d[e.cle].push(tr('br.p.passu'));
  return d;
}

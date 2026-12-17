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
import { Groupe, Rangee, Bouton, Feuille, LogoSite } from '../natif/index.js';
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

// LE VERDICT (2 déc., Julien : « trop de texte, pas assez de graphisme ») : une grande icône d'état, une étiquette (Prêt ·
// À faire · Pas su), un titre de trois mots, UN bouton verbe. `attrsBouton` : des attributs de banc d'avant (data-ext-plein).
const MOT_VERDICT = { pret: 'fait', afaire: 'afaire', passu: 'passu', lecture: 'lecture' };
export function TeteBrancher({ etat, onGeste, Icon, attrsBouton = null }) {
  const g = etat && etat.global;
  if (!g) return null;
  const t = texteVerdict(g);
  const titre = tr(t.titre, { ...(g.vars || {}) });
  const bouton = t.bouton && g.geste !== 'extensions' ? t.bouton : null;
  return (
    <div className="n-br-tete" data-br-global={g.code} data-br-verdict-etape={g.etape || ''} data-br-geste={g.geste || ''} role="status" aria-live="polite">
      <span className="n-br-tete-icone" data-br-ton={g.code} aria-hidden="true">{Icon ? <Icon name={ICONE[g.code] || 'help'} size={28}/> : null}</span>
      <div className="n-br-tete-texte">
        <Etiquette etat={g.code === 'pret' ? 'pret' : MOT_VERDICT[g.code]}/>
        <p className="n-br-tete-titre">{titre}</p>
      </div>
      {bouton ? <Bouton variante="plein" onClick={() => onGeste && onGeste(g.geste, g)} attrs={{ 'data-br-bouton': g.geste || '', ...(attrsBouton || {}) }}>{tr(bouton)}</Bouton> : null}
    </div>
  );
}

// LA PROGRESSION : quatre étapes illustrées (une icône chacune), reliées par un trait qui se remplit ; une grosse coche
// verte sur ce qui est fait, l'anneau d'encre sur l'étape en cours, gris pour la suite, pointillé pour la facultative.
// Sous l'étape « comptes » : le logo de chaque compte et sa coche. Tout le détail (versions, navigateurs, lectures) est
// sous UN « Pourquoi ? ». `onEtape(cle)` : toucher une étape (comptes ⇒ Mes comptes, ordinateur ⇒ Ordinateur serveur).
const ICONE_ETAPE = { installer: 'box', connecter: 'relier', comptes: 'users', serveur: 'ordi' };
export function ChecklistBrancher({ etat, onGeste, onEtape = null, Icon, details = {} }) {
  if (!etat) return null;
  const premier = etat.global && etat.global.etape;
  const lignes = [];
  for (const e of etat.etapes) for (const l of details[e.cle] || []) lignes.push([e.cle, l]);
  return (
    <section className="n-br-progression" aria-label={tr('br.groupe.etapes')} data-br-etapes={String(etat.etapes.length)}>
      <ol className="n-br-pas">
        {etat.etapes.map((e) => {
          // (17 déc., audit UX n° 3) Une extension pas à la version attendue ne s'affiche jamais « Fait » : « À mettre à jour »,
          // au téléphone comme à l'ordinateur (la même règle que la fenêtre de mise à jour).
          const aMettreAJour = e.cle === 'installer' && e.etat === 'fait' && e.raison === 'maj';
          const fait = e.etat === 'fait' && !aMettreAJour;
          const ici = e.cle === premier;
          const vue = aMettreAJour ? 'maj' : fait ? 'fait' : ici ? 'ici' : e.cle === 'serveur' && e.etat !== 'afaire' ? 'facultatif' : e.etat === 'passu' ? 'passu' : 'attente';
          const toucher = onEtape && (e.cle === 'comptes' || e.cle === 'serveur') ? () => onEtape(e.cle) : null;
          const contenu = (
            <>
              <span className="n-br-pas-rond" data-br-vue={vue} aria-hidden="true">
                {Icon ? <Icon name={fait ? 'check' : ICONE_ETAPE[e.cle]} size={fait ? 26 : 22}/> : null}
              </span>
              <span className="n-br-pas-libelle">{tr('br.pas.' + e.cle)}</span>
              <span className="n-br-pas-etat">{tr('br.e.' + (vue === 'ici' ? e.etat : vue === 'attente' ? 'attente' : vue))}</span>
            </>
          );
          return (
            <li key={e.cle} className="n-br-pas-item" data-br-etape={e.cle} data-br-etat={e.etat} data-br-raison={e.raison || ''} data-br-vue={vue}>
              {toucher ? <button type="button" className="n-br-pas-bouton" onClick={toucher} aria-label={`${tr('br.etape.' + e.cle)} — ${tr('br.e.' + (vue === 'ici' ? e.etat : vue === 'attente' ? 'attente' : vue))}`}>{contenu}</button>
                : <div className="n-br-pas-bouton" aria-label={`${tr('br.etape.' + e.cle)} — ${tr('br.e.' + (vue === 'ici' ? e.etat : vue === 'attente' ? 'attente' : vue))}`}>{contenu}</div>}
            </li>
          );
        })}
      </ol>
      {etat.comptes.length ? (
        <ul className="n-br-logos" aria-label={tr('br.pas.comptes')} data-br-logos={String(etat.comptes.length)}>
          {etat.comptes.slice(0, 8).map((c) => (
            <li key={c.site + ':' + c.id} className="n-br-logo" data-br-compte={c.site + ':' + c.id} data-br-compte-etat={c.etat} title={`${c.nom} — ${tr('br.e.' + c.etat)}`}>
              <LogoSite site={c.site} taille={22} nom={NOMS_SITES[c.site]}/>
              <span className="n-br-logo-nom">{c.nom || c.id}</span>
              <span className="n-br-logo-coche" data-br-ok={c.etat === 'branche' ? '1' : '0'} aria-label={tr('br.e.' + c.etat)}>{c.etat === 'branche' && Icon ? <Icon name="check" size={12}/> : null}</span>
            </li>
          ))}
          {etat.comptes.length > 8 ? <li className="n-br-logo n-br-logo-plus">+{etat.comptes.length - 8}</li> : null}
        </ul>
      ) : null}
      {etat.etapes.some((e) => e.cle === 'serveur' && e.etat !== 'fait') && onGeste ? (
        <div className="n-br-gestes"><Bouton variante="texte" onClick={() => onGeste('serveur')} attrs={{ 'data-br-etape-bouton': 'serveur' }}>{tr('br.b.brancherCompte')}</Bouton></div>
      ) : null}
      {lignes.length ? <div className="n-br-details"><Pourquoi attrs={{ 'data-br-pourquoi': 'tout' }}>
        {etat.etapes.map((e) => (details[e.cle] || []).length ? <div key={e.cle} className="n-br-pq-bloc"><p className="n-br-pq-titre">{tr('br.etape.' + e.cle)} · {tr('br.e.' + e.etat)}</p>{(details[e.cle] || []).map((l) => <p key={l}>{l}</p>)}</div> : null)}
      </Pourquoi></div> : null}
    </section>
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

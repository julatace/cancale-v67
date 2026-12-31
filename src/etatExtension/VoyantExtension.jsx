// ── src/etatExtension/VoyantExtension.jsx — LE VOYANT DE L'EXTENSION, toujours à portée (19 déc. 2026) ─────────────
// Julien : « on ne voit pas quand l'extension est connectée, ce n'est pas très visuel, et on ne peut pas savoir les actions
// qu'on peut faire ». Un voyant CALME (téléphone : la tête, à gauche des ronds ; ordinateur : le pied de la colonne) :
// les photos des comptes, chacune avec SA diode (vert = tu peux agir ; ardoise = ouvert en lecture ; gris = fermé ou pas su),
// taille FIXE réservée (rien ne bouge quand l'état arrive), aucune animation qui insiste, aucun rouge, aucun orange.
// Un toucher ouvre la feuille (src/etatExtension/FeuilleVoyant.jsx, refaite le 31 déc.), chargée à ce moment.
import React from 'react';
import { tr } from '../i18n/index.js';
import { AvatarCompte, poserComptesConnectes } from '../natif/CompteV4.jsx';
import { useFaitsAgir } from '../agir/porte.js';
import { ageTraduit } from '../fraicheurTextes.js';
import { quandRelu } from '../fraicheurComptes.js';
import { etatVoyant, situationVoyant } from './regle.js';
import { useCapturesVoyant, relireCapturesVoyant } from './captures.js';
import { DIODE } from './RangeeCompte.jsx';
import { lazySur } from '../chargementSur.js';
import './voyant.css';

// La feuille : chargée au toucher (le voyant est sur chaque écran, sa feuille non).
const FeuilleVoyant = lazySur(() => import('./FeuilleVoyant.jsx'));

const DIODE_GLOBALE = { connecte: 'vert', retard: 'ardoise', eteint: 'gris', passu: 'gris' };

// Les comptes que la porte connaît (ses noms lus : uid Vinted, id Leboncoin / Vestiaire).
export function comptesDesFaits(F) {
  const n = F && F.noms && typeof F.noms === 'object' ? F.noms : {};
  const out = [];
  for (const site of ['vinted', 'leboncoin', 'vestiaire']) for (const [id, nom] of Object.entries(n[site] || {})) if (id) out.push({ site, id, nom: String(nom || '') });
  return out;
}

export function useVoyant({ base, entetes }) {
  const F = useFaitsAgir();
  const [maintenant, setMaintenant] = React.useState(() => Date.now());
  React.useEffect(() => { const t = setInterval(() => setMaintenant(Date.now()), 30000); return () => clearInterval(t); }, []);
  const comptes = React.useMemo(() => comptesDesFaits(F), [F]);
  const caps = useCapturesVoyant({ base, entetes, comptes });
  const e = React.useMemo(() => etatVoyant(F, { comptes, captures: caps === undefined ? undefined : caps ? caps.lus : null, maintenant }), [F, comptes, caps, maintenant]);
  return { e, caps, maintenant, F };
}

const phraseGlobale = (e, sit) => {
  // (31 déc.) L'extension de CE navigateur est sous un autre compte VRM : le voyant le dit, plus « éteinte ».
  if (sit && sit.code === 'autre-vrm') return tr('voy.etat.autre');
  if (sit && sit.code === 'arret') return tr('voy.s.arret');
  if (e.niveau === 'connecte') return tr('voy.etat.connecte');
  if (e.niveau === 'retard') return tr('voy.etat.retard');
  if (e.niveau === 'eteint') return tr(e.vuAt ? 'voy.etat.eteint' : 'voy.etat.jamais');   // (27 déc.) jamais vue : elle n'est pas « éteinte », elle reste à relier
  return tr('voy.etat.passu');
};
const sousGlobale = (e, maintenant, sit) => {
  const morceaux = [];
  if (sit && (sit.code === 'autre-vrm' || sit.code === 'arret')) return '';
  if (e.niveau === 'eteint') morceaux.push(e.vuAt ? tr('voy.vu', { quand: ageTraduit(e.vuAt, maintenant) }) : tr('voy.jamaisVue'));
  if (e.version) morceaux.push(e.niveau === 'retard' && e.attendue ? tr('voy.versionAttendue', { v: e.version, a: e.attendue }) : tr('voy.version', { v: e.version }));
  return morceaux.join(' · ');
};

// LE BOUTON. `forme` : 'tete' (téléphone) · 'pied' (colonne de l'ordinateur, avec sa phrase).
export function BoutonVoyant({ base, entetes, Icon = null, onMaj = null, forme = 'tete' }) {
  const { e, caps, maintenant, F } = useVoyant({ base, entetes });
  const [ouvert, setOuvert] = React.useState(false);
  // (26 déc.) Les comptes ouverts en ce moment (en action ou en lecture) : la surbrillance de leur photo partout (src/natif/CompteV4.jsx).
  React.useEffect(() => { poserComptesConnectes(e.comptes.filter((c) => c.ouvert === true).map((c) => ({ uid: c.id, site: c.site }))); }, [e]);
  React.useEffect(() => { const f = () => setOuvert(true); window.addEventListener('vrm:voyant-ouvrir', f); return () => window.removeEventListener('vrm:voyant-ouvrir', f); }, []);
  const visibles = e.comptes.slice().sort((a, b) => (a.etat === 'agit' ? 0 : 1) - (b.etat === 'agit' ? 0 : 1)).slice(0, 3);
  const sit = React.useMemo(() => situationVoyant(F, e, maintenant), [F, e, maintenant]);
  const phrase = phraseGlobale(e, sit);
  const diodeTete = e.niveau === 'connecte' ? (e.nAgit ? 'vert' : 'ardoise') : DIODE_GLOBALE[e.niveau];
  const nom = `${phrase}${e.nAgit ? ' · ' + tr('voy.nAgit', { n: e.nAgit }) : ''}`;
  return (
    <>
      <button type="button" className="n-voyant" data-voyant={e.niveau} data-voyant-forme={forme} data-voyant-agit={String(e.nAgit)} aria-haspopup="dialog" title={nom}
        data-voyant-comptes={e.comptes.map((c) => `${c.site}:${c.id}=${DIODE[c.etat]}`).join(',')} onClick={() => { setOuvert(true); relireCapturesVoyant(base, entetes); }}>
        {/* (19 déc., banc onglets-v3) Au téléphone, la tête a 3 ronds au plus, dessinés à 38 : le voyant y est UN rond comme les autres
            (son icône et UNE diode — vert si un compte peut agir), les comptes un par un sont dans sa feuille. */}
        {forme === 'tete' ? <span className="n-bouton-icone n-voyant-rond" aria-hidden="true">{Icon ? <Icon name="ordi" size={18}/> : null}</span> : null}
        {forme === 'tete' ? <span className="n-voyant-point" data-voyant-diode={diodeTete} aria-hidden="true"><span className="n-voyant-diode"/></span> : null}
        {/* (30 déc., banc onglets-v3 V1 à 1512) La pile ne se resserre (« aucun compte », 28 px) qu'une fois la liste des comptes LUE
            (`nomsSus`) : pendant la lecture, elle tient la place de trois comptes et « Extension pas reliée » ne glisse plus de 32 px. */}
        {forme === 'tete' ? null : <span className="n-voyant-pile" data-voyant-vide={visibles.length || !(F && F.nomsSus === true) ? undefined : ''} aria-hidden="true">
          {visibles.length ? visibles.map((c) => (
            <span key={c.site + ':' + c.id} className="n-voyant-av" data-voyant-compte={c.site + ':' + c.id} data-voyant-diode={DIODE[c.etat]}>
              <AvatarCompte compte={{ uid: c.id, login: c.nom, site: c.site }} taille={24} site={false}/>
              <span className="n-voyant-diode"/>
            </span>))
            : <span className="n-voyant-av" data-voyant-diode={DIODE_GLOBALE[e.niveau]}><span className="n-voyant-ext">{Icon ? <Icon name="spark" size={14}/> : null}</span><span className="n-voyant-diode"/></span>}
        </span>}
        {forme === 'tete' ? <span className="vrm-sr">{nom}</span> : null}
        {forme === 'pied' ? <span className="n-voyant-textes"><span className="n-voyant-phrase">{phrase}</span><span className="n-voyant-sous">{e.nAgit ? tr('voy.nAgit', { n: e.nAgit }) : sousGlobale(e, maintenant, sit) || '\u00a0'}</span></span> : null}
      </button>
      {ouvert ? <React.Suspense fallback={null}><FeuilleVoyant e={e} sit={sit} F={F} caps={caps} maintenant={maintenant} Icon={Icon} onMaj={onMaj} base={base} entetes={entetes} onFermer={() => setOuvert(false)}/></React.Suspense> : null}
    </>
  );
}

export default BoutonVoyant;

// LA LIGNE CALME d'Annonces : « Relu il y a 12 min », compte par compte (Vinted : ses captures lues). Hauteur réservée
// (24 px, rien ne bouge) ; elle ne relit rien elle-même (le voyant de la tête ou de la colonne la nourrit) ; « pas su » = rien
// d'affirmé ; jamais une carte, jamais un reproche. Du texte seul (pas un bouton de 24 px) : le voyant, juste au-dessus, s'ouvre.
export function LigneRelusComptes({ site = 'tous' }) {
  const F = useFaitsAgir();
  const comptes = React.useMemo(() => comptesDesFaits(F).filter((c) => c.site === 'vinted'), [F]);
  const caps = useCapturesVoyant({ base: '', comptes });
  const [maintenant, setMaintenant] = React.useState(() => Date.now());
  React.useEffect(() => { const t = setInterval(() => setMaintenant(Date.now()), 60000); return () => clearInterval(t); }, []);
  if (!comptes.length || (site !== 'tous' && site !== 'vinted')) return null;
  const e = etatVoyant(F, { comptes, captures: caps === undefined ? undefined : caps ? caps.lus : null, maintenant });
  const lus = e.comptes.filter((c) => Number(c.lu) > 0);
  if (!lus.length) return null;   // rien de lu : la ligne ne dit rien (le voyant dit pourquoi)
  return (
    <div className="n-voyant-relus" data-voyant-relus={String(lus.length)}>
      {lus.map((c) => (
        <span key={c.id} className="n-voyant-relu" data-voyant-relu={c.id} title={quandRelu(c.lu, maintenant)}>
          <span className="n-voyant-av" data-voyant-diode={DIODE[c.etat]} aria-hidden="true"><AvatarCompte compte={{ uid: c.id, login: c.nom, site: c.site }} taille={16} site={false}/><span className="n-voyant-diode"/></span>
          {e.comptes.length > 1 ? <span className="vrm-sensible">{c.nom}</span> : null}
          <span>{tr('voy.relu', { quand: ageTraduit(c.lu, maintenant) })}</span>
        </span>))}
    </div>
  );
}

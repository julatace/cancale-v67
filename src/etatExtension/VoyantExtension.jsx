// ── src/etatExtension/VoyantExtension.jsx — LE VOYANT DE L'EXTENSION, toujours à portée (19 déc. 2026) ─────────────
// Julien : « on ne voit pas quand l'extension est connectée, ce n'est pas très visuel, et on ne peut pas savoir les actions
// qu'on peut faire ». Un voyant CALME (téléphone : la tête, à gauche des ronds ; ordinateur : le pied de la colonne) :
// les photos des comptes, chacune avec SA diode (vert = tu peux agir ; ardoise = ouvert en lecture ; gris = fermé ou pas su),
// taille FIXE réservée (rien ne bouge quand l'état arrive), aucune animation qui insiste, aucun rouge, aucun orange.
// Un toucher ouvre la feuille : l'état en UNE phrase, depuis quand, la version ; « Maintenant » (le robot, 5.670) ; puis,
// compte par compte, ouvert maintenant, lu quand (relatif + date) et ce qui a été lu, et les TUILES « ce que tu peux faire »
// — chacune le verdict de la porte (`peutAgir`), jamais une promesse à part (src/etatExtension/regle.js).
import React from 'react';
import { tr, localeCourante } from '../i18n/index.js';
import { Feuille, Groupe, Bouton } from '../natif/index.js';
import { AvatarCompte, poserComptesConnectes } from '../natif/CompteV4.jsx';
import { LogoSite } from '../natif/LogoSite.jsx';
import { useFaitsAgir } from '../agir/porte.js';
import { texteCourt } from '../agir/Agir.jsx';
import { ageTraduit } from '../fraicheurTextes.js';
import { quandRelu } from '../fraicheurComptes.js';
import { etatVoyant, gesteDeblocage, VOYANT_ALLUME_MS } from './regle.js';
import { useCapturesVoyant, detailCapturesVoyant, relireCapturesVoyant } from './captures.js';
import { relectureDuCompte } from './relecture.js';
import { lazySur } from '../chargementSur.js';
import './voyant.css';

// « Maintenant » (le robot, 5.670) : chargé seulement quand la feuille s'ouvre.
const RobotMaintenant = lazySur(() => import('../robot/RobotMaintenant.jsx'));

const SITES = { vinted: 'Vinted', leboncoin: 'Leboncoin', vestiaire: 'Vestiaire Collective' };
const LIENS = { vinted: 'https://www.vinted.fr', leboncoin: 'https://www.leboncoin.fr/compte/part/mes-annonces', vestiaire: 'https://fr.vestiairecollective.com' };
// La diode d'un compte (jamais rouge, jamais orange) : vert = agir ; ardoise = ouvert en lecture / à mettre à jour ; gris = le reste.
const DIODE = { agit: 'vert', lecture: 'ardoise', retard: 'ardoise', ferme: 'gris', passu: 'gris' };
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

const phraseGlobale = (e, maintenant) => {
  if (e.niveau === 'connecte') return tr('voy.etat.connecte');
  if (e.niveau === 'retard') return tr('voy.etat.retard');
  if (e.niveau === 'eteint') return tr(e.vuAt ? 'voy.etat.eteint' : 'voy.etat.jamais');   // (27 déc.) jamais vue : elle n'est pas « éteinte », elle reste à relier
  return tr('voy.etat.passu');
};
const sousGlobale = (e, maintenant) => {
  const morceaux = [];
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
  const phrase = phraseGlobale(e, maintenant);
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
        {forme === 'pied' ? <span className="n-voyant-textes"><span className="n-voyant-phrase">{phrase}</span><span className="n-voyant-sous">{e.nAgit ? tr('voy.nAgit', { n: e.nAgit }) : sousGlobale(e, maintenant) || '\u00a0'}</span></span> : null}
      </button>
      {ouvert ? <FeuilleVoyant e={e} caps={caps} maintenant={maintenant} Icon={Icon} onMaj={onMaj} presences={F && F.presences} base={base} entetes={entetes} onFermer={() => setOuvert(false)}/> : null}
    </>
  );
}

function Tuile({ t, Icon }) {
  return (
    <span className="n-voyant-tuile" data-voyant-tuile={t.id} data-voyant-ok={t.ok ? 'oui' : 'non'} data-voyant-famille={t.famille || undefined}
      title={t.ok ? undefined : (t.verdict ? texteCourt(t.verdict) : '')}>
      <span className="n-voyant-tuile-ic" aria-hidden="true">{Icon ? <Icon name={t.ok ? t.icone : 'lock'} size={18}/> : null}</span>
      <span className="n-voyant-tuile-l">{tr('voy.t.' + t.id)}</span>
      <span className="vrm-sr">{t.ok ? ' · ' + tr('voy.t.oui') : ' · ' + tr('voy.t.non')}</span>
    </span>
  );
}

function LigneCapte({ d }) {
  if (!d) return null;
  const m = [];
  if (Number.isInteger(d.annonces)) m.push(tr('voy.n.annonces', { n: d.annonces }));
  if (Number.isInteger(d.ventes)) m.push(tr('voy.n.ventes', { n: d.ventes }));
  if (Number.isInteger(d.messages)) m.push(tr('voy.n.messages', { n: d.messages }));
  if (!m.length) return null;
  return <span className="n-voyant-capte" data-voyant-capte="">{tr('voy.capte', { quoi: m.join(' · ') })}</span>;
}

// (20 déc., ext. 5.728 `relecturefond`) L'heure d'une relecture prévue ou d'une reprise (« 14:32 »).
// (30 déc., revue onboarding) À l'heure de PARIS, comme « Lu aujourd'hui à … » juste à côté (`quandRelu`) : un seul fuseau par feuille.
export const heureCourte = (ms) => { try { return new Date(ms).toLocaleTimeString(localeCourante(), { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Paris' }); } catch (_) { return ''; } };
// (30 déc., revue onboarding) « Brancher VRM » (?tab=extension) : la page où sont « Connecter » et « Reprendre ».
const allerBrancher = (fermer) => { try { if (fermer) fermer(); window.dispatchEvent(new CustomEvent('vrm:aller', { detail: '?tab=extension' })); } catch (_) {} };
// Ce que dit la relecture sans naviguer : la prochaine (tout va bien) ou la raison pour laquelle elle n'a pas lieu.
export function phraseRelecture(rf, site) {
  if (!rf) return '';
  if (rf.code) return tr('voy.rf.c.' + rf.code, { site: SITES[site] || site, h: rf.jusqua ? heureCourte(rf.jusqua) : '' });
  return rf.prochain ? tr('voy.rf.prochaine', { h: heureCourte(rf.prochain) }) : '';
}

// (20 déc., relecture-fond) « Lu il y a … » par sorte de données (annonces, ventes, achats, messages, avis, notifications) :
//   seulement ce qui a été lu (une sorte jamais lue n'est pas dite ici, la phrase « Lu : … » reste).
const ORDRE_FRAICHEUR = ['annonces', 'ventes', 'achats', 'messages', 'avis', 'notifications'];
function LigneFraicheurSortes({ d, maintenant }) {
  const q = d && d.quand; if (!q) return null;
  const l = ORDRE_FRAICHEUR.filter((s) => Number(q[s]) > 0);
  if (!l.length) return null;
  return <span className="n-voyant-lu" data-voyant-sortes={l.join(',')}>{l.map((s) => tr('voy.f.item', { quoi: tr('voy.f.' + s), quand: ageTraduit(q[s], maintenant) })).join(' · ')}</span>;
}
function CompteVoyant({ c, detail, maintenant, Icon, onMaj, rf = null, onFermer = null }) {
  const g = gesteDeblocage(c);
  const etat = tr('voy.compte.' + c.etat);
  // La dernière lecture : la capture rangée, ou la relecture sans naviguer si elle est plus récente (Leboncoin, Vestiaire : seule source).
  const luMs = rf && rf.lu && !(Number(c.lu) >= rf.lu) ? rf.lu : c.lu;
  const lu = luMs === undefined ? tr('voy.luPasSu') : luMs ? tr('voy.lu', { quand: ageTraduit(luMs, maintenant), date: quandRelu(luMs, maintenant) }) : tr('voy.jamaisLu');
  const phraseRf = phraseRelecture(rf, c.site);
  // UNE raison pour le compte (la même sur chaque tuile éteinte est UNE phrase, §7), et UN geste qui la lève.
  const raison = c.raison ? texteCourt(c.raison) : '';
  const gesteEl = g === 'maj' && onMaj ? <Bouton variante="texte" onClick={onMaj} attrs={{ 'data-voyant-geste': 'maj' }}>{tr('voy.g.maj')}</Bouton>
    : g === 'ouvrir' ? <a className="sb-lien n-voyant-lien" href={LIENS[c.site]} target="_blank" rel="noreferrer" data-voyant-geste="ouvrir">{tr('voy.g.ouvrir', { site: SITES[c.site] || c.site, compte: c.nom })}</a>
    // (30 déc., revue onboarding) « Connecte l'extension » et « Reprends l'extension » sont de VRAIS boutons (avant : un texte gras
    // inerte qui imitait un lien) : ils mènent à Brancher VRM, où sont « Connecter » et « Reprendre ».
    : g ? <Bouton variante="texte" onClick={() => allerBrancher(onFermer)} attrs={{ 'data-voyant-geste': g }}>{tr('voy.g.' + g)}</Bouton> : null;
  return (
    <Groupe nu attrs={{ 'data-voyant-ligne': c.site + ':' + c.id, 'data-voyant-etat': c.etat, 'data-voyant-ouvert': c.ouvert === null ? 'passu' : c.ouvert ? 'oui' : 'non' }}>
      <div className="n-voyant-carte">
        <div className="n-voyant-tete">
          <span className="n-voyant-av is-grand" data-voyant-diode={DIODE[c.etat]} aria-hidden="true"><AvatarCompte compte={{ uid: c.id, login: c.nom, site: c.site }} taille={40}/><span className="n-voyant-diode"/></span>
          <span className="n-voyant-tete-t">
            <span className="n-voyant-nom vrm-sensible"><LogoSite site={c.site} taille={14} nom={SITES[c.site]}/> {c.nom}</span>
            <span className="n-voyant-etat" data-voyant-diode={DIODE[c.etat]}>{etat}</span>
            <span className="n-voyant-lu">{lu}</span>
            {phraseRf ? <span className="n-voyant-lu" data-voyant-relecture={rf.code || 'ok'}>{phraseRf}</span> : null}
            <LigneCapte d={detail}/>
            <LigneFraicheurSortes d={detail} maintenant={maintenant}/>
          </span>
        </div>
        <div className="n-voyant-tuiles" role="list" aria-label={tr('voy.peut')}>
          {c.tuiles.map((t) => <span role="listitem" key={t.id}><Tuile t={t} Icon={Icon}/></span>)}
        </div>
        {raison || gesteEl ? <div className="n-voyant-pourquoi" data-voyant-raison={c.raison ? c.raison.raison : ''}>{raison ? <span>{raison}</span> : null}{gesteEl}</div> : null}
      </div>
    </Groupe>
  );
}

export function FeuilleVoyant({ e, caps, maintenant, Icon, onMaj, presences = null, base = '', entetes = null, onFermer }) {
  const sous = sousGlobale(e, maintenant);
  const allumes = Array.isArray(presences) ? presences.filter((p) => p && Number(p.atMs) > 0 && maintenant - Number(p.atMs) < VOYANT_ALLUME_MS) : [];
  return (
    <Feuille ouverte onFermer={onFermer} titre={tr('voy.titre')} attrs={{ 'data-voyant-feuille': e.niveau }}>
      <div className="n-voyant-entete" data-voyant-diode={DIODE_GLOBALE[e.niveau]}>
        <span className="n-voyant-diode is-grande" aria-hidden="true"/>
        <span className="n-voyant-entete-t"><b data-voyant-phrase="">{phraseGlobale(e, maintenant)}</b>{sous ? <span>{sous}</span> : null}</span>
      </div>
      {allumes.length ? <div className="n-voyant-robot"><React.Suspense fallback={null}><RobotMaintenant presences={allumes} base={base} entetes={entetes} Icon={Icon}/></React.Suspense></div> : null}
      {/* (29 déc., revue Menu n° 10) Une alerte dit quoi faire (§2.7) : extension jamais vue, éteinte, pas sue, en retard ou sans compte ⇒
          UNE phrase du geste et UN bouton vers « Brancher VRM » (la page Extension, où l'installer, la mettre à jour, la connecter). */}
      {!e.comptes.length || ['eteint', 'passu', 'retard'].includes(e.niveau) ? <div className="n-voyant-vide n-voyant-quoi-faire" data-voyant-quoi-faire={e.niveau}>
        <span>{e.niveau === 'retard' ? tr('voy.geste.retard') : tr('voy.geste.installer')}</span>
        <Bouton variante="texte" onClick={() => { if (onFermer) onFermer(); if (onMaj) onMaj(); else { try { window.dispatchEvent(new Event('vrm:extension-ouvrir')); } catch (_) {} } }} attrs={{ 'data-voyant-geste': 'brancher' }}>{tr('nav.extension')}</Bouton>
      </div> : null}
      {!e.comptes.length ? <p className="n-voyant-vide">{tr('voy.aucunCompte')}</p>
        : e.comptes.map((c) => <CompteVoyant key={c.site + ':' + c.id} c={c} detail={detailCapturesVoyant(caps, c.site, c.id)} maintenant={maintenant} Icon={Icon} onMaj={onMaj} onFermer={onFermer} rf={relectureDuCompte(presences, c, maintenant)}/>)}
      {/* (30 déc., revue onboarding) Jamais vue, éteinte, « pas su » ou aucun compte : la feuille dit QUOI faire — un chemin vers
          Brancher VRM (installer, connecter), et pour « pas su » le geste (recharger la page). */}
      {voyantSansIssue(e) ? (
        <div className="n-voyant-pourquoi n-voyant-issue" data-voyant-issue={e.niveau}>
          {e.niveau === 'passu' ? <span>{tr('voy.passuGeste')}</span> : null}
          <Bouton variante="texte" onClick={() => allerBrancher(onFermer)} attrs={{ 'data-voyant-geste': 'brancher-vrm' }}>{tr('voy.g.brancherVrm')}</Bouton>
        </div>
      ) : null}
    </Feuille>
  );
}

export default BoutonVoyant;
// La feuille n'offre-t-elle AUCUN geste ? (éteinte sans jamais avoir été vue, pas su, ou aucun compte vu)
export const voyantSansIssue = (e) => !!e && ((e.niveau === 'eteint' && !e.vuAt) || e.niveau === 'passu' || !(Array.isArray(e.comptes) && e.comptes.length));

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

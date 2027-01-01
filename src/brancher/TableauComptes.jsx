// ═══════════════════════════════════════════════════════════════════════════
// « ÉTAT DES COMPTES » — LA FORME (5 déc., lot sante-comptes)
// ═══════════════════════════════════════════════════════════════════════════
// La règle est src/brancher/tableauComptes.js (pure). Ici : une carte par compte (logo, nom, une étiquette d'état), trois
// faits courts (branché où, lu quand, frein Vinted), les jauges des envois face aux plafonds, et UN bouton verbe quand un
// toucher répare. En tête, la pause de Vinted quand elle court (heure de reprise, code, demande, requête si connue).
// Le détail des sources est sous UN « Pourquoi ? ». Aucune teinte d'accent : « à faire » = l'encre pleine et le gras,
// « OK » = gris, « pas su » = « — » ET sa raison. Lectures : celles de « Brancher VRM » (useBrancher, passées par la page)
// et UNE projection du diagnostic (`panel_diag_capture.rates.vinted_pause`, quatre scalaires) ; aucune écriture.
// ═══════════════════════════════════════════════════════════════════════════
import { nomSecable } from '../nomSecable.jsx';   // (1er janv.) un pseudo long se lit en entier, replié à ses « _ »
import React from 'react';
import { tr, heure as heureLoc, nombre, date as dateLoc } from '../i18n/index.js';
import { Bouton, LogoSite } from '../natif/index.js';
import { Pourquoi } from '../natif/Actions.jsx';
import { tableauComptes } from './tableauComptes.js';
import { NOMS_SITES, ilYa } from './Brancher.jsx';
import { SUPABASE_URL, sbAuth } from '../App.jsx';
import { useComptesBloques } from '../compteBloqueEtat.js';   // `panel_comptes_etat` : restreint · suspendu · actif (une lecture partagée)
import './tableau-comptes.css';

// La dernière pause posée par une extension de ce compte VRM : `undefined` on lit · `null` pas su / aucune · objet.
export function useDiagPause(actif = true) {
  const [v, setV] = React.useState(undefined);
  React.useEffect(() => {
    if (!actif) return undefined;
    let mort = false;
    const lire = () => fetch(`${SUPABASE_URL}/rest/v1/app_data?id=eq.panel_diag_capture&select=vp:data->rates->vinted_pause`, { headers: sbAuth(), cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null)).catch(() => null)
      .then((rows) => { if (!mort) setV(Array.isArray(rows) ? ((rows[0] && rows[0].vp && typeof rows[0].vp === 'object') ? rows[0].vp : null) : null); });
    lire();
    const m = setInterval(lire, 120000);
    return () => { mort = true; clearInterval(m); };
  }, [actif]);
  return v;
}

function Jauge({ cle, v, raisonPasSu, raisonDite = false }) {
  if (v === undefined) return <div className="n-tc-jauge" data-tc-jauge={cle} data-tc-jauge-etat="lecture"><span className="n-tc-jauge-nom">{tr('edc.j.' + cle)}</span><span className="n-tc-jauge-val">…</span></div>;
  if (!v) return (
    <div className="n-tc-jauge" data-tc-jauge={cle} data-tc-jauge-etat="passu">
      <span className="n-tc-jauge-nom">{tr('edc.j.' + cle)}</span><span className="n-tc-jauge-val n-tc-passu" title={raisonDite ? tr(raisonPasSu) : undefined}>{raisonDite ? '—' : tr(raisonPasSu)}</span>
    </div>
  );
  const pct = v.max ? Math.max(0, Math.min(100, Math.round((v.n / v.max) * 100))) : 0;
  const plein = v.max != null && v.n >= v.max;
  return (
    <div className="n-tc-jauge" data-tc-jauge={cle} data-tc-jauge-etat="lu" data-tc-n={v.n} data-tc-max={v.max == null ? '' : v.max} data-tc-plein={plein ? '1' : '0'}>
      <span className="n-tc-jauge-nom">{tr('edc.j.' + cle)}</span>
      <span className="n-tc-jauge-val">{nombre(v.n)}{v.max != null ? <span className="n-tc-jauge-max">/{nombre(v.max)}</span> : null}</span>
      {v.max != null ? <span className="n-tc-barre" role="meter" aria-label={tr('edc.j.' + cle)} aria-valuemin={0} aria-valuemax={v.max} aria-valuenow={v.n}><i style={{ width: pct + '%' }}/></span> : null}
    </div>
  );
}

function texteConnexion(cx) {
  if (cx.code === 'ici') return cx.ou ? tr('edc.cx.iciNom', { nom: cx.ou }) : tr('edc.cx.ici');
  if (cx.code === 'ailleurs') return cx.ou ? tr('edc.cx.ailleurs', { nom: cx.ou }) : tr('edc.cx.ferme');
  return tr('edc.cx.' + cx.code);
}
function texteLu(lu, maintenant) {
  if (lu.at) return ilYa(lu.at, maintenant);
  if (lu.lecture) return '…';
  return tr(lu.su ? 'edc.lu.jamais' : 'edc.lu.passu');
}
function texteFrein(f) {
  if (f.code === 'pause' || f.code === 'prudence') return tr('edc.fr.' + f.code, { heure: heureLoc(f.jusqua) });
  return tr('edc.fr.' + f.code);
}

// L'état du compte chez Vinted, en clair (« Restreint jusqu'au 9 décembre 2026 », « Compte suspendu », « — · … »).
function texteStatut(st) {
  if (st === undefined) return tr('edc.st.lecture');
  if (st.code === 'restreint') return st.jusqua ? tr('edc.st.restreint', { date: dateLoc(st.jusqua, { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/Paris' }) }) : tr('edc.st.restreintSansDate');
  if (st.code === 'passu') return tr('edc.st.passu');
  return tr('edc.st.' + st.code);
}

// (14 déc., simplifier-reglages — Julien : « clair, net, précis ; ça fait un peu brouillon ») UNE rangée par compte dans UNE
// carte : logo, nom, une ligne (branché où · lu quand · le frein de Vinted s'il y en a un), l'étiquette. Le reste (statut,
// chaque fait, les trois jauges et leurs « — · raison ») se déplie en touchant la rangée : rien n'est retiré. Ce qui demande un
// geste reste toujours visible : la bande « Restreint / Suspendu » et le bouton verbe.
function Carte({ l, maintenant, onGeste, telephone }) {
  const passuExt = telephone ? 'edc.j.passuExt' : 'edc.j.passu';
  const grave = !!(l.statut && (l.statut.code === 'restreint' || l.statut.code === 'suspendu'));
  const freinDit = l.frein && !['sansObjet', 'aucun', 'passu', 'lecture'].includes(l.frein.code);
  const resume = [
    l.lu.at ? `${tr('edc.f.lu')} ${texteLu(l.lu, maintenant)}` : texteLu(l.lu, maintenant),
    l.connexion.code !== 'passu' && l.connexion.code !== 'lecture' ? texteConnexion(l.connexion) : null,
  ].filter(Boolean).join(' · ');
  return (
    <li className="n-tc-carte" data-tc-ligne={l.cle} data-tc-site={l.site} data-tc-ton={l.ton} data-tc-connexion={l.connexion.code}
      data-tc-lu={l.lu.at ? String(l.lu.at) : l.lu.lecture ? 'lecture' : (l.lu.su ? 'jamais' : 'passu')} data-tc-lu-vieux={l.lu.vieux ? '1' : '0'}
      data-tc-frein={l.frein.code} data-tc-frein-jusqua={l.frein.jusqua ? String(l.frein.jusqua) : ''} data-tc-geste={l.geste || ''}
      data-tc-statut={l.statut === undefined ? (l.site === 'vinted' ? 'lecture' : '') : l.statut ? l.statut.code : ''} data-tc-statut-jusqua={l.statut && l.statut.jusqua ? String(l.statut.jusqua) : ''}>
      <details className="n-tc-repli">
        <summary className="n-tc-carte-tete">
          <LogoSite site={l.site} taille={28} nom={NOMS_SITES[l.site]}/>
          <span className="n-tc-ident">
            <span className="n-tc-nom">{nomSecable(l.nom || l.id)}</span>
            {/* Un seul nœud de texte : coupé par « … » sans jamais dépasser de la carte. */}
            <span className="n-tc-ligne" data-tc-resume-ligne="" data-tc-fort={l.lu.vieux || (freinDit && ['captcha', 'moderation', 'deconnecte'].includes(l.frein.code)) ? '1' : undefined}>
              {freinDit ? `${resume} · ${texteFrein(l.frein)}` : resume}
            </span>
          </span>
          <span className="n-tc-etiq" data-tc-etiq={l.ton}>{tr('edc.ton.' + l.ton)}</span>
          <svg className="n-tc-chev" width="13" height="13" viewBox="0 0 13 13" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m4 1.5 5 5-5 5"/></svg>
        </summary>
        <div className="n-tc-detail">
          <dl className="n-tc-faits">
            {l.site === 'vinted' && !grave ? <div data-tc-fait="statut"><dt>{tr('edc.f.statut')}</dt><dd data-tc-passu={!l.statut || l.statut.code === 'passu' ? '1' : undefined}>{texteStatut(l.statut)}</dd></div> : null}
            <div data-tc-fait="connexion"><dt>{tr('edc.f.connexion')}</dt><dd data-tc-passu={l.connexion.code === 'passu' ? '1' : undefined}>{texteConnexion(l.connexion)}</dd></div>
            <div data-tc-fait="lu"><dt>{tr('edc.f.lu')}</dt><dd data-tc-fort={l.lu.vieux ? '1' : undefined}>{texteLu(l.lu, maintenant)}</dd></div>
            {l.frein.code !== 'sansObjet' ? <div data-tc-fait="frein"><dt>{tr('edc.f.frein')}</dt>
              <dd data-tc-fort={['captcha', 'moderation', 'deconnecte'].includes(l.frein.code) ? '1' : undefined}>{texteFrein(l.frein)}</dd></div> : null}
          </dl>
          {/* Les envois face aux plafonds (« — » et sa raison quand ils ne sont pas sus) : la même raison n'est écrite qu'une fois. */}
          {l.envois ? ((hPassu) => (
            <div className="n-tc-jauges">
              <Jauge cle="heure" v={l.envois.heure} raisonPasSu="edc.j.passu"/>
              <Jauge cle="jour" v={l.envois.jour} raisonPasSu="edc.j.passu" raisonDite={hPassu}/>
              <Jauge cle="favoris" v={l.envois.favoris} raisonPasSu={passuExt} raisonDite={passuExt === 'edc.j.passu' && hPassu}/>
            </div>
          ))(l.envois.heure !== undefined && !l.envois.heure) : null}
        </div>
      </details>
      {grave ? <p className="n-tc-statut-bande" role="status" data-tc-statut-bande={l.statut.code}>{texteStatut(l.statut)}</p> : null}
      {l.geste ? <div className="n-tc-geste"><Bouton onClick={() => onGeste && onGeste(l.geste, l)} attrs={{ 'data-tc-bouton': l.geste }}>{tr('edc.b.' + l.geste)}</Bouton></div> : null}
    </li>
  );
}

function BandePause({ p }) {
  if (!p) return null;
  const req = p.req ? `${p.req.m} ${p.req.h ? p.req.h + ' ' : ''}${p.req.c}` : '';
  return (
    <div className="n-tc-pause" role="status" data-tc-pause={String(p.jusqua)} data-tc-pause-statut={p.statut == null ? '' : String(p.statut)}
      data-tc-pause-famille={p.famille || ''} data-tc-pause-req={req} data-tc-pause-source={p.source}>
      <p className="n-tc-pause-titre">{tr('edc.pause.titre', { heure: heureLoc(p.jusqua) })}</p>
      <dl className="n-tc-pause-faits">
        <div><dt>{tr('edc.pause.statut')}</dt><dd>{p.statut == null ? '—' : String(p.statut)}</dd></div>
        <div><dt>{tr('edc.pause.famille')}</dt><dd>{p.famille || '—'}</dd></div>
        <div><dt>{tr('edc.pause.req')}</dt><dd className={req ? 'n-tc-req' : 'n-tc-passu'}>{req || tr('edc.pause.reqPasSu')}</dd></div>
        <div><dt>{tr('edc.pause.ou')}</dt><dd>{tr('edc.pause.source.' + p.source)}</dd></div>
      </dl>
    </div>
  );
}

// `br` : ce que rend useBrancher (faits, vm, etat, listes, autresSites, maintenant).
export default function TableauComptes({ br, onGeste }) {
  const diag = useDiagPause(true);
  const cb = useComptesBloques();
  const maintenant = br.maintenant || Date.now();
  const t = tableauComptes({ vm: br.vm, etat: br.etat, faits: br.faits, listes: br.listes, ebay: br.autresSites ? br.autresSites.ebay : undefined, diag, lusVinted: br.lus, etatsComptes: cb.etats, maintenant });
  const entete = t.code === 'geste' ? tr('edc.code.geste', { n: t.aFaire }) : tr('edc.code.' + t.code);
  return (
    <section className="n-tc" aria-labelledby="n-tc-titre" data-tableau-comptes="" data-tc-code={t.code} data-tc-n={String(t.lignes.length)}>
      <div className="n-tc-tete">
        <h2 id="n-tc-titre" className="n-tc-titre">{tr('edc.titre')}</h2>
        <span className="n-tc-resume" data-tc-resume={t.code}>{entete}</span>
      </div>
      <BandePause p={t.pause}/>
      <ul className="n-tc-grille">
        {t.lignes.map((l) => <Carte key={l.cle} l={l} maintenant={maintenant} onGeste={onGeste} telephone={!(br.faits && br.faits.ext && br.faits.ext.present)}/>)}
        {t.sitesPasSu.map((s) => (
          <li key={'passu:' + s} className="n-tc-carte" data-tc-ligne={'passu:' + s} data-tc-site={s} data-tc-ton="passu">
            <div className="n-tc-carte-tete"><LogoSite site={s} taille={28} nom={NOMS_SITES[s]}/>
              <span className="n-tc-ident"><span className="n-tc-nom">{NOMS_SITES[s]}</span><span className="n-tc-ligne n-tc-passu n-tc-site-passu">{tr('edc.site.pasSu')}</span></span>
              <span className="n-tc-etiq" data-tc-etiq="passu">{tr('edc.ton.passu')}</span></div>
          </li>
        ))}
      </ul>
      <div className="n-tc-pq"><Pourquoi attrs={{ 'data-tc-pourquoi': '' }}>
        {[1, 2, 3, 4, 5, 6].map((i) => <p key={i}>{tr('edc.pq.' + i)}</p>)}
      </Pourquoi></div>
    </section>
  );
}

// ── src/extension/IndicateurExtension.jsx — le voyant de l'extension, à côté du logo VRM (20 déc., logo-extension-sites) ──
// Julien, à l'ordinateur : voir d'un coup d'œil si l'extension est allumée, et sur combien de ses navigateurs.
// Un bouton compact (une diode + le nombre de navigateurs allumés) ; touché, une petite feuille : chaque navigateur, sa
// version (« à jour » / « à mettre à jour »), quand il a été vu, les comptes ouverts dans ses onglets. La règle :
// src/extension/indicateurExtension.js (pure) ; les faits : la porte d'« agir » (src/agir/porte.js), aucune lecture neuve.
// Chargé à la demande depuis la barre latérale (la règle de la vue Connexions reste hors du premier JS).
import { formatRelatif } from '../formatRelatif.js';
import React from 'react';
import { createPortal } from 'react-dom';
import { tr, localeCourante } from '../i18n/index.js';
import { useFaitsAgir } from '../agir/porte.js';
import { indicateurExtension } from './indicateurExtension.js';
import { LogoSite } from '../natif/LogoSite.jsx';
import './indicateur-extension.css';

const NAVS = { chrome: 'Chrome', edge: 'Edge', opera: 'Opera', firefox: 'Firefox', orion: 'Orion', brave: 'Brave', arc: 'Arc', safari: 'Safari' };
const SYS = { mac: 'Mac', windows: 'Windows', linux: 'Linux', iphone: 'iPhone', ipad: 'iPad', android: 'Android', chromeos: 'Chromebook' };
const nomNav = (n) => [NAVS[n.nav] || '', SYS[n.sys] || ''].filter(Boolean).join(' · ') || tr('ie.navInconnu');

function ilYa(at, maintenant) {
  if (!at) return '';
  const s = Math.max(0, Math.round((maintenant - at) / 1000));
  let rtf = null; try { rtf = formatRelatif(localeCourante(), { numeric: 'auto', style: 'short' }); } catch (_) { rtf = null; }
  if (!rtf) return '';
  if (s < 60) return rtf.format(0, 'second');
  if (s < 3600) return rtf.format(-Math.round(s / 60), 'minute');
  if (s < 86400) return rtf.format(-Math.round(s / 3600), 'hour');
  return rtf.format(-Math.round(s / 86400), 'day');
}

export default function IndicateurExtension() {
  const faits = useFaitsAgir();
  const [, tic] = React.useState(0);
  React.useEffect(() => { const t = setInterval(() => tic((x) => x + 1), 30000); return () => clearInterval(t); }, []);
  const maintenant = Date.now();
  const v = indicateurExtension(faits, maintenant);
  const [ouvert, poserOuvert] = React.useState(false);
  const bouton = React.useRef(null), feuille = React.useRef(null);
  const [pos, setPos] = React.useState(null);
  const fermer = React.useCallback((rendre) => { poserOuvert(false); if (rendre && bouton.current) try { bouton.current.focus(); } catch (_) {} }, []);
  React.useLayoutEffect(() => {
    if (!ouvert) { setPos(null); return undefined; }
    const placer = () => { const a = bouton.current; if (!a) return; const r = a.getBoundingClientRect(); setPos({ left: Math.max(8, Math.round(r.left)), top: Math.round(r.bottom + 8) }); };
    placer(); window.addEventListener('resize', placer);
    return () => window.removeEventListener('resize', placer);
  }, [ouvert]);
  React.useEffect(() => {
    if (!ouvert) return undefined;
    const touche = (e) => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); fermer(true); } };
    const dehors = (e) => { const m = feuille.current, a = bouton.current; if ((m && m.contains(e.target)) || (a && a.contains(e.target))) return; fermer(false); };
    document.addEventListener('keydown', touche, true); document.addEventListener('pointerdown', dehors, true);
    return () => { document.removeEventListener('keydown', touche, true); document.removeEventListener('pointerdown', dehors, true); };
  }, [ouvert, fermer]);

  const phrase = v.etat === 'on' ? tr('ie.on', { n: v.n }) : v.etat === 'off' ? tr('ie.off') : v.raison === 'lecture' ? tr('ie.lecture') : tr('ie.passu');
  const chiffre = v.etat === 'on' ? String(v.n) : v.etat === 'off' ? '0' : '?';
  const ouvrirPage = () => { fermer(false); try { window.dispatchEvent(new Event('vrm:extension-ouvrir')); } catch (_) {} };
  return (
    <>
      <button ref={bouton} type="button" className="n-ie-bouton" data-ie="" data-ie-etat={v.etat} data-ie-n={v.n == null ? '' : String(v.n)} data-ie-raison={v.raison || undefined}
        aria-haspopup="dialog" aria-expanded={ouvert ? 'true' : 'false'} aria-controls={ouvert ? 'vrm-ie-feuille' : undefined}
        aria-label={chiffre + ' · ' + tr('ie.titre') + ' — ' + phrase} data-bulle={phrase} onClick={() => poserOuvert((o) => !o)}>
        <span className="n-ie-diode" data-ie-diode={v.etat} aria-hidden="true"/>
        <span className="n-ie-n" aria-hidden="true">{chiffre}</span>
      </button>
      {ouvert && typeof document !== 'undefined' ? createPortal(
        <div ref={feuille} id="vrm-ie-feuille" className="n-ie-feuille" role="dialog" aria-label={tr('ie.titre')} data-ie-feuille="" data-ie-etat={v.etat}
          style={pos ? { left: pos.left, top: pos.top } : { visibility: 'hidden' }}>
          <div className="n-ie-tete">
            <span className="n-ie-diode" data-ie-diode={v.etat} aria-hidden="true"/>
            <span className="n-ie-tete-textes"><b className="n-ie-titre">{tr('ie.titre')}</b><span className="n-ie-phrase" data-ie-phrase="">{phrase}</span></span>
          </div>
          {v.navigateurs.length ? (
            <ul className="n-ie-liste">
              {v.navigateurs.map((n) => (
                <li key={n.id} className="n-ie-nav" data-ie-nav={n.id} data-ie-allume={n.allume ? '1' : '0'} data-ie-version={n.version}>
                  <span className="n-ie-diode" data-ie-diode={n.allume ? 'on' : 'off'} aria-hidden="true"/>
                  <span className="n-ie-nav-corps">
                    <span className="n-ie-nav-nom">{nomNav(n)}{n.ici ? <span className="n-ie-ici"> · {tr('ie.ici')}</span> : null}</span>
                    <span className="n-ie-nav-meta">
                      <span data-ie-ver="">{n.ver || '—'}</span>
                      {' · '}
                      <span className="n-ie-maj" data-ie-maj={n.version}>{n.version === 'a-jour' ? tr('ie.aJour') : n.version === 'ancienne' ? tr('ie.aMettreAJour') : tr('ie.versionPasSue')}</span>
                      {' · '}
                      <span data-ie-vu="">{n.allume && n.ici ? tr('ie.maintenant') : n.atMs ? tr('ie.vu', { quand: ilYa(n.atMs, maintenant) }) : tr('ie.jamais')}</span>
                    </span>
                    {n.comptes.length ? (
                      <span className="n-ie-comptes">
                        {n.comptes.slice(0, 6).map((c) => (
                          <span key={c.site + ':' + c.id} className="n-ie-compte" data-ie-compte={c.site}><LogoSite site={c.site} taille={14} serree/><span className="n-ie-compte-nom vrm-sensible">{c.nom || '—'}</span></span>
                        ))}
                        {n.comptes.length > 6 ? <span className="n-ie-compte">+{n.comptes.length - 6}</span> : null}
                      </span>
                    ) : null}
                  </span>
                </li>
              ))}
            </ul>
          ) : <p className="n-ie-vide" data-ie-vide="">{v.etat === 'passu' ? tr('ie.passuDetail') : tr('ie.aucun')}</p>}
          <button type="button" className="n-ie-lien" data-ie-ouvrir="" onClick={ouvrirPage}>{tr('ie.ouvrir')}</button>
        </div>, document.body) : null}
    </>
  );
}

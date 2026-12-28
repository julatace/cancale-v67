// ════════════════════════════════════════════════════════════════════════════
//  « MON MOIS AVEC VRM » (22 déc. 2026, lot bilan-vacances) — la feuille ouverte depuis Mes chiffres (« Partager mon mois »).
//  AUCUNE RÈGLE ICI : tout vient de src/bilanMoisPartage.js (pur, exécuté par scripts/audit-bilan-partage.cjs).
//  Chaque chiffre a son « Pourquoi ? » ; l'image est dessinée depuis `lignesImage` SEULEMENT (le mois, des nombres,
//  « vrm.center » — jamais un pseudo, un titre, un compte) ; « Montrer les montants » décoché ⇒ aucune somme.
//  Rien n'est lu avant l'ouverture ; rien n'est écrit (la case « montants » est une commodité de CET appareil).
// ════════════════════════════════════════════════════════════════════════════
import React from 'react';
import { tr, date as dateLoc } from '../i18n/index.js';
import { montant } from '../format.js';
import { Feuille, Groupe, Rangee, Segmente, Actions, Pourquoi } from './index.js';
import { IconeV3 } from './v3.jsx';
import { bilanMois, lignesImage, phraseBilan } from '../bilanMoisPartage.js';
import { lireEnvoisFavoris, lireJournalGestes } from '../statsVendeurLecture.js';

const CLE_MONTANTS = 'vrm_bilan_partage_montants';
const lireMontants = () => { try { return localStorage.getItem(CLE_MONTANTS) !== '0'; } catch (_) { return true; } };
const eur = (v) => montant(v, { centimes: Math.abs(v) >= 100 ? 'jamais' : 'auto' });

// L'image : 1080 × 1350, fond ardoise neutre, texte clair. Rien d'autre que les lignes reçues.
export function dessinerBilan(canvas, L) {
  const W = 1080, H = 1350;
  canvas.width = W; canvas.height = H;
  const c = canvas.getContext('2d');
  if (!c) return false;
  c.fillStyle = '#17171A'; c.fillRect(0, 0, W, H);
  c.fillStyle = '#F4F4F5'; c.textBaseline = 'alphabetic';
  const police = (px, poids = 600) => `${poids} ${px}px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`;
  c.font = police(64, 700); c.fillText(L.titre, 90, 190);
  c.fillStyle = '#A1A1AA'; c.font = police(40, 500); c.fillText(L.mois, 90, 255);
  let y = 420;
  for (const l of L.lignes) {
    c.fillStyle = '#A1A1AA'; c.font = police(38, 500); c.fillText(l.lib + (l.cle === 'temps' ? ' · ' + l.note : ''), 90, y);
    c.fillStyle = '#F4F4F5'; c.font = police(96, 700); c.fillText(l.val, 90, y + 108);
    y += 220;
  }
  c.fillStyle = '#A1A1AA'; c.font = police(36, 600); c.fillText(L.pied, 90, H - 90);
  return true;
}

export function BilanPartage({ ouverte, onFermer, tous, outils = {}, maintenant: mFixe = null, quelInitial = 'courant' }) {
  const maintenant = React.useMemo(() => mFixe || Date.now(), [mFixe, ouverte]); // eslint-disable-line react-hooks/exhaustive-deps
  const [quel, setQuel] = React.useState(quelInitial === 'precedent' ? 'precedent' : 'courant');
  const [montants, setMontants] = React.useState(lireMontants);
  const [envois, setEnvois] = React.useState(undefined);
  const [journal, setJournal] = React.useState(undefined);
  const [info, setInfo] = React.useState('');
  React.useEffect(() => {
    if (!ouverte) return undefined;
    let vivant = true;
    const lire = (f, set) => { if (!outils.lireTout) { set(null); return; } Promise.resolve().then(() => f(outils)).then((v) => { if (vivant) set(v == null ? null : v); }, () => { if (vivant) set(null); }); };
    lire(lireEnvoisFavoris, setEnvois); lire(lireJournalGestes, setJournal);
    return () => { vivant = false; };
  }, [ouverte, outils]);
  const B = React.useMemo(() => bilanMois({ arts: tous, envois, journal, quel, maintenant }), [tous, envois, journal, quel, maintenant]);
  const titreMois = dateLoc(B.de, { month: 'long', year: 'numeric' });
  const L = React.useMemo(() => lignesImage(B, { tr, montant: eur, montants, titreMois }), [B, montants, titreMois]);
  const phrase = phraseBilan(B, { tr });
  const poserMontants = (v) => { setMontants(v); try { localStorage.setItem(CLE_MONTANTS, v ? '1' : '0'); } catch (_) {} };

  const partager = async () => {
    if (!L) return;
    setInfo('');
    try {
      const cv = document.createElement('canvas');
      if (!dessinerBilan(cv, L)) throw new Error('canvas');
      const blob = await new Promise((r) => cv.toBlob(r, 'image/png'));
      if (!blob) throw new Error('blob');
      const nom = `vrm-mon-mois-${new Date(B.de).getFullYear()}-${String(new Date(B.de).getMonth() + 1).padStart(2, '0')}.png`;
      const f = typeof File === 'function' ? new File([blob], nom, { type: 'image/png' }) : null;
      if (f && navigator.canShare && navigator.canShare({ files: [f] })) {
        try { await navigator.share({ files: [f], text: phrase }); return; } catch (e) { if (e && e.name === 'AbortError') return; }
      }
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a'); a.href = url; a.download = nom; document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 60000);
      setInfo(tr('bilanPartage.telecharge'));
    } catch (_) { setInfo(tr('bilanPartage.pasPartage')); }
  };
  const copier = async () => { try { await navigator.clipboard.writeText(phrase + ' — vrm.center'); setInfo(tr('bilanPartage.copie')); } catch (_) { setInfo(tr('bilanPartage.pasPartage')); } };

  const T = B.temps, D = T && T.detail;
  const pourquoiTemps = !D ? tr('bilanPartage.q.pasSu') : [
    tr('bilanPartage.q.temps', { v: D.ventes, spv: D.spv, f: D.envoyes == null ? '—' : D.envoyes, sf: D.sf, r: D.republications == null ? '—' : D.republications, sr: D.sr, b: D.baisses == null ? '—' : D.baisses, sb: D.sb }),
    T.partiel ? tr('bilanPartage.q.tempsManque', { quoi: T.manque.map((m) => tr('bilanPartage.m.' + m)).join(', ') }) : '',
  ].filter(Boolean).join(' ');
  const ligne = (cle) => (L ? L.lignes.find((l) => l.cle === cle) : null);
  const val = (cle) => (B.lecture ? tr('bilanPartage.lecture') : (ligne(cle) || {}).val || '—');
  const pq = { temps: pourquoiTemps, ventes: tr('bilanPartage.q.ventes'), favoris: B.favoris === null ? tr('bilanPartage.q.pasSu') : tr('bilanPartage.q.favoris'),
    vendu: B.ca ? tr('bilanPartage.q.vendu', { k: B.ca.k, n: B.ca.n }) : tr('bilanPartage.q.pasSu') };
  const cles = ['temps', 'ventes', 'favoris'].concat(montants ? ['vendu'] : []);

  return (
    <Feuille ouverte={ouverte} onFermer={onFermer} titre={tr('bilanPartage.titre')} detente="pleine" z={19000}
      attrs={{ 'data-bilan-partage': B.quel, 'data-bilan-de': String(B.de), 'data-bilan-montants': montants ? '1' : '0' }}>
      <Segmente libelle={tr('bilanPartage.choixMois')} valeur={quel} onChange={setQuel}
        options={[{ cle: 'courant', libelle: tr('bilanPartage.courant') }, { cle: 'precedent', libelle: tr('bilanPartage.precedent') }]}/>
      <Groupe titre={titreMois} pied={tr('bilanPartage.prive')} attrs={{ 'data-bilan-carte': '' }}>
        {cles.map((k) => (
          <Rangee key={k} titre={tr('bilanPartage.l.' + k) + (k === 'temps' ? ' · ' + tr('bilanPartage.estimation') : '')} valeur={val(k)} valeurForte
            attrs={{ 'data-bilan-ligne': k, 'data-bilan-v': B.lecture ? '' : (ligne(k) || {}).val || '' }}
            pied={<Pourquoi attrs={{ 'data-bilan-pourquoi': k }}>{pq[k]}</Pourquoi>}/>
        ))}
      </Groupe>
      <Groupe>
        <Rangee titre={tr('bilanPartage.montants')} interrupteur={{ actif: montants, onChange: poserMontants, libelle: tr('bilanPartage.montants'), attrs: { 'data-bilan-montants-inter': '' } }}/>
      </Groupe>
      {phrase ? <p className="n-bilan-phrase" data-bilan-phrase="">{phrase}</p> : null}
      <Actions elements={[
        { cle: 'partager', plein: true, icone: <IconeV3 nom="externe" taille={18}/>, libelle: tr('bilanPartage.partager'), onClick: partager, indisponible: !L, attrs: { 'data-bilan-partager': '' } },
        { cle: 'copier', icone: <IconeV3 nom="doc" taille={18}/>, libelle: tr('bilanPartage.copier'), onClick: copier, indisponible: !phrase, attrs: { 'data-bilan-copier': '' } },
      ]}/>
      {info ? <p className="n-bilan-info" role="status" data-bilan-info="">{info}</p> : null}
    </Feuille>
  );
}
export default BilanPartage;

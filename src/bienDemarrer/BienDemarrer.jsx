// ── « BIEN DÉMARRER 3/5 » : la carte d'Aujourd'hui (21 nov., ux-reglages) ─────────────────────────────────────────
// La règle (étapes, preuves, qui la voit) : ./regle.js. Ici seulement ce qui se dessine, en composants natifs :
// un `Groupe` « Bien démarrer · 3/5 » avec son « × », une `Progression`, une `Rangee` par étape (coche quand c'est
// FAIT et prouvé ; sinon la rangée mène au geste). Rien n'est coché par un toucher : la rangée OUVRE l'écran du geste.
import React from 'react';
import { tr } from '../i18n/index.js';
import { Groupe, Rangee, Progression, BoutonIcone, Glyphe } from '../natif/index.js';
import { nombreFaites } from './regle.js';
import './accompagnement.css';

// (1er déc., lot demarrage-visible) Les étapes qui viennent de passer « faites » SOUS SES YEUX (pas celles déjà faites à
// l'ouverture) : leur coche entre en douceur (`data-ux-bd-neuf`, CSS, ≤ 420 ms ; mouvement réduit ⇒ posée).
function useNouvellesFaites(etapes) {
  const avant = React.useRef(null);
  const [neuves, setNeuves] = React.useState(() => new Set());
  const cle = etapes.map((e) => e.cle + ':' + e.etat).join('|');
  React.useEffect(() => {
    const prec = avant.current;
    avant.current = new Map(etapes.map((e) => [e.cle, e.etat]));
    if (!prec) return;
    const n = etapes.filter((e) => e.etat === 'fait' && prec.get(e.cle) && prec.get(e.cle) !== 'fait').map((e) => e.cle);
    if (n.length) setNeuves((s) => new Set([...s, ...n]));
  }, [cle]); // eslint-disable-line react-hooks/exhaustive-deps
  return neuves;
}

// (23 nov., lot demarrage-guide) `onGuider(cle)` : toucher une étape OUVRE l'accompagnement (src/bienDemarrer/Accompagnement.jsx)
// sur elle ; « Continuer » l'ouvre sur la première pas faite (la reprise). Sans `onGuider`, l'écran du geste comme avant.
export default function BienDemarrer({ etapes, onEtape, onMasquer, onGuider = null, Icon = null, fini = false }) {
  const n = nombreFaites(etapes), total = etapes.length;
  const neuves = useNouvellesFaites(etapes);
  const courante = (etapes.find((e) => e.etat !== 'fait') || {}).cle || null;
  const ouvrir = onGuider || onEtape;
  const ICONES = { extension: 'device', compte: 'link', emails: 'mail', lecture: 'sync', numeros: 'tag', fiscal: 'receipt' };
  // (1er déc.) Tout vient d'être prouvé sous ses yeux : « Tout est prêt » un instant, puis la carte part (l'appelant).
  if (fini) {
    return (
      <Groupe attrs={{ 'data-ux-bien-demarrer': `${total}/${total}`, 'data-ux-bd-fini': '' }}>
        <Rangee icone={<span className="bd-fini-coche" aria-hidden="true"><Glyphe nom="check" taille={20}/></span>} titre={tr('uxr.bd.pret')} attrs={{ role: 'status' }}/>
      </Groupe>
    );
  }
  return (
    <Groupe titre={tr('uxr.bd.titre') + ' · ' + tr('uxr.bd.rang', { n, total })}
      action={onMasquer ? <BoutonIcone libelle={tr('uxr.bd.masquer')} icone={<Glyphe nom="close" taille={16}/>} onClick={onMasquer} attrs={{ 'data-ux-bd-masquer': '' }}/> : null}
      attrs={{ 'data-ux-bien-demarrer': `${n}/${total}` }}>
      <Progression pct={Math.round((n / Math.max(1, total)) * 100)} attrs={{ 'data-ux-bd-progression': String(n) }}/>
      {onGuider && courante ? <Rangee titre={tr(n > 0 ? 'acc.continuer' : 'acc.commencer')} sousTitre={tr('acc.duree')} fin="chevron" onClick={() => onGuider(courante)} attrs={{ 'data-ux-bd-guider': courante }}/> : null}
      {etapes.map((e) => {
        const fait = e.etat === 'fait';
        const sous = fait ? tr('uxr.bd.fait') : e.attente ? tr(e.attente) : e.etat === 'passu' ? tr('uxr.bd.extensionPasSu') : '';
        return (
          <Rangee key={e.cle} icone={Icon ? <Icon name={ICONES[e.cle] || 'check'} size={22}/> : null} titre={tr('uxr.bd.' + e.cle)} sousTitre={sous}
            fin={fait ? 'coche' : (ouvrir ? 'chevron' : undefined)} onClick={!fait && ouvrir ? () => ouvrir(e.cle) : undefined}
            attrs={{ 'data-ux-bd-etape': e.cle, 'data-ux-bd-etat': e.etat, ...(fait && neuves.has(e.cle) ? { 'data-ux-bd-neuf': '' } : {}) }}/>
        );
      })}
    </Groupe>
  );
}

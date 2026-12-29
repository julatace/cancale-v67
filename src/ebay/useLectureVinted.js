// « À compléter pour eBay » : une annonce attend sa DESCRIPTION ou ses PHOTOS de Vinted (raisons `description-pas-lue`,
// `photos-pas-lues` du moteur, api/_lib/ebay-vinted-auto.js). 28 déc. (ext. 5.818 `lireannonce`) : VRM la fait lire lui-même
// par l'extension connectée (commande `lireAnnonce`, src/lireAnnonce.js) — une à la fois, une fois par annonce et par écran,
// cinq au plus — et le dit ; le prochain passage du moteur la reprend. Pas possible d'ici ⇒ la raison précise, rien n'est envoyé.
import { useEffect, useRef, useState } from 'react';
import { voieLireAnnonce, cleRaisonLecture, lireUneFois } from '../lireAnnonce.js';

export const RAISONS_A_LIRE = Object.freeze(['description-pas-lue', 'photos-pas-lues']);
export const LECTURES_PAR_ECRAN = 5;

// `lecture` : { sait: () => 'ok' | 'retard' | 'absente', cmd: (msg, delai) => Promise } posé par l'app ; absent ⇒ rien.
// Rend { [idVinted]: 'cours' | 'lue' | { raison } | { cle } }.
export function useLectureVinted(lignes, lecture) {
  const [etats, setEtats] = useState({});
  const memo = useRef(new Map());
  const ids = (Array.isArray(lignes) ? lignes : []).filter((x) => x && RAISONS_A_LIRE.includes(x.raison) && /^\d{4,15}$/.test(String(x.vinted || ''))).map((x) => String(x.vinted)).slice(0, LECTURES_PAR_ECRAN);
  const cle = ids.join(',');
  useEffect(() => {
    if (!lecture || !ids.length) return undefined;
    const voie = voieLireAnnonce({ sait: typeof lecture.sait === 'function' ? lecture.sait() : 'absente', connecte: null });
    if (!voie.ok) { setEtats((e) => ({ ...e, ...Object.fromEntries(ids.filter((id) => !e[id]).map((id) => [id, { cle: cleRaisonLecture(voie.raison) }])) })); return undefined; }
    let vivant = true;
    (async () => {
      for (const id of ids) {
        if (!vivant) return;
        if (!memo.current.has(id)) setEtats((e) => ({ ...e, [id]: 'cours' }));
        const r = await lireUneFois(memo.current, lecture.cmd, { id });   // la même promesse si elle est déjà partie : jamais deux lectures
        if (!vivant) return;
        setEtats((e) => ({ ...e, [id]: r.ok ? 'lue' : { raison: r.raison || '' } }));
      }
    })();
    return () => { vivant = false; };
  }, [cle, lecture]);   // eslint-disable-line react-hooks/exhaustive-deps
  return etats;
}

// Le texte ajouté à la ligne (après sa raison), ou '' (aucun état pour cette annonce).
export function texteLecture(etat, tr) {
  if (!etat) return '';
  if (etat === 'cours') return tr('lireAnnonce.enCours');
  if (etat === 'lue') return tr('lireAnnonce.lue');
  if (etat.cle) return tr(etat.cle);
  return tr('lireAnnonce.ratee', { raison: etat.raison || tr('ebm.photos.extMuette') });
}

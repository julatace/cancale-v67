// L'heure telle que le robot la DIT (règle `rjHeure` de src/robotJournal.js) : « 14:05 » le même jour, « jeu. 00:10 » un
//   autre jour (une pause posée à 23:55 finit le lendemain). Refaite ici SANS la règle (jours écrits à la main, parties
//   d'Intl), pour qu'un contrôle juge la règle au lieu de la recopier. `timeZone` : celle de la page jugée (défaut : le
//   processus). Sans elle, les contrôles qui écrivaient « HH:MM » tombaient rouges chaque nuit entre 23:45 et 00:15.
const JOURS = { Sun: 'dim.', Mon: 'lun.', Tue: 'mar.', Wed: 'mer.', Thu: 'jeu.', Fri: 'ven.', Sat: 'sam.' };
function parties(ms, timeZone) {
  const o = {};
  new Intl.DateTimeFormat('en-US', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', weekday: 'short', hourCycle: 'h23' })
    .formatToParts(new Date(Number(ms))).forEach((q) => { o[q.type] = q.value; });
  return o;
}
function heureAttendue(ms, maintenant = Date.now(), timeZone) {
  const a = parties(ms, timeZone), b = parties(maintenant, timeZone);
  const hm = `${a.hour}:${a.minute}`;
  return `${a.year}-${a.month}-${a.day}` === `${b.year}-${b.month}-${b.day}` ? hm : `${JOURS[a.weekday]} ${hm}`;
}
// Une heure dite, quelle qu'elle soit (dans une expression régulière) : « 14:05 » ou « jeu. 00:10 ».
const HEURE_DITE = '(?:(?:lun|mar|mer|jeu|ven|sam|dim)\\. )?\\d\\d:\\d\\d';
module.exports = { heureAttendue, HEURE_DITE };

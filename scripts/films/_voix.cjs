// ════════════════════════════════════════════════════════════════════════════
//  LA VOIX DES VIDÉOS DES RÉSEAUX (23 déc.) — un moteur interchangeable :
//    VOIX=elevenlabs (défaut) · kokoro · piper · aucune
//  · elevenlabs : l'API d'ElevenLabs. AUCUNE clé ici ni dans le dépôt : la session l'injecte par son proxy
//    (en-tête `xi-api-key` remplacé) ; le code envoie un faux `proxy-injected`. Voix de bibliothèque choisie par
//    Julien (« Koraly - Expressive and Engaging », F1toM6PcP54s45kOOAyV), modèle eleven_multilingual_v2. JAMAIS de clonage.
//  · kokoro : Kokoro-82M (Apache 2.0), voix ff_siwis (corpus SIWIS, CC-BY 4.0), en local par `kokoro-onnx`
//    (VOIX_KOKORO=dossier : kokoro-v1.0.int8.onnx + voices-v1.0.bin ; VOIX_PYTHON=python du venv).
//  · piper : Piper, voix fr_FR-siwis-medium (CC-BY 4.0) (VOIX_PIPER=modèle .onnx).
//  Chaque phrase est rangée en cache (VOIX_CACHE, hors du dépôt) sous l'empreinte de son texte, sa voix et ses
//  réglages : une phrase déjà payée n'est jamais redemandée. Le compte des caractères envoyés est noté dans
//  VOIX_CACHE/journal.tsv.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const { execFileSync } = require('child_process');
const CACHE = process.env.VOIX_CACHE || '/tmp/vrm-voix';
const VOIX_EL = { fr: 'F1toM6PcP54s45kOOAyV' };
const REGLAGES_EL = { stability: 0.45, similarity_boost: 0.8, style: 0.3, use_speaker_boost: true, speed: 1.0 };
const MODELE_EL = 'eleven_multilingual_v2';

const duree = (f) => Number(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f]).toString().trim());

async function elevenlabs(texte, langue, sortie) {
  const voix = process.env.VOIX_ID || VOIX_EL[langue];
  if (!voix) throw new Error(`aucune voix ElevenLabs choisie pour « ${langue} » (VOIX_ID=…)`);
  // curl (pas fetch) : il passe par le proxy de la session, qui pose la vraie clé.
  const corps = JSON.stringify({ text: texte, model_id: MODELE_EL, language_code: langue, voice_settings: REGLAGES_EL });
  const code = execFileSync('curl', ['-s', '-o', sortie, '-w', '%{http_code}', '-X', 'POST', `https://api.elevenlabs.io/v1/text-to-speech/${voix}?output_format=mp3_44100_128`,
    '-H', 'xi-api-key: proxy-injected', '-H', 'content-type: application/json', '-H', 'accept: audio/mpeg', '--data-binary', '@-'], { input: corps }).toString().trim();
  if (code !== '200') { const err = fs.existsSync(sortie) ? fs.readFileSync(sortie, 'utf8').slice(0, 200) : ''; fs.rmSync(sortie, { force: true }); throw new Error(`ElevenLabs ${code} : ${err}`); }
  fs.appendFileSync(path.join(CACHE, 'journal.tsv'), `${new Date().toISOString()}\t${langue}\t${texte.length}\t${texte}\n`);
}
function kokoro(texte, langue, sortie) {
  const d = process.env.VOIX_KOKORO; if (!d) throw new Error('VOIX_KOKORO (dossier du modèle) absent');
  const py = process.env.VOIX_PYTHON || 'python3';
  const voix = { fr: 'ff_siwis', en: 'af_heart', es: 'ef_dora', it: 'if_sara' }[langue];
  if (!voix) throw new Error('Kokoro : pas de voix pour ' + langue);
  const wav = sortie.replace(/\.mp3$/, '.wav');
  execFileSync(py, ['-I', '-c', `import sys,soundfile as sf
from kokoro_onnx import Kokoro
k=Kokoro(sys.argv[1],sys.argv[2]); s,sr=k.create(sys.argv[4],voice=sys.argv[3],speed=1.0,lang=sys.argv[5]); sf.write(sys.argv[6],s,sr)`,
    path.join(d, 'kokoro-v1.0.int8.onnx'), path.join(d, 'voices-v1.0.bin'), voix, texte, { fr: 'fr-fr', en: 'en-us', es: 'es', it: 'it' }[langue], wav]);
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', wav, '-b:a', '160k', sortie]); fs.rmSync(wav);
}
function piper(texte, langue, sortie) {
  const m = process.env.VOIX_PIPER; if (!m) throw new Error('VOIX_PIPER (modèle .onnx) absent');
  const wav = sortie.replace(/\.mp3$/, '.wav');
  execFileSync(process.env.VOIX_PIPER_BIN || 'piper', ['--model', m, '--output_file', wav], { input: texte });
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', wav, '-b:a', '160k', sortie]); fs.rmSync(wav);
}
const MOTEURS = { elevenlabs, kokoro, piper };

// Une phrase ⇒ un MP3 (en cache) et sa durée.
async function phrase(texte, langue, moteur = process.env.VOIX || 'elevenlabs') {
  fs.mkdirSync(CACHE, { recursive: true });
  const cle = crypto.createHash('sha1').update(JSON.stringify([moteur, langue, texte, moteur === 'elevenlabs' ? [process.env.VOIX_ID || VOIX_EL[langue], MODELE_EL, REGLAGES_EL] : null])).digest('hex').slice(0, 16);
  const f = path.join(CACHE, `${moteur}-${langue}-${cle}.mp3`);
  if (!fs.existsSync(f)) await MOTEURS[moteur](texte, langue, f);
  return { fichier: f, duree: duree(f) };
}
module.exports = { phrase, MOTEURS, CACHE };

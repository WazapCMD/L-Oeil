'use strict';
const $ = s => document.querySelector(s);

// L’ouverture se joue une fois par visite, et jamais quand on arrive sur une partie précise.
let vue = true; try { vue = sessionStorage.getItem('ouvert'); sessionStorage.setItem('ouvert', '1'); } catch { /* navigation privée stricte : pas d’ouverture */ }
if (!vue && !location.hash && !Oeil.calme.matches) {
  document.documentElement.classList.add('ouvre');
  Oeil.ouverture($('#ouverture'), () => document.documentElement.classList.remove('ouvre'), { jour: document.documentElement.classList.contains('jour') });
} else $('#ouverture').remove();

const racine = document.documentElement, anglais = racine.lang === 'en', dire = (fr, en) => anglais ? en : fr, jour = () => racine.classList.contains('jour'), borne = x => Math.min(1, Math.max(0, x));

// ── L’œil 3D de l’intro : on plonge dans la pupille en défilant
const S = Scene.lancer($('#scene'), $('.ecran .scene')), plongee = $('.plongee'), ecran = $('.ecran');
if (!S) $('#scene').remove();
if (S && !Oeil.calme.matches) racine.classList.add('vive');
function suivre() {
  const H = innerHeight, b = plongee.getBoundingClientRect(), p = racine.classList.contains('vive') ? borne(-b.top / (b.height - H)) : 0;
  ecran.style.setProperty('--p', p.toFixed(3)); ecran.style.setProperty('--v1', p > .2 ? 'hidden' : 'visible'); ecran.style.setProperty('--v2', p < .47 ? 'hidden' : 'visible');
  // au fond de la pupille, la vidéo arrive vers nous
  if (racine.classList.contains('vive')) { const q = borne((p - .16) / .4), f = $('.fond').style; f.setProperty('--e', (1 - (1 - q) ** 2).toFixed(4));
    const doux = x => (x = borne(x), x * x * (3 - 2 * x)), o = $('.ecran .scene'), c = o.offsetTop + o.offsetHeight / 2, z = $('.fond'), pupille = c + (H / 2 - c) * doux(p / .62); f.transform = `translateY(${((pupille - z.offsetTop - z.offsetHeight / 2) * (1 - doux((q - .35) / .6))).toFixed(1)}px)`; f.setProperty('--o', borne(q * 8).toFixed(3)); f.setProperty('--v3', q > 0 ? 'visible' : 'hidden'); jouer(p > .3 && b.bottom > H * .35); }
  $('#preuve').style.setProperty('--t', borne(($('#preuve figure').getBoundingClientRect().top - H * .25) / (H * .75)).toFixed(3));
  if (S) { S.plonge = borne(p / .62); S.jour = +jour(); }
}
// ── La vidéo : muette et seule au fond de la pupille, avec la voix si on le demande
const film = $('#film'), son = $('#son'); let enVue = false;
function jouer(oui) { if (oui === enVue) return; enVue = oui; if (oui) film.play().catch(() => { film.controls = true; }); else film.pause(); }
if (racine.classList.contains('vive')) son.hidden = false; else film.controls = true;
film.muted = true;
son.addEventListener('click', () => {
  film.muted = !film.muted; if (!film.muted) film.currentTime = 0; film.play().catch(() => { film.controls = true; });
  son.textContent = film.muted ? dire('Avec le son', 'With sound') : dire('Couper le son', 'Mute'); son.setAttribute('aria-pressed', String(!film.muted));
});
if (S) S.avant = suivre; else addEventListener('scroll', suivre, { passive: true });

if (!Oeil.calme.matches) addEventListener('pointermove', e => { if (e.pointerType === 'touch') return; const f = $('.fond').style; f.setProperty('--mx', (e.clientX / innerWidth * 2 - 1).toFixed(3)); f.setProperty('--my', (e.clientY / innerHeight * 2 - 1).toFixed(3)); }, { passive: true });

// ── Les autres yeux sont dessinés à plat, dans la couleur du mode choisi
let test, beta, score = 0;
function dessinerYeux() {
  const ton = jour() ? 'noir' : 'blanc', neuf = (c, o) => { const n = c.cloneNode(); c.replaceWith(n); return Oeil.poser(n, { ton, ...o }); };
  neuf($('header canvas'), { cols: 44, vivant: false, suit: false }); test = neuf($('.verdict canvas')); beta = neuf($('#beta canvas')); if (!S) { const c = $('.ecran .scene canvas') || $('.ecran .scene').appendChild(document.createElement('canvas')); neuf(c); }
  regler();
}
const regler = () => test.vers({ p: Math.min(.8, score / 100), r: .2 - score / 900 });

const bouton = $('#theme');
function habiller() {
  const t = jour() ? dire('Passer en mode sombre', 'Switch to dark mode') : dire('Passer en mode clair', 'Switch to light mode'); bouton.setAttribute('aria-label', t); bouton.title = t;
  $('meta[name=theme-color]').content = jour() ? '#ffffff' : '#080809'; dessinerYeux(); suivre(); S && S.reveiller();
}
bouton.addEventListener('click', () => { racine.classList.toggle('jour'); try { localStorage.setItem('oeil-mode', jour() ? 'clair' : 'sombre'); } catch { /* le choix ne sera pas retenu */ } habiller(); });
habiller();

// Dix des 31 indices, en français puis en anglais, avec les points utilisés dans l’application
const INDICES = [['Un dégradé violet ou indigo', 'A purple or indigo gradient', 16], ['Des phrases qui iraient à n’importe quelle entreprise', 'Sentences that would suit any company', 14], ['Un titre rempli d’un dégradé', 'A heading filled with a gradient', 12], ['Des emojis à la place des icônes', 'Emojis instead of icons', 12], ['Trois cartes jumelles : icône, titre, phrase', 'Three twin cards: icon, title, sentence', 12], ['De grandes taches floues en fond', 'Large blurry blobs in the background', 9], ['La police Inter, Geist ou Poppins', 'The Inter, Geist or Poppins font', 8], ['Des chiffres trop beaux, sans source', 'Numbers too good to be true, no source', 8], ['Une petite pastille au-dessus du titre', 'A small pill above the title', 7], ['«\u00a0Commencer\u00a0» à côté de «\u00a0En savoir plus\u00a0»', '“Get started” next to “Learn more”', 5]];
$('#indices').insertAdjacentHTML('beforeend', INDICES.map(([fr, en, n]) => `<label><input type="checkbox" value="${n}"><span>${dire(fr, en)}</span><b>${n} points</b></label>`).join(''));
$('#indices').addEventListener('change', () => {
  const n = [...document.querySelectorAll('#indices :checked')].reduce((s, c) => s + +c.value, 0);
  $('#points').textContent = n; score = n; regler();
  $('#avis').textContent = n === 0 ? dire('Cochez un premier indice.', 'Tick a first sign.') : n < 25 ? dire('Peu d’indices. Votre site a son caractère.', 'Few signs. Your site has its own character.') : n < 50 ? dire('On commence à reconnaître le modèle par défaut. Changez d’abord l’indice qui vaut le plus.', 'The default template is starting to show. Change the sign worth the most first.') : dire('Votre site ressemble à beaucoup d’autres. Repartez d’une vraie photo, d’une couleur à vous et d’un texte précis.', 'Your site looks like many others. Start again from a real photo, a colour of your own and precise text.');
});

// Les demandes arrivent dans l’espace bêta : adresse, ordinateur et langue.
const DEMANDE = 'https://oeil-beta.wazapcmd.workers.dev/demande';
const f = $('#inscription'), dit = $('#retour');
// L’œil se ferme pendant que tu écris ton adresse
$('#mail').addEventListener('focus', () => beta.vers({ p: 1 })); $('#mail').addEventListener('blur', () => beta.vers({ p: 0 }));
f.addEventListener('submit', async e => {
  e.preventDefault(); const d = new FormData(f); if (d.get('site')) return;
  const b = f.querySelector('button'); b.disabled = true; dit.textContent = dire('Envoi de votre demande…', 'Sending…');
  try {
    const r = await fetch(DEMANDE, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ mail: d.get('mail'), systeme: d.get('systeme'), langue: dire('fr', 'en'), site: d.get('site') || '' }), referrerPolicy: 'no-referrer' });
    if (r.status === 400) dit.textContent = dire('Cette adresse ne semble pas valide. Vérifiez-la.', 'This address does not look valid. Please check it.');
    else if (!r.ok) throw 0;
    else { f.reset(); dit.textContent = dire('Votre demande est bien arrivée. Nous vous écrirons quand votre place sera prête.', 'We got your request. We will write to you when your place is ready.'); beta.cligner(); }
  }
  catch { dit.textContent = dire('L’envoi n’a pas marché. Réessayez dans un instant.', 'Sending failed. Please try again in a moment.'); }
  b.disabled = false;
});

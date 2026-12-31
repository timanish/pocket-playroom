// Entry point: loads every scene, shows the lobby and wires up the Play button.
import { E, start, go, enterVR, setHomeTexture, debug } from './engine.js';
import { icon } from './icons.js';
import './lobby.js';
import { popDebug } from './pop.js';
import { rhythmDebug } from './rhythm.js';
import { catchDebug } from './catch.js';
import { rideDebug } from './ride.js';
import { pickDebug } from './pick.js';
import { dinoDebug } from './dino.js';
import { runDebug } from './run.js';
import { coasterDebug } from './coaster.js';

setHomeTexture(icon('home'));
const params = new URLSearchParams(location.search);
start(debug.scenes[params.get('scene')] ? params.get('scene') : 'lobby');

const play = document.getElementById('play'), msg = document.getElementById('msg');
play.addEventListener('click', () => enterVR().catch(e => { msg.textContent = 'Could not start VR: ' + e.message; }));
const preview = why => { play.style.display = 'none'; msg.textContent = why + ' Preview mode: drag to look around, click to pull the trigger.'; };
if (navigator.xr && navigator.xr.isSessionSupported) {
  navigator.xr.isSessionSupported('immersive-vr').then(ok => { if (!ok) preview('No VR headset found.'); });
} else preview('WebXR is not available in this browser.');

// Keep a copy of the games in the browser so they open without a network connection.
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});

window.playroom = { E, go, debug, popDebug, rhythmDebug, catchDebug, rideDebug, coasterDebug, pickDebug, dinoDebug, runDebug };

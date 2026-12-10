import { create } from 'zustand';
import { PLANETS, PLANET_MAP } from './data/planets';
import { world, ship, resetShip, resetWorld } from './game/state';
import { initAudio, playImpact, playBlip } from './game/audio';

const SAVE_KEY = 'cosmic-quest-save-v1';
const loadSave = () => {
  try {
    const s = JSON.parse(localStorage.getItem(SAVE_KEY));
    if (s && Array.isArray(s.destroyed)) return s;
  } catch (e) { /* ignore */ }
  return null;
};
const writeSave = (data) => { try { localStorage.setItem(SAVE_KEY, JSON.stringify(data)); } catch (e) { /* ignore */ } };

const saved = loadSave();
let uid = 0;

export const useGame = create((set, get) => ({
  phase: 'intro',            // intro | playing | paused
  hasSave: !!(saved && saved.destroyed.length),
  destroyed: saved?.destroyed ?? [],
  xp: saved?.xp ?? 0,
  explosions: [],            // active explosion effects
  nearby: null,              // id of planet within detection range
  notice: null,              // {title, sub, extra} — cinematic "PLANET DESTROYED" card
  reveal: null,              // {planetId, replay} — information panel
  flashKey: 0,               // bumps on every burst → white screen flash
  sound: saved?.sound ?? true,
  helpOpen: false,

  start: (newGame) => {
    initAudio();
    resetShip(); resetWorld();
    if (newGame) {
      writeSave({ destroyed: [], xp: 0, sound: get().sound });
      set({ destroyed: [], xp: 0, hasSave: false });
    }
    set({ phase: 'playing', explosions: [], reveal: null, notice: null, nearby: null });
  },
  restart: () => {
    get().start(true);
  },
  pause: () => {
    for (const k of ['forward', 'back', 'left', 'right', 'boost']) { /* keys cleared by controls hook */ }
    set({ phase: 'paused' });
  },
  resume: () => { world.needRecenter = true; set({ phase: 'playing' }); },
  toIntro: () => { resetWorld(); resetShip(); set({ phase: 'intro', reveal: null, notice: null, explosions: [], hasSave: get().destroyed.length > 0 }); },
  toggleSound: () => {
    const sound = !get().sound;
    set({ sound });
    writeSave({ destroyed: get().destroyed, xp: get().xp, sound });
  },
  setHelp: (helpOpen) => set({ helpOpen }),
  setNearby: (nearby) => set({ nearby }),
  setNotice: (notice) => set({ notice }),
  bumpFlash: () => set((s) => ({ flashKey: s.flashKey + 1 })),
  removeExplosion: (key) => set((s) => ({ explosions: s.explosions.filter((e) => e.key !== key) })),

  openReveal: (planetId, replay) => {
    playBlip(get().sound);
    set({ reveal: { planetId, replay }, notice: null });
  },
  closeReveal: () => {
    world.needRecenter = true;
    set({ reveal: null });
    if (world.queue.length === 0) world.focusOn = false;
  },

  // ── THE core mechanic ───────────────────────────────────────
  // Called by CollisionSystem the instant the ship physically touches a planet.
  // The planet is marked destroyed IMMEDIATELY so it can never trigger twice.
  destroyPlanet: (id) => {
    const s = get();
    if (s.destroyed.includes(id)) return;
    const def = PLANET_MAP[id];
    const destroyed = [...s.destroyed, id];
    const xp = s.xp + def.xp;

    world.queue.push({ id, t: 0, noticed: false });
    world.slowT = 0;               // impact slow-motion
    world.crack[id] = 0;
    world.burst[id] = false;
    world.focus.copy(def.vec);
    world.focusOn = true;

    // knock the ship back from the impact point
    const away = ship.position.clone().sub(def.vec);
    if (away.lengthSq() < 1e-4) away.copy(ship.forward).negate();
    away.normalize();
    ship.impulse.addScaledVector(away, 42);
    ship.velocity.multiplyScalar(0.35);

    playImpact(s.sound);
    set({
      destroyed, xp, nearby: null,
      explosions: [...s.explosions, { key: ++uid, planetId: id }],
    });
    writeSave({ destroyed, xp, sound: s.sound });
  },
}));

export const TOTAL = PLANETS.length;
if (typeof window !== 'undefined') {
  // Handy for debugging / automated tests.
  window.__COSMIC__ = { useGame, ship, world, PLANETS };
}

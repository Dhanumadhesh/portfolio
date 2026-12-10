import * as THREE from 'three';

// type: shader branch (0 earth,1 mars,2 neptune,3 saturn,4 crystal) | 'station'
export const PLANETS = [
  {
    id: 'earth', order: 1, name: 'EARTH', type: 0, seed: 1.3,
    section: 'ABOUT ME & EDUCATION', unlocked: 'ABOUT ME UNLOCKED',
    mission: 'DESTROY EARTH', reward: 'Unlock developer identity and education',
    position: [-70, 6, -250], radius: 15, spin: 0.05, tilt: 0.35, xp: 100,
    atm: '#4aa8ff', atmPower: 3.0, rim: 1.0, hot: '#d8f0ff',
    palette: { mid: '#ffb25c', tint: '#46a8ff', chunkA: '#2d5a2a', chunkB: '#1b4f9c' },
  },
  {
    id: 'mars', order: 2, name: 'MARS', type: 1, seed: 4.1,
    section: 'PROJECTS', unlocked: 'PROJECTS UNLOCKED',
    mission: 'DESTROY MARS', reward: 'Unlock development projects',
    position: [220, -30, -330], radius: 11, spin: 0.07, tilt: 0.2, xp: 100,
    atm: '#ff9a6a', atmPower: 3.4, rim: 0.35, hot: '#ffd2a0',
    palette: { mid: '#ff5a24', tint: '#ff7b3d', chunkA: '#7a2e14', chunkB: '#c25a2c' },
  },
  {
    id: 'neptune', order: 3, name: 'NEPTUNE', type: 2, seed: 7.7,
    section: 'TECHNICAL SKILLS', unlocked: 'TECHNICAL SKILLS UNLOCKED',
    mission: 'DESTROY NEPTUNE', reward: 'Unlock technical skills',
    position: [-300, 70, -470], radius: 20, spin: 0.04, tilt: 0.5, xp: 100,
    atm: '#4d7dff', atmPower: 2.6, rim: 1.1, hot: '#cfe0ff',
    palette: { mid: '#7aa0ff', tint: '#3d6bff', chunkA: '#12308a', chunkB: '#3c78e0' },
  },
  {
    id: 'saturn', order: 4, name: 'SATURN', type: 3, seed: 2.9, rings: true,
    section: 'ACHIEVEMENTS', unlocked: 'ACHIEVEMENTS UNLOCKED',
    mission: 'DESTROY SATURN', reward: 'Unlock coding achievements',
    position: [330, 90, -640], radius: 22, spin: 0.035, tilt: 0.45, xp: 100,
    atm: '#ffd9a0', atmPower: 3.0, rim: 0.45, hot: '#fff0cf',
    palette: { mid: '#ffb84d', tint: '#ffcf80', chunkA: '#8a6428', chunkB: '#d6b070' },
  },
  {
    id: 'crystal', order: 5, name: 'CRYSTAL PLANET', type: 4, seed: 5.5,
    section: 'CERTIFICATIONS', unlocked: 'CERTIFICATIONS UNLOCKED',
    mission: 'DESTROY CRYSTAL PLANET', reward: 'Unlock certifications',
    position: [-90, -120, -720], radius: 14, spin: 0.08, tilt: 0.25, xp: 100,
    atm: '#8fe9ff', atmPower: 2.4, rim: 1.3, hot: '#e6fbff',
    palette: { mid: '#c88cff', tint: '#9af0ff', chunkA: '#2a62c8', chunkB: '#a45ce8' },
  },
  {
    id: 'station', order: 6, name: 'SPACE STATION', type: 'station', seed: 0,
    section: 'CONTACT', unlocked: 'COMMS CHANNEL UNLOCKED',
    mission: 'REACH SPACE STATION', reward: 'Unlock contact information',
    position: [10, 55, -930], radius: 12, spin: 0.1, tilt: 0, xp: 200,
    atm: '#6ee0ff', atmPower: 3, rim: 0, hot: '#e8fbff',
    palette: { mid: '#ffcf6a', tint: '#6ee0ff', chunkA: '#5d6877', chunkB: '#2a3342' },
  },
].map((p) => ({
  ...p,
  vec: new THREE.Vector3(...p.position),
  hitRadius: p.radius * 0.97,
}));

export const PLANET_MAP = Object.fromEntries(PLANETS.map((p) => [p.id, p]));
export const SUN_DIR = new THREE.Vector3(0.45, 0.35, 0.85).normalize();

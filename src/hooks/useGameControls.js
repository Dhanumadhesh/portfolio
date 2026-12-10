import { useEffect } from 'react';
import { input } from '../game/state';
import { useGame } from '../store';

const MAP = {
  KeyW: 'forward', ArrowUp: 'forward',
  KeyS: 'back', ArrowDown: 'back',
  KeyA: 'left', ArrowLeft: 'left',
  KeyD: 'right', ArrowRight: 'right',
  Space: 'boost',
};

export function clearKeys() {
  input.forward = input.back = input.left = input.right = input.boost = false;
}

export default function useGameControls() {
  useEffect(() => {
    const down = (e) => {
      const st = useGame.getState();
      if (e.code === 'Escape') {
        if (st.helpOpen) { st.setHelp(false); return; }
        if (st.phase === 'playing' && !st.reveal) { clearKeys(); st.pause(); }
        else if (st.phase === 'paused') st.resume();
        return;
      }
      const k = MAP[e.code];
      if (k) {
        if (st.phase === 'playing') e.preventDefault();
        input[k] = true;
      }
    };
    const up = (e) => { const k = MAP[e.code]; if (k) input[k] = false; };
    const move = (e) => {
      input.mx = (e.clientX / window.innerWidth) * 2 - 1;
      input.my = (e.clientY / window.innerHeight) * 2 - 1;
    };
    const leave = () => { input.mx = 0; input.my = 0; };
    const blur = () => { clearKeys(); leave(); const st = useGame.getState(); if (st.phase === 'playing' && !st.reveal) st.pause(); };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    window.addEventListener('mousemove', move);
    document.addEventListener('mouseleave', leave);
    window.addEventListener('blur', blur);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
      window.removeEventListener('mousemove', move);
      document.removeEventListener('mouseleave', leave);
      window.removeEventListener('blur', blur);
    };
  }, []);
}

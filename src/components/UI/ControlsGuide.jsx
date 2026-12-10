import { useGame } from '../../store';

const KEYS = [
  ['W / ↑', 'Thrust forward'], ['S / ↓', 'Reverse thrust'], ['A / ←', 'Strafe left'], ['D / →', 'Strafe right'],
  ['MOUSE', 'Steer — move the cursor away from screen centre to turn'], ['SPACE', 'Speed boost'], ['ESC', 'Pause'],
];

export default function ControlsGuide() {
  const setHelp = useGame((s) => s.setHelp);
  return (
    <div className="modal-back" onClick={() => setHelp(false)}>
      <div className="modal holo-card" onClick={(e) => e.stopPropagation()}>
        <h2 className="orb">HOW TO PLAY</h2>
        <p className="lead">Pilot your ship through deep space and <b>fly straight into a planet</b>. The impact destroys it and unlocks a piece of this portfolio. Six worlds — fly to them in any order.</p>
        <ul className="keys">
          {KEYS.map(([k, d]) => (<li key={k}><kbd>{k}</kbd><span>{d}</span></li>))}
        </ul>
        <p className="lead small">Glowing markers on screen point to every planet that is still intact. Asteroids are solid — they will knock you off course.</p>
        <button className="btn primary" onClick={() => setHelp(false)}>GOT IT</button>
      </div>
    </div>
  );
}

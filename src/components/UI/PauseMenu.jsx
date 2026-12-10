import { useGame } from '../../store';

export default function PauseMenu() {
  const { resume, restart, toggleSound, sound, setHelp, toIntro } = useGame();
  return (
    <div className="modal-back">
      <div className="modal holo-card pause">
        <h2 className="orb">PAUSED</h2>
        <button className="btn primary big" onClick={resume}>RESUME</button>
        <button className="btn big" onClick={() => setHelp(true)}>CONTROLS</button>
        <button className="btn big" onClick={toggleSound}>SOUND: {sound ? 'ON' : 'OFF'}</button>
        <button className="btn big" onClick={restart}>RESTART GAME</button>
        <button className="btn big ghost" onClick={toIntro}>MAIN MENU</button>
      </div>
    </div>
  );
}

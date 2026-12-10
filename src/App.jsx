import { useGame } from './store';
import useGameControls from './hooks/useGameControls';
import SpaceScene from './components/Game/SpaceScene';
import IntroScreen from './components/UI/IntroScreen';
import GameHUD from './components/Game/GameHUD';
import InformationReveal from './components/UI/InformationReveal';
import PauseMenu from './components/UI/PauseMenu';
import { NoticeLayer, ImpactFlash } from './components/UI/Notices';
import ControlsGuide from './components/UI/ControlsGuide';

export default function App() {
  useGameControls();
  const phase = useGame((s) => s.phase);
  const helpOpen = useGame((s) => s.helpOpen);
  return (
    <div className="app">
      <SpaceScene />
      {phase === 'intro' ? (
        <IntroScreen />
      ) : (
        <>
          <GameHUD />
          <NoticeLayer />
          <InformationReveal />
          {phase === 'paused' && <PauseMenu />}
        </>
      )}
      <ImpactFlash />
      {helpOpen && <ControlsGuide />}
    </div>
  );
}

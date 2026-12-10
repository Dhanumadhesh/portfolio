import { motion } from 'framer-motion';
import { useGame } from '../../store';

export default function IntroScreen() {
  const start = useGame((s) => s.start);
  const hasSave = useGame((s) => s.hasSave);
  const destroyed = useGame((s) => s.destroyed.length);
  const setHelp = useGame((s) => s.setHelp);
  return (
    <div className="intro">
      <motion.div className="intro-inner" initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 1.4, ease: 'easeOut' }}>
        <div className="eyebrow">// SIGNAL ACQUIRED</div>
        <h1 className="title orb">COSMIC QUEST</h1>
        <div className="subtitle orb">EXPLORE MY UNIVERSE</div>
        <div className="pilot">DHANUSHREE M</div>
        <p className="tag">“One developer. Countless ideas.<br />An entire universe to explore.”</p>
        <div className="intro-buttons">
          <button className="btn primary big" onClick={() => start(false)}>{hasSave ? `CONTINUE  ·  ${destroyed}/6` : 'START GAME'}</button>
          {hasSave && <button className="btn big" onClick={() => start(true)}>NEW GAME</button>}
          <button className="btn big" onClick={() => setHelp(true)}>HOW TO PLAY</button>
        </div>
      </motion.div>
    </div>
  );
}

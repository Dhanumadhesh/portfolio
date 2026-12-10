import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useGame } from '../../store';
import { PLANET_MAP } from '../../data/planets';
import { SECTIONS } from './Sections';
import { Typed } from './RevealPrimitives';

function Panel({ planetId, replay }) {
  const def = PLANET_MAP[planetId];
  const closeReveal = useGame((s) => s.closeReveal);
  const [skip, setSkip] = useState(false);
  const [done, setDone] = useState(!replay);
  const Section = SECTIONS[planetId];

  useEffect(() => {
    const onKey = (e) => {
      if (e.code === 'Escape' && done) closeReveal();
      if ((e.code === 'Enter' || e.code === 'Space') && !done) { setSkip(true); e.preventDefault(); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [done, closeReveal]);

  return (
    <motion.aside className="holo" initial={{ opacity: 0, x: 90 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 90 }} transition={{ type: 'spring', stiffness: 120, damping: 20 }}>
      <i className="corner tl" /><i className="corner tr" /><i className="corner bl" /><i className="corner br" />
      <header className="holo-head">
        <div className="holo-planet orb">{def.name} <span>// {def.section}</span></div>
        <div className="holo-unlock orb">▸ <Typed text={def.unlocked} instant={!replay} speed={34} /></div>
      </header>
      <div className="holo-body"><Section instant={!replay} skip={skip} onDone={() => setDone(true)} /></div>
      <footer className="holo-foot">
        {done ? (
          <button className="btn primary big" onClick={closeReveal}>{replay ? 'CONTINUE EXPLORATION ▸' : 'CLOSE ▸'}</button>
        ) : (
          <button className="btn ghost" onClick={() => setSkip(true)}>SKIP ▸▸</button>
        )}
      </footer>
    </motion.aside>
  );
}

export default function InformationReveal() {
  const reveal = useGame((s) => s.reveal);
  return (
    <AnimatePresence>
      {reveal && <Panel key={`${reveal.planetId}-${reveal.replay ? 'live' : 'log'}`} planetId={reveal.planetId} replay={reveal.replay} />}
    </AnimatePresence>
  );
}

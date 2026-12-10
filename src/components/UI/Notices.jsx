import { AnimatePresence, motion } from 'framer-motion';
import { useGame } from '../../store';

export function NoticeLayer() {
  const notice = useGame((s) => s.notice);
  return (
    <AnimatePresence>
      {notice && (
        <motion.div key="notice" className="notice" initial={{ opacity: 0, scale: 1.25 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.96 }} transition={{ duration: 0.5 }}>
          <motion.div className="notice-title orb" initial={{ letterSpacing: '0.7em' }} animate={{ letterSpacing: '0.18em' }} transition={{ duration: 1.2, ease: 'easeOut' }}>{notice.title}</motion.div>
          <motion.div className="notice-sub orb" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.5 }}>{notice.sub}</motion.div>
          <motion.div className="notice-extra" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.9 }}>{notice.extra}</motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export function ImpactFlash() {
  const key = useGame((s) => s.flashKey);
  if (!key) return null;
  return <motion.div key={key} className="impact-flash" initial={{ opacity: 0.5 }} animate={{ opacity: 0 }} transition={{ duration: 0.9, ease: 'easeOut' }} />;
}

import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';

// Steps through `count` blocks one at a time (the "part by part" reveal).
export function useSequence(count, { instant, skip, holds = [], onDone }) {
  const [n, setN] = useState(instant ? count : 0);
  const done = useRef(false);
  useEffect(() => { if (skip) setN(count); }, [skip, count]);
  useEffect(() => {
    if (n >= count) { if (!done.current) { done.current = true; onDone && onDone(); } return undefined; }
    const hold = n === 0 ? 450 : holds[n - 1] ?? 1000;
    const id = setTimeout(() => setN((x) => x + 1), hold);
    return () => clearTimeout(id);
  }, [n, count]); // eslint-disable-line react-hooks/exhaustive-deps
  return n;
}

export const typedHold = (text, extra = 350) => Math.max(750, text.length * 15 + extra);

export function Typed({ text, instant, speed = 15, className, as: Tag = 'span' }) {
  const [len, setLen] = useState(instant ? text.length : 0);
  useEffect(() => {
    if (instant) { setLen(text.length); return undefined; }
    let i = 0;
    const id = setInterval(() => { i += 1; setLen(i); if (i >= text.length) clearInterval(id); }, speed);
    return () => clearInterval(id);
  }, [text, instant, speed]);
  return (
    <Tag className={className}>
      {text.slice(0, len)}
      <span className="caret" style={{ opacity: len < text.length ? 1 : 0 }}>▌</span>
    </Tag>
  );
}

function Inner({ children, className, instant }) {
  const ref = useRef();
  useEffect(() => { if (!instant) ref.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }, [instant]);
  return (
    <motion.div ref={ref} className={`rv ${className || ''}`}
      initial={instant ? false : { opacity: 0, y: 14, filter: 'blur(8px)', clipPath: 'inset(0 100% 0 0)' }}
      animate={{ opacity: 1, y: 0, filter: 'blur(0px)', clipPath: 'inset(0 0% 0 0)' }}
      transition={{ duration: 0.6, ease: 'easeOut' }}>
      {children}
    </motion.div>
  );
}
export const Reveal = ({ show, instant, className, children }) => (
  <AnimatePresence>{show && <Inner className={className} instant={instant}>{children}</Inner>}</AnimatePresence>
);

export function CountUp({ to, suffix = '', instant, duration = 1500 }) {
  const [v, setV] = useState(instant ? to : 0);
  useEffect(() => {
    if (instant) { setV(to); return undefined; }
    let raf; const t0 = performance.now();
    const step = (t) => {
      const k = Math.min(1, (t - t0) / duration);
      setV(Math.round(to * (1 - Math.pow(1 - k, 3))));
      if (k < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [to, instant, duration]);
  return <>{v}{suffix}</>;
}

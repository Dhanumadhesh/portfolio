import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { PORTFOLIO } from '../../data/portfolio';
import { CountUp, Reveal, Typed, typedHold, useSequence } from './RevealPrimitives';

const stagger = (i, base = 0.12) => ({ initial: { opacity: 0, y: 10, scale: 0.9 }, animate: { opacity: 1, y: 0, scale: 1 }, transition: { delay: i * base, duration: 0.4 } });

// ───────── EARTH — about + education ─────────
export function EarthSection({ instant, skip, onDone }) {
  const { about } = PORTFOLIO;
  const n = useSequence(6, { instant, skip, onDone, holds: [1500, 1300, typedHold(about.summary, 500), 1300, 1200, 1200] });
  return (
    <div className="sec">
      <Reveal show={n > 0} instant={instant}>
        <div className="id-card">
          <div className="avatar orb">DM</div>
          <div>
            <div className="big-name orb"><Typed text={about.name} instant={instant} speed={45} /></div>
            <div className="role">{about.role}</div>
          </div>
        </div>
      </Reveal>
      <Reveal show={n > 1} instant={instant}>
        <div className="kv"><span>SPECIALIZATION</span><b>{about.specialization}</b></div>
      </Reveal>
      <Reveal show={n > 2} instant={instant}>
        <div className="kv"><span>ABOUT ME</span><Typed as="p" className="para" text={about.summary} instant={instant} speed={13} /></div>
      </Reveal>
      <div className="label">EDUCATION</div>
      {about.education.map((e, i) => (
        <Reveal key={e.level} show={n > 3 + i} instant={instant}>
          <div className="edu">
            <div className="edu-dot" />
            <div className="edu-main"><b>{e.level}</b><span>{e.school}</span><em>{e.years}</em></div>
            <div className="edu-score orb">{e.score}</div>
          </div>
        </Reveal>
      ))}
    </div>
  );
}

// ───────── MARS — projects (3, navigable) ─────────
function ProjectView({ project, instant, skip, onDone }) {
  const n = useSequence(4, { instant, skip, onDone, holds: [typedHold(project.title, 200), typedHold(project.description, 400), 1400 + project.technologies.length * 120, 1200] });
  return (
    <div className="sec">
      <Reveal show={n > 0} instant={instant}>
        <div className="proj-head"><span className="year orb">{project.year}</span><Typed as="h3" className="proj-title orb" text={project.title} instant={instant} speed={22} /></div>
      </Reveal>
      <Reveal show={n > 1} instant={instant}>
        <div className="kv"><span>DESCRIPTION</span><Typed as="p" className="para" text={project.description} instant={instant} speed={12} /></div>
      </Reveal>
      <Reveal show={n > 2} instant={instant}>
        <div className="kv"><span>TECHNOLOGIES</span>
          <div className="chips">{project.technologies.map((t, i) => <motion.i key={t} className="chip" {...(instant ? {} : stagger(i))}>{t}</motion.i>)}</div>
        </div>
      </Reveal>
      <Reveal show={n > 3} instant={instant}>
        <div className="kv"><span>FEATURES</span>
          <ul className="features">{project.features.map((f, i) => <motion.li key={f} {...(instant ? {} : { initial: { opacity: 0, x: -14 }, animate: { opacity: 1, x: 0 }, transition: { delay: i * 0.16 } })}>{f}</motion.li>)}</ul>
        </div>
      </Reveal>
    </div>
  );
}

export function MarsSection({ instant, skip, onDone }) {
  const { projects } = PORTFOLIO;
  const [active, setActive] = useState(0);
  const [viewed, setViewed] = useState(() => new Set(instant ? projects.map((_, i) => i) : []));
  const mark = (i) => { setViewed((s) => new Set(s).add(i)); onDone && onDone(); };
  return (
    <div>
      <div className="tabs">
        {projects.map((p, i) => (
          <button key={p.title} className={`tab ${active === i ? 'on' : ''} ${viewed.has(i) ? 'seen' : ''}`} onClick={() => setActive(i)}>
            PROJECT {String(i + 1).padStart(2, '0')}{viewed.has(i) ? ' ✓' : ''}
          </button>
        ))}
      </div>
      <ProjectView key={active} project={projects[active]} instant={instant || viewed.has(active)} skip={skip} onDone={() => mark(active)} />
      {viewed.size < projects.length && (
        <div className="nav-hint">{viewed.size}/{projects.length} projects viewed — use the tabs above for the next one ▸</div>
      )}
    </div>
  );
}

// ───────── NEPTUNE — skills constellation ─────────
function useConstellation() {
  return useMemo(() => {
    const hub = { x: 300, y: 225 }; const dist = 100; const r = 80;
    const cats = [-90, 30, 150];
    const labelFor = (a, x, y) => {
      const c = Math.cos(a), s = Math.sin(a);
      if (c < -0.35) return { x: x - 30, y: y + 4, anchor: 'end' };
      if (c > 0.35) return { x: x + 30, y: y + 4, anchor: 'start' };
      return { x, y: s < 0 ? y - 32 : y + 40, anchor: 'middle' };
    };
    return PORTFOLIO.skills.map((g, gi) => {
      const th = (cats[gi] * Math.PI) / 180;
      const cx = hub.x + Math.cos(th) * dist, cy = hub.y + Math.sin(th) * dist;
      const k = g.items.length; const spread = k === 4 ? 150 : 90;
      const nodes = g.items.map((it, i) => {
        const off = k === 1 ? 0 : (-spread / 2 + (spread * i) / (k - 1));
        const a = th + (off * Math.PI) / 180;
        const x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r;
        return { ...it, x, y, label: labelFor(a, x, y) };
      });
      return { group: g.group, cx, cy, nodes, hub };
    });
  }, []);
}

const wrap = (s) => { const w = s.split(' '); if (w.length < 2 || (w.length === 2 && s.length <= 14)) return [s]; const m = Math.ceil(w.length / 2); return [w.slice(0, m).join(' '), w.slice(m).join(' ')]; };

export function NeptuneSection({ instant, skip, onDone }) {
  const clusters = useConstellation();
  const n = useSequence(4, { instant, skip, onDone, holds: [1300, 1700, 1700, 1500] });
  const D = (i) => (instant ? 0 : i * 0.12);
  return (
    <div className="sec">
      <div className="label">TECHNOLOGY DISCOVERY MAP</div>
      <svg className="constellation" viewBox="0 0 600 440" role="img" aria-label="Skill constellation">
        <defs>
          <radialGradient id="nodeg" cx="50%" cy="50%" r="50%"><stop offset="0%" stopColor="#7fe7ff" stopOpacity="0.55" /><stop offset="100%" stopColor="#2a6bff" stopOpacity="0.08" /></radialGradient>
          <filter id="glow"><feGaussianBlur stdDeviation="3" result="b" /><feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge></filter>
        </defs>
        {n > 0 && (
          <motion.g initial={instant ? false : { opacity: 0, scale: 0.4 }} animate={{ opacity: 1, scale: 1 }} style={{ transformOrigin: '300px 225px' }}>
            <circle cx="300" cy="225" r="40" fill="url(#nodeg)" stroke="#7fe7ff" strokeWidth="1.5" filter="url(#glow)" />
            <circle cx="300" cy="225" r="52" fill="none" stroke="#7fe7ff" strokeOpacity="0.25" strokeDasharray="3 6"><animateTransform attributeName="transform" type="rotate" from="0 300 225" to="360 300 225" dur="24s" repeatCount="indefinite" /></circle>
            <text x="300" y="229" textAnchor="middle" className="svg-hub">SKILLS</text>
          </motion.g>
        )}
        {clusters.map((c, gi) => n >= gi + 2 && (
          <g key={c.group}>
            <motion.line x1={c.hub.x} y1={c.hub.y} x2={c.cx} y2={c.cy} stroke="#7fe7ff" strokeOpacity="0.45" strokeWidth="1.2" initial={instant ? false : { pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.7 }} />
            {c.nodes.map((nd, i) => (
              <motion.line key={nd.name} x1={c.cx} y1={c.cy} x2={nd.x} y2={nd.y} stroke="#9a7bff" strokeOpacity="0.55" strokeWidth="1" initial={instant ? false : { pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.6, delay: 0.5 + D(i) }} />
            ))}
            <motion.g initial={instant ? false : { opacity: 0, scale: 0.3 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.5 }} style={{ transformOrigin: `${c.cx}px ${c.cy}px` }}>
              <circle cx={c.cx} cy={c.cy} r="25" fill="#0b1636" stroke="#c9a6ff" strokeWidth="1.5" filter="url(#glow)" />
              <text x={c.cx} y={c.cy + 3} textAnchor="middle" className="svg-cat">{['CODE', 'CORE', 'TOOLS'][gi]}</text>
            </motion.g>
            {c.nodes.map((nd, i) => (
              <motion.g key={nd.name} initial={instant ? false : { opacity: 0, scale: 0 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.9 + D(i), type: 'spring', stiffness: 220, damping: 14 }} style={{ transformOrigin: `${nd.x}px ${nd.y}px` }}>
                <circle cx={nd.x} cy={nd.y} r="21" fill="url(#nodeg)" stroke="#7fe7ff" strokeWidth="1.4" filter="url(#glow)" />
                <text x={nd.x} y={nd.y + 4} textAnchor="middle" className="svg-tag">{nd.tag}</text>
                {wrap(nd.name).map((ln, li) => (
                  <text key={li} x={nd.label.x} y={nd.label.y + li * 13} textAnchor={nd.label.anchor} className="svg-label">{ln}</text>
                ))}
              </motion.g>
            ))}
          </g>
        ))}
      </svg>
      <div className="legend">
        {PORTFOLIO.skills.map((g, i) => n >= i + 2 && (
          <span key={g.group}><b>{g.group}:</b> {g.items.map((x) => x.name).join(' · ')}</span>
        ))}
      </div>
    </div>
  );
}

// ───────── SATURN — achievements ─────────
function Ring({ delay, instant }) {
  return (
    <svg viewBox="0 0 100 100" className="ach-ring">
      <circle cx="50" cy="50" r="42" fill="none" stroke="rgba(120,200,255,.18)" strokeWidth="5" />
      <motion.circle cx="50" cy="50" r="42" fill="none" stroke="url(#ringg)" strokeWidth="5" strokeLinecap="round" transform="rotate(-90 50 50)"
        initial={instant ? false : { pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 1.4, delay, ease: 'easeOut' }} />
      <defs><linearGradient id="ringg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#7fe7ff" /><stop offset="1" stopColor="#b57bff" /></linearGradient></defs>
    </svg>
  );
}

export function SaturnSection({ instant, skip, onDone }) {
  const A = PORTFOLIO.achievements;
  const n = useSequence(3, { instant, skip, onDone, holds: [2200, 2200, 2000] });
  return (
    <div className="sec">
      <div className="label">ACHIEVEMENT ZONE</div>
      <div className="ach-grid">
        {A.map((a, i) => (
          <Reveal key={a.platform} show={n > i} instant={instant}>
            <div className="ach">
              <Ring delay={0.1} instant={instant} />
              <div className="ach-core">
                <div className="ach-num orb"><CountUp to={a.value} suffix={a.suffix} instant={instant} /></div>
                <div className="ach-unit">{a.unit}</div>
              </div>
              <div className="ach-plat orb">{a.platform}</div>
              <motion.div className="ach-tag" initial={instant ? false : { opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1.5 }}>★ ACHIEVEMENT UNLOCKED</motion.div>
            </div>
          </Reveal>
        ))}
      </div>
    </div>
  );
}

// ───────── CRYSTAL — certifications as collectible artifacts ─────────
function Gem({ i }) {
  const hues = ['#7fe7ff', '#b57bff', '#6ea8ff', '#9af0ff', '#d28bff'];
  const c = hues[i % hues.length];
  return (
    <svg viewBox="0 0 60 60" className="gem">
      <defs><linearGradient id={`g${i}`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#ffffff" /><stop offset="0.45" stopColor={c} /><stop offset="1" stopColor="#2a2f8a" /></linearGradient></defs>
      <polygon points="30,3 52,20 44,54 16,54 8,20" fill={`url(#g${i})`} stroke="#e8fbff" strokeWidth="1.2" />
      <path d="M8,20 L30,26 L52,20 M30,26 L30,54 M30,26 L16,54 M30,26 L44,54" fill="none" stroke="rgba(255,255,255,.55)" strokeWidth="0.8" />
    </svg>
  );
}

export function CrystalSection({ instant, skip, onDone }) {
  const C = PORTFOLIO.certifications;
  const n = useSequence(C.length, { instant, skip, onDone, holds: C.map(() => 1500) });
  return (
    <div className="sec">
      <div className="label">ARTIFACTS RECOVERED · {Math.min(n, C.length)}/{C.length}</div>
      {C.map((c, i) => (
        <Reveal key={c.title} show={n > i} instant={instant}>
          <motion.div className="cert" initial={instant ? false : { rotateX: 60, scale: 0.85 }} animate={{ rotateX: 0, scale: 1 }} transition={{ type: 'spring', stiffness: 160, damping: 14 }}>
            <Gem i={i} />
            <div className="cert-main">
              <div className="cert-no">ARTIFACT {String(i + 1).padStart(2, '0')} / {String(C.length).padStart(2, '0')}</div>
              <b>{c.title}</b>
              <span>{c.issuer} · {c.year}</span>
            </div>
            <div className="stamp orb">COLLECTED</div>
          </motion.div>
        </Reveal>
      ))}
    </div>
  );
}

// ───────── SPACE STATION — contact ─────────
const isUrl = (s) => /^https?:\/\//i.test(s || '');

export function StationSection({ instant, skip, onDone }) {
  const c = PORTFOLIO.contact;
  const n = useSequence(4, { instant, skip, onDone, holds: [1300, 1300, 1300, 800] });
  return (
    <div className="sec">
      <Reveal show={n > 0} instant={instant}><div className="comm-status orb"><i /> <Typed text="TRANSMISSION CHANNEL OPEN" instant={instant} speed={35} /></div></Reveal>
      <Reveal show={n > 1} instant={instant}><div className="kv"><span>CONTACT</span><b className="big-name orb">{c.name}</b></div></Reveal>
      <Reveal show={n > 2} instant={instant}>
        <div className="kv"><span>EMAIL</span>
          <a className="btn primary comm" href={`mailto:${c.email}`}>✉ {c.email}</a>
        </div>
      </Reveal>
      <Reveal show={n > 3} instant={instant}>
        <div className="kv"><span>NETWORK</span>
          <div className="links">
            {isUrl(c.linkedin) ? <a className="btn comm" href={c.linkedin} target="_blank" rel="noreferrer">in · LINKEDIN</a>
              : <span className="btn comm disabled" title="Set LINKEDIN_URL in src/data/portfolio.js">in · LINKEDIN — URL NOT SET</span>}
            {isUrl(c.github) ? <a className="btn comm" href={c.github} target="_blank" rel="noreferrer">⌥ · GITHUB</a>
              : <span className="btn comm disabled" title="Set GITHUB_URL in src/data/portfolio.js">⌥ · GITHUB — URL NOT SET</span>}
          </div>
        </div>
      </Reveal>
    </div>
  );
}

export const SECTIONS = { earth: EarthSection, mars: MarsSection, neptune: NeptuneSection, saturn: SaturnSection, crystal: CrystalSection, station: StationSection };

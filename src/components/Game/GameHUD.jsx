import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { useGame, TOTAL } from '../../store';
import { PLANETS } from '../../data/planets';
import { input, ship, world } from '../../game/state';

const v = new THREE.Vector3();

export default function GameHUD() {
  const destroyed = useGame((s) => s.destroyed);
  const xp = useGame((s) => s.xp);
  const nearby = useGame((s) => s.nearby);
  const reveal = useGame((s) => s.reveal);
  const notice = useGame((s) => s.notice);
  const openReveal = useGame((s) => s.openReveal);

  const speedRef = useRef(); const barRef = useRef(); const dotRef = useRef(); const recRef = useRef();
  const wpRefs = useRef({});

  const next = PLANETS.find((p) => !destroyed.includes(p.id));
  const nearPlanet = nearby && PLANETS.find((p) => p.id === nearby);

  useEffect(() => {
    let raf;
    const loop = () => {
      raf = requestAnimationFrame(loop);
      if (speedRef.current) speedRef.current.textContent = String(Math.round(ship.speed * 10)).padStart(4, '0');
      if (barRef.current) barRef.current.style.transform = `scaleX(${Math.min(1, ship.speed / 190)})`;
      if (dotRef.current) dotRef.current.style.transform = `translate(${input.mx * window.innerWidth * 0.5}px, ${input.my * window.innerHeight * 0.5}px)`;
      if (recRef.current) recRef.current.style.display = world.needRecenter && !useGame.getState().reveal ? '' : 'none';
      const cam = world.camera; if (!cam) return;
      const W = window.innerWidth, H = window.innerHeight;
      const alive = useGame.getState().destroyed;
      for (const p of PLANETS) {
        const el = wpRefs.current[p.id]; if (!el) continue;
        if (alive.includes(p.id)) { el.style.display = 'none'; continue; }
        el.style.display = '';
        v.copy(p.vec).applyMatrix4(cam.matrixWorldInverse);
        const behind = v.z > 0;
        v.copy(p.vec).project(cam);
        if (behind) { v.x = -v.x; v.y = -v.y; }
        const ax = Math.abs(v.x) / 0.9, ay = Math.abs(v.y) / 0.84;
        let m = Math.max(ax, ay);
        const off = behind || m > 1;
        if (off) { if (m < 1e-4) { v.y = -1; m = 1; } v.x /= m; v.y /= m; }
        const sx = (v.x * 0.5 + 0.5) * W, sy = (-v.y * 0.5 + 0.5) * H;
        el.style.transform = `translate(${sx}px, ${sy}px)`;
        el.dataset.off = off ? '1' : '0';
        const arrow = el.querySelector('.wp-arrow');
        if (arrow) arrow.style.transform = `rotate(${Math.atan2(sy - H / 2, sx - W / 2) + Math.PI / 2}rad)`;
        const d = Math.max(0, ship.position.distanceTo(p.vec) - p.radius);
        el.querySelector('.wp-dist').textContent = d > 999 ? `${(d / 1000).toFixed(1)} km` : `${Math.round(d)} m`;
      }
    };
    loop();
    return () => cancelAnimationFrame(raf);
  }, []);

  return (
    <div className={`hud ${reveal ? 'dim' : ''}`}>
      {/* waypoint markers */}
      {PLANETS.map((p) => (
        <div key={p.id} className={`wp ${next && next.id === p.id ? 'suggested' : ''}`} ref={(el) => { wpRefs.current[p.id] = el; }} data-off="0">
          <div className="wp-arrow">▲</div>
          <div className="wp-box"><div className="wp-label"><span className="wp-name orb">{p.name}</span><span className="wp-dist" /></div></div>
        </div>
      ))}

      {/* steering reticle */}
      {!reveal && (<><div className="reticle" /><div className="steer-dot" ref={dotRef} /></>)}

      <div className="recenter orb" ref={recRef} style={{ display: 'none' }}>MOVE MOUSE TO SCREEN CENTRE TO STEER</div>

      {/* top-left */}
      <div className="hud-tl">
        <div className="logo orb">COSMIC <span>QUEST</span></div>
        <div className="objective">
          <div className="obj-label">CURRENT OBJECTIVE</div>
          {next ? (
            <>
              <div className="obj-title orb">{next.order === 6 ? 'FINAL MISSION' : `MISSION ${String(next.order).padStart(2, '0')}`} — {next.mission}</div>
              <div className="obj-sub">{next.reward}</div>
              <div className="obj-hint">Suggested order · explore freely</div>
            </>
          ) : (
            <div className="obj-title orb done">ALL MISSIONS COMPLETE — UNIVERSE EXPLORED</div>
          )}
        </div>
      </div>

      {/* top-right */}
      <div className="hud-tr">
        <div className="stat-row"><span>DISCOVERED</span><b className="orb">{destroyed.length}/{TOTAL}</b></div>
        <div className="stat-row"><span>REMAINING</span><b className="orb">{TOTAL - destroyed.length}</b></div>
        <div className="stat-row"><span>XP</span><b className="orb">{xp}</b></div>
        <div className="progress"><i style={{ width: `${(destroyed.length / TOTAL) * 100}%` }} /></div>
        <ul className="missions">
          {PLANETS.map((p) => {
            const done = destroyed.includes(p.id);
            return (
              <li key={p.id} className={done ? 'done' : ''}>
                {done ? (
                  <button onClick={() => openReveal(p.id, false)} title="Re-open this data log">✓ {p.name} · {p.section}</button>
                ) : (<span>○ {p.name}</span>)}
              </li>
            );
          })}
        </ul>
      </div>

      {/* detection prompt */}
      {nearPlanet && !reveal && !notice && (
        <div className="detect">
          <div className="detect-a orb">PLANET DETECTED · {nearPlanet.name}</div>
          <div className="detect-b">FLY CLOSER TO INITIATE COLLISION</div>
        </div>
      )}

      {/* bottom */}
      <div className="hud-bl">
        <div className="speed-label">SPEED <small>km/s</small></div>
        <div className="speed orb" ref={speedRef}>0000</div>
        <div className="speed-bar"><i ref={barRef} /></div>
      </div>
      <div className="hud-bc">
        <span><kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> / arrows fly</span>
        <span><kbd>MOUSE</kbd> steer</span>
        <span><kbd>SPACE</kbd> boost</span>
        <span><kbd>ESC</kbd> pause</span>
      </div>
    </div>
  );
}

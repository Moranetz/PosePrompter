import React, { useEffect, useRef, useState } from 'react';
import { LENGTH, along } from './pose';

// The jointed artist's figure on its stand. Tap a part to open that part's menu.

const calm = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

// Moves every number in `target` with a small overshoot, like a joint settling.
function useSettle(target) {
  const [now, setNow] = useState(target);
  const shown = useRef(target);
  const key = JSON.stringify(target);
  useEffect(() => {
    const from = shown.current;
    if (calm() || JSON.stringify(from) === key) { shown.current = target; setNow(target); return undefined; }
    const start = performance.now(), length = 520;
    let frame;
    const step = (t) => {
      const p = Math.min(1, (t - start) / length), c = 1.4;
      const e = 1 + (c + 1) * (p - 1) ** 3 + c * (p - 1) ** 2;
      const next = {};
      for (const k of Object.keys(target)) next[k] = from[k] + (target[k] - from[k]) * (p === 1 ? 1 : e);
      shown.current = next;
      setNow(next);
      if (p < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [key]);   // eslint-disable-line react-hooks/exhaustive-deps
  return now;
}

// A turned piece of wood from a, pointing along `angle`. a and b are its half-widths.
const Bone = ({ at, angle, length, a, b }) => (
  <g transform={`translate(${at[0]} ${at[1]}) rotate(${-angle})`}>
    <path fill="url(#pp-wood)" d={`M${-a} ${a * 0.5}C${-a} ${-a * 0.9} ${a} ${-a * 0.9} ${a} ${a * 0.5}L${b} ${length - b * 0.6}C${b} ${length + b * 0.7} ${-b} ${length + b * 0.7} ${-b} ${length - b * 0.6}Z`} />
  </g>
);
const Ball = ({ at, r }) => <circle cx={at[0]} cy={at[1]} r={r} fill="url(#pp-ball)" />;

const Hand = ({ at, angle, big }) => (
  <g transform={`translate(${at[0]} ${at[1]}) rotate(${-angle}) scale(${big ? 1.7 : 1})`}>
    <path fill="url(#pp-wood)" d="M-8 0C-11 10-9 17-8 27-7 31-4 31-3.500 27L-3 21-2 30C-1 34 2 34 2.500 30L3 21 5 28C6 31 9 31 9 27 9 18 11 10 8 0 5-6-5-6-8 0ZM8 4C14 7 16 12 17 17 17 21 13 21 11 17L7 11Z" />
  </g>
);
const Foot = ({ at, angle }) => (
  <g transform={`translate(${at[0]} ${at[1]}) rotate(${-angle})`}>
    <path fill="url(#pp-wood)" d="M-10-4C-12-12 10-12 11-3L12 20C12 34-10 34-11 20Z" />
  </g>
);

function Hair({ style, turn, front }) {
  const side = turn > 0.2 ? -1 : 1;
  const tail = {
    down: 'M-8-44C40-60 66-22 62 30 60 66 88 92 92 118 72 112 64 104 58 96 60 110 56 124 46 134 44 110 34 96 32 70 30 40 34 4-8-44Z',
    pony: 'M10-36C52-58 78-26 70 20 64 58 92 84 84 128 76 112 62 104 54 82 40 48 62 2 22-14Z',
    bob: 'M-10-46C34-58 54-28 50 12 50 32 46 46 34 50 28 30 30 0-10-46Z',
    braid: 'M12-34C46-50 62-24 54-4 68 6 64 24 54 28 68 38 64 56 54 60 66 70 62 88 52 92 58 104 54 118 46 124 40 112 38 102 42 92 30 84 30 68 42 60 30 50 32 34 42 28 30 18 34 2 40-4 30-14 20-20 12-34Z',
    bun: 'M0-40C-22-50-20-82 6-82 34-82 36-50 14-40Z',
    pigtails: 'M20-30C52-46 66-10 56 22 52 36 60 44 58 56 42 48 32 30 34 10 34-6 28-16 20-30Z',
  }[style];
  if (front) {
    // The hairline, over the top of the egg.
    return <path transform={`scale(${side} 1)`} fill="url(#pp-hair)" d="M-31-8C-36-42-12-56 8-54 34-50 42-22 34 4 32-14 22-28 6-32-8-32-24-24-31-8Z" />;
  }
  return (
    <g transform={`scale(${side} 1)`}>
      <path d={tail} fill="url(#pp-hair)" />
      {style === 'pigtails' && <path d={tail} fill="url(#pp-hair)" transform="scale(-1 1)" />}
      {(style === 'down' || style === 'pony') && <path d={style === 'down' ? 'M20-36C52-20 44 24 52 58 56 78 66 92 76 104M34-34C60-8 54 30 64 66' : 'M40-34C64-12 52 30 64 66 68 82 74 96 78 108'} fill="none" stroke="#fff" strokeOpacity=".28" strokeWidth="3.5" strokeLinecap="round" />}
    </g>
  );
}

// Artist's figures have no face, only guide lines. Picking an expression pencils one in.
function Face({ nod, turn, eyes, mouth }) {
  const x = turn * 19, y = nod * 0.55;
  const ink = { fill: 'none', stroke: '#6b2408', strokeWidth: 3, strokeLinecap: 'round' };
  const line = { fill: 'none', stroke: '#a5591c', strokeOpacity: 0.55, strokeWidth: 1.6 };
  if (!eyes) return <><path {...line} d={`M${x * 0.3}-40Q${x * 1.5} 0 ${x * 0.3} 42`} /><path {...line} d={`M-30 ${-2 + y * 0.4}Q${x} ${4 + y * 1.7} 30 ${-2 + y * 0.4}`} /></>;
  const narrow = 1 - Math.abs(turn) * 0.35, eye = (s) => {
    const ex = x + s * 12 * narrow, ey = -1 + y;
    if (eyes === 'closed') return <path key={s} {...ink} d={`M${ex - 6} ${ey}Q${ex} ${ey + 6} ${ex + 6} ${ey}`} />;
    if (eyes === 'half') return <g key={s}><path {...ink} d={`M${ex - 6} ${ey - 1}H${ex + 6}`} /><path fill="#6b2408" d={`M${ex - 4} ${ey}a4 4.500 0 0 0 8 0Z`} /></g>;
    return <ellipse key={s} cx={ex} cy={ey} rx={eyes === 'wide' ? 4.600 : 3.400} ry={eyes === 'wide' ? 6.400 : 4.600} fill="#6b2408" />;
  };
  const my = 20 + y;
  const lips = {
    smile: <path {...ink} d={`M${x - 9} ${my - 1}Q${x} ${my + 8} ${x + 9} ${my - 1}`} />,
    laugh: <path fill="#8f1018" d={`M${x - 11} ${my - 3}H${x + 11}Q${x + 7} ${my + 12} ${x} ${my + 12}T${x - 11} ${my - 3}Z`} />,
    open: <ellipse cx={x} cy={my + 2} rx="5" ry="4" fill="#8f1018" />,
    pout: <path {...ink} stroke="#c3202e" strokeWidth="5" d={`M${x - 4} ${my + 2}Q${x} ${my - 1} ${x + 4} ${my + 2}`} />,
    flat: <path {...ink} d={`M${x - 7} ${my + 1}H${x + 7}`} />,
  }[mouth];
  return <>{Math.abs(turn) > 0.9 ? eye(turn > 0 ? -1 : 1) : [eye(-1), eye(1)]}{lips}</>;
}

export default function WoodFigure({ pose, onPart, label }) {
  const m = useSettle(pose.move);
  const hip = [m.hipShift, 0], center = [0, 0];
  const top = along(center, 180 - m.spine, m.spineLength);
  const shL = along(top, -90 + m.slope, m.wide), shR = along(top, 90 + m.slope, m.wide);
  shL[1] += 12 + m.drop; shR[1] += 12 + m.drop;
  const neck = along(top, 180 - m.neck, LENGTH.neck), head = along(neck, 180 - m.tilt, LENGTH.head);
  const w = m.size, hipWide = 21 * w;
  const hpL = [-hipWide + hip[0] * 0.5, 8], hpR = [hipWide + hip[0] * 0.5, 8];
  const knL = along([-hipWide, 8], m.tl, LENGTH.thigh), knR = along([hipWide, 8], m.tr, LENGTH.thigh);
  const anL = along(knL, m.sl, LENGTH.shin), anR = along(knR, m.sr, LENGTH.shin);
  const elL = along(shL, m.ul, LENGTH.upper), elR = along(shR, m.ur, LENGTH.upper);
  const wrL = along(elL, m.fl, LENGTH.fore), wrR = along(elR, m.fr, LENGTH.fore);
  const turnTo = (a, b) => (Math.atan2(b[0] - a[0], b[1] - a[1]) * 180) / Math.PI;
  const span = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);

  const part = (menu, children) => <g className="pp-part" onClick={() => onPart?.(menu)}>{children}</g>;
  const arm = (s, e, h, upper, fore, side) => part('Arms', <>
    <Bone at={s} angle={upper} length={LENGTH.upper} a={12 * (0.6 + w * 0.4)} b={9.500 * (0.6 + w * 0.4)} />
    <Bone at={e} angle={fore} length={LENGTH.fore} a={10 * (0.6 + w * 0.4)} b={6.500} />
    <Ball at={s} r={12} /><Ball at={e} r={10} />
    <g onClick={(ev) => { ev.stopPropagation(); onPart?.('Hands'); }}><Hand at={h} angle={fore} big={side === 'R' && pose.does === 'reach'} /><Ball at={h} r={7.500} /></g>
  </>);
  const leg = (h, k, a, toe) => part('Legs', <>
    <Bone at={h} angle={turnTo(h, k)} length={span(h, k)} a={17 * w} b={12.500 * (0.4 + w * 0.6)} />
    <Bone at={k} angle={turnTo(k, a)} length={LENGTH.shin} a={14 * (0.4 + w * 0.6)} b={8.500} />
    <Ball at={k} r={12.500} />
    <g onClick={(ev) => { ev.stopPropagation(); onPart?.('Feet'); }}><Foot at={a} angle={toe} /><Ball at={a} r={8.500} /></g>
  </>);
  const arms = <>{arm(shL, elL, wrL, m.ul, m.fl, 'L')}{arm(shR, elR, wrR, m.ur, m.fr, 'R')}</>;

  return (
    <svg className="pp-figure" viewBox="0 0 420 560" role="img" aria-label={label}>
      <defs>
        <linearGradient id="pp-wood"><stop offset="0" stopColor="#ffd98c" /><stop offset=".45" stopColor="#f0ab4a" /><stop offset="1" stopColor="#c8741f" /></linearGradient>
        <radialGradient id="pp-ball" cx=".35" cy=".3"><stop offset="0" stopColor="#f59a4a" /><stop offset="1" stopColor="#ab4a10" /></radialGradient>
        <radialGradient id="pp-egg" cx=".38" cy=".3" r=".8"><stop offset="0" stopColor="#ffe4a6" /><stop offset=".55" stopColor="#f2b254" /><stop offset="1" stopColor="#c9761f" /></radialGradient>
        <linearGradient id="pp-hair" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor={pose.hairColor[0]} /><stop offset="1" stopColor={pose.hairColor[1]} /></linearGradient>
        <linearGradient id="pp-stand" x1="0" x2="1"><stop offset="0" stopColor="#c2521c" /><stop offset=".6" stopColor="#9c3a10" /><stop offset="1" stopColor="#6d2306" /></linearGradient>
      </defs>

      <ellipse cx="262" cy="520" rx="176" ry="26" fill="#a8004f" opacity=".45" />
      <path d="M36 478V508C36 536 384 536 384 508V478Z" fill="url(#pp-stand)" />
      <ellipse cx="210" cy="478" rx="174" ry="30" fill="#b9491a" />
      <path d="M40 486C60 516 360 516 380 486" fill="none" stroke="#ffc24d" strokeWidth="4" />
      <ellipse cx="226" cy="482" rx="96" ry="13" fill="#5c1c05" opacity=".4" />

      <g transform={`translate(${210 + m.x} ${484 + m.y})`}>
        {pose.block && <path d={`M${pose.block[0] - 32} ${pose.block[1] + LENGTH.shin + 8}h74V${-m.y}h-74Z`} fill="#c2521c" />}
        {pose.armsBehind && arms}
        <g transform={`translate(${head[0]} ${head[1]}) rotate(${m.tilt})`} className="pp-part" onClick={() => onPart?.('Hair')}><Hair style={pose.hairStyle} turn={m.turn} /></g>
        {leg(hpL, knL, anL, m.toeL)}{leg(hpR, knR, anR, m.toeR)}
        {part('Torso', <>
          <Bone at={top} angle={turnTo(top, head)} length={span(top, head) * 0.6} a={10} b={9} />
          <path fill="url(#pp-egg)" transform={`translate(${hip[0] * 0.7} 0) scale(${w} 1)`} d="M-32 0C-34-24 34-24 32 0 34 24 16 32 0 32S-34 24-32 0Z" />
          <Ball at={along([hip[0] * 0.5, 0], 180 - m.spine, 26)} r={15 * (0.5 + w * 0.5)} />
          <g transform={`translate(${top[0]} ${top[1]}) rotate(${m.spine})`}>
            <path fill="url(#pp-egg)" d={`M${-m.wide * 0.86} 4C${-m.wide * 0.6}-8 ${m.wide * 0.6}-8 ${m.wide * 0.86} 4 ${m.wide * 1.1} 16 ${26 * w} 62 ${22 * w} 74 ${18 * w} 84 ${-18 * w} 84 ${-22 * w} 74 ${-26 * w} 62 ${-m.wide * 1.1} 16 ${-m.wide * 0.86} 4Z`} />
          </g>
        </>)}
        <g transform={`translate(${head[0]} ${head[1]}) rotate(${m.tilt})`}>
          <g className="pp-part" onClick={() => onPart?.(pose.eyes ? 'FacialExpression' : 'HeadPosition')}>
            <path fill="url(#pp-egg)" d="M-33-8C-33-34-18-46 0-46S33-34 33-8C33 20 16 46 0 46S-33 20-33-8Z" />
            <Face nod={m.nod} turn={m.turn} eyes={pose.eyes} mouth={pose.mouth} />
          </g>
          <g className="pp-part" onClick={() => onPart?.('Hair')}><Hair style={pose.hairStyle} turn={m.turn} front /></g>
        </g>
        {pose.does === 'book' && <path transform={`translate(${(wrL[0] + wrR[0]) / 2} ${(wrL[1] + wrR[1]) / 2})`} d="M-34-22 0-15 34-22V16L0 23-34 16Z" fill="#fff3dc" stroke="#8f0d3e" strokeWidth="3" />}
        {!pose.armsBehind && arms}
      </g>
    </svg>
  );
}

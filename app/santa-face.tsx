import { useId } from "react";
import type { Face } from "./mind";

// Brows: [left dy, left tilt, right dy, right tilt]. Positive tilt lowers the inner end.
const brows: Record<Face, [number, number, number, number]> = {
  jolly: [-4, -6, -4, -6],
  mischievous: [3, 14, -14, -8],
  thinking: [-9, -4, 2, 12],
  concerned: [-6, -18, -6, -18],
  surprised: [-18, -4, -18, -4],
  grumpy: [7, 22, 7, 22],
  laughing: [-10, -8, -10, -8],
};

// Eyes: pupil x, pupil y, upper lid (0 open, 1 shut), eye scale.
const eyes: Record<Face, [number, number, number, number]> = {
  jolly: [0, 2, 0.18, 1],
  mischievous: [7, 1, 0.42, 1],
  thinking: [-7, -9, 0.08, 1],
  concerned: [0, 4, 0.22, 1.04],
  surprised: [0, 0, 0, 1.16],
  grumpy: [0, 3, 0.52, 1],
  laughing: [0, 0, 1, 1],
};

// Mouth: half width, left corner y, right corner y, top lip y, how far open.
const mouths: Record<Face, [number, number, number, number, number]> = {
  jolly: [36, -8, -8, 6, 22],
  mischievous: [30, 4, -12, 2, 8],
  thinking: [14, 2, 2, -2, 8],
  concerned: [28, 10, 10, -4, 7],
  surprised: [17, 0, 0, -14, 30],
  grumpy: [26, 10, 10, -6, 4],
  laughing: [42, -12, -12, 4, 42],
};

const CX = 200;
const MY = 298;

function mouthPath(face: Face) {
  const [a, l, r, top, open] = mouths[face];
  const x1 = CX - a;
  const x2 = CX + a;
  const c1 = CX - a * 0.55;
  const c2 = CX + a * 0.55;
  const ty = MY + top;
  const by = MY + top + open * 1.5;
  return `M ${x1} ${MY + l} C ${c1} ${ty} ${c2} ${ty} ${x2} ${MY + r} C ${c2} ${by} ${c1} ${by} ${x1} ${MY + l} Z`;
}

function topLip(face: Face) {
  const [a, l, r, top] = mouths[face];
  return `M ${CX - a} ${MY + l} C ${CX - a * 0.55} ${MY + top} ${CX + a * 0.55} ${MY + top} ${CX + a} ${MY + r}`;
}

const beardPuffs: [number, number, number][] = [
  [108, 252, 30], [118, 290, 36], [138, 326, 38], [168, 352, 38], [200, 362, 40],
  [232, 352, 38], [262, 326, 38], [282, 290, 36], [292, 252, 30], [200, 320, 70],
];

const hairPuffs: [number, number, number][] = [
  [92, 170, 24], [80, 200, 22], [86, 230, 20], [308, 170, 24], [320, 200, 22], [314, 230, 20],
];

const ruff: [number, number, string][] = [
  [70, 400, "#e0273f"], [112, 408, "#fff4ea"], [156, 412, "#e0273f"], [200, 414, "#fff4ea"],
  [244, 412, "#e0273f"], [288, 408, "#fff4ea"], [330, 400, "#e0273f"],
];

function Eye({ x, face, clip }: { x: number; face: Face; clip: string }) {
  const [px, py, lid, scale] = eyes[face];
  const y = 196;
  return (
    <g className="eye" style={{ transform: `scale(${scale})`, transformOrigin: `${x}px ${y}px` }}>
      {/* clown diamonds */}
      <path d={`M ${x} ${y + 26} L ${x + 6} ${y + 38} L ${x} ${y + 50} L ${x - 6} ${y + 38} Z`} fill="#2bb3a3" />
      <g style={{ opacity: face === "laughing" ? 0 : 1 }} className="fade">
        <ellipse cx={x} cy={y} rx="19" ry="24" fill="#fff" stroke="#2a1420" strokeWidth="3" />
        <g clipPath={`url(#${clip})`}>
          <g className="pupil" style={{ transform: `translate(${px}px, ${py}px)` }}>
            <circle cx={x} cy={y + 2} r={face === "surprised" ? 7 : face === "concerned" ? 11 : 9.5} fill="#2a1420" />
            <circle cx={x + 3} cy={y - 2} r="3" fill="#fff" />
          </g>
          <rect className="lid" x={x - 22} y={y - 26} width="44" height="52" fill="#f6dccb"
            style={{ transform: `scaleY(${lid})`, transformOrigin: `${x}px ${y - 26}px` }} />
          <rect className="blink" x={x - 22} y={y - 26} width="44" height="52" fill="#f6dccb"
            style={{ transformOrigin: `${x}px ${y - 26}px` }} />
        </g>
        <ellipse cx={x} cy={y} rx="19" ry="24" fill="none" stroke="#2a1420" strokeWidth="3" />
      </g>
      {/* squeezed-shut laughing eyes */}
      <path d={`M ${x - 18} ${y + 4} Q ${x} ${y - 18} ${x + 18} ${y + 4}`} fill="none" stroke="#2a1420"
        strokeWidth="5" strokeLinecap="round" className="fade" style={{ opacity: face === "laughing" ? 1 : 0 }} />
    </g>
  );
}

function Brow({ x, dy, tilt }: { x: number; dy: number; tilt: number }) {
  return (
    <g className="brow" style={{ transform: `translateY(${dy}px) rotate(${tilt}deg)`, transformOrigin: `${x}px 160px` }}>
      <path
        d={`M ${x - 26} 166 C ${x - 18} 148 ${x + 14} 146 ${x + 26} 158`}
        fill="none" stroke="#2a1420" strokeWidth="18" strokeLinecap="round"
      />
      <path
        d={`M ${x - 26} 166 C ${x - 18} 148 ${x + 14} 146 ${x + 26} 158`}
        fill="none" stroke="#fbfbf8" strokeWidth="12" strokeLinecap="round"
      />
    </g>
  );
}

export function SantaFace({ face, talking }: { face: Face; talking: boolean }) {
  const id = useId().replace(/[^a-zA-Z0-9]/g, "");
  const [lb, lt, rb, rt] = brows[face];
  const mouth = mouthPath(face);

  return (
    <svg
      viewBox="0 0 400 430"
      className={`santa face-${face}${talking ? " talking" : ""}`}
      role="img"
      aria-label={`Santa Clown looks ${face}${talking ? " and is talking" : ""}`}
    >
      <defs>
        <clipPath id={`eyeL${id}`}><ellipse cx="155" cy="196" rx="19" ry="24" /></clipPath>
        <clipPath id={`eyeR${id}`}><ellipse cx="245" cy="196" rx="19" ry="24" /></clipPath>
        <clipPath id={`mouth${id}`}><path d={mouth} className="morph" /></clipPath>
        <radialGradient id={`nose${id}`} cx="0.35" cy="0.3" r="0.75">
          <stop offset="0" stopColor="#ff7a8a" />
          <stop offset="0.45" stopColor="#e0273f" />
          <stop offset="1" stopColor="#8f0f22" />
        </radialGradient>
        <radialGradient id={`pom${id}`} cx="0.4" cy="0.35" r="0.7">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="1" stopColor="#d9dde3" />
        </radialGradient>
      </defs>

      <g className="head">
        {/* clown ruff collar */}
        <g>
          {ruff.map(([x, y, c]) => (
            <ellipse key={x} cx={x} cy={y} rx="34" ry="26" fill={c} stroke="#2a1420" strokeWidth="3" />
          ))}
        </g>

        {/* white clown hair */}
        {hairPuffs.map(([x, y, r]) => (
          <circle key={`h${x}${y}`} cx={x} cy={y} r={r} fill="#fbfbf8" stroke="#c9cfd8" strokeWidth="2" />
        ))}

        {/* face paint */}
        <ellipse cx="200" cy="218" rx="104" ry="108" fill="#fff4ea" stroke="#2a1420" strokeWidth="4" />

        {/* cheeks */}
        <circle cx="132" cy="252" r="20" fill="#ff8fa0" opacity="0.7" />
        <circle cx="268" cy="252" r="20" fill="#ff8fa0" opacity="0.7" />

        {/* beard */}
        <g>
          {beardPuffs.map(([x, y, r]) => (
            <circle key={`bs${x}${y}`} cx={x} cy={y + 5} r={r} fill="#c9cfd8" />
          ))}
          {beardPuffs.map(([x, y, r]) => (
            <circle key={`b${x}${y}`} cx={x} cy={y} r={r} fill="#fbfbf8" />
          ))}
        </g>

        {/* mouth */}
        <g className="mouth">
          <path d={mouth} className="morph" fill="#5b0f1d" />
          <g clipPath={`url(#mouth${id})`}>
            <path d={topLip(face)} className="morph" fill="none" stroke="#fff" strokeWidth="14" />
            <ellipse cx="200" cy={MY + 34} rx="26" ry="16" fill="#ff6b81" />
          </g>
          <path d={mouth} className="morph" fill="none" stroke="#e0273f" strokeWidth="6" strokeLinejoin="round" />
        </g>

        {/* moustache */}
        <g className="moustache">
          <path id={`m${id}`} d="M 200 266 C 186 252 160 250 146 262 C 138 270 126 268 120 256 C 122 280 150 290 172 282 C 186 277 195 272 200 270 Z"
            fill="#fbfbf8" stroke="#c9cfd8" strokeWidth="2" />
          <use href={`#m${id}`} transform="translate(400 0) scale(-1 1)" />
        </g>

        {/* nose */}
        <circle cx="200" cy="238" r="24" fill={`url(#nose${id})`} stroke="#2a1420" strokeWidth="3" className="nose" />
        <ellipse cx="192" cy="229" rx="7" ry="5" fill="#fff" opacity="0.7" />

        <Eye x={155} face={face} clip={`eyeL${id}`} />
        <Eye x={245} face={face} clip={`eyeR${id}`} />

        {/* hat */}
        <g className="hat">
          <path
            d="M 104 130 C 108 64 170 26 238 34 C 300 42 344 96 352 178 C 336 150 316 126 296 128 C 300 126 302 128 300 130 Z"
            fill="#e0273f" stroke="#2a1420" strokeWidth="4" strokeLinejoin="round"
          />
          <path d="M 150 120 C 170 70 220 52 262 60" fill="none" stroke="#ff6b81" strokeWidth="6" strokeLinecap="round" opacity="0.6" />
          <rect x="92" y="110" width="216" height="36" rx="18" fill="#fbfbf8" stroke="#2a1420" strokeWidth="4" />
          <path d="M 110 128 h 180" stroke="#d9dde3" strokeWidth="4" strokeDasharray="3 10" strokeLinecap="round" />
          <g className="pompom">
            <circle cx="352" cy="184" r="22" fill={`url(#pom${id})`} stroke="#2a1420" strokeWidth="4" />
          </g>
        </g>

        <Brow x={155} dy={lb} tilt={lt} />
        <Brow x={245} dy={rb} tilt={-rt} />
      </g>

      {/* mood extras */}
      <g className="extra fade" style={{ opacity: face === "laughing" ? 1 : 0 }}>
        <text x="40" y="80" className="ho ho1">HO</text>
        <text x="300" y="70" className="ho ho2">HO</text>
        <text x="330" y="270" className="ho ho3">HA!</text>
      </g>
      <g className="extra fade" style={{ opacity: face === "thinking" ? 1 : 0 }}>
        <circle cx="330" cy="70" r="6" className="dot d1" />
        <circle cx="350" cy="50" r="9" className="dot d2" />
        <circle cx="376" cy="24" r="12" className="dot d3" />
      </g>
      <g className="extra fade" style={{ opacity: face === "grumpy" ? 1 : 0 }}>
        <text x="30" y="120" className="grr">#@!</text>
      </g>
      <g className="extra fade" style={{ opacity: face === "surprised" ? 1 : 0 }}>
        <text x="320" y="110" className="wow">!</text>
        <text x="44" y="110" className="wow">!</text>
      </g>
    </svg>
  );
}

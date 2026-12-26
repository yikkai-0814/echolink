/**
 * The calm full-screen meadow behind the picture login, the
 * child's home and (`garden`: higher hills, more plants) "All done"; and, as a
 * tall picture (`panel`), beside the staff sign-in form. Sky, soft
 * sun, three hills and a few plants. Decoration only, and still.
 * The child's "Background pictures" setting hides it on home and "All done".
 * SunriseScene is the same meadow for "Waking up": its sun rises and its flowers open.
 * Both are anchored to the bottom and cropped at the sides on narrow screens.
 */
const PETALS = [0, 45, 90, 135, 180, 225, 270, 315];

function Flower({ x, y, size = 1, petal }: { x: number; y: number; size?: number; petal: string }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${size})`}>
      <path d="M0 0q-5-34 2-66" fill="none" stroke="#6F9272" strokeWidth="3.5" strokeLinecap="round" />
      <path d="M-1-10c-20-4-28-18-30-30 16 2 28 12 30 30z" fill="#8FB08C" />
      <path d="M-1-20c16-4 24-16 26-28-15 3-25 12-26 28z" fill="#7C9F7C" />
      <g transform="translate(2 -72)">
        {PETALS.map((a, i) => (
          <ellipse key={a} cy="-13" rx="7.5" ry="13" fill={petal} opacity={i % 2 ? 0.95 : 0.75} transform={`rotate(${a})`} />
        ))}
        <circle r="6.5" fill="#E8C88A" />
      </g>
    </g>
  );
}

const Grass = ({ x, y }: { x: number; y: number }) => (
  <path transform={`translate(${x} ${y})`} d="M0 0q-3-20-14-30M4 0q0-24 2-38M8 0q4-18 16-26" fill="none" stroke="#8FAF8A" strokeWidth="3" strokeLinecap="round" />
);

function Bush({ x, y, size = 0.8 }: { x: number; y: number; size?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${size})`}>
      <ellipse cx="-26" cy="-20" rx="30" ry="22" fill="#86A884" />
      <ellipse cx="26" cy="-20" rx="32" ry="22" fill="#7E9F7D" />
      <ellipse cy="-32" rx="34" ry="28" fill="#94B38E" />
      <ellipse cx="-8" cy="-40" rx="18" ry="13" fill="#AEC8A4" />
    </g>
  );
}

function Tree({ x, y, size = 0.68 }: { x: number; y: number; size?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${size})`}>
      <path d="M-8 0q5-34 2-70h12q-2 38 4 70z" fill="#A38A72" />
      <ellipse cy="-92" rx="54" ry="42" fill="#7E9F7D" />
      <ellipse cx="-28" cy="-106" rx="34" ry="30" fill="#8DAE89" />
      <ellipse cx="26" cy="-112" rx="36" ry="32" fill="#8DAE89" />
      <ellipse cx="-4" cy="-130" rx="38" ry="30" fill="#A0BD98" />
      <ellipse cx="-20" cy="-122" rx="20" ry="15" fill="#B4CCA9" />
      <ellipse cx="22" cy="-126" rx="17" ry="12" fill="#B4CCA9" />
    </g>
  );
}

const fade = (id: string, top: string, bottom: string) => (
  <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stopColor={top} />
    <stop offset="1" stopColor={bottom} />
  </linearGradient>
);

export function MeadowScene({ garden = false, panel = false }: { garden?: boolean; panel?: boolean }) {
  const hills = garden ? [410, 510, 596] : panel ? [540, 640, 726] : [490, 590, 676];
  return (
    <svg
      data-background
      aria-hidden
      viewBox={panel ? '610 200 480 620' : '0 0 1180 820'}
      preserveAspectRatio="xMidYMax slice"
      className={`pointer-events-none inset-0 -z-10 h-full w-full ${panel ? 'absolute' : 'fixed'}`}
    >
      <defs>
        {fade('meadow-sky', '#E3ECEF', '#FBF3E4')}
        {fade('meadow-back', '#D3DFD0', '#E4EADB')}
        {fade('meadow-middle', '#BFD1B9', '#D3DFC8')}
        {fade('meadow-front', '#A9C3A2', '#C3D6B6')}
        <radialGradient id="meadow-sun">
          <stop offset="0" stopColor="#FFF3D6" />
          <stop offset="1" stopColor="#FFF3D6" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="1180" height="820" fill="url(#meadow-sky)" />
      <circle cx="900" cy="200" r="360" fill="url(#meadow-sun)" />
      <path d={`M0 ${hills[0]}c180-70 330-50 500-10s420 20 680-60V820H0z`} fill="url(#meadow-back)" />
      <path d={`M0 ${hills[1]}c260-80 460-60 640-14s360 20 540-50V820H0z`} fill="url(#meadow-middle)" />
      <path d={`M0 ${hills[2]}c300-60 520-34 720-6s320 4 460-26V820H0z`} fill="url(#meadow-front)" />
      {garden ? (
        <>
          <Tree x={1060} y={680} size={1.3} />
          <Bush x={900} y={672} size={1} />
          <Flower x={360} y={740} size={1.1} petal="#D99A8F" />
          <Flower x={450} y={770} size={0.95} petal="#E3BE7E" />
          <Flower x={760} y={742} petal="#A99BC4" />
          <Grass x={850} y={772} />
          <Grass x={520} y={784} />
        </>
      ) : panel ? (
        <>
          <Tree x={1010} y={778} size={0.95} />
          <Bush x={900} y={786} size={0.75} />
          <Flower x={690} y={784} petal="#D99A8F" />
          <Flower x={752} y={800} size={0.8} petal="#A99BC4" />
          <Grass x={820} y={802} />
        </>
      ) : (
        <>
          <Flower x={130} y={764} petal="#D99A8F" />
          <Flower x={196} y={788} size={0.8} petal="#A99BC4" />
          <Grass x={300} y={784} />
          <Grass x={690} y={786} />
          <Bush x={770} y={772} />
          <Tree x={890} y={764} />
        </>
      )}
    </svg>
  );
}

const SUNRISE_FLOWERS = ['#D99A8F', '#E3BE7E', '#A99BC4', '#E3BE7E', '#D99A8F'];

/** One flower of the waiting page: a bud until `open`. */
function OpeningFlower({ x, y, petal, open }: { x: number; y: number; petal: string; open: boolean }) {
  return (
    <g transform={`translate(${x} ${y}) scale(1.05)`} data-open={open}>
      <path d="M0 0q-5-34 2-66" fill="none" stroke="#6F9272" strokeWidth="3.5" strokeLinecap="round" />
      <path d="M-1-10c-20-4-28-18-30-30 16 2 28 12 30 30z" fill="#8FB08C" />
      <path d="M-1-20c16-4 24-16 26-28-15 3-25 12-26 28z" fill="#7C9F7C" />
      <g transform="translate(2 -72)">
        <g className="transition-opacity duration-1000" style={{ opacity: open ? 0 : 1 }}>
          <ellipse cy="-2" rx="8" ry="12" fill="#7C9F7C" />
          <path d="M-4-10q4-8 8 0z" fill={petal} />
        </g>
        <g className="transition-transform duration-1500 ease-out" style={{ transform: `scale(${open ? 1 : 0})` }}>
          {PETALS.map((a, i) => (
            <ellipse key={a} cy="-14" rx="8" ry="14" fill={petal} opacity={i % 2 ? 1 : 0.85} transform={`rotate(${a})`} />
          ))}
          <circle r="7" fill={petal === '#E3BE7E' ? '#B98A45' : '#E8C88A'} />
        </g>
      </g>
    </g>
  );
}

/** The waiting page: `sun` from 0 (behind the hill, early morning sky) to 1 (up), and how many flowers are open. */
export function SunriseScene({ sun, open }: { sun: number; open: number }) {
  return (
    <svg data-background aria-hidden viewBox="0 0 1180 820" preserveAspectRatio="xMidYMax slice" className="pointer-events-none fixed inset-0 -z-10 h-full w-full">
      <defs>
        {fade('sunrise-sky', '#E3ECEF', '#FBF3E4')}
        {fade('sunrise-early', '#CFD6E6', '#F3DCD0')}
        {fade('sunrise-back', '#D3DFD0', '#E4EADB')}
        {fade('sunrise-middle', '#BFD1B9', '#D3DFC8')}
        {fade('sunrise-front', '#A9C3A2', '#C3D6B6')}
        <radialGradient id="sunrise-glow">
          <stop offset="0" stopColor="#FFE9B0" />
          <stop offset="1" stopColor="#FFE9B0" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="1180" height="820" fill="url(#sunrise-sky)" />
      <rect width="1180" height="820" fill="url(#sunrise-early)" className="transition-opacity duration-1000 ease-linear" style={{ opacity: 1 - sun }} />
      {/* On a wide, low screen the sun rises beside the words, not behind them. */}
      <g className="[@media(min-aspect-ratio:3/2)]:translate-x-[17rem]">
        <g className="transition-transform duration-1000 ease-linear" style={{ transform: `translateY(${570 - sun * 235}px)` }}>
          <circle cx="590" r="230" fill="url(#sunrise-glow)" />
          <circle cx="590" r="62" fill="#F4C766" />
        </g>
      </g>
      <path d="M0 490c180-70 330-50 500-10s420 20 680-60V820H0z" fill="url(#sunrise-back)" />
      <path d="M0 590c260-80 460-60 640-14s360 20 540-50V820H0z" fill="url(#sunrise-middle)" />
      <path d="M0 676c300-60 520-34 720-6s320 4 460-26V820H0z" fill="url(#sunrise-front)" />
      <Tree x={960} y={712} size={1} />
      <Bush x={215} y={715} size={0.9} />
      {SUNRISE_FLOWERS.map((petal, i) => (
        <OpeningFlower key={i} x={454 + i * 68} y={676 + (i % 2) * 10} petal={petal} open={i < open} />
      ))}
    </svg>
  );
}

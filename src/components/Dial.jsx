import { STEPS } from '../score.js';
const point = (radius, a) => [
  240 + radius * Math.sin((a * Math.PI) / 180),
  240 - radius * Math.cos((a * Math.PI) / 180),
];
function wedge(inner, outer, angle) {
  const [a, b, c, d] = [
    point(outer, angle - 13),
    point(outer, angle + 13),
    point(inner, angle + 13),
    point(inner, angle - 13),
  ];
  return (
    'M' +
    a +
    ' A' +
    outer +
    ',' +
    outer +
    ' 0 0 1 ' +
    b +
    ' L' +
    c +
    ' A' +
    inner +
    ',' +
    inner +
    ' 0 0 0 ' +
    d +
    ' Z'
  );
}
export default function Dial({ score, offset, step, lit, toggle }) {
  return (
    <div className={'dial ' + (lit ? 'lit' : '')}>
      <div className="hearth">
        <img
          src={import.meta.env.BASE_URL + 'fire.gif'}
          alt="Костёр"
        />
      </div>
      <svg viewBox="0 0 480 480" aria-label="Круг на двенадцать шагов">
        <g className="engraving">
          {[117, 124, 170, 208, 215, 230].map((r) => (
            <circle key={r} cx="240" cy="240" r={r} />
          ))}
          {Array.from({ length: 96 }, (_, i) => (
            <path
              key={i}
              d={
                'M' +
                point(216, i * 3.75) +
                ' L' +
                point(i % 8 === 0 ? 230 : i % 2 === 0 ? 223 : 220, i * 3.75)
              }
            />
          ))}
          <path d="M240 116L348 301H132ZM240 364L132 179H348Z" opacity=".3" />
        </g>
        {['pulse', 'bell'].map((voice, v) =>
          Array.from({ length: STEPS }, (_, i) => {
            const j = v ? (i - offset + STEPS) % STEPS : i,
              on = score[voice].includes(j),
              a = i * 30;
            const p = point(v ? 146 : 187, a);
            return (
              <g
                key={voice + i}
                role="button"
                aria-pressed={on}
                aria-label={(v ? 'Звон' : 'Пульс') + ', шаг ' + (i + 1)}
                tabIndex={0}
                data-voice={voice}
                data-step={i}
                className={
                  'sector ' +
                  voice +
                  (on ? ' selected' : '') +
                  (step === i ? ' current' : '')
                }
                onClick={() => toggle(voice, j)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    e.stopPropagation();
                    toggle(voice, j);
                  }
                }}
              >
                <path
                  className="tile"
                  d={wedge(v ? 128 : 174, v ? 165 : 205, a)}
                />
                {v ? (
                  <path
                    className="glyph"
                    d={'M' + p[0] + ' ' + (p[1] - 5) + 'l4 5-4 5-4-5Z'}
                  />
                ) : (
                  <circle className="glyph" cx={p[0]} cy={p[1]} r="4" />
                )}
              </g>
            );
          }),
        )}
        <g
          className="needle"
          transform={'rotate(' + Math.max(0, step) * 30 + ' 240 240)'}
        >
          <path d="M240 19l-4 -8h8z" />
        </g>
      </svg>
    </div>
  );
}

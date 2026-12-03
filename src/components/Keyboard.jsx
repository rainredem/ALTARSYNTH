import { KEYS } from '../score.js';
export default function Keyboard({ held, lit, down, up }) {
  return (
    <section className="manual" aria-label="Ручная игра">
      <div className="section-head">
        <h2>Клавиши</h2>
        <span>До минор</span>
      </div>
      <div className="keys">
        {KEYS.map(([key, name, note]) => (
          <button
            key={key}
            className={
              'key ' + (held.has(key) || (key === '2' && lit) ? 'active' : '')
            }
            data-key={key}
            aria-label={name + ' · ' + key + ' · ' + note}
            onPointerDown={(e) => {
              if (e.button !== 0) return;
              e.currentTarget.setPointerCapture(e.pointerId);
              down(key, 'p' + e.pointerId);
            }}
            onPointerUp={(e) => up(key, 'p' + e.pointerId)}
            onLostPointerCapture={(e) => up(key, 'p' + e.pointerId)}
            onClick={(e) => {
              if (e.detail === 0) {
                down(key, 'accessible');
                setTimeout(() => up(key, 'accessible'), 220);
              }
            }}
          >
            <kbd>{key === 'Space' ? '␣' : key}</kbd>
            <strong>{name}</strong>
            <small>{note}</small>
          </button>
        ))}
      </div>
    </section>
  );
}

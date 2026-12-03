import { useCallback, useEffect, useRef, useState } from 'react';
import Dial from './components/Dial.jsx';
import Keyboard from './components/Keyboard.jsx';
import { DEFAULT_FX, INITIAL_SCORE, STEPS } from './score.js';
import * as audio from './audio/engine.js';
import './App.css';

export default function App() {
  const [score, setScore] = useState(INITIAL_SCORE),
    [offset, setOffset] = useState(0),
    [step, setStep] = useState(-1);
  const [bpm, setBpm] = useState(90),
    [fx, setFx] = useState(DEFAULT_FX);
  const [running, setRunning] = useState(false),
    [lit, setLit] = useState(false),
    [held, setHeld] = useState(new Set());
  const [error, setError] = useState(''),
    guide = useRef(null);
  const current = useRef({ score, offset, bpm, fx, lit: false }),
    presses = useRef(new Map()),
    busy = useRef(false);
  const sounding = useRef(new Set());
  current.current = { score, offset, bpm, fx, lit };
  const refresh = () => setHeld(new Set(presses.current.keys()));
  const ready = async () => {
    await audio.prepare();
    audio.effects(current.current.fx);
    audio.tempo(current.current.bpm);
  };
  const report = () => setError('Не удалось включить звук. Повторите нажатие.');
  const down = useCallback(async (key, source) => {
    const was = presses.current.get(key);
    if (was) {
      was.add(source);
      return;
    }
    const owners = new Set([source]);
    presses.current.set(key, owners);
    refresh();
    try {
      await ready();
      if (key === '2') {
        const next = !current.current.lit;
        current.current.lit = next;
        audio.flame(next);
        setLit(next);
      } else if (presses.current.get(key) === owners) {
        audio.press(key);
        sounding.current.add(key);
      } else if (['1', 'Space'].includes(key)) audio.press(key);
    } catch {
      report();
    }
  }, []);
  const up = useCallback((key, source) => {
    const owners = presses.current.get(key);
    if (!owners || !owners.delete(source) || owners.size) return;
    presses.current.delete(key);
    if (sounding.current.delete(key)) audio.release(key);
    refresh();
  }, []);
  useEffect(() => {
    const keyOf = (e) =>
      e.code === 'Space'
        ? 'Space'
        : /^(Digit|Numpad)[0-9]$/.test(e.code)
          ? e.code.slice(-1)
          : null;
    const onDown = (e) => {
      const key = keyOf(e);
      if (
        !key ||
        guide.current?.open ||
        e.altKey ||
        e.ctrlKey ||
        e.metaKey ||
        e.target.matches('input,textarea') ||
        (key === 'Space' && e.target.closest('button,[role=button]'))
      )
        return;
      e.preventDefault();
      if (!e.repeat) down(key, 'kbd' + e.code);
    };
    const onUp = (e) => {
      const key = keyOf(e);
      if (key) up(key, 'kbd' + e.code);
    };
    const clear = () => {
      for (const key of sounding.current) audio.release(key);
      sounding.current.clear();
      presses.current.clear();
      refresh();
    };
    window.addEventListener('keydown', onDown);
    window.addEventListener('keyup', onUp);
    window.addEventListener('blur', clear);
    return () => {
      window.removeEventListener('keydown', onDown);
      window.removeEventListener('keyup', onUp);
      window.removeEventListener('blur', clear);
    };
  }, [down, up]);
  async function transport() {
    if (busy.current) return;
    busy.current = true;
    try {
      if (running) {
        audio.stopClock();
        audio.flame(false);
        current.current.lit = false;
        setLit(false);
        setStep(-1);
        setRunning(false);
      } else {
        await ready();
        audio.startClock(() => current.current, setStep);
        setRunning(true);
        setError('');
      }
    } catch {
      report();
    } finally {
      busy.current = false;
    }
  }
  function toggle(voice, index) {
    setScore((s) => ({
      ...s,
      [voice]: s[voice].includes(index)
        ? s[voice].filter((i) => i !== index)
        : [...s[voice], index],
    }));
  }
  function effect(id, value) {
    const next = { ...current.current.fx, [id]: value };
    current.current.fx = next;
    setFx(next);
    audio.effects(next);
  }
  return (
    <main className="console">
      <header className="mast">
        <div className="brand">
          <img src={import.meta.env.BASE_URL + 'seal.svg'} alt="" />
          <h1>Altar Synth</h1>
        </div>
        <div className="transport">
          <label className="tempo">
            <input
              aria-label="Темп"
              type="number"
              min="48"
              max="160"
              defaultValue={90}
              onBlur={(e) => {
                const value = Math.max(
                  48,
                  Math.min(160, Math.round(Number(e.target.value) || 90)),
                );
                e.target.value = value;
                setBpm(value);
                audio.tempo(value);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') e.target.blur();
              }}
            />{' '}
            BPM
          </label>
          <button
            className="play"
            id="play"
            aria-pressed={running}
            onClick={transport}
          >
            {running ? '■  Стоп' : '▶  Играть'}
          </button>
          <button
            className="help"
            aria-label="Как играть"
            onClick={() => guide.current.showModal()}
          >
            ?
          </button>
        </div>
      </header>
      <section className="ritual">
        <div className="plate">
          <div className="plate-head">
            <span className="mono">
              {String(Math.max(0, step) + 1).padStart(2, '0')} / 12
            </span>
          </div>
          <Dial {...{ score, offset, step, lit, toggle }} />
          <div className="legend">
            <span>
              <i />
              Пульс
            </span>
            <span>
              <i />
              Звон
            </span>
          </div>
        </div>
        <aside className="panel">
          <div className="shift-group">
            <div className="section-head">
              <h2>Сдвиг звона</h2>
              <span>шаги</span>
            </div>
            <div className="counter" aria-live="polite">
              +{String(offset).padStart(2, '0')}
            </div>
            <button
              className="shift"
              onClick={() => setOffset((v) => (v + 1) % STEPS)}
            >
              На шаг позже <b>+1</b>
            </button>
          </div>
          <div className="mix">
            <h2>Эффекты</h2>
            {[
              ['delay', 'Эхо', 0, 1, 0.01],
              ['room', 'Зал', 0, 1, 0.01],
              ['cutoff', 'Срез', 300, 6000, 10],
            ].map(([id, label, min, max, inc]) => (
              <label key={id}>
                <span>{label}</span>
                <output>
                  {id === 'cutoff'
                    ? (fx[id] / 1000).toFixed(1) + ' кГц'
                    : Math.round(fx[id] * 100) + '%'}
                </output>
                <input
                  aria-label={label}
                  type="range"
                  min={min}
                  max={max}
                  step={inc}
                  value={fx[id]}
                  onChange={(e) => effect(id, Number(e.target.value))}
                />
              </label>
            ))}
          </div>
        </aside>
      </section>
      <Keyboard {...{ held, lit, down, up }} />
      {error && <p role="alert">{error}</p>}
      <dialog ref={guide}>
        <div className="section-head">
          <h2>Как играть</h2>
          <button
            className="help"
            aria-label="Закрыть"
            onClick={() => guide.current.close()}
          >
            ×
          </button>
        </div>
        <p>
          «Играть» запускает круг из двенадцати шагов. Нажмите сектор, чтобы
          добавить удар или паузу.
        </p>
        <p>
          Внешнее кольцо задаёт удары, внутреннее — звон. Кнопка «На шаг позже»
          сдвигает партию колокола на одну восьмую.
        </p>
        <p>
          Клавиша 2 зажигает костёр. Удерживайте 3 для ветра, 4–6 для баса, 7–8
          для аккордов, 9 и 0 для мелодии. Клавиша 1 даёт удар, пробел —
          вспышку. Подойдут и кнопки под кругом.
        </p>
      </dialog>
    </main>
  );
}

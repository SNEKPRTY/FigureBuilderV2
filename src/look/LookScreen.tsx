// The look test screen (spec section 6): one plate, drag or arrow keys to turn the body, and labelled switches.
import { useCallback, useEffect, useRef, useState, type CSSProperties, type KeyboardEvent } from 'react';
import { isStyle, type StyleName } from '../model/bands';
import { POSES, SCREEN_POSES, type PoseName } from '../model/poses';
import { watchGrid } from '../render/pixelGrid';
import { SplatRenderer, type View } from '../render/renderer';
import { COMBINATION, COMBINATION_NUMBER, NAMES } from './colours';
import { loadBody } from './load';
import './look.css';

const DEFAULT_VIEW: View = { shot: 'front', pixels: 220, turn: 0, lift: 0, light: 7, lines: true, shadow: true, tidy: true, ground: true, debug: 'colour', style: firstStyle(), zoom: firstZoom() };
const SHOTS = [['front', 'Front'], ['angle', 'Angle'], ['above', 'Above']] as const;
const POSE_NAMES: Record<string, string> = { stand: 'Stand', arms: 'Arms', crouch: 'Crouch' };
const SIZES = [[110, 'Small'], [165, 'Medium'], [220, 'Big']] as const;
const LIGHT_WORDS = ['in front', 'front right', 'right', 'back right', 'behind', 'back left', 'left', 'front left'];

type State = { is: 'loading' } | { is: 'ready' } | { is: 'error'; why: 'no-webgl2' | 'no-file' | 'no-draw' };
type Speed = { fps: number; load: number; response: number };

export function LookScreen() {
  const box = useRef<HTMLDivElement>(null);
  const renderer = useRef<SplatRenderer>(undefined);
  const viewRef = useRef<View>(DEFAULT_VIEW);
  const poseRef = useRef<PoseName>(firstPose());
  const [view, setView] = useState<View>(DEFAULT_VIEW);
  const [pose, setPose] = useState<PoseName>(poseRef.current);
  const [state, setState] = useState<State>({ is: 'loading' });
  const [attempt, setAttempt] = useState(0);
  const [showSpeed, setShowSpeed] = useState(false);
  const [speed, setSpeed] = useState<Speed>({ fps: 0, load: 0, response: 0 });
  const frames = useRef<number[]>([]);
  const loadedAt = useRef(0);
  const answered = useRef(0);

  /** Draws a view in a pose now, and remembers how long it took to answer. */
  const paint = useCallback((v: View, p: PoseName, started = performance.now()) => {
    const r = renderer.current;
    if (!r) return;
    r.pose(POSES[p]);
    r.draw(v);
    const now = performance.now();
    frames.current.push(now);
    // Answered when the browser next shows a frame, so the time includes the GPU, not only the calls.
    requestAnimationFrame(() => {
      answered.current = performance.now() - started;
      setSpeed((s) => ({ ...s, response: Math.round(answered.current) }));
    });
  }, []);

  const change = useCallback(
    (next: Partial<View>, nextPose?: PoseName) => {
      const started = performance.now();
      const v = { ...viewRef.current, ...next };
      viewRef.current = v;
      if (nextPose) poseRef.current = nextPose;
      setView(v);
      if (nextPose) setPose(nextPose);
      paint(v, poseRef.current, started);
    },
    [paint],
  );

  // Load the body and start the renderer; again on Try again.
  useEffect(() => {
    let r: SplatRenderer | undefined;
    let stops: (() => void)[] = [];
    let gone = false;
    const hook = ((window as never as { __look: Record<string, unknown> }).__look = { state: 'loading' });
    setState({ is: 'loading' });
    (async () => {
      try {
        if (!document.createElement('canvas').getContext('webgl2')) throw new Error('no-webgl2');
        // Any failure to fetch or read the body is the file's; anything after it is the drawing's.
        const body = loadBody().then(
          (b) => (performance.mark('look:body'), b),
          () => {
            throw new Error('no-file');
          },
        );
        r = await SplatRenderer.create(body);
        performance.mark('look:renderer');
        if (gone) return r.destroy();
        renderer.current = r;
        box.current!.appendChild(r.canvas);
        paint(viewRef.current, poseRef.current);
        performance.mark('look:first');
        loadedAt.current = Math.round(performance.now());
        setSpeed((s) => ({ ...s, load: loadedAt.current }));
        stops.push(
          watchGrid(box.current!, r.canvas, (width) => {
            r!.resize(width);
            r!.shadowLow(box.current!.clientWidth < 400);
            paint(viewRef.current, poseRef.current);
          }),
          r.look.connect(r.canvas, () => change(r!.turnedView(viewRef.current))),
        );
        setState({ is: 'ready' });
        Object.assign(hook, {
          state: 'ready',
          pixels: () => r!.pixels(),
          counters: () => r!.counters(),
          camera: () => r!.camera(),
          view: () => viewRef.current,
          look: r.look,
          speed: () => ({ ...speedOf(frames.current), load: loadedAt.current }),
          lastResponse: () => answered.current,
          // For the journeys: draw a given view in a pose, or in the bind pose the mesh was made in.
          show: (v: Partial<View>, p: PoseName | 'bind' = 'stand') => {
            r!.pose(p === 'bind' ? {} : POSES[p]);
            r!.draw({ ...DEFAULT_VIEW, ...v });
          },
        });
      } catch (e) {
        const text = String(e);
        const why = text.includes('no-webgl2') ? 'no-webgl2' : text.includes('no-file') ? 'no-file' : 'no-draw';
        setState({ is: 'error', why });
        Object.assign(hook, { state: 'error', error: why });
      }
    })();
    return () => {
      gone = true;
      stops.forEach((s) => s());
      stops = [];
      r?.canvas.remove();
      r?.destroy();
      renderer.current = undefined;
    };
  }, [attempt, paint, change]);

  // The speed readout: frames a second over the last second while the body moves. A still plate draws no
  // frames, so the last reading taken while it moved stays up rather than a 0 that reads as slow.
  useEffect(() => {
    if (!showSpeed) return;
    const t = setInterval(() => {
      const fps = speedOf(frames.current).fps;
      if (fps > 2) setSpeed((s) => ({ ...s, fps }));
    }, 500);
    return () => clearInterval(t);
  }, [showSpeed]);

  // The readout sits on the plate. On a phone the tick is below the fold, so turning it on brings the plate
  // back into view, or ticking it would seem to do nothing.
  const flipSpeed = (on: boolean) => {
    setShowSpeed(on);
    if (on && box.current && box.current.getBoundingClientRect().top < 0) box.current.scrollIntoView({ block: 'start' });
  };

  const onPlateKey = (e: KeyboardEvent) => {
    const turn = { ArrowLeft: 15, ArrowRight: -15 }[e.key];
    const lift = { ArrowUp: 10, ArrowDown: -10 }[e.key];
    if (turn === undefined && lift === undefined) return;
    e.preventDefault();
    const v = viewRef.current;
    change(turn !== undefined ? { turn: v.turn + turn } : { lift: Math.max(-60, Math.min(80, v.lift + lift!)) });
  };

  // The page behind the screen takes the same ground.
  useEffect(() => {
    for (const [k, v] of Object.entries(COMBINATION)) document.documentElement.style.setProperty(`--${k}`, v);
  }, []);
  const colours = { '--ground': COMBINATION.ground, '--ink': COMBINATION.ink, '--accent': COMBINATION.accent, '--track': COMBINATION.track } as CSSProperties;

  return (
    <main className="look" style={colours}>
      <h1>Look test</h1>
      <div className="stage">
        <div className="plate-wrap">
        <div
          className="plate"
          ref={box}
          role="application"
          aria-label="Body. Drag or use the arrow keys to turn."
          tabIndex={0}
          onKeyDown={onPlateKey}
        >
          {state.is === 'loading' && <p className="note">Loading</p>}
          {state.is === 'error' && (
            <div className="note">
              <p>
                {state.why === 'no-webgl2'
                  ? "This browser can't draw the body. Try Chrome, Edge or Firefox, or a newer phone."
                  : state.why === 'no-file'
                    ? "The body didn't load. Check the internet connection, then try again."
                    : "Something went wrong drawing the body. Try again."}
              </p>
              <button type="button" onClick={() => setAttempt((a) => a + 1)}>
                Try again
              </button>
            </div>
          )}
        </div>
          {showSpeed && state.is === 'ready' && (
            <p className="speed">
              <span>{speed.fps ? `Smoothness: ${speed.fps} pictures a second` : 'Turn the body to measure smoothness'}</span>
              <span>Opened in {(speed.load / 1000).toFixed(1)} seconds</span>
              <span>Reacts in {speed.response < 10 ? 'less than 0.01' : (speed.response / 1000).toFixed(2)} seconds</span>
            </p>
          )}
        </div>
        <div className="controls">
          <Choice legend="View" name="shot" options={SHOTS} value={view.shot} onPick={(shot) => change({ shot })} />
          <Choice legend="Pose" name="pose" options={SCREEN_POSES.map((p) => [p, POSE_NAMES[p]!] as const)} value={pose} onPick={(p) => change({}, p)} />
          <div className="slider">
            <label htmlFor="light">Light from</label>
            <output htmlFor="light" aria-hidden="true">
              {LIGHT_WORDS[view.light]}
            </output>
            <input
              id="light"
              type="range"
              min={0}
              max={7}
              step={1}
              value={view.light}
              aria-valuetext={`Light from ${LIGHT_WORDS[view.light]}`}
              style={{ '--knob-edge': COMBINATION.ink } as CSSProperties}
              onChange={(e) => change({ light: Number(e.target.value) })}
            />
          </div>
          <Choice legend="Size" name="size" options={SIZES} value={view.pixels} onPick={(pixels) => change({ pixels })} />
          <div className="ticks">
            <Tick label="Lines" on={view.lines} onFlip={(lines) => change({ lines })} />
            <Tick label="Shadow" on={view.shadow} onFlip={(shadow) => change({ shadow })} />
            <Tick label="Smooth shading" on={view.tidy} onFlip={(tidy) => change({ tidy })} />
            <Tick label="Show speed" on={showSpeed} onFlip={flipSpeed} />
          </div>
          <figure className="swatches">
            <figcaption>Combination {COMBINATION_NUMBER}</figcaption>
            <ul>
              {(Object.keys(COMBINATION) as (keyof typeof COMBINATION)[]).map((k) => (
                <li key={k}>
                  <span className="chip" style={{ background: COMBINATION[k] }} />
                  {NAMES[k]}
                </li>
              ))}
            </ul>
          </figure>
        </div>
      </div>
    </main>
  );
}

function Choice<T extends string | number>(props: { legend: string; name: string; options: readonly (readonly [T, string])[]; value: T; onPick: (v: T) => void }) {
  return (
    <fieldset className="choice">
      <legend>{props.legend}</legend>
      <div className="buttons">
        {props.options.map(([v, label]) => (
          <label key={String(v)}>
            <input type="radio" name={props.name} checked={props.value === v} onChange={() => props.onPick(v)} />
            <span>{label}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

function Tick(props: { label: string; on: boolean; onFlip: (on: boolean) => void }) {
  return (
    <label className="tick">
      <input type="checkbox" checked={props.on} onChange={(e) => props.onFlip(e.target.checked)} />
      <span>{props.label}</span>
    </label>
  );
}

/** The pose to start in: stand, or the tests' guard pose with ?pose=guard (spec 5.8). */
function firstPose(): PoseName {
  const asked = new URLSearchParams(location.search).get('pose');
  return asked && asked in POSES ? (asked as PoseName) : 'stand';
}

/** The shading style: look test 1's "five", or another named with ?style=, such as ?style=anime (spec 5.5). */
function firstStyle(): StyleName {
  const asked = new URLSearchParams(location.search).get('style');
  return isStyle(asked) ? asked : 'five';
}

/** The camera: the whole body, or the head close up with ?zoom=head, which the tests and the authoring renders use. */
function firstZoom(): View['zoom'] {
  return new URLSearchParams(location.search).get('zoom') === 'head' ? 'head' : 'body';
}

/** Frames a second over the last second, from the times frames were drawn. */
function speedOf(times: number[]) {
  const now = performance.now();
  while (times.length && times[0]! < now - 1000) times.shift();
  const gaps = times.slice(1).map((t, i) => t - times[i]!).sort((a, b) => a - b);
  return { fps: times.length, medianFrame: gaps.length ? Math.round(gaps[Math.floor(gaps.length / 2)]!) : 0 };
}

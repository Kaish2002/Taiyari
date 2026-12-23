/* Where everything goes on the drawn metro map. All numbers are pixels in a drawing of WIDTH. */

import { stopLabel } from './labels.ts';
import type { Line, Stage, Stop } from './metroMap.ts';

export const WIDTH = 1216;

export interface PlacedStop {
  stop: Stop;
  x: number;
  /** On a long line only every second or third chapter has a name. The others are small. */
  isSmall: boolean;
  label: string[];
  isLabelBelow: boolean;
}

export interface PlacedLine {
  line: Line;
  y: number;
  path: string;
  pill: { x: number; width: number };
  stops: PlacedStop[];
}

export interface MapLayout {
  height: number;
  /** Middle of the start, of the goal and of what comes after it. */
  middle: number;
  /** Half the height of the bars where all lines meet. */
  reach: number;
  lines: PlacedLine[];
  goalX: number;
  /** The bar for mock tests, on an exam without a later stage. */
  interchangeX: number | null;
  laterX: number[];
}

const START_X = 52;
const TOP = 74;
export const GOAL_RADIUS = 66;
/** Half the height that all lines share where they reach the goal. */
const GOAL_ENTRY = 52;
const NAMED_STOPS = 10;
/** The room a stop takes along its line. An ordinary stop with a name takes 1. */
const SMALL_ROOM = 0.45;
const NEXT_ROOM = 2;
/** From the stop before to the next stop, so the train fits in between. */
const TRAIN_ROOM = 78;
/** The name of the next stop stands on a tag, higher than the other names. */
const TAG_GAP = 128;
/** The widest a line spreads out sideways between the start and its first stop. */
const MAX_BEND = 120;
/** Lines further inside turn later, so they keep apart where they leave the start and reach the goal. */
const TURN = 12;

const pillWidth = (name: string) => Math.round(name.length * 8.7 + 26);

/** How wide a name is on the map. The next stop has larger letters on a white tag. */
export const labelWidth = (label: string[], isNext: boolean): number => Math.max(...label.map((words) => words.length)) * (isNext ? 8 : 6.9) + (isNext ? 30 : 8);

/** A line through these points, with round corners. */
function roundedPath(points: [number, number][], radius = 16): string {
  const parts = [`M${points[0].join(' ')}`];
  for (let i = 1; i < points.length - 1; i++) {
    const [[ax, ay], [bx, by], [cx, cy]] = [points[i - 1], points[i], points[i + 1]];
    const before = Math.hypot(bx - ax, by - ay);
    const after = Math.hypot(cx - bx, cy - by);
    const r = Math.min(radius, before / 2, after / 2);
    if (r === 0) continue;
    const near = (tx: number, ty: number, length: number) => `${(bx + ((tx - bx) * r) / length).toFixed(1)} ${(by + ((ty - by) * r) / length).toFixed(1)}`;
    parts.push(`L${near(ax, ay, before)}`, `Q${bx} ${by} ${near(cx, cy, after)}`);
  }
  parts.push(`L${points[points.length - 1].join(' ')}`);
  return parts.join(' ');
}

/** The stops of one line between two places, with the names above and below it where they are close. */
function placeStops(stops: Stop[], nextId: string | null, from: number, to: number): PlacedStop[] {
  const nextAt = stops.findIndex((stop) => stop.id === nextId);
  const every = Math.ceil(stops.length / NAMED_STOPS);
  const hasName = (k: number) => (k - Math.max(0, nextAt)) % every === 0;
  const room = stops.map((_, k) => (k === nextAt ? NEXT_ROOM : hasName(k) ? 1 : SMALL_ROOM));
  // The distance between two stops is the middle of the room that both take
  const steps = room.slice(1).map((r, k) => (r + room[k]) / 2);
  const sum = steps.reduce((all, step) => all + step, 0);
  const trainStep = nextAt > 0 ? steps[nextAt - 1] : 0;
  const isTrainTight = trainStep > 0 && ((to - from) / sum) * trainStep < TRAIN_ROOM;
  const unit = isTrainTight ? (to - from - TRAIN_ROOM) / (sum - trainStep || 1) : (to - from) / (sum || 1);
  const xs = [from];
  steps.forEach((step, k) => xs.push(xs[k] + (isTrainTight && k === nextAt - 1 ? TRAIN_ROOM : step * unit)));

  // Names go above and below in turns when they are close. That of the next stop is always above.
  const at = stops.flatMap((_, k) => (hasName(k) ? [k] : []));
  const isTight = at.slice(1).some((k, i) => xs[k] - xs[at[i]] < (nextAt < 0 ? 92 : 120));
  const base = Math.max(0, at.indexOf(nextAt));
  const labels = at.map((k) => stopLabel(stops[k].name));
  labels.forEach(([first, second], i) => {
    // "Thermo-dynamics" is one word again where there is room for it
    if (!second || !first.endsWith('-')) return;
    const whole = [first.slice(0, -1) + second];
    const beside = isTight ? [i - 2, i + 2] : [i - 1, i + 1];
    const fits = beside.every((b) => !labels[b] || Math.abs(xs[at[b]] - xs[at[i]]) >= (labelWidth(whole, at[i] === nextAt) + labelWidth(labels[b], at[b] === nextAt)) / 2 + 6);
    if (fits) labels[i] = whole;
  });

  return stops.map((stop, k) => {
    const i = at.indexOf(k);
    return { stop, x: Math.round(xs[k] * 10) / 10, isSmall: i < 0, label: labels[i] ?? [], isLabelBelow: i >= 0 && isTight && (i - base) % 2 !== 0 };
  });
}

/** @param later how many stages come after this one */
export function layoutStage(stage: Stage, nextId: string | null, later: number, hasInterchange: boolean): MapLayout {
  const { lines } = stage;
  const n = lines.length;
  const gap = n <= 2 ? 190 : n === 3 ? 122 : 104;
  const nextLine = lines.findIndex((line) => line.stops.some((stop) => stop.id === nextId));
  const tops = lines.map((_, i) => i * gap + (nextLine > 0 && i >= nextLine ? Math.max(0, TAG_GAP - gap) : 0));
  const half = (tops[n - 1] ?? 0) / 2;
  const middle = Math.max(TOP + half, GOAL_RADIUS + 12);
  const tight = n <= 1 ? 0 : Math.min(60, (GOAL_ENTRY * 2) / (n - 1));
  const heights = lines.map((_, i) => ({ y: middle - half + tops[i], end: middle + (i - (n - 1) / 2) * tight }));
  const rise = Math.max(1, ...heights.map(({ y, end }) => Math.abs(y - end)));
  // Steeper with many lines, so the stops keep their room
  const lean = Math.min(1, MAX_BEND / rise);
  const bend = rise * lean;

  const goalX = later === 0 ? WIDTH - 78 : WIDTH - 38 - (later - 1) * 100 - 142;
  const interchangeX = hasInterchange && later === 0 ? goalX - 158 : null;
  const mergeX = (interchangeX ?? goalX - GOAL_RADIUS) - 38;

  const pillX = START_X + 32 + bend + 2;
  const isNextFirst = nextLine >= 0 && lines[nextLine].stops[0].id === nextId;
  const from = pillX + Math.max(...lines.map((line, i) => pillWidth(line.name) + (isNextFirst && i === nextLine ? 68 : 34)));
  const to = mergeX - bend - 44;

  return {
    height: Math.max(middle + half + 62, middle + GOAL_RADIUS + 64),
    middle,
    reach: ((n - 1) * tight) / 2 + 20,
    goalX,
    interchangeX,
    laterX: Array.from({ length: later }, (_, i) => goalX + 142 + i * 100),
    lines: lines.map((line, i) => {
      const { y, end } = heights[i];
      const slope = Math.abs(y - end) * lean;
      const turn = Math.min(i, n - 1 - i) * TURN;
      return {
        line,
        y,
        path: roundedPath([[START_X, end], [START_X + 32 + turn, end], [START_X + 32 + turn + slope, y], [mergeX - turn - slope, y], [mergeX - turn, end], [goalX, end]]),
        pill: { x: pillX, width: pillWidth(line.name) },
        stops: placeStops(line.stops, nextId, from, to),
      };
    }),
  };
}

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { GOAL_RADIUS, labelWidth, layoutStage, WIDTH, type MapLayout } from '../layout.ts';
import type { Line, Stage, Stop } from '../metroMap.ts';

const stop = (id: string, changes: Partial<Stop> = {}): Stop => ({ id, name: `Chapter ${id}`, questions: 20, answered: 0, right: 0, seconds: 0, isTicked: false, ...changes });
const line = (name: string, stops: string | Stop[]): Line => ({ id: name, name, color: '#fff', stops: typeof stops === 'string' ? stops.split(' | ').map((chapter) => stop(`${name}: ${chapter}`, { name: chapter })) : stops });
const stage = (...lines: Line[]): Stage => ({ code: null, isWritten: false, lines });

/** The chapters of every exam as they are in the database now, the number of later stages, and whether mock tests are on the way. */
const EXAMS: Record<string, [Stage, number, boolean]> = {
  neet: [stage(
    line('Physics', 'Physics and Measurement | Kinematics | Laws of Motion | Work, Energy and Power | Rotational Motion | Gravitation | Properties of Solids and Liquids | Thermodynamics | Kinetic Theory of Gases | Oscillations and Waves | Electrostatics | Current Electricity | Magnetic Effects of Current and Magnetism | Electromagnetic Induction and Alternating Currents | Electromagnetic Waves | Optics | Dual Nature of Matter and Radiation | Atoms and Nuclei | Electronic Devices | Experimental Skills'),
    line('Chemistry', 'Physical Chemistry | Inorganic Chemistry | Organic Chemistry | Principles Related to Practical Chemistry'),
    line('Biology', 'Diversity in Living World | Structural Organisation in Animals and Plants | Cell Structure and Function | Plant Physiology | Human Physiology | Reproduction | Genetics and Evolution | Biology and Human Welfare | Biotechnology and Its Applications | Ecology and Environment'),
  ), 0, true],
  'ssc tier 1': [stage(
    line('Maths', 'Arithmetic | Number System & Simplification | Algebra | Geometry | Mensuration | Trigonometry | Data Interpretation | Statistics & Probability'),
    line('Reasoning', 'Verbal Reasoning | Non-Verbal Reasoning | Critical & Analytical Reasoning | Clocks, Calendars & Direction Sense | Coding, Matrix & Letter-Number Puzzles'),
    line('English', 'Grammar & Language Usage | Vocabulary | Reading Comprehension | Voice, Narration & Sentence Connectors'),
    line('Awareness', 'Indian History & Culture | Indian Polity & Governance | Geography | Indian Economy | General Science | Current Affairs & Static GK | Computer Awareness'),
  ), 1, false],
  'ssc tier 2': [stage(
    line('Maths', 'Number Systems | Fundamental Arithmetical Operations | Algebra | Geometry | Mensuration | Trigonometry | Statistics and Probability'),
    line('Reasoning', 'Verbal & Semantic Reasoning | Symbolic, Number Operations & Coding | Figural & Spatial Non-Verbal Reasoning | Critical Thinking & Syllogisms | Emotional, Social Intelligence & Problem Solving'),
    line('English', 'Grammar & Error Detection | Vocabulary & Idiomatic Usage | Active-Passive Voice & Narration | Para Jumbles & Cloze Passage | Reading Comprehension (Editorial & Literary)'),
    line('Awareness', 'History & Culture of India | Indian Polity & Constitution | Geography & Environment | Indian Economy, Budget & Schemes | General Science & Technology | Current Affairs & Static GK'),
    line('Computer', 'Computer Basics & Hardware | Software & Operating Systems | Internet, Networking & Cyber Security | MS Office (Word, Excel, PowerPoint) | Databases, Cloud & Computer Abbreviations'),
    line('Statistics', 'Collection, Classification and Presentation of Data | Measures of Central Tendency & Dispersion | Correlation and Regression | Probability Theory & Random Variables | Sampling Theory & Hypothesis Testing | Analysis of Variance (ANOVA) | Time Series Analysis | Index Numbers'),
  ), 0, false],
  'upsc prelims': [stage(
    line('Gen. Studies', 'Indian Polity & Governance | History of India & Indian National Movement | Indian Heritage, Art & Culture | Indian & World Geography | Economic & Social Development | Environment, Ecology & Climate Change | General Science & Emerging Technologies | International Relations & Global Institutions | Government Schemes, Reports & Indices | Current Events of National & International Importance'),
    line('CSAT', 'Reading Comprehension | Quantitative Aptitude & Numerical Ability | Logical Reasoning & Analytical Ability | Decision Making & Interpersonal Skills | Data Interpretation & Data Sufficiency'),
  ), 2, false],
  'upsc mains': [stage(
    line('Essay', 'Philosophical & Abstract Essays | Polity, Governance & Social Justice Essays | Economy, Development & Agriculture Essays | Science, Tech, Environment & Geopolitics Essays | Essay Writing Craft & Frameworks'),
    line('GS 1', 'Indian Heritage & Culture | Modern Indian History (1757–1947) | Post-Independence & World History | Indian Society | Geography of India & the World'),
    line('GS 2', 'Indian Constitution | Federalism, Parliament & Executive | Judiciary, Elections & Statutory Bodies | Governance & Social Justice | International Relations'),
    line('GS 3', 'Indian Economy & Inclusive Growth | Agriculture & Food Management | Science & Technology | Environment & Disaster Management | Internal Security'),
    line('GS 4', 'Ethics & Human Interface | Attitude, Aptitude & Emotional Intelligence | Moral Thinkers & Philosophers | Public Service Values & Ethics in Administration | Probity in Governance | Case Studies on Ethical Issues'),
  ), 1, false],
  'one line': [stage(line('Aptitude', 'Numbers | Reasoning | Speed')), 0, true],
  'one stop': [stage(line('Aptitude', 'Numbers')), 0, true],
};

interface Box { name: string; line: string; left: number; right: number; top: number; bottom: number }

/** Every written name with the room it takes, as RouteMap draws it. */
function boxes(map: MapLayout, nextId: string | null): Box[] {
  return map.lines.flatMap(({ line: l, y, stops, pill }) => [
    { name: l.name, line: l.name, left: pill.x, right: pill.x + pill.width, top: y - 15, bottom: y + 15 },
    ...stops.filter((s) => !s.isSmall).map((s) => {
      const half = labelWidth(s.label, s.stop.id === nextId) / 2;
      const [top, bottom] = s.stop.id === nextId ? [y - 44 - s.label.length * 16, y - 33] : s.isLabelBelow ? [y + 21, y + 20 + s.label.length * 15] : [y - 18 - s.label.length * 15, y - 19];
      return { name: s.stop.name, line: l.name, left: s.x - half, right: s.x + half, top, bottom };
    }),
  ]);
}

/** Points along the drawn line. */
function along(path: string): [number, number][] {
  const points = [...path.matchAll(/[ML]([\d.]+) ([\d.]+)|Q[\d.]+ [\d.]+ ([\d.]+) ([\d.]+)/g)].map((m) => [Number(m[1] ?? m[3]), Number(m[2] ?? m[4])] as [number, number]);
  return points.slice(1).flatMap(([x, y], i) => Array.from({ length: 41 }, (_, k): [number, number] => [points[i][0] + ((x - points[i][0]) * k) / 40, points[i][1] + ((y - points[i][1]) * k) / 40]));
}

function check(map: MapLayout, nextId: string | null, later: number) {
  assert.ok(map.goalX + GOAL_RADIUS <= WIDTH && map.laterX.every((x) => x <= WIDTH - 30));
  assert.equal(map.laterX.length, later);
  const names = boxes(map, nextId);
  names.forEach((a, i) => {
    assert.ok(a.top >= -4 && a.bottom <= map.height && a.left >= 0, `${a.name} stays inside`);
    for (const b of names.slice(i + 1)) {
      const isApart = a.right <= b.left || b.right <= a.left || a.bottom <= b.top || b.bottom <= a.top;
      assert.ok(isApart, `"${a.name}" and "${b.name}" lie on each other when the next stop is ${nextId}`);
    }
    for (const { line: l, path } of map.lines) {
      if (l.name === a.name) continue;
      const hit = along(path).find(([x, y]) => x > a.left - 4 && x < a.right + 4 && y > a.top - 5 && y < a.bottom + 5);
      assert.ok(!hit, `"${a.name}" lies on the ${l.name} line at ${hit} when the next stop is ${nextId}`);
    }
  });
  for (const { line: l, stops, pill, path } of map.lines) {
    stops.forEach((s, k) => {
      if (k > 0) assert.ok(s.x - stops[k - 1].x >= 21, `stops of ${l.name} do not touch: ${(s.x - stops[k - 1].x).toFixed(1)} before ${s.stop.name}`);
      if (s.stop.id !== nextId) return;
      const before = k > 0 ? stops[k - 1].x + 12 : pill.x + pill.width;
      assert.ok(s.x - 60 >= before + 3, `the train has its place before ${s.stop.name}`);
      assert.equal(s.isLabelBelow, false, 'the tag of the next stop is above the line');
      assert.equal(s.isSmall, false);
    });
    const last = stops[stops.length - 1].x;
    assert.ok(last < (map.interchangeX ?? map.goalX - GOAL_RADIUS), 'the last stop stands before the lines meet');
    const [, end] = along(path).at(-1)!;
    assert.ok(Math.abs(end - map.middle) < GOAL_RADIUS - 8, `the ${l.name} line ends inside the goal`);
  }
}

for (const [name, [data, later, hasInterchange]] of Object.entries(EXAMS)) {
  test(`LAYOUT: ${name} fits, whichever stop is next`, () => {
    for (const nextId of [null, ...data.lines.flatMap((l) => l.stops.map((s) => s.id))]) check(layoutStage(data, nextId, later, hasInterchange), nextId, later);
  });
}

test('LAYOUT: a long line names every second or third stop, and always the next one', () => {
  const named = (count: number, next: number) => layoutStage(stage(line('Physics', Array.from({ length: count }, (_, i) => stop(`${i}`)))), `${next}`, 0, true).lines[0].stops.filter((s) => !s.isSmall).map((s) => Number(s.stop.id));
  assert.deepEqual(named(20, 17), [1, 3, 5, 7, 9, 11, 13, 15, 17, 19]);
  assert.deepEqual(named(10, 3), [0, 1, 2, 3, 4, 5, 6, 7, 8, 9]);
  assert.deepEqual(named(25, 4), [1, 4, 7, 10, 13, 16, 19, 22]);
});

test('LAYOUT: lines next to each other keep apart on their way', () => {
  for (const [data, later, hasInterchange] of Object.values(EXAMS)) {
    const { lines } = layoutStage(data, null, later, hasInterchange);
    lines.slice(1).forEach(({ path }, i) => {
      const upper = along(lines[i].path);
      const nearest = Math.min(...along(path).map(([x, y]) => Math.min(...upper.map(([ux, uy]) => Math.hypot(x - ux, y - uy)))));
      // A line is 11 wide
      assert.ok(nearest > 14, `${lines[i].line.name} and ${lines[i + 1].line.name}: ${nearest.toFixed(1)}`);
    });
  }
});

test('LAYOUT: a word is only split when there is no room for it', () => {
  const [maths] = layoutStage(EXAMS['ssc tier 1'][0], null, 1, false).lines;
  assert.deepEqual(maths.stops.find((s) => s.stop.name === 'Trigonometry')?.label, ['Trigonometry']);
});

import { Atom, BookOpen, Brain, Calculator, Dna, FlaskConical, Flag, Globe2, HeartPulse, History, IndianRupee, Landmark, Leaf, Lightbulb, Monitor, Newspaper, Palette, PenLine, Puzzle, Rocket, Scale, ScrollText, Shapes, TrendingUp, Zap, type LucideIcon } from 'lucide-react';

/** The first pattern that a chapter's name fits gives its icon. */
const ICONS: [RegExp, LucideIcon][] = [
  [/essay|writing/i, PenLine],
  [/heritage|\bart\b/i, Palette],
  [/scheme|reports/i, ScrollText],
  [/current events|current affairs/i, Newspaper],
  [/current electricity|electro|magnet|electronic/i, Zap],
  [/environment|ecology|plant|agriculture/i, Leaf],
  [/ethic|moral|decision|probity|judiciary/i, Scale],
  [/histor/i, History],
  [/geograph/i, Globe2],
  [/econom/i, IndianRupee],
  [/international/i, Flag],
  [/polity|constitution|parliament|governance|society/i, Landmark],
  [/data|statistic|probability|correlation|variance|tendency|sampling|time series|index/i, TrendingUp],
  [/chemistry|biomolecule/i, FlaskConical],
  [/genetic|reproduction|biotech/i, Dna],
  [/human|animal|cell|living|health/i, HeartPulse],
  [/motion|kinematic|gravit/i, Rocket],
  [/optic/i, Lightbulb],
  [/computer|software|internet|office/i, Monitor],
  [/science|atom|nucle|radiation|matter/i, Atom],
  [/geometry|mensuration|trigono/i, Shapes],
  [/reasoning|puzzle|clock/i, Puzzle],
  [/critical|intelligence|aptitude &|attitude/i, Brain],
  [/number|numerical|arithmetic|algebra|measurement|maths/i, Calculator],
  [/physics/i, Atom],
  [/biology/i, Dna],
];

export const chapterIcon = (name: string): LucideIcon => ICONS.find(([pattern]) => pattern.test(name))?.[1] ?? BookOpen;

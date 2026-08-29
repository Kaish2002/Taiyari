import { LiveFormCategory } from "../types";

export const EXAM_CATEGORIES: string[] = [
  "All",
  "UPSC",
  "SSC",
  "Banking",
  "Railways",
  "CUET",
  "NEET",
  "Defence",
  "Teaching",
  "State PSC"
];

export const LIVE_FORM_CATEGORIES: ("All" | LiveFormCategory)[] = [
  "All",
  "SSC",
  "Banking",
  "Railways",
  "UPSC",
  "CUET",
  "NEET",
  "Defence",
  "Teaching",
  "Police",
  "State Government",
  "Other"
];

export const CURRENT_AFFAIRS_CATEGORIES: string[] = [
  "All",
  "Economy & Banking",
  "Defence & Science",
  "National",
  "International",
  "Sports & Awards",
  "Government Schemes",
  "Environment",
  "Appointments",
  "Reports & Indices",
  "Important Days"
];

export const CBT_STATUS_COLORS = {
  not_visited: {
    bg: "#f1f5f9",
    text: "#475569",
    border: "#cbd5e1"
  },
  not_answered: {
    bg: "#fee2e2",
    text: "#b91c1c",
    border: "#ef4444"
  },
  answered: {
    bg: "#d1fae5",
    text: "#047857",
    border: "#10b981"
  },
  marked_for_review: {
    bg: "#ede9fe",
    text: "#6d28d9",
    border: "#8b5cf6"
  },
  answered_and_marked: {
    bg: "#ede9fe",
    text: "#6d28d9",
    border: "#8b5cf6",
    dot: "#10b981"
  }
};

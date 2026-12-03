import { BarChart3, Brain, Clock, Dna } from "lucide-react";

// Registry of the practice sims — shared by the Sims page and the global quick search.
export interface SimMeta {
  id: string;
  title: string;
  subject: string;
  description: string;
  icon: typeof Dna;
  color: string;
  route: string;
}

export const SIMS: SimMeta[] = [
  {
    id: "punnett",
    title: "Punnett Square Simulator",
    subject: "Cell Biology & Genetics",
    description: "Cross parent genotypes and predict offspring ratios before you reveal them.",
    icon: Dna,
    color: "#059669",
    route: "/sims?sim=punnett",
  },
  {
    id: "sort",
    title: "Sorting Algorithm Visualizer",
    subject: "Data Structures & Algorithms",
    description: "Watch bubble sort compare and swap its way to order — count every comparison.",
    icon: BarChart3,
    color: "#3B4CCA",
    route: "/sims?sim=sort",
  },
  {
    id: "memory",
    title: "Memory Span Trainer",
    subject: "Cognitive Psychology",
    description: "How many digits can your working memory hold? Find your span, level by level.",
    icon: Brain,
    color: "#7C3AED",
    route: "/sims?sim=memory",
  },
  {
    id: "timeline",
    title: "Timeline Ordering Game",
    subject: "World History 1900–1945",
    description: "Put the era's turning points in chronological order — mistakes are counted.",
    icon: Clock,
    color: "#D9532F",
    route: "/sims?sim=timeline",
  },
];

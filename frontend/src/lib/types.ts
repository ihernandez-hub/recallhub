// Hand-written TS mirrors of the Pydantic v2 models in backend/models/app_models.py.
// Nothing infers across the HTTP boundary — keep these in sync with the Python side.

export type Mastery = "new" | "learning" | "solid";
export type Grade = "again" | "hard" | "good" | "easy";

export interface Subject {
  id: string;
  name: string;
  color: string;
  created_at: string;
}

export interface Note {
  id: string;
  subject_id: string | null;
  title: string;
  content: string;
  tags: string[];
  created_at: string;
  updated_at: string;
}

export interface Idea {
  id: string;
  subject_id: string | null;
  text: string;
  color: string;
  source: "user" | "ai";
  created_at: string;
}

export interface Deck {
  id: string;
  title: string;
  note_id: string | null;
  subject_id: string | null;
  created_at: string;
}

export interface DeckSummary extends Deck {
  card_count: number;
  solid_count: number;
}

export interface Flashcard {
  id: string;
  deck_id: string;
  front: string;
  back: string;
  explanation: string;
  mastery: Mastery;
  seen_count: number;
  correct_count: number;
  updated_at: string;
}

export interface DeckDetail {
  deck: Deck;
  cards: Flashcard[];
}

export interface QuizQuestion {
  id: string;
  question: string;
  options: string[];
  correct_index: number;
  explanation: string;
}

export interface Quiz {
  id: string;
  title: string;
  note_id: string | null;
  subject_id: string | null;
  questions: QuizQuestion[];
  last_score: number | null;
  attempts: number;
  created_at: string;
}

// ---------- Global search (mirrors backend SearchResults) ----------

export interface NoteHit {
  id: string;
  title: string;
  subject_id: string | null;
  snippet: string;
}

export interface DeckHit {
  id: string;
  title: string;
  subject_id: string | null;
  card_count: number;
}

export interface QuizHit {
  id: string;
  title: string;
  question_count: number;
  attempts: number;
  last_score: number | null;
}

export interface IdeaHit {
  id: string;
  text: string;
}

export interface SearchResults {
  subjects: Subject[];
  notes: NoteHit[];
  decks: DeckHit[];
  quizzes: QuizHit[];
  ideas: IdeaHit[];
}

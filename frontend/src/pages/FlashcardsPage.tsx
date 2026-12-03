import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { ArrowLeft, Layers, Play, RotateCcw, Trash2 } from "lucide-react";
import { apiDelete, apiGet, apiPatch } from "@/lib/api";
import type { DeckDetail, DeckSummary, Flashcard, Grade } from "@/lib/types";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

const GRADE_STYLE: Record<Grade, { label: string; className: string; key: string }> = {
  again: { label: "Again", className: "bg-red-600 text-white hover:bg-red-700", key: "1" },
  hard: { label: "Hard", className: "bg-amber-600 text-white hover:bg-amber-700", key: "2" },
  good: { label: "Good", className: "bg-blue-600 text-white hover:bg-blue-700", key: "3" },
  easy: { label: "Easy", className: "bg-emerald-600 text-white hover:bg-emerald-700", key: "4" },
};

function StudyRunner({ deckId, onExit }: { deckId: string; onExit: () => void }) {
  const queryClient = useQueryClient();
  const deckQuery = useQuery({
    queryKey: ["deck", deckId],
    queryFn: () => apiGet<DeckDetail>(`/decks/${deckId}`),
  });
  const cards = deckQuery.data?.cards ?? [];
  const [idx, setIdx] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [grades, setGrades] = useState<Grade[]>([]);
  const [done, setDone] = useState(false);
  const card: Flashcard | undefined = cards[idx];

  const gradeMutation = useMutation({
    mutationFn: (g: Grade) => apiPatch<Flashcard>(`/flashcards/${card!.id}/grade`, { grade: g }),
    onMutate: (g) => setGrades((prev) => [...prev, g]),
    onSuccess: () => {
      setFlipped(false);
      if (idx + 1 >= cards.length) setDone(true);
      else setIdx((i) => i + 1);
      queryClient.invalidateQueries({ queryKey: ["decks"] });
    },
    onError: () => toast.error("Could not record the grade"),
  });

  function grade(g: Grade) {
    if (!flipped || !card || gradeMutation.isPending) return;
    gradeMutation.mutate(g);
  }

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (done) return;
      if (e.code === "Space") {
        e.preventDefault();
        setFlipped((f) => !f);
      } else if (["1", "2", "3", "4"].includes(e.key)) {
        grade(e.key === "1" ? "again" : e.key === "2" ? "hard" : e.key === "3" ? "good" : "easy");
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  function restart() {
    setIdx(0);
    setFlipped(false);
    setGrades([]);
    setDone(false);
    queryClient.invalidateQueries({ queryKey: ["deck", deckId] });
  }

  if (deckQuery.isPending) return <p className="text-sm text-muted-foreground">Loading deck…</p>;
  if (deckQuery.isError || cards.length === 0) {
    return (
      <div className="space-y-3">
        <p className="text-sm text-muted-foreground">This deck has no cards.</p>
        <Button variant="outline" onClick={onExit} data-testid="deck-back-btn-1">
          <ArrowLeft className="h-4 w-4" /> Back to decks
        </Button>
      </div>
    );
  }

  if (done) {
    const counts = { again: 0, hard: 0, good: 0, easy: 0 };
    grades.forEach((g) => (counts[g] += 1));
    const retention = Math.round(((counts.good + counts.easy) / grades.length) * 100) || 0;
    return (
      <Card data-testid="deck-summary">
        <CardContent className="space-y-4 p-8 text-center" aria-live="assertive">
          <h2 className="font-heading text-2xl font-semibold">Session complete!</h2>
          <p className="text-sm text-muted-foreground">
            You reviewed {grades.length} cards from "{deckQuery.data?.deck.title}".
          </p>
          <div className="mx-auto flex max-w-md flex-wrap justify-center gap-2">
            {(Object.keys(counts) as Grade[]).map((g) => (
              <Badge key={g} variant="secondary" className="px-3 py-1.5">
                {GRADE_STYLE[g].label}: {counts[g]}
              </Badge>
            ))}
            <Badge variant="outline" className="px-3 py-1.5 font-mono">
              Retention: {retention}%
            </Badge>
          </div>
          <div className="flex justify-center gap-2">
            <Button onClick={restart} data-testid="study-again-btn">
              <RotateCcw className="h-4 w-4" /> Study again
            </Button>
            <Button variant="outline" onClick={onExit} data-testid="deck-back-btn-2">
              <ArrowLeft className="h-4 w-4" /> Back to decks
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-5" data-testid="study-runner">
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="icon" onClick={onExit} aria-label="Back to decks">
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <div>
          <h2 className="font-heading text-lg font-semibold">{deckQuery.data?.deck.title}</h2>
          <p className="text-xs text-muted-foreground font-mono">
            Card {idx + 1} / {cards.length}
          </p>
        </div>
      </div>
      <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
        <div
          className="h-full rounded-full bg-primary transition-[width] duration-300"
          style={{ width: `${(idx / cards.length) * 100}%` }}
        />
      </div>

      <div className="flip-scene mx-auto max-w-2xl" data-testid="flashcard-flip-area">
        <div
          className={`flip-card ${flipped ? "flipped" : ""}`}
          onClick={() => setFlipped((f) => !f)}
          role="button"
          aria-live="polite"
          tabIndex={0}
        >
          <Card className="flip-face min-h-64 cursor-pointer select-none p-1">
            <CardContent className="flex min-h-60 flex-col items-center justify-center gap-3 p-6 text-center">
              <Badge variant="secondary" className="font-mono text-[10px] uppercase tracking-wider">
                Question
              </Badge>
              <p className="font-heading text-xl font-medium leading-snug">{card!.front}</p>
              <p className="text-xs text-muted-foreground">Click or press Space to flip</p>
            </CardContent>
          </Card>
          <Card className="flip-face flip-face-back min-h-64 cursor-pointer select-none border-primary/40 p-1">
            <CardContent className="flex min-h-60 flex-col items-center justify-center gap-3 p-6 text-center">
              <Badge variant="secondary" className="font-mono text-[10px] uppercase tracking-wider">
                Answer
              </Badge>
              <p className="text-lg font-medium leading-snug">{card!.back}</p>
              {card!.explanation && (
                <p className="text-sm text-muted-foreground">{card!.explanation}</p>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      <div className="flex flex-wrap justify-center gap-2">
        {(Object.keys(GRADE_STYLE) as Grade[]).map((g) => (
          <Button
            key={g}
            onClick={() => grade(g)}
            disabled={!flipped || gradeMutation.isPending}
            className={GRADE_STYLE[g].className}
            data-testid={`grade-${g}-btn`}
          >
            {GRADE_STYLE[g].label} <span className="ml-1 font-mono text-xs opacity-80">{GRADE_STYLE[g].key}</span>
          </Button>
        ))}
      </div>
    </div>
  );
}

export default function FlashcardsPage() {
  const queryClient = useQueryClient();
  const [activeDeckId, setActiveDeckId] = useState<string | null>(null);
  const decksQuery = useQuery({
    queryKey: ["decks"],
    queryFn: () => apiGet<DeckSummary[]>("/decks"),
    retry: false,
  });
  const deleteMutation = useMutation({
    mutationFn: (id: string) => apiDelete(`/decks/${id}`),
    onSuccess: () => {
      toast.success("Deck deleted");
      setActiveDeckId(null);
      queryClient.invalidateQueries({ queryKey: ["decks"] });
    },
  });

  // Deep link (?deck=<id>) — e.g. from the global quick search.
  const [searchParams, setSearchParams] = useSearchParams();
  useEffect(() => {
    const deckId = searchParams.get("deck");
    if (!deckId || decksQuery.isPending) return;
    if (decksQuery.data?.some((d) => d.id === deckId)) setActiveDeckId(deckId);
    setSearchParams({}, { replace: true });
  }, [decksQuery.data, decksQuery.isPending, searchParams, setSearchParams]);

  if (activeDeckId) {
    return (
      <div className="space-y-5">
        <h1 className="font-heading text-2xl font-semibold tracking-tight sm:text-3xl">Flashcards</h1>
        <StudyRunner deckId={activeDeckId} onExit={() => setActiveDeckId(null)} />
      </div>
    );
  }

  const decks = decksQuery.data ?? [];

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-heading text-2xl font-semibold tracking-tight sm:text-3xl">Flashcards</h1>
        <p className="text-sm text-muted-foreground">
          Pick a deck to practice. Grade yourself — Again, Hard, Good, Easy (Space flips, keys 1–4).
        </p>
      </div>
      {decksQuery.isPending && <p className="text-sm text-muted-foreground">Loading decks…</p>}
      {decksQuery.isError && (
        <p className="text-sm text-muted-foreground">Decks are unavailable right now.</p>
      )}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {decks.map((deck) => (
          <Card key={deck.id} data-testid="deck-card">
            <CardContent className="space-y-3 p-5">
              <div className="flex items-start gap-2">
                <Layers className="mt-0.5 h-4 w-4 text-primary" />
                <p className="font-heading font-semibold leading-snug">{deck.title}</p>
              </div>
              <p className="font-mono text-xs text-muted-foreground">
                {deck.card_count} cards · {deck.solid_count} mastered
              </p>
              <div className="flex items-center gap-2">
                <Button size="sm" onClick={() => setActiveDeckId(deck.id)} data-testid={`start-deck-btn-${deck.id}`}>
                  <Play className="h-3.5 w-3.5" /> Study
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label="Delete deck"
                  onClick={() => deleteMutation.mutate(deck.id)}
                  data-testid={`deck-delete-btn-${deck.id}`}
                >
                  <Trash2 className="h-3.5 w-3.5 text-muted-foreground" />
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
      {!decksQuery.isPending && !decksQuery.isError && decks.length === 0 && (
        <Card>
          <CardContent className="p-6 text-sm text-muted-foreground">
            No decks yet — open a note and click <span className="font-medium">Generate Flashcards</span>.
          </CardContent>
        </Card>
      )}
    </div>
  );
}

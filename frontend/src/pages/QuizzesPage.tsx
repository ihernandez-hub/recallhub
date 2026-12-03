import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { ArrowLeft, Check, ListChecks, Play, RotateCcw, Trash2, X } from "lucide-react";
import { apiDelete, apiGet, apiPost } from "@/lib/api";
import type { Quiz } from "@/lib/types";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

const LETTERS = ["A", "B", "C", "D"];

function QuizRunner({ quiz, onExit }: { quiz: Quiz; onExit: () => void }) {
  const queryClient = useQueryClient();
  const [idx, setIdx] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [answers, setAnswers] = useState<(number | null)[]>(() => quiz.questions.map(() => null));
  const [done, setDone] = useState(false);

  const attemptMutation = useMutation({
    mutationFn: (score: number) => apiPost<Quiz>(`/quizzes/${quiz.id}/attempt`, { score }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["quizzes"] }),
  });

  const q = quiz.questions[idx];
  const answered = picked !== null;
  const isCorrect = answered && picked === q.correct_index;

  function pick(i: number) {
    if (answered) return;
    setPicked(i);
    setAnswers((prev) => {
      const next = [...prev];
      next[idx] = i;
      return next;
    });
  }

  function next() {
    if (idx + 1 >= quiz.questions.length) {
      const score = answers.filter((a, i) => a === quiz.questions[i].correct_index).length;
      attemptMutation.mutate(score);
      setDone(true);
    } else {
      setIdx((i) => i + 1);
      setPicked(null);
    }
  }

  if (done) {
    const score = answers.filter((a, i) => a === quiz.questions[i].correct_index).length;
    const pct = Math.round((score / quiz.questions.length) * 100);
    return (
      <Card data-testid="quiz-score">
        <CardContent className="space-y-4 p-8 text-center" aria-live="assertive">
          <h2 className="font-heading text-2xl font-semibold">
            {pct >= 80 ? "Excellent!" : pct >= 50 ? "Good effort!" : "Keep practicing!"}
          </h2>
          <p className="font-mono text-4xl font-bold">
            {score} / {quiz.questions.length}
          </p>
          <p className="text-sm text-muted-foreground">Accuracy: {pct}%</p>
          <div className="flex justify-center gap-2">
            <Button
              onClick={() => {
                setIdx(0);
                setPicked(null);
                setAnswers(quiz.questions.map(() => null));
                setDone(false);
              }}
              data-testid="quiz-retry-btn"
            >
              <RotateCcw className="h-4 w-4" /> Take again
            </Button>
            <Button variant="outline" onClick={onExit} data-testid="quiz-back-btn-2">
              <ArrowLeft className="h-4 w-4" /> Back to quizzes
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-5" data-testid="quiz-runner">
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="icon" onClick={onExit} aria-label="Back to quizzes">
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <div>
          <h2 className="font-heading text-lg font-semibold">{quiz.title}</h2>
          <p className="font-mono text-xs text-muted-foreground">
            Question {idx + 1} / {quiz.questions.length}
          </p>
        </div>
      </div>
      <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
        <div
          className="h-full rounded-full bg-primary transition-[width] duration-300"
          style={{ width: `${(idx / quiz.questions.length) * 100}%` }}
        />
      </div>

      <Card>
        <CardContent className="space-y-5 p-6">
          <p className="font-heading text-xl font-medium leading-snug">{q.question}</p>
          <div className="grid gap-2.5">
            {q.options.map((opt, i) => {
              const isRight = i === q.correct_index;
              const isPicked = picked === i;
              let cls =
                "w-full justify-start border p-4 text-left transition-colors hover:border-primary/50 hover:bg-accent/40";
              if (answered && isRight) cls += " border-emerald-600 bg-emerald-50 dark:bg-emerald-950/40";
              else if (answered && isPicked && !isRight)
                cls += " border-red-500 bg-red-50 dark:bg-red-950/40";
              else if (answered) cls += " opacity-60";
              return (
                <button
                  key={i}
                  type="button"
                  onClick={() => pick(i)}
                  disabled={answered}
                  className={cls}
                  data-testid={`quiz-option-${LETTERS[i].toLowerCase()}`}
                >
                  <span className="mr-3 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-muted font-mono text-xs font-semibold">
                    {LETTERS[i]}
                  </span>
                  <span className="flex-1">{opt}</span>
                  {answered && isRight && <Check className="h-4 w-4 text-emerald-600" />}
                  {answered && isPicked && !isRight && <X className="h-4 w-4 text-red-500" />}
                </button>
              );
            })}
          </div>
          {answered && (
            <div
              className={`rounded-lg border p-4 text-sm ${
                isCorrect
                  ? "border-emerald-600/40 bg-emerald-50 dark:bg-emerald-950/30"
                  : "border-red-500/40 bg-red-50 dark:bg-red-950/30"
              }`}
            >
              <p className="font-medium">{isCorrect ? "Correct!" : `Answer: ${q.options[q.correct_index]}`}</p>
              {q.explanation && <p className="mt-1 text-muted-foreground">{q.explanation}</p>}
            </div>
          )}
          <div className="flex justify-end">
            <Button onClick={next} disabled={!answered} data-testid="next-question-btn">
              {idx + 1 >= quiz.questions.length ? "Finish quiz" : "Next question"}
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

export default function QuizzesPage() {
  const queryClient = useQueryClient();
  const [activeId, setActiveId] = useState<string | null>(null);
  const quizzesQuery = useQuery({
    queryKey: ["quizzes"],
    queryFn: () => apiGet<Quiz[]>("/quizzes"),
    retry: false,
  });
  const deleteMutation = useMutation({
    mutationFn: (id: string) => apiDelete(`/quizzes/${id}`),
    onSuccess: () => {
      toast.success("Quiz deleted");
      setActiveId(null);
      queryClient.invalidateQueries({ queryKey: ["quizzes"] });
    },
  });

  const quizzes = quizzesQuery.data ?? [];

  // Deep link (?quiz=<id>) — e.g. from the global quick search.
  const [searchParams, setSearchParams] = useSearchParams();
  useEffect(() => {
    const quizId = searchParams.get("quiz");
    if (!quizId || quizzesQuery.isPending) return;
    if (quizzes.some((x) => x.id === quizId)) setActiveId(quizId);
    setSearchParams({}, { replace: true });
  }, [quizzes, quizzesQuery.isPending, searchParams, setSearchParams]);

  const active = quizzes.find((q) => q.id === activeId) ?? null;

  if (active) {
    return (
      <div className="space-y-5">
        <h1 className="font-heading text-2xl font-semibold tracking-tight sm:text-3xl">Quizzes</h1>
        <QuizRunner quiz={active} onExit={() => setActiveId(null)} />
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-heading text-2xl font-semibold tracking-tight sm:text-3xl">Quizzes</h1>
        <p className="text-sm text-muted-foreground">
          Multiple-choice practice with instant feedback and explanations. Generate new quizzes from any note.
        </p>
      </div>
      {quizzesQuery.isPending && <p className="text-sm text-muted-foreground">Loading quizzes…</p>}
      {quizzesQuery.isError && (
        <p className="text-sm text-muted-foreground">Quizzes are unavailable right now.</p>
      )}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {quizzes.map((quiz) => (
          <Card key={quiz.id} data-testid="quiz-card">
            <CardContent className="space-y-3 p-5">
              <div className="flex items-start gap-2">
                <ListChecks className="mt-0.5 h-4 w-4 text-primary" />
                <p className="font-heading font-semibold leading-snug">{quiz.title}</p>
              </div>
              <div className="flex flex-wrap gap-1.5">
                <Badge variant="secondary" className="font-mono text-[10px]">
                  {quiz.questions.length} questions
                </Badge>
                {quiz.attempts > 0 && quiz.last_score !== null && (
                  <Badge variant="outline" className="font-mono text-[10px]">
                    Best: {quiz.last_score}/{quiz.questions.length} · {quiz.attempts}{" "}
                    {quiz.attempts === 1 ? "try" : "tries"}
                  </Badge>
                )}
              </div>
              <div className="flex items-center gap-2">
                <Button size="sm" onClick={() => setActiveId(quiz.id)} data-testid={`start-quiz-btn-${quiz.id}`}>
                  <Play className="h-3.5 w-3.5" /> Start
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label="Delete quiz"
                  onClick={() => deleteMutation.mutate(quiz.id)}
                  data-testid={`quiz-delete-btn-${quiz.id}`}
                >
                  <Trash2 className="h-3.5 w-3.5 text-muted-foreground" />
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
      {!quizzesQuery.isPending && !quizzesQuery.isError && quizzes.length === 0 && (
        <Card>
          <CardContent className="p-6 text-sm text-muted-foreground">
            No quizzes yet — open a note and click <span className="font-medium">Generate Quiz</span>.
          </CardContent>
        </Card>
      )}
    </div>
  );
}

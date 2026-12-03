import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Layers, ListChecks, Plus, Save, Search, Sparkles, Trash2 } from "lucide-react";
import { apiDelete, apiGet, apiPatch, apiPost } from "@/lib/api";
import type { Deck, Note, Quiz, Subject } from "@/lib/types";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";

interface Draft {
  title: string;
  content: string;
  subjectId: string;
  tags: string;
}

const BLANK_DRAFT: Draft = { title: "", content: "", subjectId: "", tags: "" };

export default function NotesPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const queryClient = useQueryClient();
  const [subjectFilter, setSubjectFilter] = useState(() => searchParams.get("subject") ?? "all");
  const [search, setSearch] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [draft, setDraft] = useState<Draft>(BLANK_DRAFT);

  const subjectsQuery = useQuery({
    queryKey: ["subjects"],
    queryFn: () => apiGet<Subject[]>("/subjects"),
    retry: false,
  });
  const notesQuery = useQuery({
    queryKey: ["notes", subjectFilter],
    queryFn: () =>
      apiGet<Note[]>(subjectFilter === "all" ? "/notes" : `/notes?subject_id=${subjectFilter}`),
    retry: false,
  });

  const notes = notesQuery.data ?? [];
  const filtered = notes.filter(
    (n) =>
      !search.trim() ||
      n.title.toLowerCase().includes(search.toLowerCase()) ||
      n.content.toLowerCase().includes(search.toLowerCase()),
  );
  const selected = notes.find((n) => n.id === selectedId) ?? null;

  const saveMutation = useMutation({
    mutationFn: async () => {
      const body = {
        title: draft.title.trim() || "Untitled note",
        content: draft.content,
        subject_id: draft.subjectId || null,
        tags: draft.tags.split(",").map((t) => t.trim()).filter(Boolean),
      };
      if (selectedId) {
        return apiPatch<Note>(`/notes/${selectedId}`, body);
      }
      return apiPost<Note>("/notes", body);
    },
    onSuccess: (note) => {
      toast.success(selectedId ? "Note saved" : "Note created");
      setSelectedId(note.id);
      queryClient.invalidateQueries({ queryKey: ["notes"] });
    },
    onError: () => toast.error("Could not save the note"),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => apiDelete(`/notes/${id}`),
    onSuccess: () => {
      toast.success("Note deleted");
      setSelectedId(null);
      setDraft(BLANK_DRAFT);
      queryClient.invalidateQueries({ queryKey: ["notes"] });
    },
  });

  const quizMutation = useMutation({
    mutationFn: () => apiPost<Quiz>(`/notes/${selectedId}/generate-quiz`),
    onSuccess: (quiz) => {
      toast.success(`Quiz generated: ${quiz.questions.length} questions from "${quiz.title}"`);
      queryClient.invalidateQueries({ queryKey: ["quizzes"] });
      navigate("/quizzes");
    },
    onError: () => toast.error("AI generation failed — please try again"),
  });

  const deckMutation = useMutation({
    mutationFn: () => apiPost<Deck>(`/notes/${selectedId}/generate-deck`),
    onSuccess: (deck) => {
      toast.success(`Flashcard deck generated: "${deck.title}"`);
      queryClient.invalidateQueries({ queryKey: ["decks"] });
      navigate("/flashcards");
    },
    onError: () => toast.error("AI generation failed — please try again"),
  });

  function selectNote(note: Note) {
    setSelectedId(note.id);
    setDraft({
      title: note.title,
      content: note.content,
      subjectId: note.subject_id ?? "",
      tags: note.tags.join(", "),
    });
  }

  // Deep link (?note=<id>&subject=<id>) — e.g. from the global quick search.
  useEffect(() => {
    const noteId = searchParams.get("note");
    if (!noteId || notes.length === 0) return;
    const target = notes.find((n) => n.id === noteId);
    if (target) selectNote(target);
    setSearchParams({}, { replace: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [notes, searchParams, setSearchParams]);

  function newNote() {
    setSelectedId(null);
    setDraft({ ...BLANK_DRAFT, subjectId: subjectFilter !== "all" ? subjectFilter : "" });
  }

  const busy = quizMutation.isPending || deckMutation.isPending;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-3">
        <div>
          <h1 className="font-heading text-2xl font-semibold tracking-tight sm:text-3xl">Notes</h1>
          <p className="text-sm text-muted-foreground">
            Organize your study material, then let AI turn it into quizzes and flashcards.
          </p>
        </div>
        <div className="ml-auto flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search notes…"
              className="w-44 pl-8"
              data-testid="note-search-input"
            />
          </div>
          <Select value={subjectFilter} onValueChange={(v: string) => setSubjectFilter(v)}>
            <SelectTrigger className="w-48" data-testid="note-subject-filter">
              <SelectValue>
                {(v: string) =>
                  v === "all" ? "All subjects" : subjectsQuery.data?.find((s) => s.id === v)?.name ?? "All subjects"
                }
              </SelectValue>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All subjects</SelectItem>
              {(subjectsQuery.data ?? []).map((s) => (
                <SelectItem key={s.id} value={s.id}>
                  {s.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button onClick={newNote} data-testid="create-note-button">
            <Plus className="h-4 w-4" /> New Note
          </Button>
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-[320px_1fr]">
        {/* Note list */}
        <div className="space-y-2">
          {notesQuery.isPending && <p className="text-sm text-muted-foreground">Loading notes…</p>}
          {notesQuery.isError && (
            <p className="text-sm text-muted-foreground">Notes are unavailable right now.</p>
          )}
          {!notesQuery.isPending && !notesQuery.isError && filtered.length === 0 && (
            <Card>
              <CardContent className="p-4 text-sm text-muted-foreground">
                No notes yet — create your first one with <span className="font-medium">New Note</span>.
              </CardContent>
            </Card>
          )}
          {filtered.map((n) => (
            <Card
              key={n.id}
              onClick={() => selectNote(n)}
              className={`cursor-pointer transition-colors hover:border-primary/40 ${
                selectedId === n.id ? "border-primary" : ""
              }`}
              data-testid="note-card"
            >
              <CardContent className="space-y-1.5 p-3.5">
                <p className="font-heading font-semibold leading-snug">{n.title}</p>
                <p className="line-clamp-2 text-xs text-muted-foreground">{n.content || "Empty note"}</p>
                <div className="flex flex-wrap gap-1">
                  {n.tags.slice(0, 3).map((t) => (
                    <Badge key={t} variant="secondary" className="font-mono text-[10px]">
                      #{t}
                    </Badge>
                  ))}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Editor */}
        <Card>
          <CardContent className="space-y-4 p-5">
            {!selected &&
              selectedId !== null &&
              !notesQuery.isFetching &&
              !saveMutation.isPending &&
              notes.length > 0 && (
                <p className="text-sm text-muted-foreground">This note no longer exists.</p>
              )}
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="note-title">Title</Label>
                <Input
                  id="note-title"
                  value={draft.title}
                  onChange={(e) => setDraft({ ...draft, title: e.target.value })}
                  placeholder="e.g. Photosynthesis: Light & Dark Reactions"
                  data-testid="note-title-input"
                />
              </div>
              <div className="space-y-1.5">
                <Label>Subject</Label>
                <Select
                  value={draft.subjectId || "none"}
                  onValueChange={(v: string) => setDraft({ ...draft, subjectId: v === "none" ? "" : v })}
                >
                  <SelectTrigger data-testid="note-editor-subject-select">
                    <SelectValue>
                      {(v: string) =>
                        v === "none"
                          ? "No subject"
                          : subjectsQuery.data?.find((s) => s.id === v)?.name ?? "No subject"
                      }
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">No subject</SelectItem>
                    {(subjectsQuery.data ?? []).map((s) => (
                      <SelectItem key={s.id} value={s.id}>
                        {s.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="note-tags">Tags (comma separated)</Label>
                <Input
                  id="note-tags"
                  value={draft.tags}
                  onChange={(e) => setDraft({ ...draft, tags: e.target.value })}
                  placeholder="exam2, key-terms, formulas"
                  data-testid="note-tags-input"
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="note-content">Content</Label>
              <Textarea
                id="note-content"
                value={draft.content}
                onChange={(e) => setDraft({ ...draft, content: e.target.value })}
                placeholder="Write your study notes here. The richer the content, the better the AI-generated quizzes and flashcards."
                className="min-h-64 font-sans leading-relaxed"
                data-testid="note-content-input"
              />
            </div>
            <div className="flex flex-wrap items-center gap-2 border-t pt-4">
              <Button
                onClick={() => saveMutation.mutate()}
                disabled={saveMutation.isPending}
                data-testid="save-note-button"
              >
                <Save className="h-4 w-4" /> {selectedId ? "Save note" : "Create note"}
              </Button>
              {selectedId && (
                <>
                  <Button
                    variant="secondary"
                    onClick={() => quizMutation.mutate()}
                    disabled={busy}
                    className={quizMutation.isPending ? "ai-pulse" : ""}
                    data-testid="ai-generate-quiz-btn"
                  >
                    <Sparkles className="h-4 w-4" />
                    {quizMutation.isPending ? "Generating quiz…" : "Generate Quiz"}
                  </Button>
                  <Button
                    variant="secondary"
                    onClick={() => deckMutation.mutate()}
                    disabled={busy}
                    className={deckMutation.isPending ? "ai-pulse" : ""}
                    data-testid="ai-generate-flashcards-btn"
                  >
                    <Layers className="h-4 w-4" />
                    {deckMutation.isPending ? "Generating flashcards…" : "Generate Flashcards"}
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label="Delete note"
                    onClick={() => deleteMutation.mutate(selectedId)}
                    disabled={deleteMutation.isPending}
                    data-testid="delete-note-button"
                  >
                    <Trash2 className="h-4 w-4 text-destructive" />
                  </Button>
                </>
              )}
              {selectedId && selected && (
                <Button
                  variant="ghost"
                  onClick={() => navigate("/quizzes")}
                  className="ml-auto"
                  data-testid="view-quizzes-from-note-btn"
                >
                  <ListChecks className="h-4 w-4" /> View quizzes
                </Button>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

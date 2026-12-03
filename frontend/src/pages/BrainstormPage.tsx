import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Plus, Sparkles, Trash2, Zap } from "lucide-react";
import { apiDelete, apiGet, apiPost } from "@/lib/api";
import type { Idea, Subject } from "@/lib/types";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

const COLORS = ["#D97706", "#059669", "#3B4CCA", "#7C3AED", "#D9532F"];

export default function BrainstormPage() {
  const queryClient = useQueryClient();
  const [subjectFilter, setSubjectFilter] = useState("all");
  const [text, setText] = useState("");
  const [color, setColor] = useState(COLORS[0]);

  const subjectsQuery = useQuery({
    queryKey: ["subjects"],
    queryFn: () => apiGet<Subject[]>("/subjects"),
    retry: false,
  });
  const ideasQuery = useQuery({
    queryKey: ["ideas", subjectFilter],
    queryFn: () =>
      apiGet<Idea[]>(subjectFilter === "all" ? "/ideas" : `/ideas?subject_id=${subjectFilter}`),
    retry: false,
  });
  const ideas = ideasQuery.data ?? [];

  const addMutation = useMutation({
    mutationFn: () =>
      apiPost<Idea>("/ideas", {
        text: text.trim(),
        color,
        subject_id: subjectFilter === "all" ? null : subjectFilter,
      }),
    onSuccess: () => {
      toast.success("Idea added to the board");
      setText("");
      queryClient.invalidateQueries({ queryKey: ["ideas"] });
    },
    onError: () => toast.error("Could not add the idea"),
  });

  const relatedMutation = useMutation({
    mutationFn: (id: string) => apiPost<Idea[]>(`/ideas/${id}/related`),
    onSuccess: (newIdeas) => {
      toast.success(`AI suggested ${newIdeas.length} related ideas`);
      queryClient.invalidateQueries({ queryKey: ["ideas"] });
    },
    onError: () => toast.error("AI suggestion failed — please try again"),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => apiDelete(`/ideas/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["ideas"] });
    },
  });

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-3">
        <div>
          <h1 className="font-heading text-2xl font-semibold tracking-tight sm:text-3xl">Brainstorm</h1>
          <p className="text-sm text-muted-foreground">
            Capture ideas on the board — then let AI suggest related concepts to grow each cluster.
          </p>
        </div>
        <Select value={subjectFilter} onValueChange={(v: string) => setSubjectFilter(v)}>
          <SelectTrigger className="ml-auto w-48" data-testid="brainstorm-subject-filter">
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
      </div>

      <Card>
        <CardContent className="flex flex-wrap items-end gap-3 p-4">
          <div className="min-w-56 flex-1 space-y-1.5">
            <Input
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Add an idea — e.g. 'Turn the spacing effect into a study schedule'"
              onKeyDown={(e) => {
                if (e.key === "Enter" && text.trim()) addMutation.mutate();
              }}
              data-testid="brainstorm-idea-input"
            />
          </div>
          <div className="flex items-center gap-1.5" role="radiogroup" aria-label="Idea color">
            {COLORS.map((c) => (
              <button
                key={c}
                type="button"
                aria-label={`Use color ${c}`}
                onClick={() => setColor(c)}
                className={`h-6 w-6 rounded-full border-2 transition-transform hover:scale-110 ${
                  color === c ? "border-foreground" : "border-transparent"
                }`}
                style={{ backgroundColor: c }}
                data-testid={`idea-color-${c.replace("#", "")}`}
              />
            ))}
          </div>
          <Button
            onClick={() => addMutation.mutate()}
            disabled={!text.trim() || addMutation.isPending}
            data-testid="brainstorm-add-idea-btn"
          >
            <Plus className="h-4 w-4" /> Add idea
          </Button>
        </CardContent>
      </Card>

      {ideasQuery.isPending && <p className="text-sm text-muted-foreground">Loading ideas…</p>}
      {ideasQuery.isError && (
        <p className="text-sm text-muted-foreground">The idea board is unavailable right now.</p>
      )}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {ideas.map((idea) => (
          <Card key={idea.id} className="flex flex-col" data-testid="idea-card">
            <div className="h-1.5 w-full rounded-t-xl" style={{ backgroundColor: idea.color }} />
            <CardContent className="flex flex-1 flex-col gap-3 p-4">
              <p className="font-heading font-medium leading-snug">{idea.text}</p>
              <div className="mt-auto flex items-center gap-2">
                {idea.source === "ai" && (
                  <Badge variant="outline" className="font-mono text-[10px] uppercase tracking-wider">
                    <Sparkles className="mr-1 h-3 w-3" /> AI
                  </Badge>
                )}
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => relatedMutation.mutate(idea.id)}
                  disabled={relatedMutation.isPending && relatedMutation.variables === idea.id}
                  className={relatedMutation.isPending && relatedMutation.variables === idea.id ? "ai-pulse" : ""}
                  data-testid={`idea-related-btn-${idea.id}`}
                >
                  <Zap className="h-3.5 w-3.5" />
                  {relatedMutation.isPending && relatedMutation.variables === idea.id
                    ? "Thinking…"
                    : "Suggest related"}
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  className="ml-auto"
                  aria-label="Delete idea"
                  onClick={() => deleteMutation.mutate(idea.id)}
                  data-testid={`idea-delete-btn-${idea.id}`}
                >
                  <Trash2 className="h-3.5 w-3.5 text-muted-foreground" />
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
      {!ideasQuery.isPending && !ideasQuery.isError && ideas.length === 0 && (
        <Card>
          <CardContent className="p-6 text-sm text-muted-foreground">
            The board is empty — add your first idea above.
          </CardContent>
        </Card>
      )}
    </div>
  );
}

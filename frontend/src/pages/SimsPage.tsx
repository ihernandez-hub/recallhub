import { useSearchParams } from "react-router-dom";
import { ArrowLeft, FlaskConical } from "lucide-react";
import { SIMS } from "@/lib/sims";
import PunnettSim from "@/components/sims/PunnettSim";
import SortSim from "@/components/sims/SortSim";
import MemorySim from "@/components/sims/MemorySim";
import TimelineSim from "@/components/sims/TimelineSim";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

function SimBody({ id }: { id: string }) {
  switch (id) {
    case "punnett":
      return <PunnettSim />;
    case "sort":
      return <SortSim />;
    case "memory":
      return <MemorySim />;
    case "timeline":
      return <TimelineSim />;
    default:
      return null;
  }
}

export default function SimsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const active = SIMS.find((s) => s.id === searchParams.get("sim")) ?? null;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-3">
        <div>
          <h1 className="font-heading text-2xl font-semibold tracking-tight sm:text-3xl">
            Practice Sims
          </h1>
          <p className="text-sm text-muted-foreground">
            Hands-on simulations — one for every subject — to test concepts instead of just rereading them.
          </p>
        </div>
        {active && (
          <Button
            variant="outline"
            className="ml-auto"
            onClick={() => setSearchParams({}, { replace: true })}
            data-testid="sims-back-btn"
          >
            <ArrowLeft className="h-4 w-4" /> All sims
          </Button>
        )}
      </div>

      {active ? (
        <Card>
          <CardContent className="p-6">
            <div className="mb-5 flex items-center gap-2">
              <span
                className="flex h-8 w-8 items-center justify-center rounded-lg text-white"
                style={{ backgroundColor: active.color }}
              >
                <active.icon className="h-4 w-4" />
              </span>
              <div>
                <h2 className="font-heading text-lg font-semibold leading-tight">{active.title}</h2>
                <p className="text-xs text-muted-foreground">{active.subject}</p>
              </div>
            </div>
            <SimBody id={active.id} />
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3" data-testid="sims-grid">
          {SIMS.map((s) => (
            <Card key={s.id} data-testid="sim-card">
              <CardContent className="space-y-3 p-5">
                <span
                  className="flex h-9 w-9 items-center justify-center rounded-lg text-white"
                  style={{ backgroundColor: s.color }}
                >
                  <s.icon className="h-4.5 w-4.5" />
                </span>
                <div>
                  <p className="font-heading font-semibold leading-snug">{s.title}</p>
                  <p className="text-xs text-muted-foreground">{s.subject}</p>
                </div>
                <p className="text-sm text-muted-foreground">{s.description}</p>
                <Button
                  size="sm"
                  onClick={() => setSearchParams({ sim: s.id }, { replace: true })}
                  data-testid={`open-sim-btn-${s.id}`}
                >
                  <FlaskConical className="h-3.5 w-3.5" /> Launch sim
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

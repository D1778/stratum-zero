"use client";

import { ArrowRight, Check, Timer, Zap, LoaderCircle } from "lucide-react";
import { preload, useFormStatus } from "react-dom";
import { chooseLevel } from "@/app/actions";
import { Card } from "@/components/ui/card";
import { Chip } from "@/components/ui/chip";
import { levels, type Level } from "@/lib/game/levels";

function LevelOption({ level, selected }: { level: Level; selected: boolean }) {
  const { pending, data } = useFormStatus();
  const active = pending ? data?.get("level") === String(level.id) : selected;

  return (
    <Card className="level" data-level={level.id} data-selected={active}>
      <div aria-hidden="true" className="art">
        <span />
      </div>
      <div className="level-info">
        <div className="stratum-label">Stratum {level.numeral}</div>
        <div className="level-heading">
          <h3>{level.name}</h3>
          <Chip>{level.difficulty}</Chip>
        </div>
        <div className="level-stats">
          <span>
            <Zap aria-hidden="true" />
            {level.basePoints} base pts
          </span>
          <span>
            <Timer aria-hidden="true" />
            {level.timeMultiplier}× time
          </span>
        </div>
        <button
          className="level-pick"
          type="submit"
          name="level"
          value={level.id}
          aria-label={`Choose Stratum ${level.numeral} — ${level.name}, ${level.difficulty}`}
          aria-pressed={active}
          disabled={pending}
        >
          <span className="level-arrow">
            {pending && active ? (
              <LoaderCircle className="motion-safe:animate-spin" aria-label="Opening level" />
            ) : active ? (
              <Check aria-hidden="true" />
            ) : (
              <ArrowRight aria-hidden="true" />
            )}
          </span>
        </button>
      </div>
    </Card>
  );
}

export function LevelPicker({ current }: { current?: Level["id"] }) {
  preload("/strata.webp", { as: "image", type: "image/webp", fetchPriority: "high" });
  return (
    <form action={chooseLevel} className="level-grid">
      {levels.map((level) => (
        <LevelOption key={level.id} level={level} selected={level.id === current} />
      ))}
    </form>
  );
}

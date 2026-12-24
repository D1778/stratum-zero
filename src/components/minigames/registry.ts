import type { ComponentType } from "react";
import { Binary, Bug, Keyboard, type LucideIcon } from "lucide-react";
import { BinaryBlitz } from "./binary-blitz";
import { BugSmash } from "./bug-smash";
import { TypeSprint } from "./type-sprint";
import type { MiniGameProps } from "./shared";
import type { GameKey } from "@/lib/game/minigame-rules";

export const registry = {
  "binary-blitz": {
    name: "Binary Blitz",
    rules: "Toggle the bits to match three decimal targets.",
    icon: Binary,
    component: BinaryBlitz,
  },
  "bug-smash": {
    name: "Bug Smash",
    rules: "Catch syntax errors in JavaScript and Python before they scroll away.",
    icon: Bug,
    component: BugSmash,
  },
  "type-sprint": {
    name: "Type Sprint",
    rules: "Type the code exactly, including case and indentation.",
    icon: Keyboard,
    component: TypeSprint,
  },
} satisfies Record<
  GameKey,
  { name: string; rules: string; icon: LucideIcon; component: ComponentType<MiniGameProps> }
>;

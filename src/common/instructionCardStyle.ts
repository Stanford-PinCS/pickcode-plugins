import type { CSSProperties } from "react";
import { color, radius, space } from "./tokens";

/** The box and title shared by everything set apart from the instructions' prose: questions, hints and answers. Text inside keeps the instructions' own font and size. */
export const instructionCardStyle = {
  box: {
    border: `1px solid ${color.border}`,
    borderRadius: radius.md,
    background: color.surface,
    padding: `${space.xs}px ${space.md}px`,
    marginBottom: space.sm,
  } satisfies CSSProperties,

  title: {
    fontWeight: 600,
    color: color.accent,
  } satisfies CSSProperties,

  /** Space between the title and what's under it. */
  body: {
    marginTop: space.xs,
  } satisfies CSSProperties,
} as const;

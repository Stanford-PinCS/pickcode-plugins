import type { ReactNode } from "react";
import { instructionCardStyle } from "./instructionCardStyle";

/** A hint or an answer, rendered from a <details> block in instructions.md. It stays closed until the student clicks it. See instructionSteps.ts for the markdown syntax. */
export function DetailsCard({
  summary,
  children,
}: {
  summary: string;
  children: ReactNode;
}) {
  return (
    <details style={instructionCardStyle.box}>
      <summary style={{ ...instructionCardStyle.title, cursor: "pointer" }}>
        {summary}
      </summary>
      <div style={instructionCardStyle.body}>{children}</div>
    </details>
  );
}

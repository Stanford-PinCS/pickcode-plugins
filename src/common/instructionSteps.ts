/**
 * Splits an instructions.md file into one step per `##` heading.
 *
 * The `#` title at the top becomes the first step, so the intro paragraph
 * isn't stranded. Everything after a `##` belongs to that step until the
 * next one. HTML comments are stripped.
 *
 * This is why AGENTS.md fixes the heading structure: the same markdown
 * renders correctly whether it's paginated or read straight through.
 */

export interface InstructionStep {
  title: string;
  body: string;
}

export function parseSteps(markdown: string): InstructionStep[] {
  const cleaned = markdown.replace(/<!--[\s\S]*?-->/g, "");
  const steps: InstructionStep[] = [];

  let title = "";
  let buffer: string[] = [];
  let started = false;

  const flush = () => {
    if (!started) return;
    const body = buffer.join("\n").trim();
    if (title || body) steps.push({ title, body });
  };

  for (const line of cleaned.split("\n")) {
    const h2 = /^##\s+(.+)$/.exec(line);
    const h1 = /^#\s+(.+)$/.exec(line);

    if (h2) {
      flush();
      title = h2[1].trim();
      buffer = [];
      started = true;
    } else if (h1 && !started) {
      title = h1[1].trim();
      buffer = [];
      started = true;
    } else if (started) {
      buffer.push(line);
    }
  }
  flush();

  return steps;
}

/* ------------------------------------------------------------------ *
 * <Question> blocks
 *
 * A comprehension check the student answers inside the instructions,
 * written in instructions.md like this:
 *
 *   <Question>
 *   What happens to the proportion of heads as you add more flips?
 *   - [ ] It keeps swinging wildly no matter how many you add
 *   - [x] It settles closer and closer to 0.5
 *   - [ ] It climbs steadily toward 1
 *   > Each new flip is averaged in with all the previous ones, so one
 *   > flip moves the proportion less and less as the total grows.
 *   </Question>
 *
 * Prompt first, then the choices as a task list with `[x]` on the correct
 * one, then an optional `>` explanation revealed once they get it right.
 * The same syntax is understood by the PinCS site's lesson instructions
 * renderer (MarkdownRenderer.tsx), so a question written once renders the
 * same whether it appears in a plugin band or a lesson slide.
 * ------------------------------------------------------------------ */

/** One choice in a <Question>. Exactly one option per question is correct. */
export interface QuestionOption {
  text: string;
  correct: boolean;
}

export interface Question {
  prompt: string;
  options: QuestionOption[];
  /** Revealed after the student answers correctly. Optional. */
  explanation?: string;
}

/** A step body is prose with zero or more questions and collapsible blocks embedded in it. */
export type StepSegment =
  | { kind: "prose"; markdown: string }
  | { kind: "question"; question: Question }
  | { kind: "details"; summary: string; markdown: string };

/**
 * Matches one <Question>...</Question> block. A function, not a constant: a
 * /g regex carries `lastIndex` between uses, so a shared instance would skip
 * blocks depending on who scanned last. The PinCS site's MarkdownRenderer
 * calls this too, so the tag's syntax is defined in exactly one place.
 */
export const questionBlockPattern = () => /<question>([\s\S]*?)<\/question>/gi;

/**
 * Matches one collapsible block, written as in HTML and GitHub markdown:
 *
 *   <details>
 *   <summary>Show answer</summary>
 *
 *   Any markdown, code fences included.
 *
 *   </details>
 *
 * The summary is plain text. Blocks can't be nested.
 */
const DETAILS_BLOCK =
  /<details>\s*<summary>([\s\S]*?)<\/summary>([\s\S]*?)<\/details>/;

const OPTION_LINE = /^[-*]\s*\[([ xX])\]\s*(.+)$/;

/**
 * Parses the inside of a <Question> block.
 *
 * Returns null for a block that can't be graded — no prompt, fewer than two
 * choices, or no `[x]` marking the answer. Callers drop those rather than
 * render a broken card, so a malformed question never blocks the lesson.
 */
export function parseQuestion(inner: string): Question | null {
  const promptLines: string[] = [];
  const options: QuestionOption[] = [];
  const explanationLines: string[] = [];

  for (const rawLine of inner.split("\n")) {
    const line = rawLine.trim();
    if (!line) continue;

    const option = OPTION_LINE.exec(line);
    if (option) {
      options.push({
        text: option[2].trim(),
        correct: option[1].toLowerCase() === "x",
      });
    } else if (line.startsWith(">")) {
      explanationLines.push(line.replace(/^>\s?/, ""));
    } else if (options.length === 0) {
      // Prose before the first choice is the prompt. Prose *after* the
      // choices is ambiguous (prompt? explanation?), so it's ignored.
      promptLines.push(line);
    }
  }

  const prompt = promptLines.join(" ").trim();
  if (!prompt || options.length < 2) return null;
  if (!options.some((o) => o.correct)) return null;

  const explanation = explanationLines.join(" ").trim();
  return { prompt, options, explanation: explanation || undefined };
}

/**
 * Splits one step's body into prose, question and details segments, in order,
 * so the renderer can hand prose to the markdown renderer, questions to the
 * question card and details to the collapsible block. Prose-only bodies come
 * back as a single segment.
 */
export function parseStepBody(body: string): StepSegment[] {
  const segments: StepSegment[] = [];
  let cursor = 0;

  const blockPattern = new RegExp(
    `${questionBlockPattern().source}|${DETAILS_BLOCK.source}`,
    "gi"
  );
  for (const match of body.matchAll(blockPattern)) {
    const [block, questionInner, summary, detailsInner] = match;
    const start = match.index ?? 0;
    const prose = body.slice(cursor, start).trim();
    if (prose) segments.push({ kind: "prose", markdown: prose });

    if (questionInner !== undefined) {
      const question = parseQuestion(questionInner);
      if (question) segments.push({ kind: "question", question });
    } else {
      segments.push({
        kind: "details",
        summary: summary.trim(),
        markdown: detailsInner.trim(),
      });
    }

    cursor = start + block.length;
  }

  const trailing = body.slice(cursor).trim();
  if (trailing) segments.push({ kind: "prose", markdown: trailing });

  return segments;
}

/* ------------------------------------------------------------------ *
 * Language-specific text
 *
 * One instructions.md serves every language a plugin ships, but a student
 * should only ever see their own. Code fences tagged ```js / ```javascript
 * or ```python / ```py are kept only for that language, and so is anything
 * wrapped in a <JavaScript>...</JavaScript> or <Python>...</Python> tag
 * (which works inline too: `<Python>True</Python><JavaScript>true</JavaScript>`).
 * Untagged text and fences are shown to everyone.
 * ------------------------------------------------------------------ */

export type CodeLanguage = "javascript" | "python";

const FENCE_LANGUAGE: Record<string, CodeLanguage> = {
  js: "javascript",
  javascript: "javascript",
  py: "python",
  python: "python",
};

/**
 * Removes the parts of `markdown` written for other languages. With no
 * language (a host that doesn't say which one is running), every variant is
 * kept so nothing a student needs is ever hidden.
 */
export function filterForLanguage(
  markdown: string,
  language: CodeLanguage | null
): string {
  const keep = (lang: CodeLanguage) => language === null || language === lang;

  const withoutFences = markdown.replace(
    /^```([A-Za-z]+)[^\n]*\n[\s\S]*?^```[ \t]*$\n?/gm,
    (block, tag: string) => {
      const lang = FENCE_LANGUAGE[tag.toLowerCase()];
      return !lang || keep(lang) ? block : "";
    }
  );

  return withoutFences
    .replace(/<javascript>([\s\S]*?)<\/javascript>/gi, (_, inner: string) =>
      keep("javascript") ? inner : ""
    )
    .replace(/<python>([\s\S]*?)<\/python>/gi, (_, inner: string) =>
      keep("python") ? inner : ""
    )
    .replace(/\n{3,}/g, "\n\n");
}

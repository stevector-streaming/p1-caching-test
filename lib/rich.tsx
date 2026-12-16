import * as React from "react";
import "./rich.css";
import { sanitizeRichtextHtml } from "@pantheon-systems/p1-next-sdk/blocks";

/**
 * Renders the value of a Puck `richtext` field.
 *
 * A `richtext` field's value reaches `render` in one of two shapes:
 *   1. A stored **HTML string** — when the page is published or first mounts.
 *   2. A live **ReactNode** — while being edited inline on the Puck canvas.
 *
 * Strings are sanitized before rendering; ReactNodes pass through unchanged.
 */
export interface RichValueProps {
  value: unknown;
  className?: string;
  /** The result of `richHeadings` for this same value. Render it as-is instead of sanitizing again. */
  headings?: RichHeadings | null;
}

/** Sanitized HTML with heading ids added, and the ids that were added. */
type RichHeadings = { html: string; ids: string[] };

/** The part of a heading's text an anchor id is made from: letters, digits and single dashes. */
export function tocSlug(text: string): string {
  return text.toLowerCase().replace(/&[a-z0-9#]+;/g, " ").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

/**
 * Sanitizes `value` and gives each `<h2>` and `<h3>` `id="<prefix>-<slug>"` from the heading's own text, replacing any
 * authored id. A repeated heading gets -2, -3, and a heading with no letters or digits gets none.
 */
function sanitizeWithHeadingIds(value: string, prefix: string, reserved: string[] = []): RichHeadings {
  const taken = new Set(reserved);
  const ids: string[] = [];
  const html = sanitizeRichtextHtml(value, {
    headingId: (tag, text) => {
      const slug = tocSlug(text);
      if ((tag !== "h2" && tag !== "h3") || !slug) return undefined;
      let id = `${prefix}-${slug}`;
      for (let n = 2; taken.has(id); n++) id = `${prefix}-${slug}-${n}`;
      taken.add(id);
      ids.push(id);
      return id;
    },
  });
  return { html, ids };
}

/** @deprecated Use `p1-rich` className directly. Removed when accordion/rich-text/tabs convert. */
export const RICH_PROSE = "p1-rich";

/**
 * Sanitizes a string value and gives its h2 and h3 headings ids (`<prefix>-<slug>`), once. Pass the result to
 * `RichValue` as `headings` and read `ids` for the links that can work. `reserved` lists ids already used
 * elsewhere in the block, so a repeated heading gets a different one. Anything but a string gives null.
 */
export function richHeadings(value: unknown, prefix: string, reserved: string[] = []) {
  return typeof value === "string" ? sanitizeWithHeadingIds(value, prefix, reserved) : null;
}

export function RichValue({ value, className, headings }: RichValueProps) {
  const cls = ["p1-rich", className].filter(Boolean).join(" ");
  if (value == null || value === "") return null;
  if (typeof value === "string") {
    return <div className={cls} dangerouslySetInnerHTML={{ __html: headings ? headings.html : sanitizeRichtextHtml(value) }} />;
  }
  return <div className={cls}>{value as React.ReactNode}</div>;
}

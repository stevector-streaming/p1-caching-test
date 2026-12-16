import { connection } from "next/server";
import { pages } from "./p1-pages";

export default pages.Page;

/** At request time, like the editor's layout (see ../layout.tsx). */
export async function generateMetadata(props: Parameters<typeof pages.generateMetadata>[0]) {
  await connection();
  return pages.generateMetadata(props);
}

/**
 * Was `dynamic = "force-dynamic"`, which Cache Components rejects. The editor
 * renders at request time from its layout (see ../layout.tsx).
 */
export const instant = false;

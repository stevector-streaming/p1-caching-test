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
 * renders at request time because of connection() (see ../layout.tsx);
 * `instant = false` only tells Next's instant-navigation check, which runs in
 * development, that this page waits on it by design.
 */
export const instant = false;

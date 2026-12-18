import "@puckeditor/core/puck.css";
import { connection } from "next/server";
import { pages } from "./[[...p1]]/p1-pages";

// The editor renders from this layout, NOT the page. The (editor) group is a
// static segment, so this layout survives navigation between /p1/<pageA> and
// /p1/<pageB> — a layout inside [[...p1]] would remount on every switch, since
// Next keys segment cache nodes by param value.
//
// Scoping the layout to the (editor) group (instead of app/p1/layout.tsx) is
// what keeps the editor off sibling routes: a future page like /p1/settings
// lives outside the group and never renders the editor. Add such pages as
// siblings of (editor), not inside it.
//
// The editor is per-user and interactive, so it renders at request time:
// connection() is Cache Components' replacement for `dynamic = "force-dynamic"`.
// It waits outside any Suspense boundary, and `instant = false` tells Next's
// instant-navigation check (run in development) that the wait is intended.
export const instant = false;

export default async function EditorLayout(props: Parameters<typeof pages.Layout>[0]) {
  await connection();
  return pages.Layout(props);
}

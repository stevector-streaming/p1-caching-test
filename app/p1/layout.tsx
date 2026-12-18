import "../styles.css";
import { HtmlShell } from "../../move-to-SDK/html-shell";

/** Root layout for the editor and its auth and API routes. */
export default function EditorRootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <HtmlShell lang="en">{children}</HtmlShell>;
}

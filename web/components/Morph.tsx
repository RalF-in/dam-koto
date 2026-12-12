import { ViewTransition } from "react";

/** Names a product photo so it morphs between a list and the product page on navigation. */
export default function Morph({ id, children }: { id: string; children: React.ReactElement }) {
  return <ViewTransition name={`pic-${id}`} share="morph" default="none">{children}</ViewTransition>;
}

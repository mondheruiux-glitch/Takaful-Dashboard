import { useRouter } from "next/navigation";
import type { MouseEvent } from "react";

/** Controls inside a row keep their own behaviour; a click on them must not also open the row. */
const INTERACTIVE = "a,button,input,select,textarea,label,[role=checkbox],[role=combobox]";

export function isInteractiveTarget(event: MouseEvent<HTMLElement>): boolean {
  return (event.target as HTMLElement).closest(INTERACTIVE) !== null;
}

/** Returns a click handler that opens `href` when the row itself (not a control inside it) is clicked. */
export function useRowNavigate() {
  const router = useRouter();
  return (href: string) => (event: MouseEvent<HTMLElement>) => {
    if (isInteractiveTarget(event)) return;
    router.push(href);
  };
}

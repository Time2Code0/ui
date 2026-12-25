"use client";

import { useLayoutEffect, useState } from "react";
import { createPortal } from "react-dom";

interface PortalProps extends React.ComponentPropsWithRef<"div"> {
  container?: Element | DocumentFragment | null;
}

export function Portal({ container: containerProp, ...props }: PortalProps) {
  const [mounted, setMounted] = useState(false);
  useLayoutEffect(() => {
    // oxlint-disable-next-line react/set-state-in-effect -- mount detection keeps the portal out of the server output
    setMounted(true);
  }, []);

  const container = containerProp ?? (mounted ? document.body : null);

  return container === null
    ? null
    : createPortal(<div {...props} />, container);
}

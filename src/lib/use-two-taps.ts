import { useState } from "react";

/** Guards an action that is awkward to take back: the first tap asks, the second runs it. */
export function useTwoTaps(run: () => void) {
  const [asking, setAsking] = useState(false);
  return {
    asking,
    onClick() {
      setAsking(!asking);
      if (asking) run();
    },
    /** Looking away takes the question back. */
    onBlur: () => setAsking(false),
  };
}

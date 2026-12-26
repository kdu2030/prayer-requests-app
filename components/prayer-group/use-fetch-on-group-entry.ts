import { usePathname } from "expo-router";
import * as React from "react";

export const useFetchOnGroupEntry = (
  fetchFunction: () => void,
  groupPath: string,
) => {
  const pathname = usePathname();

  const previousPathNameRef = React.useRef<string | undefined>(undefined);

  React.useEffect(() => {
    const previousPath = previousPathNameRef.current;

    const wasInGroup = previousPath?.startsWith(groupPath) ?? false;
    const isCurrentlyInGroup = pathname.startsWith(groupPath);

    if (!wasInGroup && isCurrentlyInGroup) {
      fetchFunction();
    }

    previousPathNameRef.current = pathname;
  }, [fetchFunction, groupPath, pathname]);
};

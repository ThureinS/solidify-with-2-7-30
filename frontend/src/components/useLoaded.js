import { useEffect, useState } from 'react';

// Loads something once when a page opens. load must stay the same function
// between two renders (useCallback).
export default function useLoaded(load) {
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let isCurrent = true;
    setError(null);
    load()
      .then((loaded) => isCurrent && setData(loaded))
      .catch((err) => isCurrent && setError(err));
    return () => {
      isCurrent = false;
    };
  }, [load, attempt]);

  return { data, setData, error, tryAgain: () => setAttempt((count) => count + 1) };
}

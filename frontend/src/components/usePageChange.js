import { useEffect, useLayoutEffect, useRef } from 'react';
import { useLocation, useNavigationType } from 'react-router-dom';

// What a browser does by itself when it opens a new page, for the demo and for
// the signed-in app. notes: every action changes them; undefined until they
// are loaded.
export default function usePageChange(dispatch, notes) {
  const { pathname } = useLocation();
  const navigationType = useNavigationType();
  const lastPathname = useRef(pathname);

  // Before the new page is painted: clear the old message and start at the
  // top. After "back" (POP) the browser itself returns to the old place.
  useLayoutEffect(() => {
    if (lastPathname.current === pathname) return;
    lastPathname.current = pathname;
    if (notes) dispatch({ type: 'changePage' });
    if (navigationType !== 'POP') window.scrollTo(0, 0);
  }, [pathname, navigationType, dispatch, notes]);

  // When the control with the focus is gone (a link to another page, "Delete"),
  // the keyboard goes on from the page and not from the top of the window.
  const isFirstRender = useRef(true);
  useEffect(() => {
    if (!isFirstRender.current && document.activeElement === document.body) {
      // No page yet while an unknown address is on its way to Today.
      document.querySelector('.solidify main')?.focus({ preventScroll: true });
    }
    isFirstRender.current = false;
  }, [pathname, notes]);
}

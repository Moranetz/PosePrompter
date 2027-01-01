import { useState, useCallback, useRef } from 'react';

const MAX_HISTORY = 50;

/**
 * Generic undo/redo hook for any state value.
 * Returns [state, setState, { undo, redo, canUndo, canRedo }]
 */
export default function useUndoRedo(initialState) {
  const [state, setStateInternal] = useState(initialState);
  const historyRef = useRef([JSON.parse(JSON.stringify(initialState))]);
  const indexRef = useRef(0);

  const current = useRef(initialState);

  const show = (value) => { current.current = value; setStateInternal(value); return value; };

  const setState = useCallback((updater) => {
    const prev = current.current;
    const next = typeof updater === 'function' ? updater(prev) : updater;
    if (Object.is(next, prev)) return;   // nothing changed, so there's nothing to undo
    const history = historyRef.current;
    // A new choice replaces anything that was undone.
    history.splice(indexRef.current + 1);
    history.push(JSON.parse(JSON.stringify(next)));
    if (history.length > MAX_HISTORY) history.shift();
    else indexRef.current++;
    show(next);
  }, []);

  const undo = useCallback(() => {
    if (indexRef.current > 0) {
      indexRef.current--;
      const prev = JSON.parse(JSON.stringify(historyRef.current[indexRef.current]));
      return show(prev);
    }
    return null;
  }, []);

  const redo = useCallback(() => {
    if (indexRef.current < historyRef.current.length - 1) {
      indexRef.current++;
      const next = JSON.parse(JSON.stringify(historyRef.current[indexRef.current]));
      return show(next);
    }
    return null;
  }, []);

  const canUndo = indexRef.current > 0;
  const canRedo = indexRef.current < historyRef.current.length - 1;

  return [state, setState, { undo, redo, canUndo, canRedo }];
}

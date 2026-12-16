const IS_APPLE =
  typeof navigator !== 'undefined' && /Mac|iPhone|iPad|iPod/i.test(navigator.userAgentData?.platform || navigator.platform || '');

/** Label for the search shortcut (Cmd+K on Apple devices, Ctrl+K elsewhere). */
export const SEARCH_SHORTCUT_LABEL = IS_APPLE ? '⌘ K' : 'Ctrl K';

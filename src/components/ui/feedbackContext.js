import { createContext, useContext } from 'react';

export const FeedbackContext = createContext(null);

/** Toasts and confirm dialogs: `{ toast, dismiss, confirm }`. */
export function useFeedback() {
  const context = useContext(FeedbackContext);
  if (!context) throw new Error('useFeedback must be used inside <FeedbackProvider>');
  return context;
}

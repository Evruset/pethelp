import { useEffect, useReducer } from 'react';

// Anchor the server interval to this response, including time spent in the query cache.
export function useCancellationDeadline(detail: {
  state?: string;
  serverNow?: string;
  cancellation: { cancellationDeadlineAt?: string | null };
} | undefined, receivedAt: number) {
  const [, refresh] = useReducer((n: number) => n + 1, 0);
  const deadline = detail?.cancellation.cancellationDeadlineAt;
  const applies = detail?.state === 'CONFIRMED' || detail?.state === 'MANUAL_CONFIRM_PENDING';
  // Exactly one hour before the visit is allowed. Pending requests expire at the deadline.
  const firstBlockedAt = applies && deadline && detail?.serverNow
    ? receivedAt + (Date.parse(deadline) - Date.parse(detail.serverNow)) + (detail.state === 'CONFIRMED' ? 1 : 0)
    : Infinity;
  useEffect(() => {
    if (!Number.isFinite(firstBlockedAt)) return;
    let timer: ReturnType<typeof setTimeout>;
    const check = () => {
      const left = firstBlockedAt - Date.now();
      if (left > 0) timer = setTimeout(check, Math.min(left, 2_147_483_647));
      else refresh();
    };
    check();
    return () => clearTimeout(timer);
  }, [firstBlockedAt]);
  // Recheck on submit even if the OS suspended the timer in the background.
  return () => Date.now() >= firstBlockedAt;
}

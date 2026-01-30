export interface TimeoutController {
  abortController: AbortController;
  cleanup: () => void;
}

export function createTimeoutController(timeoutMs: number): TimeoutController {
  const abortController = new AbortController();
  
  const timeoutId = setTimeout(() => {
    abortController.abort();
  }, timeoutMs);

  const cleanup = () => {
    clearTimeout(timeoutId);
  };

  return {
    abortController,
    cleanup
  };
}

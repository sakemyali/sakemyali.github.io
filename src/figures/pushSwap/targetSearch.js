function runWorker(makeWorker, initial, onFound) {
  let worker;
  function cancel() {
    if (!worker) return;
    worker.onmessage = null;
    worker.onerror = null;
    worker.onmessageerror = null;
    worker.terminate();
    worker = null;
  }

  function receive({ data }) {
    if (!worker) return;
    cancel();
    if (Array.isArray(data)) onFound(data);
  }

  try {
    worker = makeWorker();
    worker.onmessage = receive;
    worker.onerror = cancel;
    worker.onmessageerror = cancel;
    worker.postMessage(initial);
  } catch {
    cancel();
  }
  return cancel;
}

export function createTargetSearch(makeWorker, capacity) {
  const completed = new Map();
  return function search(initial, onFound) {
    const key = initial.join();
    if (completed.has(key)) {
      onFound(completed.get(key));
      return;
    }
    return runWorker(makeWorker, initial, (moves) => {
      completed.set(key, moves);
      if (completed.size > capacity) completed.delete(completed.keys().next().value);
      onFound(moves);
    });
  };
}

const READ_DEADLINE_MS = 10_000;

export async function readBoundedText(request: Request, maxBytes: number): Promise<string | 408 | 413> {
  const result = await readBoundedBytes(request, maxBytes, request.signal, READ_DEADLINE_MS);
  return typeof result === "number" ? result : new TextDecoder("utf-8", { fatal: true }).decode(result);
}

/** A Content-Length hint can reject early but never bypass the stream budget. */
export async function readBoundedBytes(
  input: Request | Response, maxBytes: number, signal: AbortSignal | undefined, timeoutMs: number,
): Promise<Uint8Array | 408 | 413> {
  const reader = input.body?.getReader();
  if (!reader) return new Uint8Array();
  const cancel = () => { void reader.cancel().catch(() => {}); };
  let interrupted = false;
  const interrupt = () => {
    interrupted = true;
    cancel();
  };
  const deadline = setTimeout(interrupt, timeoutMs);
  try {
    if (Number(input.headers.get("content-length")) > maxBytes) {
      cancel();
      return 413;
    }
    signal?.addEventListener("abort", interrupt, { once: true });
    if (signal?.aborted) interrupt();
    const bytes = new Uint8Array(maxBytes);
    let size = 0;
    while (!interrupted) {
      const { done, value } = await reader.read();
      if (interrupted) break;
      if (done) return bytes.subarray(0, size);
      if (value.byteLength > bytes.length - size) {
        cancel();
        return 413;
      }
      bytes.set(value, size);
      size += value.byteLength;
    }
    return 408;
  } finally {
    clearTimeout(deadline);
    signal?.removeEventListener("abort", interrupt);
    reader.releaseLock();
  }
}

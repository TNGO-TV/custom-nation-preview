const READ_DEADLINE_MS = 10_000;

/** A Content-Length hint can reject early but never bypass the stream budget. */
export async function readBoundedText(request: Request, maxBytes: number): Promise<string | 408 | 413> {
  const reader = request.body?.getReader();
  if (!reader) return "";
  const cancel = () => { void reader.cancel().catch(() => {}); };
  let interrupted = false;
  const interrupt = () => {
    interrupted = true;
    cancel();
  };
  const deadline = setTimeout(interrupt, READ_DEADLINE_MS);
  try {
    if (Number(request.headers.get("content-length")) > maxBytes) {
      cancel();
      return 413;
    }
    request.signal?.addEventListener("abort", interrupt, { once: true });
    if (request.signal?.aborted) interrupt();
    const bytes = new Uint8Array(maxBytes);
    let size = 0;
    while (!interrupted) {
      const { done, value } = await reader.read();
      if (interrupted) break;
      if (done) return new TextDecoder("utf-8", { fatal: true }).decode(bytes.subarray(0, size));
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
    request.signal?.removeEventListener("abort", interrupt);
    reader.releaseLock();
  }
}

// Use fetch so the access token stays out of URLs and access logs.
export async function watchChats(url: string, token: string, signal: AbortSignal, refresh: () => void) {
  const response = await fetch(url, {
    signal,
    headers: { Authorization: `Bearer ${token}`, Accept: "text/event-stream" },
  });
  if (!response.ok || !response.body) {
    await response.body?.cancel();
    throw new Error("Chat stream unavailable");
  }
  const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
  let pending = "";
  try {
    while (!signal.aborted) {
      const { value, done } = await reader.read();
      if (done) break;
      const lines = (pending + value).split("\n");
      pending = lines.pop() ?? "";
      if (lines.some(line => line.trim() === "data: refresh")) refresh();
    }
  } finally {
    await reader.cancel();
  }
}

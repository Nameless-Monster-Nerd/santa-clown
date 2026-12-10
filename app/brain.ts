// Loads and calls the in-browser model (WebLLM on WebGPU). No server, no API key.
import type { ChatCompletionMessageParam, WebWorkerMLCEngine } from "@mlc-ai/web-llm";

export const MODEL = "Llama-3.2-1B-Instruct-q4f16_1-MLC";
export const MODEL_LABEL = "Llama 3.2 1B";
export const DOWNLOAD_SIZE = "about 880 MB";

type GPU = { requestAdapter(): Promise<unknown | null> };

let engine: Promise<WebWorkerMLCEngine> | null = null;

export function wake(onProgress: (fraction: number, text: string) => void) {
  engine ??= (async () => {
    const gpu = (navigator as Navigator & { gpu?: GPU }).gpu;
    if (!gpu || !(await gpu.requestAdapter())) {
      throw new Error("This browser can't run the model (no WebGPU). Try desktop Chrome or Edge.");
    }
    const { CreateWebWorkerMLCEngine } = await import("@mlc-ai/web-llm");
    const worker = new Worker(new URL("./brain.worker.ts", import.meta.url), { type: "module" });
    return CreateWebWorkerMLCEngine(worker, MODEL, {
      initProgressCallback: (r) => onProgress(r.progress, r.text),
    });
  })().catch((e) => {
    engine = null;
    throw e;
  });
  return engine;
}

/** Streams Santa's reply. Calls `onText` with the full text so far. */
export async function talk(
  messages: ChatCompletionMessageParam[],
  onText: (text: string) => void,
) {
  if (!engine) throw new Error("The model isn't loaded.");
  const llm = await engine;
  const stream = await llm.chat.completions.create({
    messages,
    stream: true,
    temperature: 0.9,
    top_p: 0.95,
    max_tokens: 90,
  });
  let text = "";
  let enough = false;
  for await (const chunk of stream) {
    if (enough) continue;
    text += chunk.choices[0]?.delta.content ?? "";
    // Three full sentences is plenty: stop the model early.
    if ((tidy(text).match(/[^.!?]+[.!?]+/g) ?? []).length > 3) {
      enough = true;
      llm.interruptGenerate();
    }
    onText(shorten(tidy(text), true));
  }
  return shorten(tidy(text));
}

/** Keep the first three full sentences, and drop a sentence cut off mid-way. */
export function shorten(text: string, streaming = false) {
  const sentences = text.match(/[^.!?]+[.!?]+["')\]]*/g);
  if (!sentences || (streaming && sentences.length < 3)) return text;
  return sentences.slice(0, 3).join("").trim();
}

/** Small models love stage directions and emoji. Strip them. */
export function tidy(text: string) {
  return text
    .replace(/\*[^*]*\*?/g, "")
    .replace(/\([^)]*\)?/g, "")
    .replace(/\[[^\]]*\]?/g, "")
    .replace(/\s+([.,!?])/g, "$1")
    .replace(/([.!?]),\s*\./g, "$1")
    .replace(/[\p{Extended_Pictographic}‍️]/gu, "")
    .replace(/^\s*(?:santa(?: clown)?\s*:)\s*/i, "")
    .replace(/\s{2,}/g, " ")
    .trim();
}

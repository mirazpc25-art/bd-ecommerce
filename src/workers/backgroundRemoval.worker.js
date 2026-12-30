import { AutoModel, AutoProcessor, RawImage } from "@huggingface/transformers";

let aiPromise;

async function loadAI(forceCpu = false) {
  if (!aiPromise) {
    aiPromise = (async () => {
      const modelId = "vikasghodke/bg-remover-512";
      let canUseGpu = false;
      try {
        canUseGpu = !forceCpu && !!(self.navigator?.gpu && await self.navigator.gpu.requestAdapter());
      } catch {}
      if (canUseGpu) {
        try {
          self.postMessage({ type: "status", text: "দ্রুত GPU AI মডেল প্রস্তুত হচ্ছে…" });
          const [model, processor] = await Promise.all([
            AutoModel.from_pretrained(modelId, { device: "webgpu", dtype: "fp16" }),
            AutoProcessor.from_pretrained(modelId)
          ]);
          return { model, processor, device: "webgpu" };
        } catch (error) {
          console.warn("Background remover WebGPU unavailable; using WASM.", error);
        }
      }
      self.postMessage({ type: "status", text: "হালকা CPU AI মডেল প্রস্তুত হচ্ছে…" });
      const [model, processor] = await Promise.all([
        AutoModel.from_pretrained(modelId, { device: "wasm", dtype: "q8" }),
        AutoProcessor.from_pretrained(modelId)
      ]);
      return { model, processor, device: "wasm" };
    })().catch(error => {
      aiPromise = null;
      throw error;
    });
  }
  return aiPromise;
}

self.onmessage = async event => {
  if (event.data?.type !== "process") return;
  try {
    self.postMessage({ type: "status", text: "ছবির বিষয়বস্তু শনাক্ত করা হচ্ছে…" });
    const ai = await loadAI();
    const source = await RawImage.fromBlob(event.data.file);
    const { pixel_values } = await ai.processor(source);
    let output;
    try {
      ({ output_image: output } = await ai.model({ input_image: pixel_values }));
    } catch (error) {
      if (ai.device !== "webgpu") throw error;
      aiPromise = null;
      self.postMessage({ type: "status", text: "GPU-তে সমস্যা হয়েছে; CPU-তে আবার চেষ্টা করা হচ্ছে…" });
      const cpu = await loadAI(true);
      const input = await cpu.processor(source);
      ({ output_image: output } = await cpu.model({ input_image: input.pixel_values }));
    }
    self.postMessage({ type: "status", text: "স্বচ্ছ ব্যাকগ্রাউন্ড তৈরি হচ্ছে…" });
    const mask = await RawImage.fromTensor(output[0].sigmoid().mul(255).to("uint8")).resize(source.width, source.height);
    const data = new Uint8Array(mask.data);
    self.postMessage({ type: "result", width: mask.width, height: mask.height, data: data.buffer }, [data.buffer]);
  } catch (error) {
    self.postMessage({ type: "error", message: error?.message || "AI processing failed." });
  }
};

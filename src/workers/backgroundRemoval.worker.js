import { AutoModel, AutoProcessor, RawImage } from "@huggingface/transformers";

let aiPromise;

function postStatus(text) {
  self.postMessage({ type: "status", text });
}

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
          postStatus("দ্রুত GPU AI মডেল প্রস্তুত হচ্ছে…");
          const [model, processor] = await Promise.all([
            AutoModel.from_pretrained(modelId, { device: "webgpu", dtype: "fp16" }),
            AutoProcessor.from_pretrained(modelId)
          ]);
          return { model, processor, device: "webgpu" };
        } catch (error) {
          console.warn("Background remover WebGPU unavailable; using WASM.", error);
        }
      }
      postStatus("হালকা CPU AI মডেল প্রস্তুত হচ্ছে…");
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

async function optimizeInput(file) {
  const bitmap = await createImageBitmap(file);
  try {
    const scale = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height));
    if (scale === 1) return bitmap;
    const canvas = new OffscreenCanvas(
      Math.max(1, Math.round(bitmap.width * scale)),
      Math.max(1, Math.round(bitmap.height * scale))
    );
    const context = canvas.getContext("2d");
    if (!context) throw new Error("ছবি প্রস্তুত করা যায়নি।");
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const optimized = await canvas.convertToBlob({ type: file.type === "image/png" ? "image/png" : "image/jpeg", quality: 0.9 });
    bitmap.close();
    return await createImageBitmap(optimized);
  } catch (error) {
    bitmap.close?.();
    throw error;
  }
}

async function createTransparentPng(file, mask) {
  const bitmap = await createImageBitmap(file);
  try {
    const scale = Math.min(1, 4096 / Math.max(bitmap.width, bitmap.height));
    const width = Math.max(1, Math.round(bitmap.width * scale));
    const height = Math.max(1, Math.round(bitmap.height * scale));
    const canvas = new OffscreenCanvas(width, height);
    const context = canvas.getContext("2d", { willReadFrequently: true });
    if (!context || !mask?.data || !mask.width || !mask.height || mask.data.length < mask.width * mask.height) {
      throw new Error("AI returned an invalid foreground mask.");
    }
    context.drawImage(bitmap, 0, 0, width, height);

    const maskCanvas = new OffscreenCanvas(mask.width, mask.height);
    const maskContext = maskCanvas.getContext("2d");
    if (!maskContext) throw new Error("Could not prepare the foreground mask.");
    const maskPixels = maskContext.createImageData(mask.width, mask.height);
    for (let i = 0, p = 0; i < mask.width * mask.height; i++, p += 4) {
      const alpha = mask.data[i];
      maskPixels.data[p] = maskPixels.data[p + 1] = maskPixels.data[p + 2] = alpha;
      maskPixels.data[p + 3] = 255;
    }
    maskContext.putImageData(maskPixels, 0, 0);

    const scaledMask = new OffscreenCanvas(width, height);
    const scaledContext = scaledMask.getContext("2d", { willReadFrequently: true });
    if (!scaledContext) throw new Error("Could not resize the foreground mask.");
    scaledContext.imageSmoothingEnabled = true;
    scaledContext.imageSmoothingQuality = "high";
    scaledContext.drawImage(maskCanvas, 0, 0, width, height);

    const alphaPixels = scaledContext.getImageData(0, 0, width, height).data;
    const pixels = context.getImageData(0, 0, width, height);
    for (let i = 0, p = 0; i < width * height; i++, p += 4) {
      const alpha = alphaPixels[p];
      pixels.data[p + 3] = alpha < 22 ? 0 : alpha;
    }
    context.putImageData(pixels, 0, 0);
    const blob = await canvas.convertToBlob({ type: "image/png" });
    maskCanvas.width = maskCanvas.height = 0;
    scaledMask.width = scaledMask.height = 0;
    canvas.width = canvas.height = 0;
    return blob;
  } finally {
    bitmap.close?.();
  }
}

self.onmessage = async event => {
  if (event.data?.type !== "process") return;
  try {
    postStatus("AI Worker-এ ছবি প্রস্তুত হচ্ছে…");
    const file = event.data.file;
    const source = await optimizeInput(file);
    const ai = await loadAI();
    postStatus("ছবির বিষয়বস্তু শনাক্ত করা হচ্ছে…");
    const { pixel_values } = await ai.processor(source);
    let output;
    try {
      ({ output_image: output } = await ai.model({ input_image: pixel_values }));
    } catch (error) {
      if (ai.device !== "webgpu") throw error;
      aiPromise = null;
      postStatus("GPU-তে সমস্যা হয়েছে; CPU-তে আবার চেষ্টা করা হচ্ছে…");
      const cpu = await loadAI(true);
      const input = await cpu.processor(source);
      ({ output_image: output } = await cpu.model({ input_image: input.pixel_values }));
    }
    source.close?.();
    postStatus("মূল ছবির রেজোলিউশনে স্বচ্ছ PNG তৈরি হচ্ছে…");
    const mask = await RawImage.fromTensor(output[0].sigmoid().mul(255).to("uint8"));
    const blob = await createTransparentPng(file, {
      width: mask.width,
      height: mask.height,
      data: new Uint8Array(mask.data)
    });
    const buffer = await blob.arrayBuffer();
    self.postMessage({ type: "result", data: buffer }, [buffer]);
  } catch (error) {
    self.postMessage({ type: "error", message: error?.message || "AI processing failed." });
  }
};
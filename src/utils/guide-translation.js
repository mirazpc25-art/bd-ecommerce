const CACHE_KEY = "dp-guide-translation-cache-v1";
const memoryCache = new Map();
const BENGALI_RE = /[\u0980-\u09FF]/;

function readCache() {
  try { return JSON.parse(localStorage.getItem(CACHE_KEY) || "{}"); } catch { return {}; }
}

function writeCache(cache) {
  try {
    const entries = Object.entries(cache).slice(-1200);
    localStorage.setItem(CACHE_KEY, JSON.stringify(Object.fromEntries(entries)));
  } catch { /* Translation still works without persistent cache. */ }
}

async function translateBatch(texts) {
  const separator = "\n<<<DP_TRANSLATION_ITEM>>>\n";
  const joined = texts.join(separator);
  const params = new URLSearchParams({ client: "gtx", sl: "bn", tl: "en", dt: "t", q: joined });
  const response = await fetch("https://translate.googleapis.com/translate_a/single?" + params.toString());
  if (!response.ok) throw new Error("Translation service unavailable");
  const payload = await response.json();
  const translated = (payload?.[0] || []).map(part => part?.[0] || "").join("");
  const pieces = translated.split(separator);
  if (pieces.length !== texts.length) throw new Error("Translation response could not be segmented");
  return pieces;
}

export async function translateBengaliTexts(input) {
  const unique = [...new Set(input)].filter(value => typeof value === "string" && value.trim() && BENGALI_RE.test(value));
  const stored = readCache();
  const missing = unique.filter(value => !memoryCache.has(value) && !stored[value]);
  const batches = [];
  let batch = [];
  let size = 0;
  for (const value of missing) {
    if (batch.length && size + value.length > 3200) { batches.push(batch); batch = []; size = 0; }
    batch.push(value); size += value.length;
  }
  if (batch.length) batches.push(batch);
  for (const group of batches) {
    try {
      const translated = await translateBatch(group);
      group.forEach((source, index) => { memoryCache.set(source, translated[index]); stored[source] = translated[index]; });
    } catch {
      // Retry individually so one unusually formatted sentence cannot block the whole guide.
      for (const source of group) {
        try {
          const [translated] = await translateBatch([source]);
          memoryCache.set(source, translated); stored[source] = translated;
        } catch { /* Keep the original Bengali text if translation is unavailable. */ }
      }
    }
  }
  writeCache(stored);
  return Object.fromEntries(unique.map(source => [source, memoryCache.get(source) || stored[source] || source]));
}

function collectStrings(value, output = []) {
  if (typeof value === "string" && BENGALI_RE.test(value)) output.push(value);
  else if (Array.isArray(value)) value.forEach(item => collectStrings(item, output));
  else if (value && typeof value === "object") Object.entries(value).forEach(([key, item]) => {
    if (!["slug", "icon", "url", "officialUrl", "sourceUrl", "feeSourceUrl", "eligibilitySourceUrl"].includes(key)) collectStrings(item, output);
  });
  return output;
}

function replaceStrings(value, translations) {
  if (typeof value === "string") return translations[value] || value;
  if (Array.isArray(value)) return value.map(item => replaceStrings(item, translations));
  if (value && typeof value === "object") return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, replaceStrings(item, translations)]));
  return value;
}

export async function translateGuideObject(value, fields = null) {
  const source = fields ? Object.fromEntries(fields.map(field => [field, value[field]])) : value;
  const translations = await translateBengaliTexts(collectStrings(source));
  return replaceStrings(source, translations);
}

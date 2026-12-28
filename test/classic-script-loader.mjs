import fs from "node:fs";
import vm from "node:vm";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

export function loadClassicScripts(names, options = {}) {
  const originalWindow = globalThis.window;
  const originalDocument = globalThis.document;
  const originalFetch = globalThis.fetch;
  const originalLocalStorage = globalThis.localStorage;
  const originalDOMParser = globalThis.DOMParser;

  globalThis.window = options.window || {
    location: { protocol: "file:", hostname: "", origin: "null" },
  };
  globalThis.window.Agora = globalThis.window.Agora || {};
  globalThis.fetch = options.fetch || globalThis.fetch;
  globalThis.localStorage = options.localStorage;
  globalThis.DOMParser = options.DOMParser;

  for (const name of names) {
    const file = path.join(root, "js", name);
    const source = fs.readFileSync(file, "utf8");
    vm.runInThisContext(source, { filename: file });
  }

  const restore = () => {
    if (originalWindow === undefined) delete globalThis.window;
    else globalThis.window = originalWindow;
    if (originalDocument === undefined) delete globalThis.document;
    else globalThis.document = originalDocument;
    if (originalFetch === undefined) delete globalThis.fetch;
    else globalThis.fetch = originalFetch;
    if (originalLocalStorage === undefined) delete globalThis.localStorage;
    else globalThis.localStorage = originalLocalStorage;
    if (originalDOMParser === undefined) delete globalThis.DOMParser;
    else globalThis.DOMParser = originalDOMParser;
  };

  return { Agora: globalThis.window.Agora, restore };
}

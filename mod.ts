/**
 * upiqrcode - generate UPI-compatible QR codes as SVG.
 *
 * This module wraps the WebAssembly build in `./pkg` and initializes it
 * lazily, so it works in Deno, Node.js, Bun, and browsers.
 *
 * @example
 * ```ts
 * import { upiqrcode } from "@pratyay360/upiqrcode";
 *
 * const { qr, intent } = await upiqrcode({
 *   payeeVPA: "merchant@bank",
 *   payeeName: "Acme Corporation",
 *   amount: "499.00",
 * });
 * ```
 */

import init, {
  svg_qr_code as wasmSvgQrCode,
  upiqrcode as wasmUpiqrcode,
} from "./pkg/upiqrcode.js";

/** Parameters accepted by {@link upiqrcode}. */
export interface UpiqrcodeParams {
  /** Payee Virtual Payment Address, e.g. `user@upi`. Required. */
  payeeVPA?: string;
  /** Name of the recipient or merchant. Required. */
  payeeName?: string;
  /** 4-digit Merchant Category Code (MCC). */
  payeeMerchantCode?: string;
  /** Unique bank transaction reference ID. */
  transactionId?: string;
  /** Merchant reference / order ID. */
  transactionRef?: string;
  /** Short description or remark. */
  transactionNote?: string;
  /** Transaction amount, e.g. `"100.00"`. */
  amount?: string;
  /** Minimum transaction amount allowed. */
  minimumAmount?: string;
  /** 3-letter currency code. Defaults to `INR` on the payment app side. */
  currency?: string;
  /** Order URL / digital invoice URL. */
  transactionRefUrl?: string;
}

/** Result returned by {@link upiqrcode}. */
export interface UpiqrcodeResult {
  /** Complete `<svg>...</svg>` markup of the QR code. */
  qr: string;
  /** Fully-encoded UPI intent link (`upi://pay?...`). */
  intent: string;
}

const wasmUrl = new URL("./pkg/upiqrcode_bg.wasm", import.meta.url);

let initPromise: Promise<unknown> | undefined;

function ensureInitialized(): Promise<unknown> {
  initPromise ??= (async () => {
    if (wasmUrl.protocol !== "file:") {
      return init({ module_or_path: wasmUrl });
    }
    return init({ module_or_path: await readWasmFromDisk() });
  })();
  return initPromise;
}

async function readWasmFromDisk(): Promise<Uint8Array> {
  const runtime = globalThis as {
    Deno?: { readFile(path: URL): Promise<Uint8Array> };
    Bun?: { file(path: URL): { arrayBuffer(): Promise<ArrayBuffer> } };
    process?: {
      getBuiltinModule?: (
        id: string,
      ) => { readFile(path: URL): Promise<Uint8Array> } | undefined;
    };
  };
  if (runtime.Deno) {
    return runtime.Deno.readFile(wasmUrl);
  }
  if (runtime.Bun) {
    return new Uint8Array(await runtime.Bun.file(wasmUrl).arrayBuffer());
  }
  const fs = runtime.process?.getBuiltinModule?.("node:fs/promises");
  if (fs) {
    return fs.readFile(wasmUrl);
  }
  const nodeFsSpecifier = "node:fs/promises";
  const { readFile } = (await import(nodeFsSpecifier)) as {
    readFile(path: URL): Promise<Uint8Array>;
  };
  return readFile(wasmUrl);
}

/**
 * Generates a UPI payment QR code.
 *
 * @param params Payment details, see {@link UpiqrcodeParams}.
 * @returns The SVG QR code and the UPI intent URL.
 * @throws If `payeeVPA` or `payeeName` is missing or too short.
 */
export async function upiqrcode(
  params: UpiqrcodeParams,
): Promise<UpiqrcodeResult> {
  await ensureInitialized();
  return wasmUpiqrcode(params);
}

/**
 * Renders an already-built UPI intent URL as an SVG QR code.
 *
 * @param intent UPI intent link, e.g. `upi://pay?pa=user@upi&pn=Name`.
 * @returns Complete `<svg>...</svg>` markup.
 */
export async function svg_qr_code(intent: string): Promise<string> {
  await ensureInitialized();
  return wasmSvgQrCode(intent);
}

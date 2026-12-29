const DEFAULT_TRANSPORT_SECRET = "kurumbar-portal-transport-v1-2026";

export interface EncryptedEnvelope {
  _enc: 1;
  iv: string;
  tag: string;
  data: string;
}

let cachedKeyPromise: Promise<CryptoKey> | null = null;

function toBase64(bytes: Uint8Array): string {
  let binary = "";
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function fromBase64(b64: string): Uint8Array {
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function getTransportKey(): Promise<CryptoKey> {
  if (!cachedKeyPromise) {
    cachedKeyPromise = (async () => {
      const secret =
        process.env.NEXT_PUBLIC_TRANSPORT_KEY?.trim() ||
        DEFAULT_TRANSPORT_SECRET;
      const hash = await crypto.subtle.digest(
        "SHA-256",
        new TextEncoder().encode(secret),
      );
      return crypto.subtle.importKey("raw", hash, { name: "AES-GCM" }, false, [
        "encrypt",
        "decrypt",
      ]);
    })();
  }
  return cachedKeyPromise;
}

export function isEncryptedEnvelope(value: unknown): value is EncryptedEnvelope {
  if (!value || typeof value !== "object") return false;
  const candidate = value as Partial<EncryptedEnvelope>;
  return (
    candidate._enc === 1 &&
    typeof candidate.iv === "string" &&
    typeof candidate.tag === "string" &&
    typeof candidate.data === "string"
  );
}

export async function encryptPayload(payload: unknown): Promise<EncryptedEnvelope> {
  const key = await getTransportKey();
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const encoded = new TextEncoder().encode(JSON.stringify(payload ?? null));
  const cipherBuffer = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv, tagLength: 128 },
    key,
    encoded,
  );
  const combined = new Uint8Array(cipherBuffer);
  const splitIdx = combined.length - 16;
  const data = combined.slice(0, splitIdx);
  const tag = combined.slice(splitIdx);

  return {
    _enc: 1,
    iv: toBase64(iv),
    tag: toBase64(tag),
    data: toBase64(data),
  };
}

export async function decryptEnvelope<T = unknown>(
  envelope: EncryptedEnvelope,
): Promise<T> {
  const key = await getTransportKey();
  const iv = fromBase64(envelope.iv);
  const data = fromBase64(envelope.data);
  const tag = fromBase64(envelope.tag);
  const combined = new Uint8Array(data.length + tag.length);
  combined.set(data, 0);
  combined.set(tag, data.length);

  const plainBuffer = await crypto.subtle.decrypt(
    {
      name: "AES-GCM",
      iv: new Uint8Array(iv),
      tagLength: 128,
    },
    key,
    combined,
  );
  return JSON.parse(new TextDecoder().decode(plainBuffer)) as T;
}

export async function parseEncryptedResponse<T = unknown>(
  res: Response,
): Promise<T> {
  const raw = (await res.json()) as unknown;
  if (isEncryptedEnvelope(raw)) {
    return decryptEnvelope<T>(raw);
  }
  return raw as T;
}

export async function secureApiFetch(
  input: string,
  init: RequestInit = {},
): Promise<Response> {
  const headers = new Headers(init.headers);
  const hasSubtle = typeof crypto !== "undefined" && Boolean(crypto.subtle);

  if (hasSubtle) {
    headers.set("X-Encrypt-Response", "1");
    if (typeof init.body === "string" && init.body.trim().startsWith("{")) {
      try {
        const parsed = JSON.parse(init.body) as unknown;
        const envelope = await encryptPayload(parsed);
        headers.set("X-Encrypt-Payload", "1");
        if (!headers.has("Content-Type")) {
          headers.set("Content-Type", "application/json");
        }
        return fetch(input, {
          ...init,
          headers,
          body: JSON.stringify(envelope),
        });
      } catch {
        // Fallback to original body if JSON parsing fails
      }
    }
  }

  return fetch(input, {
    ...init,
    headers,
  });
}

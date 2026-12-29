import {
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
} from "@nestjs/common";
import * as crypto from "crypto";
import { Observable } from "rxjs";
import { map } from "rxjs/operators";

export interface EncryptedEnvelope {
  _enc: 1;
  iv: string;
  tag: string;
  data: string;
}

const DEFAULT_TRANSPORT_SECRET = "kurumbar-portal-transport-v1-2026";

export function deriveTransportKey(): Buffer {
  const secret =
    process.env.TRANSPORT_ENCRYPTION_KEY?.trim() || DEFAULT_TRANSPORT_SECRET;
  return crypto.createHash("sha256").update(secret, "utf8").digest();
}

export function encryptTransportPayload(payload: unknown): EncryptedEnvelope {
  const key = deriveTransportKey();
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", key, iv);
  const plaintext = Buffer.from(JSON.stringify(payload ?? null), "utf8");
  const encrypted = Buffer.concat([cipher.update(plaintext), cipher.final()]);
  const tag = cipher.getAuthTag();

  return {
    _enc: 1,
    iv: iv.toString("base64"),
    tag: tag.toString("base64"),
    data: encrypted.toString("base64"),
  };
}

export function decryptTransportEnvelope(envelope: EncryptedEnvelope): unknown {
  const key = deriveTransportKey();
  const iv = Buffer.from(envelope.iv, "base64");
  const tag = Buffer.from(envelope.tag, "base64");
  const ciphertext = Buffer.from(envelope.data, "base64");
  const decipher = crypto.createDecipheriv("aes-256-gcm", key, iv);
  decipher.setAuthTag(tag);
  const decrypted = Buffer.concat([
    decipher.update(ciphertext),
    decipher.final(),
  ]);
  return JSON.parse(decrypted.toString("utf8")) as unknown;
}

@Injectable()
export class PayloadEncryptionInterceptor implements NestInterceptor {
  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const req = context.switchToHttp().getRequest<{
      headers?: Record<string, string | string[] | undefined>;
    }>();
    const header = req?.headers?.["x-encrypt-response"];
    const shouldEncrypt =
      header === "1" || (Array.isArray(header) && header.includes("1"));

    if (!shouldEncrypt) {
      return next.handle();
    }

    return next.handle().pipe(map((data) => encryptTransportPayload(data)));
  }
}

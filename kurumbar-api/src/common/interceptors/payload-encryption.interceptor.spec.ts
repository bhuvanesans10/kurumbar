import { CallHandler, ExecutionContext } from "@nestjs/common";
import { lastValueFrom, of } from "rxjs";
import {
  decryptTransportEnvelope,
  EncryptedEnvelope,
  PayloadEncryptionInterceptor,
} from "./payload-encryption.interceptor";

describe("PayloadEncryptionInterceptor", () => {
  const interceptor = new PayloadEncryptionInterceptor();

  it("passes through plaintext when x-encrypt-response header is absent", async () => {
    const ctx = {
      switchToHttp: () => ({
        getRequest: () => ({ headers: {} }),
      }),
    } as unknown as ExecutionContext;
    const handler: CallHandler = {
      handle: () => of({ ok: true, count: 3 }),
    };

    const result = await lastValueFrom(interceptor.intercept(ctx, handler));
    expect(result).toEqual({ ok: true, count: 3 });
  });

  it("encrypts response with AES-256-GCM when x-encrypt-response=1 is set", async () => {
    const ctx = {
      switchToHttp: () => ({
        getRequest: () => ({ headers: { "x-encrypt-response": "1" } }),
      }),
    } as unknown as ExecutionContext;
    const sample = {
      member: "K. Senthil",
      mobile: "9876543210",
    };
    const handler: CallHandler = {
      handle: () => of(sample),
    };

    const envelope = (await lastValueFrom(
      interceptor.intercept(ctx, handler),
    )) as EncryptedEnvelope;

    expect(envelope._enc).toBe(1);
    expect(typeof envelope.iv).toBe("string");
    expect(typeof envelope.tag).toBe("string");
    expect(typeof envelope.data).toBe("string");
    expect(JSON.stringify(envelope)).not.toContain("9876543210");
    expect(decryptTransportEnvelope(envelope)).toEqual(sample);
  });
});

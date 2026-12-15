import { BadRequestException } from "@nestjs/common";

export const MAX_MEDIA_URL_LENGTH = 6 * 1024 * 1024; // ~6MB base64 ceiling

export interface ValidateMediaUrlOptions {
  allowPdf?: boolean;
}

export function validateMediaUrl(
  value: string | null | undefined,
  fieldName: string,
  options: ValidateMediaUrlOptions = {},
): string | null {
  const trimmed = value?.trim();
  if (!trimmed) {
    return null;
  }
  if (trimmed.length > MAX_MEDIA_URL_LENGTH) {
    throw new BadRequestException(
      `${fieldName} exceeds the maximum allowed payload size.`,
    );
  }
  // Explicitly reject protocol-relative URLs (//evil.com)
  if (trimmed.startsWith("//")) {
    throw new BadRequestException(
      `${fieldName} must not be a protocol-relative URL.`,
    );
  }

  const isDataImage =
    /^data:image\/(jpeg|jpg|png|webp|gif);base64,[A-Za-z0-9+/=]+$/i.test(
      trimmed,
    );
  const isDataPdf =
    Boolean(options.allowPdf) &&
    /^data:application\/pdf;base64,[A-Za-z0-9+/=]+$/i.test(trimmed);
  const isHttpUrl = /^https?:\/\/\S+$/i.test(trimmed);
  const isRelativePath = /^\/(?!\/)\S+$/.test(trimmed);

  if (!isDataImage && !isDataPdf && !isHttpUrl && !isRelativePath) {
    throw new BadRequestException(
      options.allowPdf
        ? `${fieldName} must be a valid image/PDF data URL or http(s)/relative path.`
        : `${fieldName} must be a valid image data URL or http(s)/relative path.`,
    );
  }
  return trimmed;
}

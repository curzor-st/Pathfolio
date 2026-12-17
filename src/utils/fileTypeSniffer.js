import { BadRequestError } from './apiError.js';
import { BucketConfigs } from '../constants/storage.js';

/**
 * Sniffs binary magic bytes from a Buffer to determine true file type and MIME type.
 * Never trusts client-supplied filenames, extensions, or Content-Type headers.
 *
 * @param {Buffer} buffer - File buffer
 * @returns {{ mimeType: string, extension: string, description: string } | null}
 */
export function sniffMimeType(buffer) {
  if (!buffer || !Buffer.isBuffer(buffer) || buffer.length < 4) {
    return null;
  }

  // 1. PDF signature: %PDF- (0x25 0x50 0x44 0x46)
  if (
    buffer[0] === 0x25 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x44 &&
    buffer[3] === 0x46
  ) {
    return {
      mimeType: 'application/pdf',
      extension: '.pdf',
      description: 'Portable Document Format (PDF)',
    };
  }

  // 2. PNG signature: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer.length >= 8 &&
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return {
      mimeType: 'image/png',
      extension: '.png',
      description: 'Portable Network Graphics (PNG)',
    };
  }

  // 3. JPEG/JPG signature: FF D8 FF
  if (
    buffer[0] === 0xff &&
    buffer[1] === 0xd8 &&
    buffer[2] === 0xff
  ) {
    return {
      mimeType: 'image/jpeg',
      extension: '.jpg',
      description: 'JPEG Image',
    };
  }

  // 4. WEBP signature: RIFF at offset 0 (0x52 0x49 0x46 0x46) and WEBP at offset 8 (0x57 0x45 0x42 0x50)
  if (
    buffer.length >= 12 &&
    buffer[0] === 0x52 &&
    buffer[1] === 0x49 &&
    buffer[2] === 0x46 &&
    buffer[3] === 0x46 &&
    buffer[8] === 0x57 &&
    buffer[9] === 0x45 &&
    buffer[10] === 0x42 &&
    buffer[11] === 0x50
  ) {
    return {
      mimeType: 'image/webp',
      extension: '.webp',
      description: 'WebP Image',
    };
  }

  // 5. GIF signature: GIF87a (47 49 46 38 37 61) or GIF89a (47 49 46 38 39 61)
  if (
    buffer.length >= 6 &&
    buffer[0] === 0x47 &&
    buffer[1] === 0x49 &&
    buffer[2] === 0x46 &&
    buffer[3] === 0x38 &&
    (buffer[4] === 0x37 || buffer[4] === 0x39) &&
    buffer[5] === 0x61
  ) {
    return {
      mimeType: 'image/gif',
      extension: '.gif',
      description: 'Graphics Interchange Format (GIF)',
    };
  }

  // 6. Dangerous Executables & Scripts Detection
  // Windows PE executable: MZ (4D 5A)
  if (buffer[0] === 0x4d && buffer[1] === 0x5a) {
    return {
      mimeType: 'application/x-dosexec',
      extension: '.exe',
      description: 'Windows Executable Binary (MZ)',
    };
  }

  // Linux ELF executable: \x7fELF (7F 45 4C 46)
  if (
    buffer[0] === 0x7f &&
    buffer[1] === 0x45 &&
    buffer[2] === 0x4c &&
    buffer[3] === 0x46
  ) {
    return {
      mimeType: 'application/x-executable',
      extension: '.elf',
      description: 'ELF Executable Binary',
    };
  }

  // Shell script: #!/
  if (
    buffer.length >= 3 &&
    buffer[0] === 0x23 &&
    buffer[1] === 0x21 &&
    buffer[2] === 0x2f
  ) {
    return {
      mimeType: 'application/x-sh',
      extension: '.sh',
      description: 'Shell Script',
    };
  }

  return null;
}

/**
 * Validates a file buffer against bucket policies, size constraints, and binary signatures.
 *
 * @param {object} params
 * @param {Buffer} params.buffer
 * @param {string} params.bucket
 * @param {string} [params.originalFilename]
 * @param {string} [params.declaredMimeType]
 * @returns {{ mimeType: string, extension: string, size: number }}
 */
export function validateBufferAgainstBucket({
  buffer,
  bucket,
  originalFilename = '',
  declaredMimeType = '',
}) {
  const config = BucketConfigs[bucket];
  if (!config) {
    throw new BadRequestError(`Invalid storage bucket "${bucket}". Supported: ${Object.keys(BucketConfigs).join(', ')}`);
  }

  if (!buffer || !Buffer.isBuffer(buffer) || buffer.length === 0) {
    throw new BadRequestError('Empty or invalid file payload provided.');
  }

  // 1. File Size Verification
  if (buffer.length > config.maxSizeBytes) {
    const maxMb = (config.maxSizeBytes / (1024 * 1024)).toFixed(1);
    const actualMb = (buffer.length / (1024 * 1024)).toFixed(2);
    throw new BadRequestError(
      `File size (${actualMb} MB) exceeds maximum allowed size of ${maxMb} MB for bucket "${bucket}".`
    );
  }

  // 2. Binary Magic Bytes Sniffing (Do not trust filename or header)
  const sniffed = sniffMimeType(buffer);

  if (!sniffed) {
    throw new BadRequestError(
      `File content inspection failed: Unrecognized or invalid file binary signature. Allowed types: ${config.allowedMimeTypes.join(', ')}.`
    );
  }

  // 3. Strict Dangerous Binary Rejection
  if (
    sniffed.mimeType === 'application/x-dosexec' ||
    sniffed.mimeType === 'application/x-executable' ||
    sniffed.mimeType === 'application/x-sh'
  ) {
    throw new BadRequestError(
      'Security violation: Executable or script binary files are strictly prohibited.'
    );
  }

  // 4. Allowed MIME Type Verification for Target Bucket
  if (!config.allowedMimeTypes.includes(sniffed.mimeType)) {
    throw new BadRequestError(
      `Invalid file content type "${sniffed.mimeType}" for bucket "${bucket}". Allowed: ${config.allowedMimeTypes.join(', ')}.`
    );
  }

  // 5. Anti-Spoofing Check: declared header vs sniffed signature
  if (
    declaredMimeType &&
    declaredMimeType !== 'application/octet-stream' &&
    declaredMimeType.toLowerCase() !== sniffed.mimeType.toLowerCase()
  ) {
    // Flag spoofing if someone disguised a PDF as an image or vice versa
    const isImageVsDoc =
      (declaredMimeType.startsWith('image/') && !sniffed.mimeType.startsWith('image/')) ||
      (declaredMimeType === 'application/pdf' && sniffed.mimeType !== 'application/pdf');

    if (isImageVsDoc) {
      throw new BadRequestError(
        `File type spoofing detected: Declared MIME type "${declaredMimeType}" does not match inspected binary signature "${sniffed.mimeType}".`
      );
    }
  }

  return {
    mimeType: sniffed.mimeType,
    extension: sniffed.extension,
    size: buffer.length,
  };
}

/**
 * Client-Side Image Compression Tool Utility
 * For resizing, converting, and compressing raw high-resolution images
 * to optimize upload speed, diminish network latency, and reduce storage limits in Firebase.
 */

export interface CompressionResult {
  compressedFile: File;
  originalSize: number; // in bytes
  compressedSize: number; // in bytes
  reductionRatio: number; // percentage (e.g. 78.4 representing 78.4% saved)
  originalWidth: number;
  originalHeight: number;
  compressedWidth: number;
  compressedHeight: number;
  durationMs: number;
}

export type CompressionPreset = "low" | "medium" | "high" | "retina";

export interface CompressionOptions {
  maxWidth?: number;
  maxHeight?: number;
  quality?: number; // 0 to 1
  mimeType?: "image/jpeg" | "image/png" | "image/webp";
}

const PRESET_CONFIGS: Record<CompressionPreset, Required<CompressionOptions>> = {
  low: {
    maxWidth: 720,
    maxHeight: 720,
    quality: 0.65,
    mimeType: "image/jpeg"
  },
  medium: {
    maxWidth: 1000,
    maxHeight: 1000,
    quality: 0.78,
    mimeType: "image/jpeg"
  },
  high: {
    maxWidth: 1200,
    maxHeight: 1200,
    quality: 0.85,
    mimeType: "image/jpeg"
  },
  retina: {
    maxWidth: 1600,
    maxHeight: 1600,
    quality: 0.90,
    mimeType: "image/jpeg"
  }
};

/**
 * Compresses an image on the client side using a modular Canvas layout.
 */
export async function compressImage(
  file: File,
  presetOrOptions: CompressionPreset | CompressionOptions = "medium"
): Promise<CompressionResult> {
  const startTime = performance.now();
  const originalSize = file.size;

  // Resolve config options
  let config: Required<CompressionOptions> = {
    maxWidth: 1000,
    maxHeight: 1000,
    quality: 0.78,
    mimeType: "image/jpeg"
  };

  if (typeof presetOrOptions === "string") {
    config = {
      ...PRESET_CONFIGS[presetOrOptions],
      // Respect user's file type if already png/webp (keep alpha channel) unless low-medium presets override to jpeg
      mimeType: file.type === "image/png" && presetOrOptions !== "low" && presetOrOptions !== "medium"
        ? "image/png" 
        : "image/jpeg"
    };
  } else {
    config = {
      maxWidth: presetOrOptions.maxWidth ?? 1000,
      maxHeight: presetOrOptions.maxHeight ?? 1000,
      quality: presetOrOptions.quality ?? 0.78,
      mimeType: (presetOrOptions.mimeType ?? (file.type === "image/png" ? "image/png" : "image/jpeg")) as any
    };
  }

  // Handle support for non-image, gifs or svgs cleanly (instant bypass)
  if (!file.type.startsWith("image/") || file.type === "image/gif" || file.type.includes("svg")) {
    return {
      compressedFile: file,
      originalSize,
      compressedSize: originalSize,
      reductionRatio: 0,
      originalWidth: 0,
      originalHeight: 0,
      compressedWidth: 0,
      compressedHeight: 0,
      durationMs: 0
    };
  }

  return new Promise<CompressionResult>((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.src = objectUrl;

    img.onload = () => {
      const originalWidth = img.width;
      const originalHeight = img.height;

      let targetWidth = originalWidth;
      let targetHeight = originalHeight;

      // Calculate new dimensions while preserving aspect ratio
      if (targetWidth > config.maxWidth || targetHeight > config.maxHeight) {
        if (targetWidth > targetHeight) {
          targetHeight = Math.round((targetHeight * config.maxWidth) / targetWidth);
          targetWidth = config.maxWidth;
        } else {
          targetWidth = Math.round((targetWidth * config.maxHeight) / targetHeight);
          targetHeight = config.maxHeight;
        }
      }

      const canvas = document.createElement("canvas");
      canvas.width = targetWidth;
      canvas.height = targetHeight;

      const ctx = canvas.getContext("2d");
      if (!ctx) {
        URL.revokeObjectURL(objectUrl);
        reject(new Error("Unable to obtain 2D rendering canvas context."));
        return;
      }

      // Draw solid canvas backing if translating to JPEG style (prevent opaque black backgrounds)
      if (config.mimeType === "image/jpeg") {
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, targetWidth, targetHeight);
      }

      ctx.drawImage(img, 0, 0, targetWidth, targetHeight);

      canvas.toBlob(
        (blob) => {
          URL.revokeObjectURL(objectUrl);

          if (!blob) {
            reject(new Error("Canvas conversion to Blob returned null."));
            return;
          }

          const fileExt = config.mimeType === "image/jpeg" ? ".jpg" : (config.mimeType === "image/png" ? ".png" : ".webp");
          const nameWithoutExt = file.name.replace(/\.[^/.]+$/, "");
          const compressedFile = new File([blob], `${nameWithoutExt}-compressed${fileExt}`, {
            type: config.mimeType,
            lastModified: Date.now()
          });

          const compressedSize = compressedFile.size;
          const reductionRatio = originalSize > compressedSize 
            ? ((originalSize - compressedSize) / originalSize) * 100 
            : 0;

          const durationMs = Math.round(performance.now() - startTime);

          resolve({
            compressedFile: originalSize > compressedSize ? compressedFile : file, // fallback to container origin if size didn't shrink
            originalSize,
            compressedSize: originalSize > compressedSize ? compressedSize : originalSize,
            reductionRatio,
            originalWidth,
            originalHeight,
            compressedWidth: originalSize > compressedSize ? targetWidth : originalWidth,
            compressedHeight: originalSize > compressedSize ? targetHeight : originalHeight,
            durationMs
          });
        },
        config.mimeType,
        config.quality
      );
    };

    img.onerror = (err) => {
      URL.revokeObjectURL(objectUrl);
      reject(err || new Error("Failed to load device image in Canvas context."));
    };
  });
}

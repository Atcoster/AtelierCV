/** Converts WebP image files to PNG in-browser so Word DOCX and PDF always receive native raster PNGs. */
export async function convertWebpToPngFile(file: File): Promise<File> {
  if (file.type !== 'image/webp' || typeof document === 'undefined') {
    return file;
  }
  return new Promise((resolve) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        canvas.width = img.naturalWidth || 512;
        canvas.height = img.naturalHeight || 512;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          URL.revokeObjectURL(objectUrl);
          resolve(file);
          return;
        }
        ctx.drawImage(img, 0, 0);
        canvas.toBlob((blob) => {
          URL.revokeObjectURL(objectUrl);
          if (!blob) {
            resolve(file);
            return;
          }
          const baseName = file.name.replace(/\.webp$/i, '') || 'portrait';
          resolve(new File([blob], `${baseName}.png`, { type: 'image/png' }));
        }, 'image/png');
      } catch {
        URL.revokeObjectURL(objectUrl);
        resolve(file);
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(file);
    };
    img.src = objectUrl;
  });
}

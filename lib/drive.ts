/**
 * Extract the Google Drive file ID from a variety of URL formats:
 *   - https://drive.google.com/file/d/FILE_ID/view?usp=sharing
 *   - https://drive.google.com/open?id=FILE_ID
 *   - https://drive.google.com/uc?id=FILE_ID
 */
export function extractDriveFileId(url: string): string | null {
  if (!url) return null;
  // /file/d/{id}/...
  const m1 = url.match(/\/file\/d\/([A-Za-z0-9_-]+)/);
  if (m1) return m1[1];
  // ?id={id} or &id={id}
  const m2 = url.match(/[?&]id=([A-Za-z0-9_-]+)/);
  if (m2) return m2[1];
  return null;
}

export function toDrivePreviewUrl(fileId: string): string {
  return `https://drive.google.com/file/d/${fileId}/preview`;
}

export function isValidDriveUrl(url: string): boolean {
  try {
    const u = new URL(url);
    if (!u.hostname.endsWith("drive.google.com")) return false;
    return extractDriveFileId(url) !== null;
  } catch {
    return false;
  }
}

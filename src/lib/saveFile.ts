import { allowBriefHide } from './lockGuard';

export function canShareFile(file: File): boolean {
  try {
    return typeof navigator.share === 'function' && navigator.canShare?.({ files: [file] }) === true;
  } catch {
    return false;
  }
}

/** Opens the system share sheet. Must be called directly from a tap. */
export async function shareFile(file: File): Promise<boolean> {
  allowBriefHide();
  try {
    await navigator.share({ files: [file] });
    return true;
  } catch {
    return false;
  }
}

export function downloadFile(file: File): void {
  const url = URL.createObjectURL(file);
  const link = document.createElement('a');
  link.href = url;
  link.download = file.name;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

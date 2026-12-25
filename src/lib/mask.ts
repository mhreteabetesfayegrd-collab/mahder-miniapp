export function maskValue(value: string): string {
  const trimmed = value.trim();
  if (!trimmed) return '';
  if (trimmed.length <= 4) {
    return '•'.repeat(trimmed.length);
  }
  const visible = trimmed.slice(-4);
  const maskedPart = trimmed.slice(0, -4).replace(/[^\s\-·]/g, '•');
  return `${maskedPart}${visible}`;
}

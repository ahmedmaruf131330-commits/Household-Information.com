import { toBengaliDigits } from './ocr.ts';

export function formatScanDateTime(isoString: string): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return isoString;
  try {
    return new Intl.DateTimeFormat('bn-BD', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    }).format(date);
  } catch {
    return date.toLocaleString();
  }
}

export function formatCountBn(count: number): string {
  return toBengaliDigits(count.toLocaleString('en-US'));
}

export function getDocumentLabel(type: 'nid' | 'birth'): string {
  return type === 'nid' ? 'জাতীয় পরিচয়পত্র (NID)' : 'জন্ম নিবন্ধন সনদ';
}

export function getDocumentShortLabel(type: 'nid' | 'birth'): string {
  return type === 'nid' ? 'NID কার্ড' : 'জন্ম নিবন্ধন';
}

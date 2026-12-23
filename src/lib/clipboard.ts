import type { DocumentType, ExtractedDocData } from '../types.ts';

export async function copyTextToClipboard(text: string): Promise<boolean> {
  if (!text) return false;
  try {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fallback below for restricted iframe or older mobile browsers
  }

  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.left = '-9999px';
    textarea.style.top = '0';
    document.body.appendChild(textarea);
    textarea.select();
    textarea.setSelectionRange(0, textarea.value.length);
    const copied = document.execCommand('copy');
    document.body.removeChild(textarea);
    return copied;
  } catch {
    return false;
  }
}

export function formatAllDocFieldsText(
  docType: DocumentType,
  data: ExtractedDocData
): string {
  const numberLabel = docType === 'nid' ? 'জাতীয় পরিচয় পত্র নং' : 'জন্ম নিবন্ধন নং';
  const lines = [
    `নাম (বাংলা): ${data.nameBn.trim() || '—'}`,
    `নাম (ইংরেজি): ${data.nameEn.trim().toUpperCase() || '—'}`,
    `পিতার নাম (বাংলা): ${data.fatherNameBn.trim() || '—'}`,
    `পিতার নাম (ইংরেজি): ${data.fatherNameEn.trim().toUpperCase() || '—'}`,
    `মাতার নাম (বাংলা): ${data.motherNameBn.trim() || '—'}`,
    `মাতার নাম (ইংরেজি): ${data.motherNameEn.trim().toUpperCase() || '—'}`,
    `জন্ম তারিখ: ${data.dateOfBirth.trim().toUpperCase() || '—'}`,
    `${numberLabel}: ${data.documentNumber.trim() || '—'}`,
  ];
  return lines.join('\n');
}

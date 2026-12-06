import type { DocumentFileContent } from '../types/user';

export const MAX_IDENTITY_DOCUMENT_BYTES = 5 * 1024 * 1024;

export const IDENTITY_DOCUMENT_ACCEPT = ['.pdf', '.jpg', '.jpeg', '.png'];

const ALLOWED_MIME_TYPES = [
  'application/pdf',
  'image/jpeg',
  'image/png',
];

const ALLOWED_EXTENSIONS = ['pdf', 'jpg', 'jpeg', 'png'];

export function resolveDocumentMimeType(file: File): string {
  if (file.type) {
    return file.type;
  }

  const extension = file.name.split('.').pop()?.toLowerCase() ?? '';

  if (extension === 'pdf') {
    return 'application/pdf';
  }

  if (extension === 'jpg' || extension === 'jpeg') {
    return 'image/jpeg';
  }

  if (extension === 'png') {
    return 'image/png';
  }

  return '';
}

export function validateIdentityDocument(file: File): string | null {
  const extension = file.name.split('.').pop()?.toLowerCase() ?? '';
  const hasAllowedType =
    ALLOWED_MIME_TYPES.includes(file.type) ||
    (file.type === '' && ALLOWED_EXTENSIONS.includes(extension));

  if (!hasAllowedType) {
    return 'Envie um arquivo PDF, JPG ou PNG.';
  }

  if (file.size > MAX_IDENTITY_DOCUMENT_BYTES) {
    return 'O documento deve ter no máximo 5 MB.';
  }

  if (file.size === 0) {
    return 'O arquivo selecionado está vazio.';
  }

  return null;
}

export function formatFileSize(bytes: number): string {
  if (!bytes || bytes < 0) {
    return '—';
  }

  if (bytes < 1024) {
    return `${bytes} B`;
  }

  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(1)} KB`;
  }

  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function readAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();

    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
        return;
      }

      reject(new Error('Não foi possível ler o arquivo selecionado.'));
    };

    reader.onerror = () => {
      reject(new Error('Não foi possível ler o arquivo selecionado.'));
    };

    reader.readAsDataURL(file);
  });
}

export async function fileToBase64(file: File): Promise<string> {
  const dataUrl = await readAsDataUrl(file);
  const separatorIndex = dataUrl.indexOf(',');

  return separatorIndex >= 0 ? dataUrl.slice(separatorIndex + 1) : '';
}

export async function fileToDataUrl(file: File): Promise<string> {
  return readAsDataUrl(file);
}

export function downloadDocumentFile(content: DocumentFileContent): void {
  const binary = window.atob(content.dataBase64);
  const bytes = new Uint8Array(binary.length);

  for (let index = 0; index < binary.length; index += 1) {
    bytes[index] = binary.charCodeAt(index);
  }

  const blob = new Blob([bytes], {
    type: content.mimeType || 'application/octet-stream',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');

  link.href = url;
  link.download = content.name || 'documento';
  link.rel = 'noopener';
  document.body.appendChild(link);
  link.click();
  link.remove();

  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

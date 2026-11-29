let inMemoryToken: string | null = null;

export function setAuthToken(token: string | null) {
  inMemoryToken = token;
}

export function getAuthToken(): string | null {
  return inMemoryToken;
}

export async function apiFetch<T = any>(url: string, options: RequestInit = {}): Promise<T> {
  const headers: Record<string, string> = {
    ...(options.headers as Record<string, string> | undefined)
  };
  if (options.body && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }
  if (inMemoryToken) {
    headers['Authorization'] = `Bearer ${inMemoryToken}`;
  }

  const res = await fetch(url, { ...options, headers });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data?.error || `Erro na requisição (${res.status})`) as Error & {
      status?: number;
      financialBlocked?: boolean;
    };
    err.status = res.status;
    err.financialBlocked = Boolean(data?.financialBlocked);
    throw err;
  }
  return data as T;
}

export type AuthorizedAttachmentResult =
  | { type: 'blob'; blobUrl: string; filename: string }
  | { type: 'external'; url: string; title: string };

export async function fetchAuthorizedAttachment(attachmentId: number): Promise<AuthorizedAttachmentResult> {
  const headers: Record<string, string> = {};
  if (inMemoryToken) {
    headers['Authorization'] = `Bearer ${inMemoryToken}`;
  }

  const res = await fetch(`/api/materials/attachment/${attachmentId}`, { headers });
  const contentType = res.headers.get('content-type') || '';

  if (!res.ok) {
    const errData = await res.json().catch(() => ({}));
    const err = new Error(errData?.error || `Acesso negado ao material (${res.status})`) as Error & {
      status?: number;
      financialBlocked?: boolean;
    };
    err.status = res.status;
    err.financialBlocked = Boolean(errData?.financialBlocked);
    throw err;
  }

  if (contentType.includes('application/json')) {
    const data = await res.json();
    if (!data?.externalUrl) {
      throw new Error('Link do material indisponível.');
    }
    return { type: 'external', url: String(data.externalUrl), title: String(data.title || 'Material') };
  }

  const blob = await res.blob();
  const blobUrl = URL.createObjectURL(blob);
  const disp = res.headers.get('content-disposition') || '';
  const match = disp.match(/filename="?([^"]+)"?/i);
  const filename = match?.[1] || 'apostila-ived.pdf';
  return { type: 'blob', blobUrl, filename };
}

export async function fetchAuthorizedLessonVideo(lessonId: number): Promise<string> {
  const headers: Record<string, string> = {};
  if (inMemoryToken) {
    headers['Authorization'] = `Bearer ${inMemoryToken}`;
  }

  const res = await fetch(`/api/materials/lesson-video/${lessonId}`, { headers });
  if (!res.ok) {
    const errData = await res.json().catch(() => ({}));
    const err = new Error(errData?.error || `Acesso negado à videoaula (${res.status})`) as Error & {
      status?: number;
      financialBlocked?: boolean;
    };
    err.status = res.status;
    err.financialBlocked = Boolean(errData?.financialBlocked);
    throw err;
  }

  const blob = await res.blob();
  return URL.createObjectURL(blob);
}

export async function fetchAuthorizedLessonVideoStreamUrl(lessonId: number): Promise<string> {
  const data = await apiFetch<{ streamUrl: string }>(`/api/materials/lesson-video/${lessonId}/ticket`, {
    method: 'POST'
  });
  return data.streamUrl;
}

export function formatBRL(cents: number): string {
  return (cents / 100).toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL'
  });
}

export function formatDateBR(dateStr: string | null | undefined): string {
  if (!dateStr) return '—';
  const clean = dateStr.slice(0, 10);
  const parts = clean.split('-');
  if (parts.length !== 3) return dateStr;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

export function getInvoiceStatusLabel(status: string): { label: string; tone: 'success' | 'warning' | 'danger' | 'neutral' } {
  switch (status) {
    case 'RECEIVED':
    case 'CONFIRMED':
      return { label: 'Pago', tone: 'success' };
    case 'OVERDUE':
      return { label: 'Atrasado', tone: 'danger' };
    case 'REFUNDED':
      return { label: 'Estornado', tone: 'neutral' };
    default:
      return { label: 'Pendente', tone: 'warning' };
  }
}

export function toEmbedVideoUrl(rawUrl: string): string {
  try {
    const u = new URL(rawUrl);
    if (u.protocol !== 'https:' && u.protocol !== 'http:') {
      return '';
    }
    if (u.hostname.includes('youtube.com')) {
      if (u.pathname.startsWith('/embed/')) return rawUrl;
      const v = u.searchParams.get('v');
      if (v) return `https://www.youtube.com/embed/${encodeURIComponent(v)}`;
    }
    if (u.hostname === 'youtu.be') {
      const id = u.pathname.replace('/', '');
      if (id) return `https://www.youtube.com/embed/${encodeURIComponent(id)}`;
    }
    if (u.hostname.includes('vimeo.com') && !u.hostname.includes('player.vimeo.com')) {
      const id = u.pathname.replace('/', '');
      if (id) return `https://player.vimeo.com/video/${encodeURIComponent(id)}`;
    }
    return rawUrl;
  } catch {
    return '';
  }
}

export function formatCpfInput(val: string): string {
  const d = val.replace(/\D/g, '').slice(0, 11);
  if (d.length <= 3) return d;
  if (d.length <= 6) return `${d.slice(0, 3)}.${d.slice(3)}`;
  if (d.length <= 9) return `${d.slice(0, 3)}.${d.slice(3, 6)}.${d.slice(6)}`;
  return `${d.slice(0, 3)}.${d.slice(3, 6)}.${d.slice(6, 9)}-${d.slice(9)}`;
}

export function formatPhoneInput(val: string): string {
  const d = val.replace(/\D/g, '').slice(0, 11);
  if (d.length <= 2) return d;
  if (d.length <= 6) return `(${d.slice(0, 2)}) ${d.slice(2)}`;
  if (d.length <= 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
  return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
}

export function formatCepInput(val: string): string {
  const d = val.replace(/\D/g, '').slice(0, 8);
  if (d.length <= 5) return d;
  return `${d.slice(0, 5)}-${d.slice(5)}`;
}

export function formatCardNumberInput(val: string): string {
  const d = val.replace(/\D/g, '').slice(0, 16);
  return d.replace(/(\d{4})(?=\d)/g, '$1 ');
}

export function formatCardExpiryInput(val: string): string {
  const d = val.replace(/\D/g, '').slice(0, 4);
  if (d.length <= 2) return d;
  return `${d.slice(0, 2)}/${d.slice(2)}`;
}

export function detectCardBrandLabel(val: string): string {
  const d = val.replace(/\D/g, '');
  if (!d) return '';
  if (/^4/.test(d)) return 'Visa';
  if (/^(5[1-5]|2[2-7])/.test(d)) return 'Mastercard';
  if (/^(4011|4312|4389|4514|4576|5041|5066|5090|6277|6362|6363|6504|6505|6516|6550)/.test(d)) return 'Elo';
  if (/^3[47]/.test(d)) return 'Amex';
  if (/^(606282|3841)/.test(d)) return 'Hipercard';
  return 'Cartão';
}

export function getBillingTypeLabel(billingType: string, cardInstallments?: number): string {
  switch (billingType) {
    case 'PIX':
      return 'Pix QR Code';
    case 'DEBIT_CARD':
      return 'Cartão de Débito';
    case 'CREDIT_CARD':
      if (cardInstallments && cardInstallments > 1) {
        return `Crédito ${cardInstallments}x`;
      }
      return 'Crédito à Vista';
    case 'BOLETO':
      return 'Boleto Bancário';
    default:
      return billingType;
  }
}


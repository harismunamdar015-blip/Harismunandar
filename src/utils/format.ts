export function formatRupiah(amount: number): string {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatDateTime(value: string | Date): string {
  const date = typeof value === 'string' ? new Date(value) : value;
  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

export const ORDER_STATUS_META: Record<
  string,
  { label: string; colorClass: string }
> = {
  pending: {
    label: 'Menunggu Konfirmasi',
    colorClass: 'text-amber-700 bg-amber-50 border-amber-200',
  },
  accepted: {
    label: 'Diterima',
    colorClass: 'text-sky-700 bg-sky-50 border-sky-200',
  },
  preparing: {
    label: 'Sedang Diproses',
    colorClass: 'text-orange-700 bg-orange-50 border-orange-200',
  },
  ready: {
    label: 'Siap Disajikan',
    colorClass: 'text-emerald-700 bg-emerald-50 border-emerald-200',
  },
  completed: {
    label: 'Selesai',
    colorClass: 'text-neutral-800 bg-neutral-100 border-neutral-300',
  },
  rejected: {
    label: 'Ditolak',
    colorClass: 'text-red-700 bg-red-50 border-red-200',
  },
  cancelled: {
    label: 'Dibatalkan',
    colorClass: 'text-red-700 bg-red-50 border-red-200',
  },
};

export const PAYMENT_STATUS_META: Record<
  string,
  { label: string; colorClass: string }
> = {
  pending: {
    label: 'Belum Dibayar (Menunggu Gateway)',
    colorClass: 'text-amber-700 bg-amber-50 border-amber-200',
  },
  awaiting_verification: {
    label: 'Menunggu Verifikasi Transfer',
    colorClass: 'text-amber-700 bg-amber-50 border-amber-200',
  },
  confirmed: {
    label: 'Terkonfirmasi Lunas',
    colorClass: 'text-emerald-700 bg-emerald-50 border-emerald-200',
  },
  failed: {
    label: 'Pembayaran Gagal',
    colorClass: 'text-red-700 bg-red-50 border-red-200',
  },
};

export const ORDER_TYPE_LABELS: Record<string, string> = {
  dine_in: 'Makan di Tempat',
  takeaway: 'Takeaway',
  delivery: 'Pesan Antar',
};

export const PAYMENT_METHOD_LABELS: Record<string, string> = {
  cash: 'Tunai',
  bank_transfer: 'Transfer Bank',
  qris: 'QRIS',
};

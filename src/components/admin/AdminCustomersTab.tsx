import { useCallback, useEffect, useState } from 'react';
import { History, Search, X } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import type { CustomerSummary, OrderRecord } from '../../types/restoku';
import {
  ORDER_STATUS_META,
  formatDateTime,
  formatRupiah,
} from '../../utils/format';

export function AdminCustomersTab() {
  const { getIdToken } = useAuth();
  const [customers, setCustomers] = useState<CustomerSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');

  const [selectedCustomer, setSelectedCustomer] = useState<CustomerSummary | null>(null);
  const [customerOrders, setCustomerOrders] = useState<OrderRecord[]>([]);
  const [loadingOrders, setLoadingOrders] = useState(false);

  const fetchCustomers = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const token = await getIdToken();
      const res = await fetch('/api/admin/customers', {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal memuat daftar pelanggan.');
      setCustomers(data.customers || []);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Gagal memuat pelanggan.');
    } finally {
      setLoading(false);
    }
  }, [getIdToken]);

  useEffect(() => {
    fetchCustomers();
  }, [fetchCustomers]);

  const handleViewHistory = async (customer: CustomerSummary) => {
    setSelectedCustomer(customer);
    setLoadingOrders(true);
    try {
      const token = await getIdToken();
      const res = await fetch(`/api/admin/customers/${customer.id}/orders`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      setCustomerOrders(data.orders || []);
    } catch {
      setCustomerOrders([]);
    } finally {
      setLoadingOrders(false);
    }
  };

  const filtered = customers.filter((c) => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      c.name.toLowerCase().includes(q) ||
      c.email.toLowerCase().includes(q) ||
      c.phone.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-xl font-bold text-neutral-950">
          Manajemen Pelanggan
        </h2>
        <p className="text-xs text-neutral-500 mt-0.5">
          Informasi pelanggan, total transaksi, dan riwayat pesanan masing-masing akun.
        </p>
      </div>

      <div className="relative max-w-sm">
        <Search className="w-4 h-4 text-neutral-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Cari nama, email, atau nomor HP..."
          className="w-full pl-10 pr-4 py-2 rounded-xl bg-white border border-neutral-300 text-sm focus:outline-none focus:border-orange-500"
        />
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700">
          {error}
        </div>
      )}

      <div className="bg-white rounded-2xl border border-neutral-200 overflow-hidden">
        {loading ? (
          <div className="p-6 space-y-3">
            {[1, 2, 3].map((n) => (
              <div key={n} className="h-14 bg-neutral-100 rounded-xl animate-pulse" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="p-10 text-center text-sm text-neutral-500">
            Tidak ada pelanggan ditemukan.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-neutral-200 bg-neutral-50 text-xs font-semibold text-neutral-600">
                  <th className="py-3 px-4">Pelanggan</th>
                  <th className="py-3 px-4">Kontak</th>
                  <th className="py-3 px-4 text-right">Pesanan</th>
                  <th className="py-3 px-4 text-right">Total Transaksi</th>
                  <th className="py-3 px-4 text-right">Riwayat</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100 text-sm">
                {filtered.map((customer) => (
                  <tr key={customer.id} className="hover:bg-neutral-50/70">
                    <td className="py-3.5 px-4">
                      <div className="font-semibold text-neutral-950">{customer.name}</div>
                      <div className="text-xs text-neutral-500">
                        {customer.role === 'admin' ? 'Admin' : 'Customer'} · Bergabung{' '}
                        {new Date(customer.createdAt).toLocaleDateString('id-ID')}
                      </div>
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="text-xs text-neutral-800">{customer.email}</div>
                      <div className="text-xs text-neutral-500 font-mono">
                        {customer.phone || 'Belum diisi'}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono tabular-nums font-semibold">
                      {customer.totalOrders}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono tabular-nums font-bold text-neutral-950">
                      {formatRupiah(customer.totalSpent)}
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => handleViewHistory(customer)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-neutral-300 hover:bg-neutral-100 text-xs font-semibold text-neutral-800 cursor-pointer"
                      >
                        <History className="w-3.5 h-3.5" />
                        <span>Riwayat</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Customer History Modal */}
      {selectedCustomer && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="w-full max-w-xl bg-white rounded-2xl border border-neutral-200 shadow-2xl overflow-hidden max-h-[85vh] flex flex-col">
            <div className="flex items-center justify-between px-6 py-4 border-b border-neutral-200">
              <div>
                <h3 className="font-display text-lg font-bold text-neutral-950">
                  Riwayat Pesanan · {selectedCustomer.name}
                </h3>
                <p className="text-xs text-neutral-500 mt-0.5">
                  {selectedCustomer.email} · {selectedCustomer.address || 'Alamat belum diatur'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedCustomer(null)}
                className="w-9 h-9 rounded-lg flex items-center justify-center text-neutral-500 hover:bg-neutral-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="overflow-y-auto p-6 space-y-3">
              {loadingOrders ? (
                <div className="h-32 bg-neutral-100 rounded-xl animate-pulse" />
              ) : customerOrders.length === 0 ? (
                <div className="p-8 text-center text-sm text-neutral-500">
                  Pelanggan ini belum memiliki riwayat pesanan.
                </div>
              ) : (
                customerOrders.map((order) => {
                  const meta = ORDER_STATUS_META[order.orderStatus] || ORDER_STATUS_META.pending;
                  return (
                    <div
                      key={order.id}
                      className="p-4 rounded-xl border border-neutral-200 space-y-2"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-mono text-xs font-bold text-neutral-950">
                          {order.orderNumber}
                        </span>
                        <span
                          className={`px-2.5 py-0.5 rounded-md border text-[11px] font-semibold ${meta.colorClass}`}
                        >
                          {meta.label}
                        </span>
                      </div>
                      <div className="text-xs text-neutral-500">
                        {formatDateTime(order.createdAt)}
                      </div>
                      <div className="text-xs text-neutral-700">
                        {order.items.map((i) => `${i.quantity}x ${i.menuName}`).join(', ')}
                      </div>
                      <div className="text-right font-mono text-sm font-bold text-orange-600 tabular-nums">
                        {formatRupiah(order.totalAmount)}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

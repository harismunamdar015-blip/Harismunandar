import React, { useEffect, useState } from 'react';
import { CheckCircle2, LogOut, ShieldCheck, UserCheck, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  onGoToAdmin?: () => void;
}

export function AuthModal({ isOpen, onClose, onGoToAdmin }: AuthModalProps) {
  const { dbUser, loading, authError, signInWithGoogle, signOutUser, updateProfile } = useAuth();
  const [submitting, setSubmitting] = useState(false);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [savedSuccess, setSavedSuccess] = useState(false);

  useEffect(() => {
    if (dbUser) {
      setName(dbUser.name || '');
      setPhone(dbUser.phone || '');
      setAddress(dbUser.address || '');
      setFormError(null);
      setSavedSuccess(false);
    }
  }, [dbUser, isOpen]);

  if (!isOpen) return null;

  const handleGoogleLogin = async () => {
    setSubmitting(true);
    setFormError(null);
    try {
      await signInWithGoogle();
    } catch (error: unknown) {
      setFormError(error instanceof Error ? error.message : 'Gagal masuk dengan Google.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setSavedSuccess(false);

    if (name.trim().length < 2) {
      setFormError('Nama lengkap minimal 2 karakter.');
      return;
    }
    if (phone.trim() && !/^[0-9+\-\s]{8,20}$/.test(phone.trim())) {
      setFormError('Format nomor telepon tidak valid (8-20 digit).');
      return;
    }

    setSubmitting(true);
    try {
      await updateProfile({ name, phone, address });
      setSavedSuccess(true);
    } catch (error: unknown) {
      setFormError(error instanceof Error ? error.message : 'Gagal memperbarui profil.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
      <div className="w-full max-w-md bg-white rounded-2xl border border-neutral-200 shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-neutral-200">
          <div>
            <h2 className="font-display text-lg font-bold text-neutral-950">
              {dbUser ? 'Akun RestoKu' : 'Masuk & Registrasi'}
            </h2>
            <p className="text-xs text-neutral-500 mt-0.5">
              {dbUser
                ? 'Kelola profil pengiriman dan akses akun Anda.'
                : 'Masuk aman dengan akun Google untuk melacak pesanan.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup modal akun"
            className="w-9 h-9 rounded-lg flex items-center justify-center text-neutral-500 hover:bg-neutral-100 hover:text-neutral-900 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6">
          {(formError || authError) && (
            <div className="mb-4 p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700">
              {formError || authError}
            </div>
          )}

          {!dbUser ? (
            <div className="space-y-5">
              <div className="p-4 rounded-xl bg-neutral-50 border border-neutral-200 text-sm text-neutral-700 leading-relaxed">
                Gunakan akun Google Anda untuk registrasi otomatis sebagai pelanggan RestoKu. Anda dapat melengkapi nomor HP dan alamat antar setelah masuk.
              </div>

              <button
                type="button"
                onClick={handleGoogleLogin}
                disabled={submitting || loading}
                className="w-full py-3 px-4 rounded-xl bg-neutral-950 hover:bg-neutral-800 disabled:opacity-60 text-white text-sm font-semibold flex items-center justify-center gap-3 transition-colors cursor-pointer"
              >
                <svg className="w-4 h-4" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    fill="currentColor"
                    d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                  />
                  <path
                    fill="currentColor"
                    d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                  />
                  <path
                    fill="currentColor"
                    d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                  />
                  <path
                    fill="currentColor"
                    d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                  />
                </svg>
                <span>{submitting ? 'Menghubungkan...' : 'Lanjutkan dengan Google'}</span>
              </button>
            </div>
          ) : (
            <div className="space-y-5">
              <div className="flex items-center justify-between p-3.5 rounded-xl bg-neutral-50 border border-neutral-200">
                <div className="min-w-0">
                  <div className="text-sm font-semibold text-neutral-950 truncate">
                    {dbUser.email}
                  </div>
                  <div className="flex items-center gap-1.5 text-xs text-neutral-600 mt-0.5">
                    {dbUser.role === 'admin' ? (
                      <>
                        <ShieldCheck className="w-3.5 h-3.5 text-orange-600" />
                        <span className="font-semibold text-orange-600">Role: Admin RestoKu</span>
                      </>
                    ) : (
                      <>
                        <UserCheck className="w-3.5 h-3.5 text-neutral-600" />
                        <span>Role: Customer</span>
                      </>
                    )}
                  </div>
                </div>
                {dbUser.role === 'admin' && onGoToAdmin && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onGoToAdmin();
                    }}
                    className="px-3 py-1.5 rounded-lg bg-neutral-950 text-white text-xs font-semibold hover:bg-neutral-800 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Buka Admin
                  </button>
                )}
              </div>

              <form onSubmit={handleSaveProfile} className="space-y-3.5">
                <div>
                  <label className="block text-xs font-semibold text-neutral-700 mb-1">
                    Nama Lengkap
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Nama lengkap Anda"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-neutral-300 text-sm focus:outline-none focus:border-orange-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-neutral-700 mb-1">
                    Nomor Telepon / WhatsApp
                  </label>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="0812xxxxxxxx"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-neutral-300 text-sm focus:outline-none focus:border-orange-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-neutral-700 mb-1">
                    Alamat Pengantaran Default
                  </label>
                  <textarea
                    rows={2}
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="Jalan, nomor rumah, patokan..."
                    className="w-full px-3.5 py-2.5 rounded-xl border border-neutral-300 text-sm focus:outline-none focus:border-orange-500 resize-none"
                  />
                </div>

                {savedSuccess && (
                  <div className="flex items-center gap-2 p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-700 font-medium">
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    <span>Profil berhasil disimpan ke database.</span>
                  </div>
                )}

                <div className="flex items-center gap-2.5 pt-1">
                  <button
                    type="submit"
                    disabled={submitting}
                    className="flex-1 py-2.5 px-4 rounded-xl bg-orange-500 hover:bg-orange-600 disabled:opacity-60 text-white text-sm font-semibold transition-colors cursor-pointer"
                  >
                    {submitting ? 'Menyimpan...' : 'Simpan Profil'}
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      await signOutUser();
                      onClose();
                    }}
                    className="py-2.5 px-4 rounded-xl border border-neutral-300 hover:bg-neutral-100 text-neutral-700 text-sm font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <LogOut className="w-4 h-4" />
                    <span>Keluar</span>
                  </button>
                </div>
              </form>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

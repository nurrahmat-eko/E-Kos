import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { ROUTES } from '@/routes/routePaths';
import { USER_ROLE } from '@/constants/enums';
import { extractApiError } from '@/utils/error.util';
import { RoomIllustration } from '@/components/ui/RoomIllustration';

export function LoginPage() {
  const { login, enterPreviewSession, sessionNotice, clearSessionNotice } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    clearSessionNotice();
    setSubmitting(true);
    try {
      const payload = await login({ email, password });
      if (payload?.user?.mustChangePassword) {
        navigate(ROUTES.CHANGE_PASSWORD, { replace: true });
        return;
      }
      const fallback =
        payload?.user?.role === USER_ROLE.ADMIN
          ? ROUTES.ADMIN_DASHBOARD
          : ROUTES.PORTAL_DASHBOARD;
      navigate(location.state?.from?.pathname || fallback, { replace: true });
    } catch (err) {
      setError(extractApiError(err).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handlePreview = (persona, target) => {
    enterPreviewSession(persona);
    navigate(target, { replace: true });
  };

  return (
    <div className="container page-section">
      <div className="card-lg grid-2" style={{ maxWidth: 880, margin: '0 auto', padding: 0, overflow: 'hidden' }}>
        <div className="only-desktop card-subtle stack-md" style={{ border: 'none', borderRadius: 0, padding: '2rem' }}>
          <div className="stack-xs">
            <span className="text-secondary" style={{ fontSize: '0.78rem', fontWeight: 700, textTransform: 'uppercase' }}>
              E-Kos Living
            </span>
            <h2 style={{ fontSize: '1.65rem' }}>Cari Kos, Pesan Mudah, Tinggal Nyaman.</h2>
            <p className="text-muted" style={{ fontSize: '0.86rem' }}>
              Masuk untuk memantau verifikasi KTP, masa sewa WIB, bukti transaksi otomatis, dan layanan penghuni.
            </p>
          </div>
          <div style={{ borderRadius: 'var(--radius-md)', overflow: 'hidden', marginTop: '1.25rem' }}>
            <RoomIllustration accent="#DCE6DE" label="Hunian Tenang & Rapi" />
          </div>
        </div>

        <div className="stack-md" style={{ padding: '1.75rem' }}>
          <div className="stack-xs">
            <h1 style={{ fontSize: '1.5rem' }}>Selamat Datang Kembali</h1>
            <p className="text-muted" style={{ fontSize: '0.84rem' }}>
              Belum punya akun?{' '}
              <Link to={ROUTES.REGISTER} className="text-primary" style={{ fontWeight: 600 }}>
                Daftar di sini
              </Link>
            </p>
          </div>

          {(error || sessionNotice) && (
            <div className="alert alert-danger">{error || sessionNotice}</div>
          )}

          <form className="stack-sm" onSubmit={handleSubmit}>
            <label className="field">
              <span className="field-label">Email</span>
              <input
                type="email"
                className="input"
                required
                placeholder="nama@email.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </label>
            <label className="field">
              <span className="field-label">Kata Sandi</span>
              <input
                type="password"
                className="input"
                required
                maxLength={72}
                placeholder="Masukkan kata sandi"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </label>
            <button type="submit" className="btn btn-primary btn-block" disabled={submitting}>
              {submitting ? 'Memproses...' : 'Masuk ke Portal'}
            </button>
          </form>

          <p className="text-muted" style={{ fontSize: '0.76rem' }}>
            Lupa kata sandi? Hubungi Admin kos untuk mendapatkan kata sandi sementara (SRS-1.2).
          </p>

          {import.meta.env.DEV && (
            <div className="card-subtle stack-xs" style={{ marginTop: '0.25rem' }}>
              <span style={{ fontSize: '0.74rem', fontWeight: 700, color: 'var(--color-secondary)' }}>
                Mode Pratinjau UI Lokal (jika backend belum aktif)
              </span>
              <div className="segmented segmented-3">
                <button
                  type="button"
                  className="segmented-btn"
                  onClick={() => handlePreview('prospective', ROUTES.PORTAL_DASHBOARD)}
                >
                  Calon
                </button>
                <button
                  type="button"
                  className="segmented-btn"
                  onClick={() => handlePreview('tenant', ROUTES.PORTAL_DASHBOARD)}
                >
                  Penyewa
                </button>
                <button
                  type="button"
                  className="segmented-btn"
                  onClick={() => handlePreview('admin', ROUTES.ADMIN_DASHBOARD)}
                >
                  Admin
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

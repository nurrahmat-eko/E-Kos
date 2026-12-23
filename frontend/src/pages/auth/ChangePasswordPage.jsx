import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { ROUTES } from '@/routes/routePaths';
import { USER_ROLE } from '@/constants/enums';
import { extractApiError } from '@/utils/error.util';

export function ChangePasswordPage() {
  const { user, mustChangePassword, changePassword, logout } = useAuth();
  const navigate = useNavigate();
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    if (newPassword.length < 8 || newPassword.length > 72) {
      setError('Kata sandi baru harus 8 sampai 72 karakter.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('Konfirmasi kata sandi tidak cocok.');
      return;
    }
    setSubmitting(true);
    try {
      const updated = await changePassword({ newPassword, confirmPassword });
      const role = updated?.user?.role || user?.role;
      const target =
        role === USER_ROLE.ADMIN ? ROUTES.ADMIN_DASHBOARD : ROUTES.PORTAL_DASHBOARD;
      navigate(target, { replace: true });
    } catch (err) {
      setError(extractApiError(err).message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="container page-section">
      <div className="card-lg stack-md" style={{ maxWidth: 460, margin: '0 auto' }}>
        {mustChangePassword && (
          <div className="alert alert-warning">
            <div>
              <strong>Wajib Ganti Kata Sandi</strong> — Kata sandi Anda baru saja direset oleh pengelola. Buat kata sandi baru untuk membuka kembali seluruh fitur portal.
            </div>
          </div>
        )}

        <h1 style={{ fontSize: '1.45rem' }}>Buat Kata Sandi Baru</h1>

        {error && <div className="alert alert-danger">{error}</div>}

        <form className="stack-sm" onSubmit={handleSubmit}>
          <label className="field">
            <span className="field-label">Kata Sandi Baru</span>
            <input
              type="password"
              className="input"
              required
              minLength={8}
              maxLength={72}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
            />
          </label>
          <label className="field">
            <span className="field-label">Konfirmasi Kata Sandi Baru</span>
            <input
              type="password"
              className="input"
              required
              minLength={8}
              maxLength={72}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
            />
          </label>
          <button type="submit" className="btn btn-primary btn-block" disabled={submitting}>
            {submitting ? 'Menyimpan...' : 'Simpan & Lanjutkan'}
          </button>
          <button type="button" onClick={logout} className="btn btn-ghost btn-block">
            Keluar Akun
          </button>
        </form>
      </div>
    </div>
  );
}

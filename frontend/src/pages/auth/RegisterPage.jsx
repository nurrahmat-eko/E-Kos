import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { ROUTES } from '@/routes/routePaths';
import { extractApiError } from '@/utils/error.util';

export function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    if (password.length < 8) {
      setError('Kata sandi minimal 8 karakter.');
      return;
    }
    setSubmitting(true);
    try {
      await register({ name, email, password });
      navigate(ROUTES.LOGIN, { replace: true });
    } catch (err) {
      setError(extractApiError(err).message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="container page-section">
      <div className="card-lg stack-md" style={{ maxWidth: 480, margin: '0 auto' }}>
        <div className="stack-xs">
          <h1 style={{ fontSize: '1.5rem' }}>Daftar Akun Calon Penyewa</h1>
          <p className="text-muted" style={{ fontSize: '0.84rem' }}>
            Tanpa verifikasi email. Setelah mendaftar, Anda dapat langsung melengkapi data identitas di Portal.
          </p>
        </div>

        {error && <div className="alert alert-danger">{error}</div>}

        <form className="stack-sm" onSubmit={handleSubmit}>
          <label className="field">
            <span className="field-label">Nama Lengkap</span>
            <input
              type="text"
              className="input"
              required
              minLength={2}
              maxLength={100}
              placeholder="Contoh: Raka Pratama"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </label>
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
              minLength={8}
              maxLength={72}
              placeholder="Minimal 8 karakter"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </label>
          <button type="submit" className="btn btn-primary btn-block" disabled={submitting}>
            {submitting ? 'Mendaftarkan...' : 'Buat Akun Sekarang'}
          </button>
        </form>

        <p className="text-muted" style={{ fontSize: '0.82rem', textAlign: 'center' }}>
          Sudah punya akun?{' '}
          <Link to={ROUTES.LOGIN} className="text-primary" style={{ fontWeight: 600 }}>
            Masuk di sini
          </Link>
        </p>
      </div>
    </div>
  );
}

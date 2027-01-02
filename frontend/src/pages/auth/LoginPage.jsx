import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useAuth } from '@/hooks/useAuth';
import { ROUTES } from '@/routes/routePaths';
import { USER_ROLE } from '@/constants/enums';
import { extractApiError } from '@/utils/error.util';
import { applyFieldErrors, loginSchema } from '@/features/auth/auth.schema';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';

export function LoginPage() {
  const { login, sessionNotice, clearSessionNotice } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [formError, setFormError] = useState(null);

  const registeredMessage = location.state?.registeredMessage || null;

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  });

  const onSubmit = async (values) => {
    setFormError(null);
    clearSessionNotice();
    try {
      const payload = await login(values);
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
      const apiErr = extractApiError(err);
      const mapped = applyFieldErrors(apiErr, setError, ['email', 'password']);
      if (!mapped) {
        setFormError(apiErr.message);
      }
    }
  };

  return (
    <div className="rk-auth-card-wrap">
      <div className="rk-auth-hero">
        <h1 className="rk-h1">Sudah pulang?</h1>
        <p>Lupa password? Hubungi pengelola.</p>
      </div>

      <div className="row" style={{ justifyContent: 'center', gap: 10 }}>
        <Button variant="selected" ariaPressed to={ROUTES.LOGIN}>
          Masuk
        </Button>
        <Button variant="surface" ariaPressed={false} to={ROUTES.REGISTER}>
          Daftar
        </Button>
      </div>

      {registeredMessage && !formError && (
        <div className="alert alert-success" role="status">
          {registeredMessage}
        </div>
      )}

      {(formError || sessionNotice) && (
        <div className="alert alert-danger" role="alert">
          {formError || sessionNotice}
        </div>
      )}

      <form
        className="stack-md"
        noValidate
        onSubmit={handleSubmit(onSubmit)}
      >
        <Input
          label="Email"
          hideLabel
          type="email"
          autoComplete="email"
          placeholder="Email"
          error={errors.email?.message}
          {...register('email')}
        />
        <Input
          label="Password"
          hideLabel
          type="password"
          autoComplete="current-password"
          placeholder="Password"
          error={errors.password?.message}
          {...register('password')}
        />
        <Button
          type="submit"
          variant="primary"
          size="cta"
          block
          loading={isSubmitting}
        >
          {isSubmitting ? 'Memproses...' : 'Masuk'}
        </Button>
      </form>
    </div>
  );
}

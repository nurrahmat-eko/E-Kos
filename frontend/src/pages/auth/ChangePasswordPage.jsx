import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useAuth } from '@/hooks/useAuth';
import { ROUTES } from '@/routes/routePaths';
import { USER_ROLE } from '@/constants/enums';
import { extractApiError } from '@/utils/error.util';
import {
  applyFieldErrors,
  changePasswordSchema,
} from '@/features/auth/auth.schema';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';

export function ChangePasswordPage() {
  const { user, mustChangePassword, changePassword, logout } = useAuth();
  const navigate = useNavigate();
  const [formError, setFormError] = useState(null);

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: { newPassword: '', confirmPassword: '' },
  });

  const onSubmit = async (values) => {
    setFormError(null);
    try {
      const updated = await changePassword(values);
      const role = updated?.user?.role || user?.role;
      const target =
        role === USER_ROLE.ADMIN ? ROUTES.ADMIN_DASHBOARD : ROUTES.PORTAL_DASHBOARD;
      navigate(target, { replace: true });
    } catch (err) {
      const apiErr = extractApiError(err);
      const mapped = applyFieldErrors(apiErr, setError, [
        'newPassword',
        'confirmPassword',
      ]);
      if (!mapped) {
        setFormError(apiErr.message);
      }
    }
  };

  return (
    <div className="rk-auth-shell">
      <div className="rk-auth-hero">
        <h1 className="rk-h1">Password baru.</h1>
        <p>
          {mustChangePassword
            ? 'Password baru saja direset pengelola. Buat password baru untuk melanjutkan.'
            : 'Buat password baru untuk akunmu.'}
        </p>
      </div>

      {formError && (
        <div className="alert alert-danger" role="alert">
          {formError}
        </div>
      )}

      <form
        className="stack-md"
        noValidate
        onSubmit={handleSubmit(onSubmit)}
      >
        <Input
          label="Password baru"
          hideLabel
          type="password"
          autoComplete="new-password"
          placeholder="Password baru (min. 8 karakter)"
          error={errors.newPassword?.message}
          {...register('newPassword')}
        />
        <Input
          label="Konfirmasi password baru"
          hideLabel
          type="password"
          autoComplete="new-password"
          placeholder="Ulangi password baru"
          error={errors.confirmPassword?.message}
          {...register('confirmPassword')}
        />
        <Button
          type="submit"
          variant="primary"
          size="cta"
          block
          loading={isSubmitting}
        >
          {isSubmitting ? 'Menyimpan...' : 'Simpan password'}
        </Button>
        <Button variant="secondary" block onClick={logout}>
          Keluar
        </Button>
      </form>
    </div>
  );
}

import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useAuth } from '@/hooks/useAuth';
import { ROUTES } from '@/routes/routePaths';
import { extractApiError } from '@/utils/error.util';
import { applyFieldErrors, registerSchema } from '@/features/auth/auth.schema';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';

export function RegisterPage() {
  const { register: registerAccount } = useAuth();
  const navigate = useNavigate();
  const [formError, setFormError] = useState(null);

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(registerSchema),
    defaultValues: { name: '', email: '', password: '' },
  });

  const onSubmit = async (values) => {
    setFormError(null);
    try {
      await registerAccount(values);
      navigate(ROUTES.LOGIN, {
        replace: true,
        state: { registeredMessage: 'Akun berhasil dibuat. Silakan masuk.' },
      });
    } catch (err) {
      const apiErr = extractApiError(err);
      const mapped = applyFieldErrors(apiErr, setError, ['name', 'email', 'password']);
      if (!mapped) {
        setFormError(apiErr.message);
      }
    }
  };

  return (
    <div className="rk-auth-card-wrap">
      <div className="rk-auth-hero">
        <h1 className="rk-h1">Kunci pertamamu.</h1>
        <p>Daftar, lalu verifikasi identitas.</p>
      </div>

      <div className="row" style={{ justifyContent: 'center', gap: 10 }}>
        <Button variant="surface" ariaPressed={false} to={ROUTES.LOGIN}>
          Masuk
        </Button>
        <Button variant="selected" ariaPressed to={ROUTES.REGISTER}>
          Daftar
        </Button>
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
          label="Nama lengkap"
          hideLabel
          type="text"
          autoComplete="name"
          placeholder="Nama lengkap"
          error={errors.name?.message}
          {...register('name')}
        />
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
          autoComplete="new-password"
          placeholder="Password (min. 8 karakter)"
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
          {isSubmitting ? 'Mendaftarkan...' : 'Buat akun'}
        </Button>
      </form>
    </div>
  );
}

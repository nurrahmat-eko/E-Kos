// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { AuthContext } from '@/context/AuthContext';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { ArchImage } from '@/components/ui/ArchImage';
import { KeyTag } from '@/components/ui/KeyTag';
import { BottomNav } from '@/components/layout/BottomNav';
import { PublicNavbar } from '@/components/layout/PublicNavbar';
import { ErrorState } from '@/components/feedback/ErrorState';
import { USER_ROLE } from '@/constants/enums';

afterEach(cleanup);

function renderBottomNav(authValue, initialEntry = '/') {
  const value =
    authValue && typeof authValue === 'object' && 'user' in authValue
      ? authValue
      : { user: authValue, isLoading: false };

  return render(
    <AuthContext.Provider value={value}>
      <MemoryRouter initialEntries={[initialEntry]}>
        <BottomNav />
      </MemoryRouter>
    </AuthContext.Provider>
  );
}

function renderPublicNavbar(authValue, initialEntry = '/') {
  return render(
    <AuthContext.Provider value={authValue}>
      <MemoryRouter initialEntries={[initialEntry]}>
        <PublicNavbar />
      </MemoryRouter>
    </AuthContext.Provider>
  );
}

describe('Komponen Dasar Desain Rak Kunci', () => {
  it('Button mendukung varian, status loading, dan link', () => {
    render(
      <MemoryRouter>
        <Button variant="primary" loading>Menyimpan</Button>
        <Button variant="secondary" to="/rooms">Lihat Kamar</Button>
      </MemoryRouter>
    );

    const loadingBtn = screen.getByRole('button', { name: 'Menyimpan' });
    expect(loadingBtn.disabled).toBe(true);
    expect(loadingBtn.getAttribute('aria-busy')).toBe('true');

    const link = screen.getByRole('link', { name: 'Lihat Kamar' });
    expect(link.getAttribute('href')).toBe('/rooms');
  });

  it('Input menampilkan label aksesibel dan pesan error di bawah field', () => {
    render(<Input label="Email" type="email" error="Format email tidak valid." />);

    const input = screen.getByLabelText('Email');
    expect(input.getAttribute('aria-invalid')).toBe('true');
    const err = screen.getByRole('alert');
    expect(err.textContent).toBe('Format email tidak valid.');
    expect(input.getAttribute('aria-describedby')).toBe(err.id);
  });

  it('ArchImage menampilkan fallback saat src kosong atau gagal dimuat', () => {
    render(<ArchImage fallbackLabel="Kamar A1" />);
    expect(screen.getByText('Kamar A1')).toBeTruthy();

    cleanup();

    render(<ArchImage src="https://example.com/broken.jpg" alt="Kamar B2" fallbackLabel="Kamar B2" />);
    const img = screen.getByRole('img', { name: 'Kamar B2' });
    fireEvent.error(img);
    expect(screen.getByText('Kamar B2')).toBeTruthy();
  });

  it('KeyTag selalu menulis teks status dan menyetel aria-pressed', () => {
    const onClick = vi.fn();
    render(
      <KeyTag
        roomNumber="A1"
        statusLabel="Tersedia"
        available
        selected
        onClick={onClick}
      />
    );

    const btn = screen.getByRole('button', { name: /A1.*Tersedia/i });
    expect(btn.getAttribute('aria-pressed')).toBe('true');
    fireEvent.click(btn);
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('BottomNav menampilkan 4 tujuan, aria-current, Masuk untuk guest, Akun ke /account saat login, dan aman saat loading', () => {
    renderBottomNav({ user: null, isLoading: false }, '/register');
    expect(screen.getByRole('link', { name: 'Beranda' }).getAttribute('href')).toBe('/');
    expect(screen.getByRole('link', { name: 'Kamar' }).getAttribute('href')).toBe('/rooms');
    expect(screen.getByRole('link', { name: 'Aturan' }).getAttribute('href')).toBe('/house-rules');
    const masukRegister = screen.getByRole('link', { name: 'Masuk' });
    expect(masukRegister.getAttribute('href')).toBe('/login');
    expect(masukRegister.getAttribute('aria-current')).toBe('page');
    cleanup();

    renderBottomNav({ user: null, isLoading: false }, '/login');
    const masukLogin = screen.getByRole('link', { name: 'Masuk' });
    expect(masukLogin.getAttribute('href')).toBe('/login');
    expect(masukLogin.getAttribute('aria-current')).toBe('page');
    cleanup();

    renderBottomNav({ user: null, isLoading: true }, '/rooms');
    const loadingTab = screen.getByRole('link', { name: 'Masuk' });
    expect(loadingTab.getAttribute('href')).toBe('/rooms');
    expect(loadingTab.getAttribute('href')).not.toBe('/login');
    expect(loadingTab.getAttribute('aria-current')).toBeNull();
    cleanup();

    renderBottomNav({ user: { role: USER_ROLE.USER }, isLoading: false }, '/account');
    const akunUser = screen.getByRole('link', { name: 'Akun' });
    expect(akunUser.getAttribute('href')).toBe('/account');
    expect(akunUser.getAttribute('aria-current')).toBe('page');
    cleanup();

    renderBottomNav({ user: { role: USER_ROLE.ADMIN }, isLoading: false }, '/');
    expect(screen.getByRole('link', { name: 'Akun' }).getAttribute('href')).toBe('/account');
  });

  it('PublicNavbar menampilkan tautan publik dan aksi kanan sesuai status autentikasi & peran', () => {
    renderPublicNavbar({ user: null, isAuthenticated: false, isLoading: false }, '/');
    expect(screen.getByRole('link', { name: 'Beranda' }).getAttribute('href')).toBe('/');
    expect(screen.getByRole('link', { name: 'Kamar' }).getAttribute('href')).toBe('/rooms');
    expect(screen.getByRole('link', { name: 'Aturan' }).getAttribute('href')).toBe('/house-rules');
    expect(screen.getByRole('link', { name: 'Masuk' }).getAttribute('href')).toBe('/login');
    expect(screen.getByRole('link', { name: 'Daftar' }).getAttribute('href')).toBe('/register');
    cleanup();

    renderPublicNavbar(
      { user: { role: USER_ROLE.USER }, isAuthenticated: true, isLoading: false },
      '/account'
    );
    expect(screen.getByRole('link', { name: 'Portal' }).getAttribute('href')).toBe('/portal');
    const akunLink = screen.getByRole('link', { name: 'Akun' });
    expect(akunLink.getAttribute('href')).toBe('/account');
    expect(akunLink.getAttribute('aria-current')).toBe('page');
    cleanup();

    renderPublicNavbar(
      { user: { role: USER_ROLE.ADMIN }, isAuthenticated: true, isLoading: false },
      '/rooms'
    );
    expect(screen.getByRole('link', { name: 'Admin' }).getAttribute('href')).toBe('/admin');
    expect(screen.getByRole('link', { name: 'Akun' }).getAttribute('href')).toBe('/account');
  });

  it('ErrorState mendukung tombol "Coba lagi" dan mode ROOM_UNAVAILABLE', () => {
    const onRetry = vi.fn();
    render(<ErrorState onRetry={onRetry} />);
    fireEvent.click(screen.getByRole('button', { name: 'Coba lagi' }));
    expect(onRetry).toHaveBeenCalledTimes(1);
    cleanup();

    render(
      <MemoryRouter>
        <ErrorState roomUnavailable />
      </MemoryRouter>
    );
    expect(screen.getByText('Kamar baru saja diambil')).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Pilih Kamar Lain' }).getAttribute('href')).toBe('/rooms');
  });
});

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
import { ErrorState } from '@/components/feedback/ErrorState';
import { USER_ROLE } from '@/constants/enums';

afterEach(cleanup);

function renderBottomNav(user, initialEntry = '/') {
  return render(
    <AuthContext.Provider value={{ user }}>
      <MemoryRouter initialEntries={[initialEntry]}>
        <BottomNav />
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

  it('BottomNav menampilkan 4 tujuan, aria-current, dan target Akun sesuai peran', () => {
    renderBottomNav(null, '/register');
    expect(screen.getByRole('link', { name: 'Beranda' }).getAttribute('href')).toBe('/');
    expect(screen.getByRole('link', { name: 'Kamar' }).getAttribute('href')).toBe('/rooms');
    expect(screen.getByRole('link', { name: 'Aturan' }).getAttribute('href')).toBe('/house-rules');
    const akunGuest = screen.getByRole('link', { name: 'Akun' });
    expect(akunGuest.getAttribute('href')).toBe('/login');
    expect(akunGuest.getAttribute('aria-current')).toBe('page');
    cleanup();

    renderBottomNav({ role: USER_ROLE.USER }, '/rooms');
    expect(screen.getByRole('link', { name: 'Kamar' }).getAttribute('aria-current')).toBe('page');
    expect(screen.getByRole('link', { name: 'Akun' }).getAttribute('href')).toBe('/portal');
    cleanup();

    renderBottomNav({ role: USER_ROLE.ADMIN }, '/');
    expect(screen.getByRole('link', { name: 'Akun' }).getAttribute('href')).toBe('/admin');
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

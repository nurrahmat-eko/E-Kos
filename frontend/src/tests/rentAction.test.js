import { describe, expect, it } from 'vitest';
import { getRentActionState } from '@/utils/rentAction.util';
import { IDENTITY_STATUS, ROOM_STATUS, USER_ROLE } from '@/constants/enums';
import { ROUTES } from '@/routes/routePaths';

const availableRoom = {
  id: 'room-1',
  roomNumber: 'A1',
  status: ROOM_STATUS.AVAILABLE,
  monthlyPrice: 1200000,
};

describe('getRentActionState (V5D-Sewa)', () => {
  it('menampilkan "Kelola kamar" bagi Admin pada kamar tersedia maupun terisi', () => {
    const admin = { role: USER_ROLE.ADMIN };
    const onAvail = getRentActionState({ room: availableRoom, user: admin });
    const onOccupied = getRentActionState({
      room: { ...availableRoom, status: ROOM_STATUS.OCCUPIED },
      user: admin,
    });

    expect(onAvail).toMatchObject({ kind: 'admin', label: 'Kelola kamar', to: ROUTES.ADMIN_ROOMS, disabled: false });
    expect(onOccupied).toMatchObject({ kind: 'admin', label: 'Kelola kamar', to: ROUTES.ADMIN_ROOMS, disabled: false });
  });

  it('menonaktifkan tombol dan menyebut status saat kamar tidak tersedia', () => {
    expect(getRentActionState({ room: { ...availableRoom, status: ROOM_STATUS.OCCUPIED }, user: null }))
      .toMatchObject({ kind: 'unavailable', label: 'Kamar sedang terisi', disabled: true });
    expect(getRentActionState({ room: { ...availableRoom, status: ROOM_STATUS.LOCKED }, user: null }))
      .toMatchObject({ kind: 'unavailable', label: 'Kamar sedang terkunci', disabled: true });
    expect(getRentActionState({ room: { ...availableRoom, status: ROOM_STATUS.MAINTENANCE }, user: null }))
      .toMatchObject({ kind: 'unavailable', label: 'Kamar dalam perawatan', disabled: true });
  });

  it('menonaktifkan tombol bila harga kamar belum ditetapkan', () => {
    expect(getRentActionState({ room: { ...availableRoom, monthlyPrice: null }, user: null }))
      .toMatchObject({ kind: 'unpriced', disabled: true });
  });

  it('mengarahkan pengunjung ke /login', () => {
    expect(getRentActionState({ room: availableRoom, user: null }))
      .toMatchObject({ kind: 'guest', label: 'Masuk untuk Menyewa', to: ROUTES.LOGIN, disabled: false });
  });

  it('menonaktifkan tombol bagi penyewa aktif', () => {
    expect(
      getRentActionState({
        room: availableRoom,
        user: { role: USER_ROLE.USER },
        isActiveTenant: true,
        identityStatus: IDENTITY_STATUS.APPROVED,
      })
    ).toMatchObject({ kind: 'active_tenant', label: 'Anda sudah memiliki sewa aktif', disabled: true });
  });

  it('mengarahkan USER yang identitasnya belum disetujui ke /portal/identity', () => {
    expect(
      getRentActionState({
        room: availableRoom,
        user: { role: USER_ROLE.USER },
        isActiveTenant: false,
        identityStatus: IDENTITY_STATUS.PENDING_VERIFICATION,
      })
    ).toMatchObject({ kind: 'unverified', label: 'Verifikasi identitas dulu', to: ROUTES.PORTAL_IDENTITY, disabled: false });
  });

  it('mengarahkan USER siap menyewa ke halaman checkout dengan durasi terpilih', () => {
    expect(
      getRentActionState({
        room: availableRoom,
        user: { role: USER_ROLE.USER },
        isActiveTenant: false,
        identityStatus: IDENTITY_STATUS.APPROVED,
        duration: 12,
      })
    ).toMatchObject({ kind: 'ready', label: 'Sewa Kamar', to: '/portal/checkout/room-1?duration=12', disabled: false });
  });
});

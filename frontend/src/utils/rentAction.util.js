import { IDENTITY_STATUS, ROOM_STATUS, USER_ROLE } from '@/constants/enums';
import { ROUTES } from '@/routes/routePaths';

export function getUnavailableRoomLabel(status) {
  switch (status) {
    case ROOM_STATUS.OCCUPIED:
      return 'Kamar sedang terisi';
    case ROOM_STATUS.LOCKED:
      return 'Kamar sedang terkunci';
    case ROOM_STATUS.MAINTENANCE:
      return 'Kamar dalam perawatan';
    default:
      return 'Kamar tidak tersedia';
  }
}

/**
 * Menentukan label, tujuan navigasi, varian, dan status nonaktif tombol sewa
 * pada halaman detail kamar (mengikuti V5D-Sewa & keputusan admin selalu "Kelola kamar").
 */
export function getRentActionState({
  room,
  user,
  isActiveTenant = false,
  identityStatus = IDENTITY_STATUS.NOT_UPLOADED,
  duration = 6,
}) {
  if (user?.role === USER_ROLE.ADMIN) {
    return {
      kind: 'admin',
      label: 'Kelola kamar',
      to: ROUTES.ADMIN_ROOMS,
      variant: 'selected',
      disabled: false,
    };
  }

  if (!room || room.status !== ROOM_STATUS.AVAILABLE) {
    return {
      kind: 'unavailable',
      label: getUnavailableRoomLabel(room?.status),
      to: null,
      variant: 'muted',
      disabled: true,
    };
  }

  if (typeof room.monthlyPrice !== 'number' || room.monthlyPrice <= 0) {
    return {
      kind: 'unpriced',
      label: 'Harga kamar belum ditetapkan',
      to: null,
      variant: 'muted',
      disabled: true,
    };
  }

  if (!user) {
    return {
      kind: 'guest',
      label: 'Masuk untuk Menyewa',
      to: ROUTES.LOGIN,
      variant: 'primary',
      disabled: false,
    };
  }

  if (isActiveTenant) {
    return {
      kind: 'active_tenant',
      label: 'Anda sudah memiliki sewa aktif',
      to: null,
      variant: 'muted',
      disabled: true,
    };
  }

  if (identityStatus !== IDENTITY_STATUS.APPROVED) {
    return {
      kind: 'unverified',
      label: 'Verifikasi identitas dulu',
      to: ROUTES.PORTAL_IDENTITY,
      variant: 'secondary',
      disabled: false,
    };
  }

  return {
    kind: 'ready',
    label: 'Sewa Kamar',
    to: `/portal/checkout/${room.id}?duration=${duration}`,
    variant: 'primary',
    disabled: false,
  };
}

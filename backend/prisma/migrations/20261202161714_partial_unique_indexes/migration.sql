-- 1. Maksimal 1 sewa ACTIVE per kamar
CREATE UNIQUE INDEX uq_leases_active_room
  ON leases (room_id) WHERE status = 'ACTIVE';

-- 2. Maksimal 1 sewa ACTIVE per pengguna
CREATE UNIQUE INDEX uq_leases_active_user
  ON leases (user_id) WHERE status = 'ACTIVE';

-- 3. Maksimal 1 pembayaran sewa awal PENDING_VERIFICATION per kamar
CREATE UNIQUE INDEX uq_tx_pending_initial_room
  ON payment_transactions (room_id)
  WHERE type = 'INITIAL_RENT' AND status = 'PENDING_VERIFICATION';

-- 4. Maksimal 1 pembayaran sewa awal PENDING_VERIFICATION per pengguna
CREATE UNIQUE INDEX uq_tx_pending_initial_user
  ON payment_transactions (user_id)
  WHERE type = 'INITIAL_RENT' AND status = 'PENDING_VERIFICATION';

-- 5. Maksimal 1 pembayaran perpanjangan PENDING_VERIFICATION per sewa
CREATE UNIQUE INDEX uq_tx_pending_renewal_lease
  ON payment_transactions (lease_id)
  WHERE type = 'RENEWAL' AND status = 'PENDING_VERIFICATION';

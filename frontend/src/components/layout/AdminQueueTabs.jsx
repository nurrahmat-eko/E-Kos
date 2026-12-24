import { Button } from '@/components/ui/Button';
import { ROUTES } from '@/routes/routePaths';

export function AdminQueueTabs({ active }) {
  return (
    <div className="rk-tab-grid-3" role="tablist" aria-label="Tab antrean verifikasi">
      <Button
        variant={active === 'identities' ? 'selected' : 'secondary'}
        size="sm"
        block
        to={ROUTES.ADMIN_IDENTITIES}
      >
        Identitas
      </Button>
      <Button
        variant={active === 'payments' ? 'selected' : 'secondary'}
        size="sm"
        block
        to={ROUTES.ADMIN_PAYMENTS}
      >
        Bayar
      </Button>
      <Button
        variant={active === 'refunds' ? 'selected' : 'secondary'}
        size="sm"
        block
        to={ROUTES.ADMIN_REFUNDS}
      >
        Refund
      </Button>
    </div>
  );
}

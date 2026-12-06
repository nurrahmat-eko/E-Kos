import { Link } from 'react-router-dom';
import { ArrowRight, CheckCircle2, ShieldCheck, Sparkles } from 'lucide-react';
import { ROUTES } from '@/routes/routePaths';
import { DEMO_KOS_PROFILE, DEMO_ROOMS } from '@/services/demoData';
import { ROOM_STATUS } from '@/constants/enums';
import { formatIDR } from '@/utils/currency.util';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { RoomIllustration } from '@/components/ui/RoomIllustration';

export function HomePage() {
  const availableCount = DEMO_ROOMS.filter((r) => r.status === ROOM_STATUS.AVAILABLE).length;

  return (
    <div className="container page-section stack-lg">
      {/* Hero Warm Cozy Living */}
      <section className="grid-split" style={{ alignItems: 'center' }}>
        <div className="stack-md">
          <div>
            <span className="badge badge-success">
              <span className="badge-dot" />
              {availableCount} Kamar Tersedia Hari Ini · Langsung Huni
            </span>
          </div>
          <h1 style={{ fontSize: 'clamp(1.8rem, 4vw, 2.75rem)' }}>
            Temukan Kamar Kos yang <span className="text-primary">Hangat</span> dan Bikin Betah Pulang.
          </h1>
          <p className="text-muted" style={{ fontSize: '0.96rem', maxWidth: 560 }}>
            {DEMO_KOS_PROFILE.description}
          </p>
          <div className="grid-2" style={{ maxWidth: 420 }}>
            <Link to={ROUTES.ROOMS} className="btn btn-primary btn-block">
              Jelajahi Kamar <ArrowRight size={16} />
            </Link>
            <Link to={ROUTES.HOUSE_RULES} className="btn btn-outline btn-block">
              Baca Peraturan Kos
            </Link>
          </div>
        </div>

        <div className="card-lg" style={{ padding: '0.75rem' }}>
          <div style={{ borderRadius: 'var(--radius-md)', overflow: 'hidden', aspectRatio: '16 / 10' }}>
            <RoomIllustration accent="#E9D9C8" label="Deluxe Kayu Hangat · Lantai 1" />
          </div>
          <div className="row-between" style={{ padding: '0.9rem 0.5rem 0.25rem' }}>
            <div>
              <div style={{ fontWeight: 700, fontSize: '0.92rem' }}>{DEMO_KOS_PROFILE.name}</div>
              <div className="text-muted" style={{ fontSize: '0.78rem' }}>
                Dekat Kampus · Pengelolaan Satu Pemilik
              </div>
            </div>
            <div style={{ textAlign: 'right' }}>
              <div className="text-muted" style={{ fontSize: '0.72rem' }}>Mulai dari</div>
              <div className="tabular text-primary" style={{ fontWeight: 700, fontSize: '0.95rem' }}>
                {formatIDR(1250000)}/bln
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Alur Sewa 4 Langkah */}
      <section className="card-subtle stack-md" style={{ padding: '1.35rem' }}>
        <div className="row" style={{ gap: '0.5rem' }}>
          <Sparkles size={16} color="var(--color-secondary)" />
          <span style={{ fontSize: '0.78rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--color-secondary)' }}>
            Alur Sewa Langsung Tanpa Ribet
          </span>
        </div>
        <div className="grid-4">
          {[
            ['Langkah 01', 'Daftar Akun', 'Registrasi cepat menggunakan email dan kata sandi.'],
            ['Langkah 02', 'Verifikasi KTP', 'Unggah dokumen identitas aman di penyimpanan privat.'],
            ['Langkah 03', 'Pilih & Bayar', 'Pilih kamar tersedia (1/6/12 bln), setujui aturan, unggah bukti.'],
            ['Langkah 04', 'Langsung Huni', 'Sewa aktif otomatis, bukti terbit, semua terpantau di portal.'],
          ].map(([step, title, desc]) => (
            <div key={step} className="card stack-xs">
              <span className="text-primary" style={{ fontSize: '0.75rem', fontWeight: 700 }}>
                {step}
              </span>
              <strong style={{ fontSize: '0.92rem' }}>{title}</strong>
              <p className="text-muted" style={{ fontSize: '0.8rem' }}>{desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Kamar Pilihan */}
      <section className="stack-md">
        <div className="row-between">
          <h2>Pilihan Kamar Hangat</h2>
          <Link to={ROUTES.ROOMS} className="text-primary" style={{ fontSize: '0.86rem', fontWeight: 600 }}>
            Lihat Semua Kamar →
          </Link>
        </div>
        <div className="grid-3">
          {DEMO_ROOMS.slice(0, 3).map((room) => (
            <Link key={room.id} to={`/rooms/${room.id}`} className="card stack-sm" style={{ padding: 0, overflow: 'hidden' }}>
              <div style={{ position: 'relative', aspectRatio: '16 / 10' }}>
                <RoomIllustration accent={room.accent} label={`Kamar ${room.roomNumber} · ${room.size}`} />
                <div style={{ position: 'absolute', top: 12, left: 12 }}>
                  <StatusBadge status={room.status} />
                </div>
              </div>
              <div className="stack-sm" style={{ padding: '1rem' }}>
                <div>
                  <div className="text-muted" style={{ fontSize: '0.76rem' }}>
                    Lantai {room.floor} · {room.roomType.name}
                  </div>
                  <strong style={{ fontSize: '1.02rem' }}>Kamar {room.roomNumber}</strong>
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem' }}>
                  {room.roomType.facilities.slice(0, 3).map((fac) => (
                    <span key={fac} className="chip">{fac}</span>
                  ))}
                </div>
                <div className="row-between" style={{ paddingTop: '0.6rem', borderTop: '1px solid var(--color-bg-subtle)' }}>
                  <div>
                    <div className="tabular" style={{ fontWeight: 700, color: 'var(--color-primary)' }}>
                      {formatIDR(room.roomType.monthlyPrice)}
                      <span className="text-muted" style={{ fontWeight: 400, fontSize: '0.78rem' }}>/bln</span>
                    </div>
                    <div className="text-secondary" style={{ fontSize: '0.73rem', fontWeight: 600 }}>
                      Hemat s.d. 10% (12 bln)
                    </div>
                  </div>
                  <span className="btn btn-sm btn-outline">Detail</span>
                </div>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Keunggulan Transparansi */}
      <section className="card grid-2">
        <div className="row" style={{ alignItems: 'flex-start' }}>
          <ShieldCheck size={22} color="var(--color-secondary)" style={{ flexShrink: 0, marginTop: 2 }} />
          <div className="stack-xs">
            <strong>Privasi & Anti-Sewa Ganda</strong>
            <p className="text-muted" style={{ fontSize: '0.84rem' }}>
              Kamar otomatis dikunci saat pembayaran dikirim dan seluruh dokumen identitas disimpan di penyimpanan privat terautentikasi.
            </p>
          </div>
        </div>
        <div className="row" style={{ alignItems: 'flex-start' }}>
          <CheckCircle2 size={22} color="var(--color-primary)" style={{ flexShrink: 0, marginTop: 2 }} />
          <div className="stack-xs">
            <strong>Bukti Otomatis & Portal Lengkap</strong>
            <p className="text-muted" style={{ fontSize: '0.84rem' }}>
              Pantau masa sewa (WIB), tagihan layanan tambahan, perpanjangan, pengaduan kamar, hingga pengajuan refund dari satu tempat.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}

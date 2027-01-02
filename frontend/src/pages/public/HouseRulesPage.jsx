import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { getLatestHouseRule } from '@/features/rooms/rooms.api';
import { KOS_PROFILE } from '@/constants/kosProfile';
import { formatDateTimeWIB } from '@/utils/date.util';
import { extractApiError } from '@/utils/error.util';
import { parseHouseRuleSections } from '@/utils/houseRules.util';
import { Card } from '@/components/ui/Card';
import { Skeleton } from '@/components/feedback/Skeleton';
import { EmptyState } from '@/components/feedback/EmptyState';
import { ErrorState } from '@/components/feedback/ErrorState';

const NOTE_COLORS = ['#F4D66A', '#BCC8F2', '#FFFFFF'];

export function HouseRulesPage() {
  const [selectedIdx, setSelectedIdx] = useState(0);

  const { data: rule, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['public', 'house-rules', 'latest'],
    queryFn: getLatestHouseRule,
  });

  const sections = rule?.content ? parseHouseRuleSections(rule.content) : [];
  const safeIdx = selectedIdx < sections.length ? selectedIdx : 0;
  const activeSection = sections[safeIdx] || null;

  return (
    <>
      <div className="rk-top-bar rk-top-bar--mobile-only">
        <span className="rk-brand-title">e·kos</span>
        <span className="rk-brand-kos">{KOS_PROFILE.name}</span>
      </div>

      <h1 className="rk-h1">
        Catatan di
        <br />
        pintu kulkas.
      </h1>

      {isLoading ? (
        <Skeleton rows={3} mediaHeight={150} />
      ) : isError ? (
        <ErrorState
          message={extractApiError(error).message}
          onRetry={() => refetch()}
        />
      ) : !rule?.content ? (
        <EmptyState
          title="Belum ada peraturan"
          description="Pengelola belum menerbitkan peraturan kos."
        />
      ) : (
        <>
          <p>
            Versi {rule.version}
            {sections.length >= 2
              ? ' · ketuk satu catatan'
              : ` · diperbarui ${formatDateTimeWIB(rule.createdAt)}`}
          </p>

          {sections.length >= 2 && activeSection ? (
            <div className="rk-rules-layout">
              <div className="rk-rules-reader">
                <Card variant="dark" style={{ minHeight: 150 }} aria-live="polite">
                  <h2 className="rk-h2">{activeSection.title}</h2>
                  <p style={{ whiteSpace: 'pre-line' }}>{activeSection.body}</p>
                </Card>
              </div>

              <div className="rk-notes-grid" role="group" aria-label="Daftar bagian peraturan">
                {sections.map((section, idx) => {
                  const isActive = idx === safeIdx;
                  const rotClass = idx % 2 === 0 ? 'rk-note-btn--left' : 'rk-note-btn--right';
                  return (
                    <button
                      key={`${section.title}-${idx}`}
                      type="button"
                      aria-pressed={isActive}
                      onClick={() => setSelectedIdx(idx)}
                      className={`rk-note-btn ${rotClass} ${isActive ? 'is-active' : ''}`}
                      style={{ background: NOTE_COLORS[idx % NOTE_COLORS.length] }}
                    >
                      <span className="rk-h2" style={{ fontSize: '1.15rem' }}>
                        {section.title}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          ) : (
            <Card variant="dark" style={{ maxWidth: 720, width: '100%', margin: '0 auto' }}>
              <h2 className="rk-h2">Peraturan Kos</h2>
              <p style={{ whiteSpace: 'pre-line' }}>{rule.content}</p>
            </Card>
          )}
        </>
      )}
    </>
  );
}

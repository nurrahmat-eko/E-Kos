import { useEffect, useRef, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { getLatestHouseRule, publishHouseRule } from '@/features/rooms/rooms.api';
import { formatDateTimeWIB } from '@/utils/date.util';
import { extractApiError } from '@/utils/error.util';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Skeleton } from '@/components/feedback/Skeleton';
import { ErrorState } from '@/components/feedback/ErrorState';

export function AdminHouseRulesPage() {
  const queryClient = useQueryClient();
  const [content, setContent] = useState('');
  const [feedback, setFeedback] = useState(null);
  const initializedVersionRef = useRef(null);

  const ruleQuery = useQuery({
    queryKey: ['public', 'house-rules', 'latest'],
    queryFn: getLatestHouseRule,
  });

  useEffect(() => {
    if (ruleQuery.data && initializedVersionRef.current !== ruleQuery.data.version) {
      initializedVersionRef.current = ruleQuery.data.version;
      setContent(ruleQuery.data.content || '');
    }
  }, [ruleQuery.data]);

  const publishMutation = useMutation({
    mutationFn: publishHouseRule,
    onSuccess: async (res) => {
      setFeedback({ type: 'success', text: `Peraturan kos versi v${res.version} berhasil diterbitkan.` });
      await queryClient.invalidateQueries({ queryKey: ['public', 'house-rules', 'latest'] });
    },
    onError: (err) => setFeedback({ type: 'danger', text: extractApiError(err).message }),
  });

  const currentVersion = ruleQuery.data?.version ?? 0;

  const handlePublish = (e) => {
    e.preventDefault();
    setFeedback(null);
    publishMutation.mutate(content.trim());
  };

  if (ruleQuery.isLoading) {
    return <Skeleton rows={4} mediaHeight={120} />;
  }

  if (ruleQuery.isError) {
    return (
      <ErrorState
        message={extractApiError(ruleQuery.error).message}
        onRetry={() => ruleQuery.refetch()}
      />
    );
  }

  return (
    <div className="rk-stack">
      <Card className="rk-card--panel">
        <div className="rk-row">
          <h2 className="rk-h2">Peraturan berversi</h2>
          {currentVersion > 0 && (
            <span className="rk-pill rk-pill--success">Versi v{currentVersion}</span>
          )}
        </div>
        <p className="text-muted">
          Setiap pembaruan menerbitkan versi baru (v{currentVersion + 1}) agar persetujuan transaksi
          lama tetap merujuk ke versi saat transaksi.
        </p>
      </Card>

      {feedback && (
        <div className={`rk-notice rk-notice--${feedback.type}`} role="status">
          {feedback.text}
        </div>
      )}

      <Card as="form" className="rk-card--panel" onSubmit={handlePublish} style={{ gap: 12 }}>
        <label className="rk-field">
          <span className="rk-field-label">Isi Peraturan Kos</span>
          <textarea
            className="rk-textarea"
            rows={12}
            required
            value={content}
            onChange={(e) => setContent(e.target.value)}
          />
        </label>
        <span className="text-muted" style={{ fontSize: '0.8125rem' }}>
          {ruleQuery.data?.createdAt
            ? `Terakhir terbit: ${formatDateTimeWIB(ruleQuery.data.createdAt)}`
            : 'Belum ada versi terbit'}
        </span>
        <Button type="submit" variant="primary" block loading={publishMutation.isPending}>
          {publishMutation.isPending ? 'Menerbitkan...' : `Terbitkan versi v${currentVersion + 1}`}
        </Button>
      </Card>
    </div>
  );
}

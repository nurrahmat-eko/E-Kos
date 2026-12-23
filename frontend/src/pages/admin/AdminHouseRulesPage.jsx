import { useEffect, useRef, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { getLatestHouseRule, publishHouseRule } from '@/features/rooms/rooms.api';
import { formatDateTimeWIB } from '@/utils/date.util';
import { extractApiError } from '@/utils/error.util';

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
    if (
      ruleQuery.data &&
      initializedVersionRef.current !== ruleQuery.data.version
    ) {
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

  return (
    <div className="stack-lg">
      <div className="row-between">
        <div className="stack-xs">
          <h1 style={{ fontSize: '1.55rem' }}>Peraturan Kos Berversi</h1>
          <p className="text-muted" style={{ fontSize: '0.84rem' }}>
            Setiap pembaruan membuat versi baru (v{currentVersion + 1}) agar persetujuan historis tetap merujuk versi saat itu (SRS-2.2).
          </p>
        </div>
        {currentVersion > 0 && <span className="badge badge-success">Versi Aktif v{currentVersion}</span>}
      </div>

      {feedback && <div className={`alert alert-${feedback.type}`}>{feedback.text}</div>}

      <form className="card stack-md" onSubmit={handlePublish}>
        <label className="field">
          <span className="field-label">Isi Peraturan Kos</span>
          <textarea
            className="textarea"
            rows={8}
            required
            value={content}
            onChange={(e) => setContent(e.target.value)}
          />
        </label>
        <div className="row-between">
          <span className="text-muted" style={{ fontSize: '0.78rem' }}>
            {ruleQuery.data?.createdAt
              ? `Terakhir terbit: ${formatDateTimeWIB(ruleQuery.data.createdAt)}`
              : 'Belum ada versi terbit'}
          </span>
          <button type="submit" className="btn btn-primary" disabled={publishMutation.isPending}>
            {publishMutation.isPending ? 'Menerbitkan...' : `Terbitkan Versi v${currentVersion + 1}`}
          </button>
        </div>
      </form>
    </div>
  );
}

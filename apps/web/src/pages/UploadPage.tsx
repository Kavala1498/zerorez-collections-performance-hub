import { useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import type { StageMode } from '@zerorez/shared';
import { loadStoredPin, saveStoredPin } from '../data/api';
import { useData } from '../data/DataContext';

function todayIso(): string {
  const d = new Date();
  return d.toISOString().slice(0, 10);
}

export function UploadPage() {
  const {
    state,
    ready,
    fromServer,
    uploadPinRequired,
    uploadWorkbook,
    updateSettings,
    clearData,
  } = useData();
  const [cutoffDate, setCutoffDate] = useState(todayIso);
  const [stageMode, setStageMode] = useState<StageMode>('date');
  const [file, setFile] = useState<File | null>(null);
  const [pin, setPin] = useState(loadStoredPin);
  const [pending, setPending] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [toastKind, setToastKind] = useState<'ok' | 'err'>('ok');

  const uploads = [...state.uploads].sort((a, b) =>
    b.uploaded_at.localeCompare(a.uploaded_at),
  );
  const latest = uploads[0];

  useEffect(() => {
    if (!latest) return;
    setCutoffDate(latest.cutoff_date);
    setStageMode(latest.stage_mode);
  }, [latest?.id, latest?.cutoff_date, latest?.stage_mode]);

  const showToast = (msg: string, kind: 'ok' | 'err' = 'ok') => {
    setToast(msg);
    setToastKind(kind);
    setTimeout(() => setToast(null), 3200);
  };

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!file || pending) return;
    if (uploadPinRequired && !pin.trim()) {
      showToast('Upload PIN is required', 'err');
      return;
    }
    setPending(true);
    try {
      saveStoredPin(pin.trim());
      const result = await uploadWorkbook({
        file,
        cutoffDate,
        stageMode,
        pin: pin.trim() || undefined,
      });
      showToast(
        `Shared snapshot saved · ${result.rowsLoaded} rows · ${result.accountsOpen} open · ${result.warnings.length} warning(s)`,
      );
      setFile(null);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Upload failed', 'err');
    } finally {
      setPending(false);
    }
  };

  const onCutoffChange = async (value: string) => {
    setCutoffDate(value);
    if (!latest || !value) return;
    try {
      await updateSettings({
        cutoffDate: value,
        stageMode,
        pin: pin.trim() || undefined,
      });
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not update cutoff', 'err');
    }
  };

  const onModeChange = async (value: StageMode) => {
    setStageMode(value);
    if (!latest) return;
    try {
      await updateSettings({
        cutoffDate,
        stageMode: value,
        pin: pin.trim() || undefined,
      });
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not update stage mode', 'err');
    }
  };

  const onClear = async () => {
    if (uploadPinRequired && !pin.trim()) {
      showToast('Upload PIN is required to clear the shared snapshot', 'err');
      return;
    }
    try {
      await clearData(pin.trim() || undefined);
      setFile(null);
      setCutoffDate(todayIso());
      setStageMode('date');
      showToast('Cleared shared snapshot');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not clear data', 'err');
    }
  };

  if (!ready) {
    return (
      <div className="sec">
        <p>Loading shared snapshot…</p>
      </div>
    );
  }

  return (
    <>
      <div className="sec">
        <h2>Upload the collections Excel file</h2>
        <form onSubmit={(e) => void onSubmit(e)}>
          <div className="drop">
            <b>Choose your .xlsx file</b>
            <p>
              The tabs for the 14 bases are read (Residential and Commercial tables); all other
              tabs are ignored with a warning. The file is processed in your browser, then the
              result is saved so every viewer sees the same data.
            </p>
            <label className="btn ghost">
              <input
                type="file"
                accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
                hidden
                onChange={(e) => setFile(e.target.files?.[0] ?? null)}
              />
              Select file
            </label>
            <span style={{ marginLeft: 12, fontWeight: 600 }}>
              {file ? file.name : 'No file selected'}
            </span>
          </div>

          <div className="fgrid">
            <label>
              Cutoff date
              <input
                type="date"
                value={cutoffDate}
                onChange={(e) => void onCutoffChange(e.target.value)}
                required
              />
            </label>
            <label>
              How to calculate the stage
              <select
                value={stageMode}
                onChange={(e) => void onModeChange(e.target.value as StageMode)}
              >
                <option value="date">By service date</option>
                <option value="label">Use the Aging bucket column</option>
              </select>
            </label>
            <label>
              Upload PIN{uploadPinRequired ? '' : ' (optional)'}
              <input
                type="password"
                autoComplete="off"
                value={pin}
                onChange={(e) => setPin(e.target.value)}
                placeholder={uploadPinRequired ? 'Required to upload' : 'Only if configured'}
              />
            </label>
          </div>

          <div className="note" style={{ margin: 0 }}>
            By service date, using the dashboard ranges: 1–15, 16–30, 31–45, 46–60 and over 60
            days before the cutoff date.
            {fromServer
              ? ' Source of truth: shared API snapshot (IndexedDB is cache only).'
              : ' API unreachable — showing local cache if any.'}
          </div>

          <div className="acts">
            <button className="btn" type="submit" disabled={!file || pending}>
              {pending ? 'Processing…' : 'Upload file'}
            </button>
            {uploads.length > 0 ? (
              <button className="btn ghost" type="button" onClick={() => void onClear()}>
                Clear shared data
              </button>
            ) : null}
            <Link to="/">Back to dashboard</Link>
          </div>
        </form>
      </div>

      <div className="sec">
        <h2>Upload history</h2>
        <div className="sub" style={{ marginBottom: 14 }}>
          Previous uploads, newest first
        </div>
        {uploads.length === 0 ? (
          <p className="hint">No uploads yet. When you upload an Excel file, it will appear here.</p>
        ) : (
          <div className="tw">
            <table className="at">
              <thead>
                <tr>
                  <th>File</th>
                  <th>Cutoff</th>
                  <th>Mode</th>
                  <th className="num">Read</th>
                  <th className="num">Loaded</th>
                  <th>Uploaded</th>
                </tr>
              </thead>
              <tbody>
                {uploads.map((u) => (
                  <tr key={u.id}>
                    <td>
                      <b>{u.filename}</b>
                    </td>
                    <td>{u.cutoff_date}</td>
                    <td>{u.stage_mode === 'date' ? 'Date' : 'Aging'}</td>
                    <td className="num">{u.rows_read}</td>
                    <td className="num">{u.rows_loaded}</td>
                    <td>{new Date(u.uploaded_at).toLocaleString('en-US')}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {latest ? (
          <div className="note">
            Latest: {latest.filename}
            {latest.warnings.length ? ` · ${latest.warnings.length} warning(s)` : ''}
          </div>
        ) : null}
      </div>

      {toast ? (
        <div className={`toast msg ${toastKind}`} role="status">
          {toast}
        </div>
      ) : null}
    </>
  );
}

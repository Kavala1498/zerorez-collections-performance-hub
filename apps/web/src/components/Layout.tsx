import { useEffect } from 'react';
import { Outlet, useLocation, useParams } from 'react-router-dom';
import { BASES } from '@zerorez/shared';
import { useData } from '../data/DataContext';
import { useSegment } from '../hooks/useSegment';
import { useTheme } from '../hooks/useTheme';
import { formatCutoffLong } from '../lib/format';
import { BackToTop } from './BackToTop';
import { SegmentToggle } from './SegmentToggle';
import { TabStrip } from './TabStrip';

function pageMeta(
  pathname: string,
  baseId: string | undefined,
  cutoff: string | null,
): { title: string; subtitle: string; showSegment: boolean } {
  if (pathname.startsWith('/upload') || pathname.startsWith('/cargar')) {
    return {
      title: 'Upload Data',
      subtitle: 'Load a new collections workbook',
      showSegment: false,
    };
  }
  if (pathname.startsWith('/bases/') && baseId) {
    const base = BASES.find((b) => b.id === baseId);
    const name = base?.name ?? baseId;
    return {
      title: name,
      subtitle: `Base detail · Cutoff ${formatCutoffLong(cutoff)} · Gross basis`,
      showSegment: true,
    };
  }
  return {
    title: 'Portfolio Overview',
    subtitle: `Past-due receivables · Cutoff ${formatCutoffLong(cutoff)} · Gross basis`,
    showSegment: true,
  };
}

export function Layout() {
  const location = useLocation();
  const params = useParams();
  const { resolved, toggle } = useTheme();
  const [segment, setSegment] = useSegment();
  const { state, ready, revision } = useData();
  void revision;

  const cutoff =
    ready && state.uploads.length > 0
      ? [...state.uploads].sort((a, b) => {
          const byUploaded = b.uploaded_at.localeCompare(a.uploaded_at);
          if (byUploaded !== 0) return byUploaded;
          return b.cutoff_date.localeCompare(a.cutoff_date);
        })[0]?.cutoff_date ?? null
      : null;

  const baseId = params.id ? decodeURIComponent(params.id) : undefined;
  const meta = pageMeta(location.pathname, baseId, cutoff);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [location.pathname]);

  return (
    <div className="app-shell">
      <header className="band">
        <div className="bw">
          <button
            type="button"
            className="theme-toggle"
            aria-label="Switch between light and dark mode"
            onClick={toggle}
          >
            {resolved === 'dark' ? '☀ Light mode' : '☾ Dark mode'}
          </button>
          <div className="brand-row">
            <b>
              zerorez<sup>®</sup>
            </b>
            <div className="brand-meta">
              <span className="brand-tag">Collections Performance Hub</span>
              <span className="brand-by">Developed by Alejandro Torres</span>
            </div>
          </div>
          <div className="hrow">
            <div>
              <h1>{meta.title}</h1>
              <div className="sub">{meta.subtitle}</div>
            </div>
            {meta.showSegment ? (
              <SegmentToggle value={segment} onChange={setSegment} />
            ) : (
              <div style={{ visibility: 'hidden' }} aria-hidden="true">
                <SegmentToggle value={segment} onChange={setSegment} />
              </div>
            )}
          </div>
          <TabStrip />
        </div>
      </header>
      <div className="w">
        <Outlet />
      </div>
      <BackToTop />
    </div>
  );
}

import { useEffect, useRef } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { BASES } from '@zerorez/shared';

const TABS = [
  { to: '/', label: 'Overview', pin: true, end: true },
  ...[...BASES]
    .sort((a, b) => a.name.localeCompare(b.name))
    .map((b) => ({
      to: `/bases/${encodeURIComponent(b.id)}`,
      label: b.name,
      pin: false,
      end: false,
    })),
  { to: '/upload', label: 'Upload data', pin: false, end: false },
];

export function TabStrip() {
  const location = useLocation();
  const tabsRef = useRef<HTMLDivElement>(null);
  const leftRef = useRef<HTMLButtonElement>(null);
  const rightRef = useRef<HTMLButtonElement>(null);

  const updateArrows = () => {
    const el = tabsRef.current;
    const left = leftRef.current;
    const right = rightRef.current;
    if (!el || !left || !right) return;
    left.disabled = el.scrollLeft < 4;
    right.disabled = el.scrollLeft + el.clientWidth >= el.scrollWidth - 4;
  };

  useEffect(() => {
    const el = tabsRef.current;
    if (!el) return;
    updateArrows();
    const onScroll = () => updateArrows();
    el.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', updateArrows);
    return () => {
      el.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', updateArrows);
    };
  }, []);

  useEffect(() => {
    const el = tabsRef.current;
    if (!el) return;
    const active = el.querySelector<HTMLAnchorElement>('a.on');
    if (!active) return;
    el.scrollTo({
      left: active.offsetLeft - el.clientWidth / 2 + active.offsetWidth / 2,
      behavior: 'smooth',
    });
    updateArrows();
  }, [location.pathname]);

  const step = () => Math.max((tabsRef.current?.clientWidth ?? 0) * 0.6, 200);

  return (
    <div className="tabwrap">
      <button
        ref={leftRef}
        type="button"
        className="ar"
        aria-label="Scroll bases left"
        onClick={() => tabsRef.current?.scrollBy({ left: -step(), behavior: 'smooth' })}
      >
        ‹
      </button>
      <div className="tabs" ref={tabsRef}>
        {TABS.map((tab) => (
          <NavLink
            key={tab.to}
            to={tab.to}
            end={tab.end}
            className={({ isActive }) => `${isActive ? 'on' : ''}${tab.pin ? ' pin' : ''}`.trim()}
          >
            {tab.label}
          </NavLink>
        ))}
      </div>
      <button
        ref={rightRef}
        type="button"
        className="ar"
        aria-label="Scroll bases right"
        onClick={() => tabsRef.current?.scrollBy({ left: step(), behavior: 'smooth' })}
      >
        ›
      </button>
    </div>
  );
}

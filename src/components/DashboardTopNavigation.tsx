import React, { useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ChevronDown, House, Menu, X } from 'lucide-react';

export interface DashboardNavigationItem {
  id: string;
  label: string;
  icon?: React.ReactNode;
  count?: number;
  isActive?: boolean;
  onSelect: () => void;
}

export interface DashboardNavigationGroup {
  label: string;
  items: DashboardNavigationItem[];
}

interface DashboardTopNavigationProps {
  groups: DashboardNavigationGroup[];
  activeId: string;
  ariaLabel: string;
}

export const DashboardTopNavigation: React.FC<DashboardTopNavigationProps> = ({
  groups,
  activeId,
  ariaLabel,
}) => {
  const [headerSlot, setHeaderSlot] = useState<HTMLElement | null>(null);
  const navRef = useRef<HTMLElement | null>(null);
  const mobileNavRef = useRef<HTMLDivElement | null>(null);
  const mobileTriggerRef = useRef<HTMLButtonElement | null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const mobileMenuId = useId();
  const activeItem = groups
    .flatMap((group) => group.items)
    .find((item) => item.id === activeId || item.isActive);

  useEffect(() => {
    setHeaderSlot(document.getElementById('dashboard-navigation-slot'));
  }, []);

  useEffect(() => {
    if (!headerSlot) return;
    const closeOnOutsideClick = (event: PointerEvent) => {
      if (event.target instanceof Node) {
        if (!mobileNavRef.current?.contains(event.target)) setMobileOpen(false);
        if (!navRef.current?.contains(event.target)) {
          navRef.current?.querySelectorAll<HTMLDetailsElement>('details[open]').forEach((menu) => {
            menu.open = false;
          });
        }
      }
    };
    document.addEventListener('pointerdown', closeOnOutsideClick);
    return () => document.removeEventListener('pointerdown', closeOnOutsideClick);
  }, [headerSlot]);

  useEffect(() => {
    if (!mobileOpen) return;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMobileOpen(false);
        mobileTriggerRef.current?.focus();
      }
    };
    const closeOnDesktopResize = () => {
      if (window.matchMedia('(min-width: 40.0625rem)').matches) setMobileOpen(false);
    };
    document.addEventListener('keydown', closeOnEscape);
    window.addEventListener('resize', closeOnDesktopResize);
    return () => {
      document.removeEventListener('keydown', closeOnEscape);
      window.removeEventListener('resize', closeOnDesktopResize);
    };
  }, [mobileOpen]);

  const closeOpenMenus = () => {
    navRef.current?.querySelectorAll<HTMLDetailsElement>('details[open]').forEach((menu) => {
      menu.open = false;
    });
  };

  if (!headerSlot) return null;

  const selectMobileItem = (item: DashboardNavigationItem) => {
    closeOpenMenus();
    item.onSelect();
    setMobileOpen(false);
  };

  return createPortal(
    <>
      <nav
        ref={navRef}
        aria-label={ariaLabel}
        className="dashboard-navigation-desktop relative z-20 w-full rounded-lg border border-stone-200 bg-white text-slate-700 shadow-sm"
      >
        <div className="dashboard-navigation-items">
          {groups.map((group) => {
            const active = group.items.some((item) => item.id === activeId || item.isActive);
            if (group.items.length === 1) {
              const item = group.items[0];
              return (
                <button
                  key={group.label}
                  type="button"
                  onClick={() => {
                    closeOpenMenus();
                    item.onSelect();
                  }}
                  aria-current={item.id === activeId || item.isActive ? 'page' : undefined}
                  className={`dashboard-navigation-item inline-flex min-h-10 shrink-0 items-center gap-2 rounded px-3 text-sm transition-colors hover:bg-stone-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-700 ${item.id === activeId || item.isActive ? 'bg-green-50 font-semibold text-green-800' : 'font-medium'}`}
                >
                  {item.icon}
                  <span>{item.label}</span>
                  {item.count !== undefined && (
                    <span className="rounded-full bg-stone-100 px-1.5 text-xs text-stone-600">
                      {item.count}
                    </span>
                  )}
                </button>
              );
            }
            return (
              <details
                key={group.label}
                className="dashboard-navigation-group group relative shrink-0"
                onToggle={(event) => {
                  if (!event.currentTarget.open) return;
                  const siblings =
                    event.currentTarget.parentElement?.querySelectorAll('details[open]') ?? [];
                  siblings.forEach((sibling) => {
                    if (sibling !== event.currentTarget)
                      (sibling as HTMLDetailsElement).open = false;
                  });
                }}
              >
                <summary
                  className={`dashboard-navigation-trigger flex min-h-10 cursor-pointer list-none items-center gap-2 rounded px-3 text-sm transition-colors hover:bg-stone-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-700 [&::-webkit-details-marker]:hidden ${active ? 'bg-green-50 font-semibold text-green-800' : 'font-medium'}`}
                >
                  {group.label}
                  <ChevronDown
                    aria-hidden="true"
                    className="h-4 w-4 transition-transform group-open:rotate-180"
                  />
                </summary>
                <div className="dashboard-navigation-menu text-slate-700">
                  {group.items.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={(event) => {
                        item.onSelect();
                        const details = event.currentTarget.closest('details');
                        if (details) details.open = false;
                      }}
                      aria-current={item.id === activeId || item.isActive ? 'page' : undefined}
                      className={`flex min-h-10 w-full items-center gap-3 px-4 py-2 text-left text-sm hover:bg-green-50 focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-green-700 ${item.id === activeId ? 'bg-green-50 font-semibold text-green-800' : ''}`}
                    >
                      {item.icon}
                      <span className="flex-1">{item.label}</span>
                      {item.count !== undefined && (
                        <span className="rounded-full bg-stone-100 px-2 py-0.5 text-xs tabular-nums text-stone-600">
                          {item.count}
                        </span>
                      )}
                    </button>
                  ))}
                </div>
              </details>
            );
          })}
        </div>
      </nav>

      <div ref={mobileNavRef} className="dashboard-navigation-mobile">
        <button
          ref={mobileTriggerRef}
          type="button"
          aria-label={mobileOpen ? 'Cerrar menú de navegación' : 'Abrir menú de navegación'}
          aria-expanded={mobileOpen}
          aria-controls={mobileMenuId}
          onClick={() => setMobileOpen((isOpen) => !isOpen)}
          className="dashboard-navigation-mobile-trigger"
        >
          {mobileOpen ? (
            <X aria-hidden="true" className="h-5 w-5 shrink-0" />
          ) : (
            <Menu aria-hidden="true" className="h-5 w-5 shrink-0" />
          )}
          <span className="font-semibold">Menú</span>
          <span aria-hidden="true" className="text-stone-300">
            |
          </span>
          <span className="min-w-0 flex-1 truncate text-left font-medium text-slate-600">
            {activeItem?.label || 'Navegación'}
          </span>
          <ChevronDown
            aria-hidden="true"
            className={`h-4 w-4 shrink-0 transition-transform ${mobileOpen ? 'rotate-180' : ''}`}
          />
        </button>

        {mobileOpen && (
          <div
            id={mobileMenuId}
            role="region"
            aria-label={ariaLabel}
            className="dashboard-navigation-mobile-panel"
          >
            {groups.map((group) => (
              <section key={group.label} className="dashboard-navigation-mobile-group">
                <h2 className="dashboard-navigation-mobile-heading">{group.label}</h2>
                <div className="space-y-1">
                  {group.items.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => selectMobileItem(item)}
                      aria-current={item.id === activeId ? 'page' : undefined}
                      className={`dashboard-navigation-mobile-item ${item.id === activeId || item.isActive ? 'is-active' : ''}`}
                    >
                      <span className="min-w-0 flex-1 truncate">{item.label}</span>
                      {item.count !== undefined && (
                        <span className="dashboard-navigation-mobile-count">{item.count}</span>
                      )}
                    </button>
                  ))}
                </div>
              </section>
            ))}
          </div>
        )}
      </div>
    </>,
    headerSlot
  );
};

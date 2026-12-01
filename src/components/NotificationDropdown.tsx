import React, { useEffect, useRef } from 'react';
import { Notification, Tutoring } from '../core/types';
import { CheckCheck, Info, Inbox } from 'lucide-react';
import { formatDateTimeText } from '../core/utils/time-formatting';

interface NotificationDropdownProps {
  notifications: Notification[];
  tutorings?: Tutoring[];
  onMarkRead: (id: string) => void;
  onMarkAllRead: () => void;
  onSelectTutoring?: (tutoring: Tutoring) => void;
  onClose: () => void;
  triggerRef: React.RefObject<HTMLButtonElement>;
}

/** Resuelve la tutoría asociada: tutoringId directo primero, coincidencia por código como legado. */
function resolveTutoring(notif: Notification, tutorings: Tutoring[]): Tutoring | undefined {
  if (notif.tutoringId) {
    const direct = tutorings.find((t) => t.id === notif.tutoringId);
    if (direct) return direct;
  }
  return tutorings.find(
    (t) =>
      (t.code && (notif.content.includes(t.code) || notif.subject.includes(t.code))) ||
      notif.content.includes(t.id) ||
      notif.content.includes(t.subjectCourseName)
  );
}

function formatRelativeTime(value: string): string {
  const normalized = value.includes('T') ? value : value.replace(' ', 'T');
  const hasTimezone = /(?:Z|[+-]\d{2}:?\d{2})$/i.test(normalized);
  const timestamp = new Date(
    hasTimezone
      ? normalized
      : /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(normalized)
        ? `${normalized}:00Z`
        : `${normalized}Z`
  );
  if (Number.isNaN(timestamp.getTime())) return value;

  const elapsedSeconds = Math.max(0, Math.floor((Date.now() - timestamp.getTime()) / 1000));
  if (elapsedSeconds < 60) return 'Hace un momento';

  const units: Array<[Intl.RelativeTimeFormatUnit, number]> = [
    ['year', 31_536_000],
    ['month', 2_592_000],
    ['day', 86_400],
    ['hour', 3_600],
    ['minute', 60],
  ];
  const [unit, secondsPerUnit] = units.find(([, seconds]) => elapsedSeconds >= seconds) || units[4];
  const relative = new Intl.RelativeTimeFormat('es', { numeric: 'always' }).format(
    -Math.floor(elapsedSeconds / secondsPerUnit),
    unit
  );
  return relative.charAt(0).toLocaleUpperCase('es') + relative.slice(1);
}

/**
 * Panel de notificaciones anclado a la campana.
 */
export const NotificationDropdown: React.FC<NotificationDropdownProps> = ({
  notifications,
  tutorings = [],
  onMarkRead,
  onMarkAllRead,
  onSelectTutoring,
  onClose,
  triggerRef,
}) => {
  const panelRef = useRef<HTMLDivElement>(null);
  const unreadCount = notifications.filter((n) => !n.isRead).length;

  useEffect(() => {
    panelRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
        triggerRef.current?.focus();
      }
    };
    const onPointerDown = (e: PointerEvent) => {
      const target = e.target;
      if (!(target instanceof Node)) return;
      if (panelRef.current?.contains(target) || triggerRef.current?.contains(target)) return;
      onClose();
    };
    window.addEventListener('keydown', onKey);
    document.addEventListener('pointerdown', onPointerDown);
    return () => {
      window.removeEventListener('keydown', onKey);
      document.removeEventListener('pointerdown', onPointerDown);
    };
  }, [onClose, triggerRef]);

  const handleItemClick = (notif: Notification) => {
    if (!notif.isRead) onMarkRead(notif.id);
    const target = resolveTutoring(notif, tutorings);
    if (target && onSelectTutoring) {
      onClose();
      onSelectTutoring(target);
    }
  };

  return (
    <>
      <div
        id="notification-panel"
        ref={panelRef}
        role="dialog"
        aria-label="Notificaciones del sistema"
        tabIndex={-1}
        className="fixed left-2 right-2 top-[calc(env(safe-area-inset-top)+4rem)] z-50 flex max-h-[min(72dvh,38rem)] w-auto max-w-[calc(100vw-1rem)] flex-col overflow-hidden rounded-md border border-stone-300 bg-white shadow-xl sm:absolute sm:left-auto sm:right-0 sm:top-full sm:mt-2 sm:w-[min(92vw,25rem)]"
      >
        <header className="flex min-h-10 items-center justify-between gap-3 border-b border-stone-200 bg-stone-50 px-3 py-2">
          <h3 className="text-xs font-semibold text-slate-800">Notificaciones</h3>
          <div className="flex items-center gap-2">
            {unreadCount > 0 && (
              <span className="text-[10px] text-stone-500">{unreadCount} sin leer</span>
            )}
            {unreadCount > 0 && (
              <button
                id="btn-mark-all-read"
                type="button"
                onClick={onMarkAllRead}
                className="inline-flex min-h-7 shrink-0 items-center gap-1 rounded px-1.5 text-[10px] font-medium text-brand-700 transition-colors hover:bg-brand-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-700"
              >
                <CheckCheck aria-hidden="true" className="h-3.5 w-3.5" />
                <span>Marcar todas leídas</span>
              </button>
            )}
          </div>
        </header>

        <div className="flex-1 overflow-y-auto" role="list" aria-label="Lista de notificaciones">
          {notifications.length === 0 ? (
            <div className="px-6 py-12 text-center">
              <span className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-stone-100 text-stone-400">
                <Inbox aria-hidden="true" className="h-5 w-5" />
              </span>
              <p className="mt-3 text-sm font-medium text-slate-800">No tienes notificaciones</p>
              <p className="mt-1 text-xs text-stone-500">
                Aquí aparecerán las novedades de tus tutorías.
              </p>
            </div>
          ) : (
            <ul role="group" aria-label="Notificaciones">
              {notifications.map((notif) => (
                <NotificationItem key={notif.id} notification={notif} onClick={handleItemClick} />
              ))}
            </ul>
          )}
        </div>
      </div>
    </>
  );
};

const NotificationItem: React.FC<{
  notification: Notification;
  onClick: (notification: Notification) => void;
}> = ({ notification, onClick }) => (
  <li>
    <button
      type="button"
      onClick={() => onClick(notification)}
      className={`flex w-full items-start gap-1.5 border-b border-stone-300 px-3 py-2.5 text-left transition-colors last:border-b-0 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-brand-700 ${notification.isRead ? 'bg-white hover:bg-stone-50' : 'bg-white hover:bg-blue-50/40'}`}
    >
      <Info aria-hidden="true" className="mt-0.5 h-3.5 w-3.5 shrink-0 fill-stone-500 text-white" />
      <span className="min-w-0 flex-1">
        <span
          className={`text-sm leading-snug text-brand-700 ${notification.isRead ? 'font-medium' : 'font-semibold'}`}
        >
          {notification.subject}
        </span>
        <span className="mt-0.5 block whitespace-normal text-sm leading-[1.4] text-stone-700">
          {formatDateTimeText(notification.content)}
        </span>
        <span className="mt-1.5 block text-[11px] leading-none text-stone-500">
          {formatRelativeTime(notification.createdAt)}
        </span>
      </span>
    </button>
  </li>
);

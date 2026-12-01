import React, { useState, type ReactNode } from 'react';
import { Calendar, ChevronDown, Clock, Users } from 'lucide-react';
import { Tutoring, TutoringStatus } from '../core/types';
import { StatusBadge } from './StatusBadge';
import { formatDateLabel, formatScheduleLabel } from '../core/utils/time-formatting';

interface TutoringHistoryCardProps {
  tutoring: Tutoring;
  date: string;
  time: string;
  personName: string;
  personLabel: string;
  personAvatar: ReactNode;
  typeLabel: string;
  participantCount: number;
  children?: ReactNode;
  actions: ReactNode;
}

const statusSurface: Record<TutoringStatus, string> = {
  [TutoringStatus.PENDING]: 'bg-amber-50/60',
  [TutoringStatus.APPROVED]: 'bg-emerald-50/50',
  [TutoringStatus.IN_PROGRESS]: 'bg-sky-50/50',
  [TutoringStatus.COMPLETED]: 'bg-stone-50/70',
  [TutoringStatus.CANCELLED]: 'bg-rose-50/50',
};

export const TutoringHistoryCard: React.FC<TutoringHistoryCardProps> = ({
  tutoring,
  date,
  time,
  personName,
  personLabel,
  personAvatar,
  typeLabel,
  participantCount,
  children,
  actions,
}) => {
  const [expanded, setExpanded] = useState(false);
  const detailsId = `history-details-${tutoring.id}`;
  const historyDate = formatDateLabel(tutoring.reservDate, date);
  const historyTime = formatScheduleLabel(
    tutoring.reservTime || tutoring.scheduleLabel || time
  );

  return (
    <article
      data-status={tutoring.status}
      className="overflow-hidden rounded-xl border border-stone-200 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition-shadow hover:shadow-sm"
    >
      <button
        type="button"
        aria-expanded={expanded}
        aria-controls={detailsId}
        onClick={() => setExpanded((value) => !value)}
        className={`grid min-h-16 w-full cursor-pointer grid-cols-1 gap-x-4 gap-y-3 px-4 py-3 text-left transition-colors hover:bg-stone-50/70 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-brand-700 sm:grid-cols-[minmax(0,1fr)_minmax(280px,1fr)] sm:items-center sm:gap-y-2 sm:px-5 lg:grid-cols-[minmax(0,2.2fr)_minmax(0,1fr)_minmax(0,1fr)_40px_76px_88px_16px] ${statusSurface[tutoring.status] || 'bg-white'}`}
      >
        <span className="flex min-w-0 items-start gap-2.5 sm:items-center lg:col-start-1">
          <span className="min-w-0 flex-1 overflow-x-auto">
            <span title={tutoring.subjectCourseName || tutoring.subject} className="block w-max min-w-full whitespace-nowrap text-xs font-semibold leading-5 text-slate-900 sm:text-sm">
              {tutoring.subjectCourseName || tutoring.subject}
            </span>
            {tutoring.subjectCourseName && tutoring.subject && tutoring.subject !== tutoring.subjectCourseName && (
              <span title={tutoring.subject} className="mt-0.5 block w-max min-w-full whitespace-nowrap text-xs text-stone-500">{tutoring.subject}</span>
            )}
          </span>
          <span className="shrink-0 rounded-md border border-stone-200 bg-white/80 px-2 py-1 font-mono text-[10px] text-stone-500">
            {tutoring.code}
          </span>
          <span className="sm:hidden"><StatusBadge status={tutoring.status} size="sm" /></span>
        </span>

        <span className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1 text-xs text-stone-600 lg:col-start-2">
          <span className="inline-flex items-center gap-1.5">
            <Calendar aria-hidden="true" className="h-3.5 w-3.5 shrink-0 text-brand-700" />
            <span className="whitespace-nowrap">{historyDate}</span>
          </span>
          <span className="inline-flex items-center gap-1.5 tabular-nums">
            <Clock aria-hidden="true" className="h-3.5 w-3.5 shrink-0 text-brand-700" />
            <span className="whitespace-nowrap">{historyTime}</span>
          </span>
        </span>

        <span className="flex min-w-0 items-center gap-2.5 lg:col-start-3">
          <span className="shrink-0">{personAvatar}</span>
          <span className="min-w-0 flex-1">
            <span className="block text-[10px] font-medium leading-4 text-stone-500">{personLabel}</span>
            <span className="block truncate text-xs font-semibold text-slate-800">{personName}</span>
          </span>
        </span>

        <span className="flex items-center justify-between gap-3 sm:col-span-2 lg:contents">
          <span className="flex items-center gap-2 lg:contents">
            <span className="inline-flex shrink-0 items-center gap-1 text-[11px] text-stone-500 lg:col-start-4 lg:justify-self-center">
              <Users aria-hidden="true" className="h-3.5 w-3.5" />
              <span className="hidden lg:inline">{participantCount}</span>
              <span className="lg:hidden">{participantCount} {participantCount === 1 ? 'participante' : 'participantes'}</span>
            </span>
            <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold lg:col-start-5 lg:justify-self-center ${typeLabel === 'Grupal' ? 'bg-violet-100 text-violet-700' : 'bg-slate-100 text-slate-700'}`}>
              {typeLabel}
            </span>
          </span>
          <span className="inline-flex sm:justify-self-end lg:col-start-6 lg:justify-self-center"><StatusBadge status={tutoring.status} size="sm" /></span>
          <ChevronDown aria-hidden="true" className={`h-4 w-4 shrink-0 justify-self-end text-stone-500 transition-transform duration-200 sm:col-start-2 sm:row-start-1 lg:col-start-7 lg:row-start-1 ${expanded ? 'rotate-180' : ''}`} />
        </span>
      </button>

      {expanded && (
        <div id={detailsId} className="flex flex-col gap-4 border-t border-stone-200 bg-white px-4 py-4 sm:flex-row sm:items-start sm:justify-between sm:px-5">
          <div className="min-w-0 flex-1 space-y-2 text-sm text-stone-600">
            <p className="text-xs font-semibold text-slate-700">
              {tutoring.status === TutoringStatus.CANCELLED
                ? 'Tutoría cancelada'
                : tutoring.status === TutoringStatus.COMPLETED
                  ? 'Sesión finalizada'
                  : tutoring.status === TutoringStatus.PENDING
                    ? 'Pendiente de aprobación'
                    : tutoring.status === TutoringStatus.APPROVED
                      ? 'Sesión aprobada'
                      : 'Sesión en curso'}
            </p>
            {children}
          </div>
          <div className="flex flex-wrap items-center gap-2 sm:justify-end">{actions}</div>
        </div>
      )}
    </article>
  );
};

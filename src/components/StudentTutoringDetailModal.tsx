import React from 'react';
import { Tutoring, TutoringModality, TutoringStatus, User, UserRole } from '../core/types';
import { StatusBadge } from './StatusBadge';
import { AttachmentViewerModal } from './AttachmentViewerModal';
import { UserAvatar } from './UserAvatar';
import { db } from '../core/infrastructure/database/database';
import { formatDateLabel, formatScheduleLabel } from '../core/utils/time-formatting';
import {
  X,
  BookOpen,
  Users,
  FileText,
  ExternalLink,
  Paperclip,
  GraduationCap,
  Copy,
  Check,
} from 'lucide-react';

interface StudentTutoringDetailModalProps {
  tutoring: Tutoring;
  currentUser: User;
  onClose: () => void;
}

export const StudentTutoringDetailModal: React.FC<StudentTutoringDetailModalProps> = ({
  tutoring,
  currentUser,
  onClose,
}) => {
  const [viewingAttachment, setViewingAttachment] = React.useState<{
    fileName: string;
    fileUrl: string;
  } | null>(null);
  const [copiedId, setCopiedId] = React.useState(false);
  const creatorName = tutoring.createdByName || tutoring.petitionerStudentName;
  const petitioner = db.users.find(
    (user) =>
      user.id === (tutoring.createdByUserId || tutoring.petitionerStudentId) ||
      user.fullName === creatorName
  );
  const teacherCreator =
    (tutoring.createdByRole || tutoring.creatorRole) === UserRole.TEACHER ||
    tutoring.petitionerStudentId === tutoring.teacherId;
  const teacher = db.users.find(
    (user) => user.id === tutoring.teacherId || user.fullName === tutoring.teacherName
  );
  const displayDate = formatDateLabel(tutoring.reservDate, 'Fecha pendiente');

  const videoLink =
    tutoring.modality === TutoringModality.VIRTUAL &&
    (tutoring.space?.startsWith('http://') || tutoring.space?.startsWith('https://'));

  return (
    <div
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/45 p-3 backdrop-blur-[2px] animate-in fade-in sm:p-6"
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="student-tutoring-detail-title"
        className="flex max-h-[84vh] w-[92vw] max-w-[26rem] flex-col overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-2xl animate-in zoom-in-95"
      >
        <header className="shrink-0 border-b border-stone-200 px-4 py-2.5 sm:px-5 sm:py-3">
          <div className="flex items-center justify-between gap-2.5">
            <div className="flex min-w-0 items-center gap-2.5">
            <div className="flex min-w-0 items-center gap-2.5">
              <span aria-hidden="true" className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-700">
                <BookOpen className="h-4 w-4" />
              </span>
              <span className="shrink-0 text-sm font-semibold text-brand-700">Tutoría #{tutoring.code}</span>
            </div>
            <StatusBadge status={tutoring.status} size="sm" />
            </div>
            <div className="flex shrink-0 items-center gap-1.5">
              <button type="button" onClick={onClose} aria-label="Cerrar detalle de tutoría" className="flex h-8 w-8 items-center justify-center rounded-lg text-stone-500 transition-colors hover:bg-stone-100 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-700">
                <X aria-hidden="true" className="h-4 w-4" />
              </button>
            </div>
          </div>
          <div aria-hidden="true" className="ml-11 mt-2 border-t border-stone-200" />
          <div className="mt-2">
            <h2 id="student-tutoring-detail-title" className="break-words text-2xl font-bold leading-tight tracking-tight text-slate-900">
              {tutoring.subject}
            </h2>
            <div className="mt-0.5 flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
              {tutoring.subjectCourseName && tutoring.subjectCourseName !== tutoring.subject && (
                <p className="flex min-w-0 items-center gap-1.5 text-sm font-medium text-stone-500">
                  <GraduationCap aria-hidden="true" className="h-4 w-4 shrink-0 text-stone-400" />
                  <span className="break-words">{tutoring.subjectCourseName}</span>
                </p>
              )}
            </div>
          </div>
        </header>

        <div className="flex-1 space-y-2.5 overflow-y-auto px-3 py-2.5 text-xs sm:px-4 sm:py-3">
          <section className="flex min-w-0 items-center justify-between gap-2.5 rounded-xl border border-stone-200 bg-white p-2.5">
            <div className="flex min-w-0 items-center gap-2.5">
              <UserAvatar user={petitioner} name={creatorName} photoUrl={petitioner?.photoUrl} role={teacherCreator ? UserRole.TEACHER : UserRole.STUDENT} size="md" className="shrink-0 border border-stone-200" />
              <div className="min-w-0">
                <span className="text-[10px] font-semibold uppercase tracking-wide text-stone-500">{teacherCreator ? 'Convocada por el docente' : 'Estudiante solicitante'}</span>
                <p className="break-words text-sm font-semibold text-slate-900">{creatorName}</p>
                {petitioner?.careerName && <p className="truncate text-xs text-stone-500">{petitioner.careerName}</p>}
              </div>
            </div>
            <span className={`inline-flex shrink-0 items-center rounded-full px-2 py-1 text-[10px] font-semibold ${tutoring.type === 'GROUP' ? 'bg-violet-50 text-violet-700' : 'bg-slate-100 text-slate-700'}`}>
              {tutoring.type === 'GROUP' ? 'Grupal' : 'Individual'}
            </span>
          </section>

          {tutoring.details && (
            <section className="rounded-xl border border-stone-200 bg-white p-2.5">
              <h3 className="flex items-center gap-1.5 text-sm font-semibold text-slate-900"><FileText aria-hidden="true" className="h-4 w-4 text-brand-700" />Descripción y dudas</h3>
              <p className="mt-1.5 whitespace-pre-wrap rounded-lg border border-stone-200 bg-stone-50 px-2.5 py-2 text-xs leading-relaxed text-slate-700">{tutoring.details}</p>
            </section>
          )}

          <section aria-label="Fecha, horario y modalidad" className="flex min-w-0 flex-nowrap items-center justify-between gap-1.5 border-y border-stone-100 py-2 text-[10px] font-medium text-slate-800 sm:text-xs">
            <span className="shrink-0 whitespace-nowrap">{displayDate}</span>
            <span aria-hidden="true" className="h-4 shrink-0 border-l border-stone-300" />
            <span className="shrink-0 whitespace-nowrap">{formatScheduleLabel(tutoring.reservTime || tutoring.scheduleLabel) || 'Por definir'}</span>
            <span aria-hidden="true" className="h-4 shrink-0 border-l border-stone-300" />
            <span className="min-w-0 break-words text-center">{tutoring.modality === TutoringModality.PRESENCIAL ? 'Presencial' : 'Virtual'}{tutoring.space && !videoLink ? ` · ${tutoring.space}` : !videoLink ? ' · Enlace pendiente' : ''}</span>
            {videoLink && <a href={tutoring.space} target="_blank" rel="noreferrer" aria-label="Acceder a la videoconferencia" title="Acceder a la videoconferencia" className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-brand-700 text-white hover:bg-brand-800"><ExternalLink aria-hidden="true" className="h-3 w-3" /></a>}
          </section>

          <section className="rounded-xl border border-stone-200 bg-white p-2.5">
            <div className="mb-2 flex items-center gap-2 border-b border-stone-100 pb-2"><UserAvatar user={teacher} name={tutoring.teacherName} photoUrl={teacher?.photoUrl} role={UserRole.TEACHER} size="sm" className="shrink-0 border border-stone-200" /><div className="min-w-0"><p className="text-[10px] font-semibold uppercase text-stone-500">Docente</p><p className="break-words text-xs font-semibold text-slate-900">{tutoring.teacherName}</p></div></div>
            {!!tutoring.assistants?.length && <div className="space-y-1"><p className="flex items-center gap-1.5 text-[10px] font-semibold text-stone-500"><Users aria-hidden="true" className="h-3.5 w-3.5" />Participantes ({tutoring.assistants.length})</p>{tutoring.assistants.map((assistant) => { const assistantUser = db.users.find((user) => user.id === assistant.studentId || user.account === assistant.studentAccount); return <div key={assistant.id} className="flex min-w-0 items-start gap-2"><UserAvatar user={assistantUser} name={assistant.studentName} photoUrl={assistantUser?.photoUrl} role={UserRole.STUDENT} size="xs" /><span className="min-w-0 break-words text-xs text-slate-800">{assistant.studentName}</span><span className="ml-auto shrink-0 text-[10px] text-stone-500">{assistant.isPetitioner ? 'Solicitante' : 'Invitado'}</span></div>; })}</div>}
          </section>

          {tutoring.attachmentName && (
            <section className="flex items-center justify-between gap-2 rounded-xl border border-stone-200 p-2.5">
              <div className="flex min-w-0 items-center gap-2"><Paperclip aria-hidden="true" className="h-4 w-4 shrink-0 text-brand-700" /><div className="min-w-0"><p className="text-[10px] text-stone-500">Material adjunto</p><p className="truncate text-xs font-medium text-slate-800">{tutoring.attachmentName}</p></div></div>
              {tutoring.attachmentUrl && <button type="button" onClick={() => setViewingAttachment({ fileName: tutoring.attachmentName || 'Documento adjunto', fileUrl: tutoring.attachmentUrl! })} className="inline-flex h-8 shrink-0 items-center gap-1 rounded-lg border border-stone-200 px-2.5 text-[11px] font-medium text-slate-700 transition-colors hover:bg-stone-50"><FileText aria-hidden="true" className="h-3.5 w-3.5" />Ver archivo</button>}
            </section>
          )}

          {tutoring.status === TutoringStatus.CANCELLED && tutoring.cancelReason && <section role="alert" className="rounded-xl border border-danger-border bg-danger-soft p-2.5"><h3 className="text-xs font-semibold text-danger">Motivo de cancelación</h3><p className="mt-1 text-xs leading-relaxed text-danger">{tutoring.cancelReason}</p></section>}
        </div>

        <footer className="flex shrink-0 flex-wrap items-center gap-x-3 gap-y-2 border-t border-stone-200 bg-white px-4 py-2.5 sm:px-5">
          <div className="flex min-w-0 items-center gap-1"><span title={`ID: ${tutoring.id}`} className="min-w-0 max-w-[8rem] truncate text-[10px] text-stone-500">ID: {tutoring.id}</span><button type="button" aria-label="Copiar ID de tutoría" title={copiedId ? 'ID copiado' : 'Copiar ID'} onClick={() => { if (!navigator.clipboard?.writeText) return; void navigator.clipboard.writeText(tutoring.id).then(() => setCopiedId(true)).catch(() => setCopiedId(false)); }} className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-stone-500 hover:bg-stone-100 hover:text-brand-700">{copiedId ? <Check aria-hidden="true" className="h-3.5 w-3.5 text-brand-700" /> : <Copy aria-hidden="true" className="h-3.5 w-3.5" />}</button></div>
          <button type="button" onClick={onClose} className="ml-auto inline-flex h-8 items-center justify-center rounded-lg border border-stone-200 px-2.5 text-[11px] font-semibold text-slate-700 transition-colors hover:bg-stone-50">Cerrar</button>
        </footer>
      </section>

      {viewingAttachment && (
        <AttachmentViewerModal
          fileName={viewingAttachment.fileName}
          fileUrl={viewingAttachment.fileUrl}
          onClose={() => setViewingAttachment(null)}
        />
      )}
    </div>
  );
};

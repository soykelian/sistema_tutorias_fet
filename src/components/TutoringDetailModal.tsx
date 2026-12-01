import React from 'react';
import { Tutoring, TutoringModality, TutoringStatus, TutoringType, User, UserRole } from '../core/types';
import { StatusBadge } from './StatusBadge';
import {
  X,
  Calendar,
  Clock,
  BookOpen,
  User as UserIcon,
  MapPin,
  Video,
  Users,
  MessageSquare,
  FileText,
  ExternalLink,
  ShieldAlert,
  Paperclip,
  Copy,
  Check,
} from 'lucide-react';
import { AttachmentViewerModal } from './AttachmentViewerModal';
import { UserAvatar } from './UserAvatar';
import { db } from '../core/infrastructure/database/database';
import { formatDateLabel, formatScheduleLabel } from '../core/utils/time-formatting';

interface TutoringDetailModalProps {
  tutoring: Tutoring;
  currentUser: User;
  onClose: () => void;
  onGoToSection?: (section: 'requests' | 'history' | 'tutorings') => void;
  variant?: 'default' | 'teacher-history' | 'notification' | 'admin-requests';
}

export const TutoringDetailModal: React.FC<TutoringDetailModalProps> = ({
  tutoring,
  currentUser,
  onClose,
  variant = 'default',
}) => {
  const [viewingAttachment, setViewingAttachment] = React.useState<{
    fileName: string;
    fileUrl: string;
  } | null>(null);
  const [copiedId, setCopiedId] = React.useState(false);
  const isCompactDetail = variant === 'teacher-history' || variant === 'admin-requests';
  const isRedesigned =
    isCompactDetail || variant === 'notification';
  const sessionDate = formatDateLabel(tutoring.reservDate, 'Sin fecha definida');

  return (
    <div
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in"
    >
      <div
        className={`flex max-h-[84vh] w-[92vw] ${isCompactDetail ? 'max-w-[26rem]' : 'max-w-[34rem]'} flex-col overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-2xl animate-in zoom-in-95`}
      >
        {/* Header */}
        <div
          className={`border-b border-stone-200 px-4 py-2.5 sm:px-5 sm:py-3 ${isRedesigned ? 'bg-white' : 'bg-brand-50'}`}
        >
          {isCompactDetail ? (
            <>
              <div className="flex items-center justify-between gap-3">
                <div className="flex min-w-0 items-center gap-2.5">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand-50 text-brand-700"><BookOpen aria-hidden="true" className="h-5 w-5" /></span>
                  <span className="truncate text-sm font-semibold text-brand-700">Tutoría #{tutoring.code || '—'}</span>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <StatusBadge status={tutoring.status} size="sm" />
                  <button onClick={onClose} aria-label="Cerrar detalle" className="rounded-lg p-1 text-stone-500 transition-colors hover:bg-stone-100 hover:text-slate-900"><X aria-hidden="true" className="h-4 w-4" /></button>
                </div>
              </div>
              <div className="ml-11 mt-2 border-t border-stone-200 pt-2">
                <h3 className="break-words text-lg font-bold leading-tight tracking-tight text-slate-900">{tutoring.subject}</h3>
                {tutoring.subjectCourseName && <p className="mt-0.5 flex items-center gap-1.5 text-xs text-stone-500"><BookOpen aria-hidden="true" className="h-3.5 w-3.5 shrink-0" /><span className="break-words">{tutoring.subjectCourseName}</span></p>}
              </div>
            </>
          ) : (
          <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-brand-600/15 text-brand-700 flex items-center justify-center font-bold text-xs">
              {tutoring.code || 'TUT'}
            </div>
            <div>
              <h3 className="text-sm font-semibold text-slate-900 leading-tight">
                {isRedesigned ? 'Detalle de tutoría' : 'Detalle de la Solicitud'}
              </h3>
              <p className="text-[11px] text-stone-500">
                {isRedesigned ? `Código ${tutoring.code || 'sin asignar'}` : tutoring.id}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <StatusBadge status={tutoring.status} size="sm" />
            <button
              onClick={onClose}
              aria-label="Cerrar detalle"
              className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 cursor-pointer ml-1"
            >
              <X aria-hidden="true" className="w-4 h-4" />
            </button>
          </div>
          </div>
          )}
        </div>

        {/* Content Body */}
        {isRedesigned ? (
          <div className="space-y-2 overflow-y-auto px-3 py-2.5 text-sm text-slate-700 sm:px-4">
            {isCompactDetail && (() => {
              const requesterName = tutoring.createdByName || tutoring.petitionerStudentName;
              const requester = db.users.find((user) =>
                user.id === (tutoring.createdByUserId || tutoring.petitionerStudentId) ||
                user.fullName === requesterName
              );
              const teacherCreated = (tutoring.createdByRole || tutoring.creatorRole) === UserRole.TEACHER || tutoring.petitionerStudentId === tutoring.teacherId;
              return (
                <section className="flex min-w-0 items-center justify-between gap-2 rounded-xl border border-stone-200 p-2.5" aria-label="Solicitante">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <UserAvatar user={requester} name={requesterName} photoUrl={requester?.photoUrl} role={teacherCreated ? UserRole.TEACHER : UserRole.STUDENT} size="md" />
                    <div className="min-w-0">
                      <p className="text-[10px] font-medium uppercase text-stone-500">{teacherCreated ? 'Convocada por el docente' : 'Estudiante solicitante'}</p>
                      <p className="break-words text-xs font-semibold text-slate-900">{requesterName}</p>
                      {requester?.careerName && <p className="break-words text-[10px] text-stone-500">{requester.careerName}</p>}
                    </div>
                  </div>
                  <span className={`shrink-0 rounded-full px-2 py-1 text-[10px] font-medium ${tutoring.type === TutoringType.INDIVIDUAL ? 'bg-slate-100 text-slate-700' : 'bg-brand-50 text-brand-700'}`}>{tutoring.type === TutoringType.INDIVIDUAL ? 'Individual' : 'Grupal'}</span>
                </section>
              );
            })()}
            {!isCompactDetail && <section className="rounded-xl border border-stone-200 bg-stone-50/70 p-3">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-[11px] font-medium text-stone-500">
                    {tutoring.code || 'Tutoría'}
                  </p>
                  <h4 className="mt-1 text-base font-semibold tracking-tight text-slate-900">
                    {tutoring.subjectCourseName || tutoring.subject}
                  </h4>
                  {tutoring.subjectCourseName &&
                    tutoring.subject &&
                    tutoring.subject !== tutoring.subjectCourseName && (
                      <p className="mt-1 text-xs text-stone-500">Tema: {tutoring.subject}</p>
                    )}
                </div>
                <StatusBadge status={tutoring.status} size="sm" />
              </div>
              {tutoring.details && (
                <p className="mt-3 border-t border-stone-200 pt-3 text-xs leading-5 text-slate-600">
                  {tutoring.details}
                </p>
              )}
            </section>}

            {isCompactDetail && tutoring.details && (
              <section className="rounded-xl border border-stone-200 p-2.5" aria-label="Descripción y dudas">
                <h4 className="flex items-center gap-1.5 text-xs font-semibold text-slate-800"><FileText aria-hidden="true" className="h-4 w-4 text-brand-700" />Descripción y dudas</h4>
                <p className="mt-1.5 break-words rounded-lg border border-stone-200 bg-stone-50 px-2.5 py-2 text-xs leading-relaxed text-slate-700">{tutoring.details}</p>
              </section>
            )}

            {isCompactDetail ? (
            <section aria-label="Fecha, horario y modalidad" className="flex min-w-0 flex-nowrap items-center justify-between gap-1.5 border-y border-stone-100 py-2 text-[10px] font-medium text-slate-800 sm:text-xs">
              <span className="shrink-0 whitespace-nowrap">{sessionDate}</span>
              <span aria-hidden="true" className="h-4 shrink-0 border-l border-stone-300" />
              <span className="shrink-0 whitespace-nowrap">{formatScheduleLabel(tutoring.reservTime || tutoring.scheduleLabel) || 'Sin horario'}</span>
              <span aria-hidden="true" className="h-4 shrink-0 border-l border-stone-300" />
              <span className="min-w-0 break-words text-center">{tutoring.modality === TutoringModality.PRESENCIAL ? `Presencial${tutoring.space ? ` · ${tutoring.space}` : ''}` : `Virtual${tutoring.space && !tutoring.space.startsWith('http') ? ` · ${tutoring.space}` : tutoring.space ? '' : ' · Enlace pendiente'}`}</span>
              {tutoring.modality === TutoringModality.VIRTUAL && tutoring.space?.startsWith('http') && <a href={tutoring.space} target="_blank" rel="noreferrer" aria-label="Abrir enlace de tutoría" className="shrink-0 text-brand-700 underline"><ExternalLink aria-hidden="true" className="h-3 w-3" /></a>}
            </section>
            ) : <section
              aria-label="Datos de la sesión"
              className="flex flex-wrap items-center gap-x-3 gap-y-1.5 border-y border-stone-100 py-2"
            >
              <span className="inline-flex items-center gap-1 whitespace-nowrap text-[11px]"><Calendar aria-hidden="true" className="h-3.5 w-3.5 text-brand-700" /><span className="font-semibold uppercase text-stone-500">Fecha</span><span className="font-medium text-slate-800">{sessionDate}</span></span>
              <span className="inline-flex items-center gap-1 whitespace-nowrap text-[11px]"><Clock aria-hidden="true" className="h-3.5 w-3.5 text-brand-700" /><span className="font-semibold uppercase text-stone-500">Horario</span><span className="font-medium text-slate-800">{formatScheduleLabel(tutoring.reservTime || tutoring.scheduleLabel) || 'Sin horario'}</span></span>
              <span className="inline-flex min-w-0 items-center gap-1 text-[11px]">
                {tutoring.modality === TutoringModality.PRESENCIAL ? <MapPin aria-hidden="true" className="h-3.5 w-3.5 shrink-0 text-brand-700" /> : <Video aria-hidden="true" className="h-3.5 w-3.5 shrink-0 text-brand-700" />}
                <span className="shrink-0 font-semibold uppercase text-stone-500">Modalidad</span>
                <span className="min-w-0 break-words font-medium text-slate-800">{tutoring.modality === TutoringModality.PRESENCIAL ? `Presencial${tutoring.space ? ` · ${tutoring.space}` : ''}` : `Virtual${tutoring.space && !tutoring.space.startsWith('http') ? ` · ${tutoring.space}` : tutoring.space ? '' : ' · Enlace pendiente'}`}</span>
                {tutoring.modality === TutoringModality.VIRTUAL && tutoring.space?.startsWith('http') && <a href={tutoring.space} target="_blank" rel="noreferrer" className="inline-flex shrink-0 items-center gap-1 text-brand-700 underline">Abrir enlace<ExternalLink aria-hidden="true" className="h-3 w-3" /></a>}
              </span>
            </section>}

            <section aria-label="Participantes" className="rounded-xl border border-stone-200 p-3">
              <h4 className="flex items-center gap-2 text-xs font-semibold text-slate-800"><Users aria-hidden="true" className="h-4 w-4 text-brand-700" />Participantes {isCompactDetail && `(${tutoring.assistants?.length || 0})`}</h4>
              <div className="mt-2 grid gap-2">
                {(() => {
                  const creatorName = tutoring.createdByName || tutoring.petitionerStudentName;
                  const teacherCreator =
                    (tutoring.createdByRole || tutoring.creatorRole) === UserRole.TEACHER ||
                    tutoring.petitionerStudentId === tutoring.teacherId;
                  const petitionerUser = db.users.find(
                    (u) =>
                      u.id === (tutoring.createdByUserId || tutoring.petitionerStudentId) ||
                      u.fullName === creatorName
                  );
                  const teacherUser = db.users.find(
                    (u) => u.id === tutoring.teacherId || u.fullName === tutoring.teacherName
                  );
                  return (
                    <>
                      {!isCompactDetail && <div className="flex min-w-0 items-center gap-2.5 border-t border-stone-100 pt-2">
                        <UserAvatar
                          user={petitionerUser}
                          name={creatorName}
                          photoUrl={petitionerUser?.photoUrl}
                          role={teacherCreator ? UserRole.TEACHER : UserRole.STUDENT}
                          size="sm"
                        />
                        <div className="min-w-0">
                          <p className="text-[10px] text-stone-500">
                            {teacherCreator ? 'Convocada por el docente' : 'Estudiante solicitante'}
                          </p>
                          <p className="break-words text-xs font-medium text-slate-800">
                            {creatorName}
                          </p>
                          {!teacherCreator && petitionerUser?.account && (
                            <p className="mt-0.5 text-[10px] text-stone-500">
                              Carnet {petitionerUser.account}
                            </p>
                          )}
                        </div>
                      </div>}
                      <div className="flex min-w-0 items-center gap-2.5 border-t border-stone-100 pt-2">
                        <UserAvatar
                          user={teacherUser}
                          name={tutoring.teacherName}
                          photoUrl={teacherUser?.photoUrl}
                          role={UserRole.TEACHER}
                          size="sm"
                        />
                        <div className="min-w-0">
                          <p className="text-[10px] text-stone-500">Docente responsable</p>
                          <p className="break-words text-xs font-medium text-slate-800">
                            {tutoring.teacherName}
                          </p>
                        </div>
                      </div>
                      {isCompactDetail && tutoring.assistants?.map((assistant) => {
                        const assistantUser = db.users.find((user) => user.id === assistant.studentId || user.account === assistant.studentAccount || user.fullName === assistant.studentName);
                        return (
                          <div key={assistant.id} className="flex min-w-0 items-center gap-2.5 border-t border-stone-100 pt-2">
                            <UserAvatar user={assistantUser} name={assistant.studentName} photoUrl={assistantUser?.photoUrl} role={UserRole.STUDENT} size="sm" />
                            <div className="min-w-0 flex-1">
                              <p className="break-words text-xs font-medium text-slate-800">{assistant.studentName}</p>
                              <p className="text-[10px] text-stone-500">{assistant.isPetitioner ? 'Solicitante' : 'Participante'}</p>
                            </div>
                          </div>
                        );
                      })}
                    </>
                  );
                })()}
              </div>
            </section>

            {!isCompactDetail && (tutoring.space || tutoring.block) && (
              <section
                aria-label="Lugar o enlace"
                className="rounded-xl border border-stone-200 px-4 py-3"
              >
                <p className="text-[11px] font-medium text-stone-500">
                  {tutoring.modality === TutoringModality.PRESENCIAL
                    ? 'Espacio asignado'
                    : 'Enlace de sesión'}
                </p>
                {tutoring.modality === TutoringModality.VIRTUAL &&
                tutoring.space?.startsWith('http') ? (
                  <a
                    href={tutoring.space}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-1 inline-flex items-center gap-1.5 break-all text-xs font-medium text-brand-700 underline underline-offset-2 hover:text-brand-800"
                  >
                    <span>Acceder a la sesión</span>
                    <ExternalLink aria-hidden="true" className="h-3.5 w-3.5 shrink-0" />
                  </a>
                ) : (
                  <p className="mt-1 text-xs font-medium text-slate-800">
                    {tutoring.space || 'Sin asignar'}
                    {tutoring.block ? ` · Bloque ${tutoring.block}` : ''}
                  </p>
                )}
              </section>
            )}

            {!isCompactDetail && tutoring.assistants && tutoring.assistants.length > 0 && (
              <section
                aria-label="Asistentes registrados"
                className="rounded-xl border border-stone-200 p-4"
              >
                <h4 className="flex items-center gap-2 text-xs font-semibold text-slate-800">
                  <Users aria-hidden="true" className="h-4 w-4 text-stone-500" />
                  Asistentes{' '}
                  <span className="font-normal text-stone-500">{tutoring.assistants.length}</span>
                </h4>
                <ul className="mt-3 divide-y divide-stone-100">
                  {tutoring.assistants.map((assistant) => (
                    <li
                      key={assistant.id}
                      className="flex items-center justify-between gap-3 py-2 first:pt-0 last:pb-0"
                    >
                      <span className="break-words text-xs text-slate-700">
                        {assistant.studentName}
                      </span>
                      <span className="shrink-0 text-[10px] text-stone-500">
                        {assistant.isPetitioner ? 'Solicitante' : 'Participante'}
                      </span>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {tutoring.teacherComment && (
              <section
                aria-label="Observaciones del docente"
                className="rounded-xl border border-stone-200 p-4"
              >
                <h4 className="text-xs font-semibold text-slate-800">Observaciones del docente</h4>
                {tutoring.teacherComment && (
                  <p className="mt-2 text-xs leading-5 text-slate-600">
                    <span className="font-medium text-slate-700">Observación docente:</span>{' '}
                    {tutoring.teacherComment}
                  </p>
                )}
              </section>
            )}

            {tutoring.status === TutoringStatus.CANCELLED && tutoring.cancelReason && (
              <p
                role="alert"
                className="rounded-lg border border-danger-border bg-danger-soft px-3.5 py-3 text-xs text-danger"
              >
                <span className="font-semibold">Motivo de cancelación:</span>{' '}
                {tutoring.cancelReason}
              </p>
            )}

            {tutoring.attachmentName && (
              <section className="flex items-center justify-between gap-3 rounded-xl border border-stone-200 px-3.5 py-3">
                <div className="flex min-w-0 items-center gap-2.5">
                  <Paperclip aria-hidden="true" className="h-4 w-4 shrink-0 text-stone-500" />
                  <div className="min-w-0">
                    <p className="text-[10px] text-stone-500">Archivo adjunto</p>
                    <p className="truncate text-xs font-medium text-slate-800">
                      {tutoring.attachmentName}
                    </p>
                  </div>
                </div>
                {tutoring.attachmentUrl ? (
                  <button
                    type="button"
                    onClick={() =>
                      setViewingAttachment({
                        fileName: tutoring.attachmentName || 'Documento adjunto',
                        fileUrl: tutoring.attachmentUrl!,
                      })
                    }
                    className="min-h-9 shrink-0 rounded-lg border border-stone-200 px-3 text-xs font-medium text-slate-700 transition-colors hover:bg-stone-50"
                  >
                    Ver archivo
                  </button>
                ) : (
                  <span className="text-[10px] text-stone-400">Sin vista previa</span>
                )}
              </section>
            )}
          </div>
        ) : (
          <div className="space-y-2.5 overflow-y-auto p-3 text-xs text-slate-700 sm:p-4">
            {/* Asunto y Materia */}
            <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 space-y-2">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider block">
                    Asunto / Tema
                  </span>
                  <h4 className="text-sm font-bold text-slate-900">{tutoring.subject}</h4>
                </div>
              </div>

              <div className="flex items-center gap-1.5 text-xs text-stone-700 font-medium pt-1 border-t border-slate-200/60">
                <BookOpen aria-hidden="true" className="w-3.5 h-3.5 text-brand-700" />
                <span>
                  Asignatura: <strong>{tutoring.subjectCourseName}</strong>
                </span>
              </div>

              {tutoring.details && (
                <p className="text-xs text-slate-600 bg-white p-2.5 rounded-lg border border-slate-200 leading-relaxed mt-2">
                  {tutoring.details}
                </p>
              )}
            </div>

            {/* Motivo de cancelación */}
            {tutoring.status === TutoringStatus.CANCELLED && tutoring.cancelReason && (
              <div
                role="alert"
                className="p-3 bg-danger-soft border border-danger-border rounded-xl text-xs text-danger"
              >
                <span className="text-[10px] uppercase font-bold text-danger tracking-wider block mb-1">
                  Motivo de cancelación
                </span>
                <span>{tutoring.cancelReason}</span>
              </div>
            )}

            {/* Archivo Adjunto */}
            {tutoring.attachmentName && (
              <div className="p-3 bg-white border border-stone-200 rounded-xl flex items-center justify-between gap-2 shadow-2xs">
                <div className="flex items-center gap-2.5 overflow-hidden">
                  <div className="w-8 h-8 rounded-lg bg-brand-600/10 text-brand-700 flex items-center justify-center shrink-0">
                    <Paperclip aria-hidden="true" className="w-4 h-4" />
                  </div>
                  <div className="truncate">
                    <span className="text-[10px] text-slate-400 uppercase font-bold block">
                      Documento Adjunto
                    </span>
                    <span className="text-xs font-semibold text-slate-800 truncate block">
                      {tutoring.attachmentName}
                    </span>
                  </div>
                </div>
                {tutoring.attachmentUrl ? (
                  <button
                    type="button"
                    onClick={() =>
                      setViewingAttachment({
                        fileName: tutoring.attachmentName || 'Documento Adjunto',
                        fileUrl: tutoring.attachmentUrl!,
                      })
                    }
                    className="shrink-0 px-3 py-1.5 bg-gradient-to-b from-brand-600 to-brand-700 hover:from-brand-700 hover:to-brand-800 text-white rounded-lg text-xs font-semibold shadow-2xs transition-colors flex items-center gap-1.5 cursor-pointer"
                  >
                    <FileText aria-hidden="true" className="w-3.5 h-3.5" />
                    <span>Ver Archivo</span>
                  </button>
                ) : (
                  <span className="text-[11px] text-slate-400 italic shrink-0">
                    Sin vista previa
                  </span>
                )}
              </div>
            )}

            {/* Horario y Fecha */}
            {(() => {
              const formattedDate = formatDateLabel(tutoring.reservDate, 'Fecha sin definir');
              return (
                <div className="grid grid-cols-2 gap-3">
                  <div className="p-3 bg-white border border-stone-200 rounded-xl space-y-1 shadow-2xs">
                    <span className="text-[10px] font-bold text-stone-500 uppercase tracking-wider flex items-center gap-1">
                      <Calendar aria-hidden="true" className="w-3.5 h-3.5 text-brand-700" />
                      Fecha Programada
                    </span>
                    <p className="text-xs font-bold text-slate-800">{formattedDate}</p>
                    {tutoring.reservDate && (
                      <span className="text-[10px] font-mono text-stone-400 block">
                        {sessionDate}
                      </span>
                    )}
                  </div>

                  <div className="p-3 bg-white border border-stone-200 rounded-xl space-y-1 shadow-2xs">
                    <span className="text-[10px] font-bold text-stone-500 uppercase tracking-wider flex items-center gap-1">
                      <Clock aria-hidden="true" className="w-3.5 h-3.5 text-brand-700" />
                      Horario
                    </span>
                    <div className="pt-0.5">
                      <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-bold bg-brand-50 text-brand-700 border border-brand-200/60">
                        {formatScheduleLabel(tutoring.reservTime || tutoring.scheduleLabel) || 'Por definir'}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })()}

            {/* Personas involucradas */}
            <div className="p-3 bg-white border border-stone-200 rounded-xl space-y-3">
              {(() => {
                const creatorName = tutoring.createdByName || tutoring.petitionerStudentName;
                const petitionerUser = db.users.find(
                  (u) =>
                    u.id === (tutoring.createdByUserId || tutoring.petitionerStudentId) ||
                    u.fullName === creatorName
                );
                const teacherCreator =
                  (tutoring.createdByRole || tutoring.creatorRole) === UserRole.TEACHER ||
                  tutoring.petitionerStudentId === tutoring.teacherId;
                const teacherUser = db.users.find(
                  (u) => u.id === tutoring.teacherId || u.fullName === tutoring.teacherName
                );

                return (
                  <>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <UserAvatar
                          user={petitionerUser}
                          name={creatorName}
                          photoUrl={petitionerUser?.photoUrl}
                          role={teacherCreator ? UserRole.TEACHER : UserRole.STUDENT}
                          size="md"
                          className="border border-brand-200/60 shadow-2xs"
                        />
                        <div>
                          <span className="text-[10px] text-stone-400 uppercase font-bold block">
                            {teacherCreator ? 'Convocada por el docente' : 'Estudiante Solicitante'}
                          </span>
                          <span className="font-bold text-slate-900 text-xs">{creatorName}</span>
                          {petitionerUser?.careerName && (
                            <span className="text-[10px] text-stone-500 block truncate">
                              {petitionerUser.careerName}{' '}
                              {petitionerUser.semester ? `• Sem. ${petitionerUser.semester}` : ''}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center justify-between pt-2.5 border-t border-slate-100">
                      <div className="flex items-center gap-3">
                        <UserAvatar
                          user={teacherUser}
                          name={tutoring.teacherName}
                          photoUrl={teacherUser?.photoUrl}
                          role={UserRole.TEACHER}
                          size="md"
                          className="border border-brand-200/60 shadow-2xs"
                        />
                        <div>
                          <span className="text-[10px] text-stone-400 uppercase font-bold block">
                            Docente Titular
                          </span>
                          <span className="font-bold text-slate-900 text-xs">
                            {tutoring.teacherName}
                          </span>
                        </div>
                      </div>
                    </div>
                  </>
                );
              })()}
            </div>

            {/* Modalidad y Espacio / Link */}
            <div className="p-3.5 bg-brand-50 border border-stone-200 rounded-xl space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-stone-700 flex items-center gap-1.5">
                  {tutoring.modality === TutoringModality.PRESENCIAL ? (
                    <>
                      <MapPin aria-hidden="true" className="w-4 h-4 text-brand-700" />
                      Modalidad Presencial
                    </>
                  ) : (
                    <>
                      <Video aria-hidden="true" className="w-4 h-4 text-info" />
                      Modalidad Virtual
                    </>
                  )}
                </span>
                <span className="text-[11px] text-stone-500 font-medium">
                  {tutoring.space
                    ? `Asignado: ${tutoring.space}${tutoring.modality === TutoringModality.PRESENCIAL && tutoring.block ? ` (Bloque ${tutoring.block})` : ''}`
                    : 'Pendiente de confirmación'}
                </span>
              </div>

              {tutoring.modality === TutoringModality.VIRTUAL &&
                tutoring.space &&
                (tutoring.space.startsWith('http://') || tutoring.space.startsWith('https://')) && (
                  <a
                    href={tutoring.space}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-2 inline-flex items-center justify-center gap-1.5 w-full py-2 px-3 bg-gradient-to-b from-sky-600 to-sky-700 hover:from-sky-700 hover:to-sky-800 text-white rounded-lg text-xs font-semibold shadow-xs transition-colors"
                  >
                    <span>Acceder a Videoconferencia</span>
                    <ExternalLink aria-hidden="true" className="w-3.5 h-3.5" />
                  </a>
                )}
            </div>

            {/* Participantes / Asistentes */}
            {tutoring.assistants && tutoring.assistants.length > 0 && (
              <div className="p-3 bg-white border border-stone-200 rounded-xl space-y-2">
                <div className="flex items-center justify-between text-[11px] text-slate-500">
                  <span className="font-bold uppercase text-slate-600 flex items-center gap-1">
                    <Users aria-hidden="true" className="w-3.5 h-3.5 text-brand-700" />
                    Asistentes Registrados ({tutoring.assistants.length})
                  </span>
                </div>
                <div className="space-y-1.5">
                  {tutoring.assistants.map((a) => {
                    const astUser = db.users.find(
                      (u) => u.id === a.studentId || u.account === a.studentAccount
                    );
                    return (
                      <div
                        key={a.id}
                        className="flex items-center justify-between py-1.5 px-2.5 rounded-xl bg-slate-50 text-xs gap-2"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <UserAvatar
                            user={astUser}
                            name={a.studentName}
                            photoUrl={astUser?.photoUrl}
                            role={UserRole.STUDENT}
                            size="xs"
                          />
                          <span className="font-semibold text-slate-800 truncate">
                            {a.studentName}
                          </span>
                        </div>
                        <span className="text-[10px] text-stone-500 shrink-0 font-medium">
                          {a.isPetitioner ? 'Solicitante' : 'Par inscrito'}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Footer actions */}
        <div className="flex shrink-0 items-center justify-between gap-2 border-t border-stone-200 bg-white px-4 py-2 sm:px-5">
          {isCompactDetail ? (
            <div className="flex min-w-0 items-center gap-1">
              <span title={`ID: ${tutoring.id}`} className="max-w-[9rem] truncate text-[10px] text-stone-500">ID: {tutoring.id}</span>
              <button type="button" aria-label="Copiar ID de tutoría" title={copiedId ? 'ID copiado' : 'Copiar ID'} onClick={() => { if (!navigator.clipboard?.writeText) return; void navigator.clipboard.writeText(tutoring.id).then(() => setCopiedId(true)).catch(() => setCopiedId(false)); }} className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-stone-500 hover:bg-stone-100 hover:text-brand-700">{copiedId ? <Check aria-hidden="true" className="h-3.5 w-3.5 text-brand-700" /> : <Copy aria-hidden="true" className="h-3.5 w-3.5" />}</button>
            </div>
          ) : <div className="text-[11px] text-slate-500">{tutoring.createdAt ? `Creada el ${tutoring.createdAt.split(' ')[0]}` : ''}</div>}

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="inline-flex h-8 items-center rounded-lg border border-stone-200 bg-white px-3 text-[11px] font-semibold text-slate-700 hover:bg-stone-50"
            >
              Cerrar
            </button>
          </div>
        </div>
      </div>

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

import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  ScheduleSlot,
  SubjectCourse,
  TeacherAvailability,
  Tutoring,
  TutoringModality,
  TutoringStatus,
  TutoringType,
  User,
  UserRole,
} from '../core/types';
import { ApiClient } from '../core/presentation/api-client';
import { formatPersonName } from '../core/utils/name-formatting';
import { StatusBadge } from './StatusBadge';
import { TutoringHistoryCard } from './TutoringHistoryCard';
import {
  Calendar,
  Clock,
  BookOpen,
  Send,
  Users,
  Award,
  AlertCircle,
  FileText,
  UserCheck,
  Check,
  PlusCircle,
  History,
  Info,
  Paperclip,
  Trash2,
  List,
  Search,
  ChevronRight,
  ChevronLeft,
  GraduationCap,
  MapPin,
  ExternalLink,
  Ban,
  X,
  Sparkles,
  Camera,
  UploadCloud,
  CheckCircle2,
  Moon,
  Sun,
  House,
} from 'lucide-react';
import { AttachmentViewerModal } from './AttachmentViewerModal';
import { TutoringCalendarView } from './TutoringCalendarView';
import { StudentTutoringDetailModal } from './StudentTutoringDetailModal';
import { ProfilePhotoCropModal } from './ProfilePhotoCropModal';
import { UserAvatar } from './UserAvatar';
import { DashboardTopNavigation } from './DashboardTopNavigation';
import { ContextualHelp } from './ContextualHelp';
import { ChangePasswordSection } from './ChangePasswordSection';
import { compressProfileImage } from '../core/utils/image-utils';
import { formatDateLabel, formatScheduleLabel } from '../core/utils/time-formatting';
import { isTeacherCreatedGroupTutoring } from '../core/utils/tutoring-permissions';
import { classifyStudentTutorings } from '../core/domain/services/student-tutoring-classification.service';

interface StudentDashboardProps {
  currentUser: User;
  tutorings: Tutoring[];
  users?: User[];
  subjects: SubjectCourse[];
  schedules: ScheduleSlot[];
  availabilities: TeacherAvailability[];
  onRefresh: () => void;
  onTutoringUpdated: (tutoring: Tutoring) => void;
  onParticipantWithdrawn: (tutoringId: string, studentId: string) => void;
}

export const StudentDashboard: React.FC<StudentDashboardProps> = ({
  currentUser,
  tutorings,
  users = [],
  subjects,
  schedules,
  availabilities,
  onRefresh,
  onTutoringUpdated,
  onParticipantWithdrawn,
}) => {
  const reduceMotion = useReducedMotion();
  const [activeTab, setActiveTab] = useState<'requests' | 'my' | 'history' | 'profile'>(
    'my'
  );

  useEffect(() => {
    const openProfile = () => setActiveTab('profile');
    window.addEventListener('dashboard:open-profile', openProfile);
    return () => window.removeEventListener('dashboard:open-profile', openProfile);
  }, []);

  // Semestre registrado del estudiante
  const studentSemester = currentUser.semester ? Number(currentUser.semester) : null;
  const welcomeNow = new Date();
  const welcomeHour = welcomeNow.getHours();
  const welcomeGreeting =
    welcomeHour < 12 ? 'Buenos días' : welcomeHour < 19 ? 'Buenas tardes' : 'Buenas noches';
  const WelcomeIcon = welcomeHour < 6 || welcomeHour >= 19 ? Moon : Sun;
  const welcomeDate = formatDateLabel(welcomeNow);
  const welcomeTime = formatScheduleLabel(new Intl.DateTimeFormat('en-GB', {
    hour: '2-digit', minute: '2-digit', hour12: false,
  }).format(welcomeNow));

  // Asignaturas visibles para el estudiante: de su carrera
  const careerSubjects = subjects.filter(
    (s) => !currentUser.careerId || s.careerId === currentUser.careerId
  );

  // Asignaturas filtradas por el semestre registrado del estudiante
  const coursePool = careerSubjects
    .filter((s) => {
      if (!studentSemester) return true;
      return String(s.semester) === String(studentSemester);
    })
    .sort((a, b) => (a.semester || 0) - (b.semester || 0) || a.name.localeCompare(b.name));

  // Form State for New Tutoring
  const [subjectTitle, setSubjectTitle] = useState('');
  const [selectedCourseId, setSelectedCourseId] = useState('');
  const [modality, setModality] = useState<TutoringModality | ''>('');
  const [tutoringType, setTutoringType] = useState<TutoringType | ''>('');

  // Calculate default +2 days minimum date
  const getMinDate = () => {
    const d = new Date();
    d.setDate(d.getDate() + 2);
    return d.toISOString().split('T')[0];
  };

  const [reservDate, setReservDate] = useState(getMinDate());
  const [selectedSlotId, setSelectedSlotId] = useState('');
  const [selectedTeacherId, setSelectedTeacherId] = useState('');
  const [details, setDetails] = useState('');
  const [attachmentName, setAttachmentName] = useState<string | null>(null);
  const [attachmentUrl, setAttachmentUrl] = useState<string | null>(null);
  const [isReadingFile, setIsReadingFile] = useState(false);
  const [viewingAttachment, setViewingAttachment] = useState<{
    fileName: string;
    fileUrl: string;
  } | null>(null);
  const [displayMode, setDisplayMode] = useState<'list' | 'calendar'>('list');
  const [selectedDetailTutoring, setSelectedDetailTutoring] = useState<Tutoring | null>(null);

  const [submitting, setSubmitting] = useState(false);
  const [joiningTutoringId, setJoiningTutoringId] = useState<string | null>(null);
  const [withdrawingTutoringId, setWithdrawingTutoringId] = useState<string | null>(null);
  const [peerActionError, setPeerActionError] = useState<{
    tutoringId: string;
    message: string;
  } | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitSuccess, setSubmitSuccess] = useState<string | null>(null);

  // Search & Filter state for History
  const [historySearch, setHistorySearch] = useState('');
  const [historyStatusFilter, setHistoryStatusFilter] = useState('all');
  const [historyTypeFilter, setHistoryTypeFilter] = useState<'all' | TutoringType>('all');
  const [participationTypeFilter, setParticipationTypeFilter] = useState<'all' | TutoringType>('all');
  const [studentHomeSection, setStudentHomeSection] = useState<'requests' | 'assigned' | 'participations'>('requests');
  const [historyPage, setHistoryPage] = useState(1);

  // Cancel Tutoring Modal State
  const [cancellingTutoring, setCancellingTutoring] = useState<Tutoring | null>(null);
  const [cancelReason, setCancelReason] = useState('');
  const [cancelling, setCancelling] = useState(false);
  const [cancelError, setCancelError] = useState<string | null>(null);
  const [cancelSuccess, setCancelSuccess] = useState<string | null>(null);

  // Photo Management State
  const [photoUploading, setPhotoUploading] = useState(false);
  const [profileSuccessMsg, setProfileSuccessMsg] = useState<string | null>(null);
  const [profileErrorMsg, setProfileErrorMsg] = useState<string | null>(null);
  const [photoToCrop, setPhotoToCrop] = useState<File | null>(null);
  const photoInputRef = React.useRef<HTMLInputElement | null>(null);

  const handlePhotoUploadFile = async (file: File) => {
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setProfileErrorMsg('Por favor seleccione un archivo de imagen válido (.jpg, .png, .webp).');
      return;
    }

    if (file.size > 8 * 1024 * 1024) {
      setProfileErrorMsg('La imagen no debe superar los 8MB.');
      return;
    }

    setPhotoUploading(true);
    setProfileErrorMsg(null);
    setProfileSuccessMsg(null);

    try {
      const compressedBase64 = await compressProfileImage(file, 400, 400, 0.88);
      const res = await ApiClient.updateUserProfile(
        currentUser.id,
        { photoUrl: compressedBase64 },
        currentUser
      );
      if (res.success) {
        setProfileSuccessMsg(
          '¡Foto de perfil actualizada exitosamente! Ahora es visible para tus docentes.'
        );
        onRefresh();
        setTimeout(() => setProfileSuccessMsg(null), 4500);
      } else {
        setProfileErrorMsg(res.error?.message || 'Error al actualizar la foto de perfil.');
      }
    } catch (err: any) {
      setProfileErrorMsg(err.message || 'Error al procesar la imagen seleccionada.');
    } finally {
      setPhotoUploading(false);
      if (photoInputRef.current) {
        photoInputRef.current.value = '';
      }
    }
  };

  const handleRemovePhoto = async () => {
    if (!window.confirm('¿Está seguro de que desea eliminar su foto de perfil actual?')) return;
    setPhotoUploading(true);
    setProfileErrorMsg(null);
    setProfileSuccessMsg(null);
    try {
      const res = await ApiClient.updateUserProfile(currentUser.id, { photoUrl: '' }, currentUser);
      if (res.success) {
        setProfileSuccessMsg('Foto de perfil eliminada correctamente.');
        onRefresh();
        setTimeout(() => setProfileSuccessMsg(null), 4000);
      } else {
        setProfileErrorMsg(res.error?.message || 'Error al eliminar la foto.');
      }
    } catch (err: any) {
      setProfileErrorMsg(err.message || 'Error al eliminar la foto.');
    } finally {
      setPhotoUploading(false);
    }
  };

  // Available teachers & slots for selected course
  const matchingAvailabilities = availabilities.filter(
    (a) => a.subjectCourseId === selectedCourseId && a.isAvailable
  );

  // Keep the course empty until the student chooses one.
  React.useEffect(() => {
    if (!coursePool.some((s) => s.id === selectedCourseId)) {
      setSelectedCourseId('');
      setSelectedTeacherId('');
      setSelectedSlotId('');
    }
  }, [coursePool.length]);

  // Auto-select first matching teacher/slot when available or changed
  React.useEffect(() => {
    if (matchingAvailabilities.length > 0) {
      const isCurrentValid = matchingAvailabilities.some(
        (a) => a.teacherId === selectedTeacherId && a.scheduleSlotId === selectedSlotId
      );
      if (!isCurrentValid) {
        setSelectedTeacherId(matchingAvailabilities[0].teacherId);
        setSelectedSlotId(matchingAvailabilities[0].scheduleSlotId);
      }
    } else {
      setSelectedTeacherId('');
      setSelectedSlotId('');
    }
  }, [selectedCourseId, matchingAvailabilities.length]);

  // Handle course change: auto-select first available teacher/slot
  const handleCourseChange = (newCourseId: string) => {
    setSelectedCourseId(newCourseId);
    const firstMatch = availabilities.find(
      (a) => a.subjectCourseId === newCourseId && a.isAvailable
    );
    if (firstMatch) {
      setSelectedTeacherId(firstMatch.teacherId);
      setSelectedSlotId(firstMatch.scheduleSlotId);
    } else {
      setSelectedTeacherId('');
      setSelectedSlotId('');
    }
  };

  // Submit new request
  const handleSubmitRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);
    setSubmitSuccess(null);
    setSubmitting(true);

    if (!selectedTeacherId || !selectedSlotId) {
      setSubmitError('Debe seleccionar un docente y un horario disponible para la asignatura.');
      setSubmitting(false);
      return;
    }

    if (modality === '') {
      setSubmitError('Debe seleccionar una modalidad para la tutoría.');
      setSubmitting(false);
      return;
    }
    if (tutoringType === '') {
      setSubmitError('Debe indicar si la tutoría será individual o grupal.');
      setSubmitting(false);
      return;
    }

    const res = await ApiClient.createTutoring(
      {
        subject: subjectTitle,
        details,
        reservDate,
        scheduleSlotId: selectedSlotId,
        subjectCourseId: selectedCourseId,
        teacherId: selectedTeacherId,
        modality,
        type: tutoringType,
        attachmentName,
        attachmentUrl,
      },
      currentUser
    );

    setSubmitting(false);

    if (res.success) {
      setSubmitSuccess(
        '¡Solicitud de tutoría enviada con éxito! Su docente o administrador la revisará.'
      );
      setSubjectTitle('');
      setDetails('');
      setAttachmentName(null);
      setAttachmentUrl(null);
      const fileInput = document.getElementById('file-attachment') as HTMLInputElement | null;
      if (fileInput) fileInput.value = '';
      setTimeout(() => setSubmitSuccess(null), 5000);
      if (res.data) onTutoringUpdated(res.data);
    } else {
      setSubmitError(res.error?.message || 'Error al procesar la solicitud.');
    }
  };

  // Join existing tutoring as guest
  const handleJoin = async (tutoringId: string) => {
    if (joiningTutoringId) return;
    setPeerActionError(null);
    setJoiningTutoringId(tutoringId);
    try {
      const res = await ApiClient.joinTutoring(tutoringId, currentUser);
      if (res.success) {
        if (res.data) onTutoringUpdated(res.data);
        return;
      } else
        setPeerActionError({
          tutoringId,
          message: res.error?.message || 'No fue posible unirse a la tutoría.',
        });
    } catch {
      setPeerActionError({
        tutoringId,
        message: 'No se pudo conectar. Revisa tu conexión e inténtalo de nuevo.',
      });
    } finally {
      setJoiningTutoringId(null);
    }
  };

  const handleWithdraw = async (tutoring: Tutoring) => {
    if (!window.confirm(`¿Quieres retirarte de la tutoría grupal ${tutoring.code}?`)) return;
    if (withdrawingTutoringId) return;
    setPeerActionError(null);
    setWithdrawingTutoringId(tutoring.id);
    try {
      const res = await ApiClient.withdrawFromTutoring(tutoring.id);
      if (res.success) {
        onParticipantWithdrawn(tutoring.id, currentUser.id);
        return;
      } else
        setPeerActionError({
          tutoringId: tutoring.id,
          message: res.error?.message || 'No fue posible retirarse de la tutoría.',
        });
    } catch {
      setPeerActionError({
        tutoringId: tutoring.id,
        message: 'No se pudo conectar. Revisa tu conexión e inténtalo de nuevo.',
      });
    } finally {
      setWithdrawingTutoringId(null);
    }
  };

  // Handle student cancel request
  const handleConfirmCancel = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cancellingTutoring) return;
    setCancelError(null);
    setCancelling(true);

    const res = await ApiClient.cancelTutoring(
      cancellingTutoring.id,
      cancelReason.trim(),
      currentUser
    );
    setCancelling(false);

    if (res.success) {
      setCancellingTutoring(null);
      const isGroupWithdrawal =
        cancellingTutoring.type === TutoringType.GROUP &&
        (cancellingTutoring.assistants || []).some(
          (assistant) => assistant.studentId !== currentUser.id
        );
      setCancelSuccess(
        isGroupWithdrawal
          ? `Te retiraste de la tutoría ${cancellingTutoring.code}; la sesión continúa para los demás participantes.`
          : `Tutoría ${cancellingTutoring.code} cancelada.`
      );
      setTimeout(() => setCancelSuccess(null), 4000);
      if (res.data) onTutoringUpdated(res.data);
    } else {
      setCancelError(res.error?.message || 'Error al cancelar la tutoría.');
    }
  };

  // Filtered data
  const isTeacherCreatedTutoring = (tutoring: Tutoring) =>
    (tutoring.createdByRole || tutoring.creatorRole) === UserRole.TEACHER ||
    tutoring.petitionerStudentId === tutoring.teacherId;
  const isAssignedToCurrentStudent = (tutoring: Tutoring) =>
    isTeacherCreatedTutoring(tutoring) &&
    (tutoring.type || TutoringType.GROUP) === TutoringType.INDIVIDUAL &&
    (tutoring.petitionerStudentId === currentUser.id ||
      (tutoring.assistants || []).some((assistant) => assistant.studentId === currentUser.id));
  const studentTutoringSections = classifyStudentTutorings(tutorings, currentUser, subjects);
  const myRequestedTutorings = studentTutoringSections.requests;
  const myAssignedTutorings = studentTutoringSections.participations.filter(isAssignedToCurrentStudent);
  const myGuestTutorings = studentTutoringSections.participations.filter(
    (tutoring) => !isAssignedToCurrentStudent(tutoring)
  );
  const peerUpcomingTutorings = studentTutoringSections.availableGroups;
  const myParticipationAndOpenGroups = [
    ...myGuestTutorings,
    ...peerUpcomingTutorings,
  ].filter((tutoring, index, tutoringsList) =>
    tutoringsList.findIndex((item) => item.id === tutoring.id) === index
  );
  const historyStates = [TutoringStatus.COMPLETED, TutoringStatus.CANCELLED];
  const historyTutorings = studentTutoringSections.history;
  const activeAssignedTutorings = myAssignedTutorings.filter(
    (tutoring) => !historyStates.includes(tutoring.status)
  );
  const activeMyTutorings = [...myRequestedTutorings, ...myAssignedTutorings, ...myGuestTutorings].filter(
    (t) => !historyStates.includes(t.status)
  );
  const activeRequestedTutorings = myRequestedTutorings.filter(
    (tutoring) => !historyStates.includes(tutoring.status)
  );
  const activeParticipationTutorings = myParticipationAndOpenGroups.filter(
    (tutoring) => !historyStates.includes(tutoring.status)
  );
  const selectedHomeTutorings =
    studentHomeSection === 'requests'
      ? activeRequestedTutorings
      : studentHomeSection === 'assigned'
        ? activeAssignedTutorings
        : activeParticipationTutorings;
  const visibleSectionTutorings = selectedHomeTutorings.filter(
    (tutoring) =>
      participationTypeFilter === 'all' ||
      (tutoring.type || TutoringType.GROUP) === participationTypeFilter
  );

  // Total student tutorings
  const totalMyTutorings =
    myRequestedTutorings.length + myAssignedTutorings.length + myGuestTutorings.length;

  // Upcoming peer tutorings that student can join:
  // solo de su misma carrera y su mismo semestre (según la materia de la tutoría).
  // Ej: una tutoría de POO creada por un estudiante de semestre 2 no le aparece a uno de semestre 3.
  const mySemester = currentUser.semester ? Number(currentUser.semester) : null;
  const subjectById = new Map<string, SubjectCourse>(subjects.map((s) => [s.id, s]));

  // Format Date & Time helper
  const formatTutoringDateTime = (
    dateStr?: string,
    scheduleLabel?: string,
    reservTime?: string
  ): { formattedDate: string; timeDisplay: string } => ({
    formattedDate: formatDateLabel(dateStr, 'Fecha pendiente'),
    timeDisplay: formatScheduleLabel(reservTime || scheduleLabel) || 'Horario por acordar',
  });

  // Keep active sessions separate from completed and cancelled history.
  const isMyRequest = (tutoring: Tutoring) =>
    tutoring.petitionerStudentId === currentUser.id &&
    (tutoring.createdByRole || tutoring.creatorRole) !== UserRole.TEACHER &&
    tutoring.petitionerStudentId !== tutoring.teacherId;
  const historyRequests = historyTutorings.filter(isMyRequest);
  const historyParticipations = historyTutorings.filter((t) => !isMyRequest(t));
  const filteredRequestedTutorings = (activeTab === 'history' ? historyRequests : myRequestedTutorings).filter((t) => {
    const isHistoryItem = historyStates.includes(t.status);
    if (activeTab === 'my' && isHistoryItem) return false;
    // <select> siempre entrega cadenas, mientras TutoringStatus es un enum numérico.
    if (historyStatusFilter !== 'all' && String(t.status) !== historyStatusFilter) return false;
    if (
      activeTab === 'my' &&
      participationTypeFilter !== 'all' &&
      (t.type || TutoringType.GROUP) !== participationTypeFilter
    ) return false;
    if (
      activeTab === 'history' &&
      historyTypeFilter !== 'all' &&
      (t.type || TutoringType.GROUP) !== historyTypeFilter
    )
      return false;
    if (historySearch.trim()) {
      const q = historySearch.trim().toLocaleLowerCase('es-CO');
      const matchCode = t.code?.toLowerCase().includes(q);
      const matchSub = t.subject?.toLowerCase().includes(q);
      const matchCourse = t.subjectCourseName?.toLowerCase().includes(q);
      const matchTeacher = t.teacherName?.toLowerCase().includes(q);
      return matchCode || matchSub || matchCourse || matchTeacher;
    }
    return true;
  });
  const filteredGuestTutorings = (activeTab === 'history' ? historyParticipations : myParticipationAndOpenGroups).filter((t) => {
    const isHistoryItem = historyStates.includes(t.status);
    if (activeTab === 'my' && isHistoryItem) return false;
    if (
      activeTab === 'my' &&
      participationTypeFilter !== 'all' &&
      (t.type || TutoringType.GROUP) !== participationTypeFilter
    ) return false;
    if (historyStatusFilter !== 'all' && String(t.status) !== historyStatusFilter) return false;
    if (
      activeTab === 'history' &&
      historyTypeFilter !== 'all' &&
      (t.type || TutoringType.GROUP) !== historyTypeFilter
    )
      return false;
    if (historySearch.trim()) {
      const q = historySearch.trim().toLocaleLowerCase('es-CO');
      return [t.code, t.subject, t.subjectCourseName, t.teacherName].some((value) =>
        value?.toLocaleLowerCase('es-CO').includes(q)
      );
    }
    return true;
  });
  const filteredAssignedTutorings = myAssignedTutorings.filter((tutoring) => {
    if (historyStates.includes(tutoring.status)) return false;
    if (historyStatusFilter !== 'all' && String(tutoring.status) !== historyStatusFilter) return false;
    if (
      participationTypeFilter !== 'all' &&
      (tutoring.type || TutoringType.GROUP) !== participationTypeFilter
    ) return false;
    if (historySearch.trim()) {
      const query = historySearch.trim().toLocaleLowerCase('es-CO');
      return [tutoring.code, tutoring.subject, tutoring.subjectCourseName, tutoring.teacherName].some(
        (value) => value?.toLocaleLowerCase('es-CO').includes(query)
      );
    }
    return true;
  });
  const studentHistoryTutorings = [...filteredRequestedTutorings, ...filteredGuestTutorings]
    .filter((tutoring, index, tutoringsList) =>
      tutoringsList.findIndex((item) => item.id === tutoring.id) === index
    )
    .sort((a, b) => (b.reservDate || '').localeCompare(a.reservDate || ''));
  const historyPageSize = 6;
  const historyPageCount = Math.max(1, Math.ceil(studentHistoryTutorings.length / historyPageSize));
  const visibleHistoryPage = Math.min(historyPage, historyPageCount);
  const paginatedStudentHistory = studentHistoryTutorings.slice(
    (visibleHistoryPage - 1) * historyPageSize,
    visibleHistoryPage * historyPageSize
  );

const renderStudentTutoringCard = (tut: Tutoring, index: number) => {
                          const isGroup = (tut.type || TutoringType.GROUP) === TutoringType.GROUP;
                          const isJoined = (tut.assistants || []).some(
                            (assistant) => assistant.studentId === currentUser.id
                          );
                          const isOpenGroup =
                            isGroup &&
                            tut.petitionerStudentId !== currentUser.id &&
                            !isJoined &&
                            tut.status === TutoringStatus.APPROVED;
                          const createdByTeacher =
                            (tut.createdByRole || tut.creatorRole) === UserRole.TEACHER ||
                            tut.petitionerStudentId === tut.teacherId;
                          const isTeacherAssignedIndividual = isAssignedToCurrentStudent(tut);
                          const showStudentAsHeader = !createdByTeacher || isTeacherAssignedIndividual;
                          const dt = formatTutoringDateTime(
                            tut.reservDate,
                            tut.scheduleLabel,
                            tut.reservTime
                          );
                          const teacherUser = users.find(
                            (user) =>
                              user.id === tut.teacherId ||
                              user.fullName?.toLowerCase() === tut.teacherName?.toLowerCase()
                          );
                          const requesterUser = users.find(
                            (user) =>
                              user.id === tut.createdByUserId ||
                              user.id === tut.petitionerStudentId
                          );
                          const headerUser = showStudentAsHeader ? requesterUser || currentUser : teacherUser;
                          const headerName = showStudentAsHeader
                            ? isTeacherAssignedIndividual
                              ? currentUser.fullName
                              : tut.createdByName || tut.petitionerStudentName || currentUser.fullName
                            : tut.teacherName;
                          const headerPhotoUrl = showStudentAsHeader
                            ? requesterUser?.photoUrl || tut.createdByPhotoUrl
                            : teacherUser?.photoUrl;
                          const headerSubtitle = showStudentAsHeader
                            ? isTeacherAssignedIndividual
                              ? `Asignada por ${tut.teacherName}`
                              : `Solicitada a ${tut.teacherName}`
                            : 'Convocada por docente';
                          return (
                            <motion.article
                              key={tut.id}
                              data-status={tut.status}
                              initial={reduceMotion ? false : { opacity: 0, y: 8 }}
                              animate={{ opacity: 1, y: 0 }}
                              transition={{
                                duration: reduceMotion ? 0 : 0.2,
                                delay: reduceMotion ? 0 : Math.min(index * 0.035, 0.21),
                                ease: 'easeOut',
                              }}
                              className="relative flex h-full flex-col gap-2 rounded-xl border border-stone-200 bg-white p-3 shadow-sm transition-[border-color,box-shadow] duration-200 hover:border-stone-300 hover:shadow-md sm:p-4"
                            >
                              <span className="absolute right-4 top-4 rounded-md border border-stone-200 bg-stone-50 px-2 py-1 font-mono text-[11px] font-medium text-stone-500 sm:right-5 sm:top-5">
                                {tut.code}
                              </span>
                              <header className="flex min-w-0 items-center gap-3 pr-14">
                                <UserAvatar
                                  user={headerUser}
                                  name={headerName}
                                  photoUrl={headerPhotoUrl}
                                  role={showStudentAsHeader ? UserRole.STUDENT : UserRole.TEACHER}
                                  size="lg"
                                  shape="circle"
                                  className="shrink-0 border border-stone-200"
                                />
                                <div className="min-w-0">
                                  <p className="truncate text-lg font-semibold leading-snug text-slate-900">{formatPersonName(headerName)}</p>
                                  <p className="mt-0.5 text-[10px] text-stone-500">{headerSubtitle}</p>
                                </div>
                              </header>

                              <section className="grid grid-cols-1 gap-2 border-y border-stone-100 py-2 sm:grid-cols-[minmax(0,2fr)_minmax(88px,0.5fr)] sm:items-center">
                                <div className="min-w-0">
                                  <h3 title={tut.subjectCourseName || tut.subject} className="min-w-0 max-w-full overflow-x-auto whitespace-nowrap text-sm font-semibold leading-tight text-slate-900 [scrollbar-width:none]">
                                    {tut.subjectCourseName || tut.subject}
                                  </h3>
                                  <div className="mt-1 min-w-0">
                                    <div className="flex min-w-0 items-center gap-2">
                                      {tut.subjectCourseName && tut.subject && tut.subject !== tut.subjectCourseName && (
                                        <span title={`Tema: ${tut.subject}`} className="min-w-0 max-w-full truncate text-xs leading-relaxed text-stone-500">
                                          Tema: {tut.subject}
                                        </span>
                                      )}
                                      <span className={`inline-flex shrink-0 items-center rounded-full px-2 py-0.5 text-[10px] font-semibold ${tut.type === TutoringType.INDIVIDUAL ? 'bg-slate-100 text-slate-700' : 'bg-violet-50 text-violet-700'}`}>
                                        {tut.type === TutoringType.INDIVIDUAL ? 'Individual' : 'Grupal'}
                                      </span>
                                    </div>
                                    <span className="mt-1 block text-[11px] text-stone-500">
                                      {(tut.assistants || []).length} {(tut.assistants || []).length === 1 ? 'participante' : 'participantes'}
                                    </span>
                                  </div>
                                </div>
                                <div className="min-w-0 sm:justify-self-end sm:text-right">
                                  <p className="inline-flex items-center gap-1.5 text-[10px] font-medium text-stone-500">
                                    <MapPin aria-hidden="true" className="h-3.5 w-3.5 shrink-0" />
                                    Espacio
                                  </p>
                                  <p className="mt-0.5 break-words text-xs font-medium text-slate-800">
                                    {tut.space && tut.space.startsWith('http') ? (
                                      <a
                                        href={tut.space}
                                        target="_blank"
                                        rel="noreferrer"
                                        className="inline-flex items-center gap-1 text-brand-700 underline underline-offset-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-700"
                                      >
                                        Abrir enlace <ExternalLink aria-hidden="true" className="h-3.5 w-3.5" />
                                      </a>
                                    ) : tut.space || 'Por asignar'}
                                  </p>
                                </div>
                              </section>

                              <footer className="mt-auto flex flex-col gap-2 border-t border-stone-100 pt-2 sm:flex-row sm:items-end sm:justify-between">
                                <div className="flex min-w-0 flex-col items-start gap-1.5">
                                  <StatusBadge status={tut.status} size="sm" />
                                  <span className="flex flex-col items-start gap-1 text-xs text-stone-600">
                                    <span className="inline-flex items-center gap-1.5 font-medium">
                                      <Calendar aria-hidden="true" className="h-3.5 w-3.5 text-brand-700" />
                                      {dt.formattedDate}
                                    </span>
                                    <span className="inline-flex items-center gap-1.5">
                                      <Clock aria-hidden="true" className="h-3.5 w-3.5 text-brand-700" />
                                      {dt.timeDisplay}
                                    </span>
                                  </span>
                                </div>
                                <div className="flex w-full flex-nowrap items-center justify-end gap-2 sm:w-auto">
                                  {tut.petitionerStudentId === currentUser.id &&
                                    !isTeacherCreatedGroupTutoring(tut) &&
                                    (tut.status === TutoringStatus.PENDING ||
                                    tut.status === TutoringStatus.APPROVED) && (
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setCancellingTutoring(tut);
                                        setCancelReason('');
                                        setCancelError(null);
                                      }}
                                      className="inline-flex min-h-10 shrink-0 items-center whitespace-nowrap rounded-lg border border-danger-border px-2.5 text-[11px] font-medium text-danger transition-colors hover:bg-danger-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-danger"
                                    >
                                      {tut.type === TutoringType.GROUP &&
                                      (tut.assistants || []).some(
                                        (assistant) => assistant.studentId !== currentUser.id
                                      )
                                        ? 'Retirarme'
                                        : 'Cancelar'}
                                    </button>
                                  )}
                                  {tut.petitionerStudentId !== currentUser.id &&
                                    isGroup && isJoined &&
                                    (tut.status === TutoringStatus.PENDING ||
                                      tut.status === TutoringStatus.APPROVED) && (
                                      <button
                                        type="button"
                                        disabled={withdrawingTutoringId !== null}
                                        onClick={() => handleWithdraw(tut)}
                                        className="inline-flex min-h-10 shrink-0 items-center whitespace-nowrap rounded-lg border border-danger-border px-2.5 text-[11px] font-medium text-danger transition-colors hover:bg-danger-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-danger disabled:cursor-wait disabled:opacity-60"
                                      >
                                        {withdrawingTutoringId === tut.id
                                          ? 'Retirándome…'
                                          : 'Retirarme'}
                                      </button>
                                    )}
                                  {isOpenGroup && (
                                    <button
                                      type="button"
                                      id={`btn-join-tutoring-${tut.id}`}
                                      onClick={() => handleJoin(tut.id)}
                                      disabled={joiningTutoringId !== null}
                                      className="inline-flex min-h-10 shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg bg-brand-700 px-3.5 text-xs font-semibold text-white transition-colors hover:bg-brand-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-700 disabled:cursor-wait disabled:opacity-60"
                                    >
                                      {joiningTutoringId === tut.id ? (
                                        <span
                                          aria-hidden="true"
                                          className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white border-t-transparent"
                                        />
                                      ) : (
                                        <Users aria-hidden="true" className="h-3.5 w-3.5" />
                                      )}
                                      {joiningTutoringId === tut.id ? 'Uniéndome…' : 'Unirme a la tutoría'}
                                    </button>
                                  )}
                                  <button
                                    type="button"
                                    onClick={() => setSelectedDetailTutoring(tut)}
                                    className="inline-flex min-h-10 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg bg-brand-700 px-3.5 text-xs font-semibold text-white transition-colors hover:bg-brand-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-700"
                                  >
                                    Detalle{' '}
                                    <ChevronRight aria-hidden="true" className="h-3.5 w-3.5" />
                                  </button>
                                </div>
                              </footer>
                              {peerActionError?.tutoringId === tut.id && (
                                <p
                                  role="alert"
                                  className="rounded-lg bg-danger-soft px-3 py-2 text-xs font-medium text-danger"
                                >
                                  {peerActionError.message}
                                </p>
                              )}
                            </motion.article>
                          );
  };

  return (
    <div className="dashboard-shell">
      <div className="space-y-3">
        <DashboardTopNavigation
          ariaLabel="Navegación estudiantil"
          activeId={activeTab}
          groups={[
            {
              label: 'Inicio',
              items: [
                {
                  id: 'home',
                  label: 'Inicio',
                  icon: <House className="h-4 w-4" />,
                  isActive: activeTab === 'my',
                  onSelect: () => {
                    setActiveTab('my');
                    setDisplayMode('list');
                    setHistoryStatusFilter('all');
                  },
                },
              ],
            },
            {
              label: 'Solicitar tutoría',
              items: [
                {
                  id: 'requests',
                  label: 'Solicitar tutoría',
                  icon: <PlusCircle className="h-4 w-4" />,
                  onSelect: () => setActiveTab('requests'),
                },
              ],
            },
            {
              label: 'Seguimiento',
              items: [
                {
                  id: 'history',
                  label: 'Historial',
                  icon: <History className="h-4 w-4" />,
                  count: historyTutorings.length,
                  onSelect: () => {
                    setActiveTab('history');
                    setDisplayMode('list');
                    setHistoryStatusFilter('all');
                    setHistoryTypeFilter('all');
                  },
                },
              ],
            },
          ]}
        />
        <ContextualHelp
          role="student"
          activeSectionId={activeTab}
          onNavigate={(section) => setActiveTab(section as typeof activeTab)}
        />
      </div>

      <div className="dashboard-profile-layout dashboard-profile-layout--full">
        {/* MAIN CONTENT AREA */}
        <div
          className={`dashboard-content ${activeTab === 'my' || activeTab === 'history' ? 'mx-auto max-w-[90rem]' : ''}`}
        >
          {/* Notifications */}
          {cancelSuccess && (
            <div className="p-4 bg-brand-50 border border-brand-200 text-brand-700 rounded-2xl text-xs flex items-center gap-2 font-bold animate-in fade-in">
              <Check aria-hidden="true" className="w-4 h-4 text-brand-700 shrink-0" />
              <span>{cancelSuccess}</span>
            </div>
          )}

          {/* TAB 1: SOLICITAR TUTORÍA */}
          {activeTab === 'requests' && (
            <div className="mx-auto w-full max-w-4xl space-y-4 animate-in fade-in duration-200">
              <div className="space-y-3">
                <div className="flex flex-col gap-4 rounded-2xl border border-stone-200 bg-white px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6 sm:py-5">
                  <div className="flex items-center gap-3.5">
                    <span
                      aria-hidden="true"
                      className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-700"
                    >
                      <Send aria-hidden="true" className="w-4 h-4" />
                    </span>
                    <div>
                      <h2 className="text-lg font-semibold tracking-tight text-slate-900">
                        Solicitar una tutoría
                      </h2>
                      <p className="mt-1 text-sm text-stone-500">
                        Cuéntanos qué necesitas y elige cuándo recibir apoyo.
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 self-start rounded-lg bg-stone-50 px-3 py-2 text-xs text-stone-600 sm:self-auto">
                    <Clock aria-hidden="true" className="h-4 w-4 text-brand-700" />
                    <span>
                      Reserva con <strong className="font-semibold text-slate-800">2 días</strong>{' '}
                      de anticipación
                    </span>
                  </div>
                </div>

                <form onSubmit={handleSubmitRequest} className="space-y-3 text-sm">
                  <section aria-labelledby="tutoring-session-heading" className="space-y-3 rounded-2xl border border-stone-200 bg-white p-3.5 sm:p-4">
                    <div className="flex items-start gap-3">
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-50 text-xs font-semibold text-brand-800 ring-1 ring-brand-700/10">1</span>
                      <div>
                      <h3
                        id="tutoring-session-heading"
                        className="text-sm font-semibold text-slate-900"
                      >
                        Define la sesión
                      </h3>
                      <p className="mt-0.5 text-xs text-stone-500">
                        Selecciona una asignatura para ver sus docentes disponibles.
                      </p>
                      </div>
                    </div>
                    <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                      {/* Asignatura */}
                      <div className="space-y-1.5">
                        <label
                          htmlFor="select-tutoring-course"
                          className="block text-xs font-medium text-slate-700"
                        >
                          Asignatura <span className="text-danger">*</span>
                        </label>
                        <select
                          id="select-tutoring-course"
                          value={selectedCourseId}
                          onChange={(e) => handleCourseChange(e.target.value)}
                          required
                          className="h-11 w-full cursor-pointer rounded-lg border border-stone-200 bg-white px-3 text-sm font-normal text-slate-800 transition-colors focus:border-brand-600 focus:outline-hidden focus:ring-2 focus:ring-brand-600/20"
                        >
                          <option value="" disabled>
                            Elige una asignatura
                          </option>
                          {coursePool.length === 0 && (
                            <option value="">
                              No hay asignaturas registradas para este semestre
                            </option>
                          )}
                          {coursePool.map((s) => (
                            <option key={s.id} value={s.id}>
                              {s.name} {s.semester ? `(Semestre ${s.semester})` : ''}
                            </option>
                          ))}
                        </select>
                      </div>

                      {/* Docente y Horario */}
                      <div className="space-y-1.5">
                        <label
                          htmlFor="select-teacher-availability"
                          className="block text-xs font-medium text-slate-700"
                        >
                          Docente y horario <span className="text-danger">*</span>
                        </label>
                        <select
                          id="select-teacher-availability"
                          value={`${selectedTeacherId}|${selectedSlotId}`}
                          onChange={(e) => {
                            const [tId, sId] = e.target.value.split('|');
                            setSelectedTeacherId(tId || '');
                            setSelectedSlotId(sId || '');
                          }}
                          required
                          disabled={matchingAvailabilities.length === 0}
                          className="h-11 w-full cursor-pointer rounded-lg border border-stone-200 bg-white px-3 text-sm font-normal text-slate-800 transition-colors focus:border-brand-600 focus:outline-hidden focus:ring-2 focus:ring-brand-600/20 disabled:cursor-not-allowed disabled:bg-stone-50 disabled:text-stone-400"
                        >
                          {matchingAvailabilities.length === 0 ? (
                            <option value="">
                              No hay docentes con disponibilidad activa para esta materia
                            </option>
                          ) : (
                            matchingAvailabilities.map((a) => (
                              <option key={a.id} value={`${a.teacherId}|${a.scheduleSlotId}`}>
                                Prof. {a.teacherName} — {formatScheduleLabel(a.scheduleLabel)}
                              </option>
                            ))
                          )}
                        </select>
                      </div>

                    </div>

                    <div className="grid grid-cols-1 gap-3 border-t border-stone-200 pt-3 sm:grid-cols-2 lg:grid-cols-3">
                      {/* Modalidad */}
                      <div className="space-y-1.5">
                        <label
                          htmlFor="select-tutoring-modality"
                          className="block text-xs font-medium text-slate-700"
                        >
                          Modalidad <span className="text-danger">*</span>
                        </label>
                        <select
                          id="select-tutoring-modality"
                          value={modality}
                          onChange={(e) =>
                            setModality(
                              e.target.value === ''
                                ? ''
                                : (Number(e.target.value) as TutoringModality)
                            )
                          }
                          required
                          className="h-11 w-full cursor-pointer rounded-lg border border-stone-200 bg-white px-3 text-sm font-normal text-slate-800 transition-colors focus:border-brand-600 focus:outline-hidden focus:ring-2 focus:ring-brand-600/20"
                        >
                          <option value="" disabled>
                            Elige una modalidad
                          </option>
                          <option value={TutoringModality.VIRTUAL}>
                            Virtual (Google Meet / Enlace en vivo)
                          </option>
                          <option value={TutoringModality.PRESENCIAL}>
                            Presencial (Aula / Laboratorio institucional)
                          </option>
                        </select>
                      </div>

                      <div className="space-y-1.5">
                        <label
                          htmlFor="select-tutoring-type"
                          className="block text-xs font-medium text-slate-700"
                        >
                          Tipo de tutoría <span className="text-danger">*</span>
                        </label>
                        <select
                          id="select-tutoring-type"
                          value={tutoringType}
                          onChange={(e) => setTutoringType(e.target.value as TutoringType | '')}
                          required
                          className="h-11 w-full cursor-pointer rounded-lg border border-stone-200 bg-white px-3 text-sm text-slate-800 transition-colors hover:border-stone-300 focus:border-brand-600 focus:outline-hidden focus:ring-2 focus:ring-brand-600/20"
                        >
                          <option value="" disabled>
                            Elige el tipo de atención
                          </option>
                          <option value={TutoringType.INDIVIDUAL}>Individual — solo para mí</option>
                          <option value={TutoringType.GROUP}>
                            Grupal — pueden inscribirse compañeros
                          </option>
                        </select>
                        <p className="text-xs text-stone-500">
                          Los compañeros elegibles podrán unirse mientras la tutoría esté pendiente
                          o aprobada.
                        </p>
                      </div>

                      {/* Fecha de Reserva */}
                      <div className="space-y-1.5">
                        <label
                          htmlFor="input-tutoring-date"
                          className="block text-xs font-medium text-slate-700"
                        >
                          Fecha de la sesión <span className="text-danger">*</span>
                        </label>
                        <input
                          id="input-tutoring-date"
                          type="date"
                          min={getMinDate()}
                          value={reservDate}
                          onChange={(e) => setReservDate(e.target.value)}
                          required
                          className="h-11 w-full rounded-lg border border-stone-200 bg-white px-3 text-sm font-normal text-slate-800 transition-colors focus:border-brand-600 focus:outline-hidden focus:ring-2 focus:ring-brand-600/20"
                        />
                      </div>
                    </div>
                  </section>

                  {/* Tema / Asunto */}
                  <section
                    aria-labelledby="tutoring-topic-heading"
                    className="space-y-3 rounded-2xl border border-stone-200 bg-white p-3.5 sm:p-4"
                  >
                    <div className="flex items-start gap-3">
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-50 text-xs font-semibold text-brand-800 ring-1 ring-brand-700/10">2</span>
                      <div>
                      <h3
                        id="tutoring-topic-heading"
                        className="text-sm font-semibold text-slate-900"
                      >
                        Describe lo que necesitas
                      </h3>
                      <p className="mt-0.5 text-xs text-stone-500">
                        Describe el tema para que el docente pueda prepararse.
                      </p>
                      </div>
                    </div>
                    <div className="space-y-1.5">
                      <label
                        htmlFor="input-tutoring-subject"
                        className="block text-xs font-medium text-slate-700"
                      >
                        Tema o asunto <span className="text-danger">*</span>
                      </label>
                      <input
                        id="input-tutoring-subject"
                        type="text"
                        value={subjectTitle}
                        onChange={(e) => setSubjectTitle(e.target.value)}
                        placeholder="Ej.: límites, derivadas, estructuras de datos…"
                        maxLength={70}
                        required
                        className="h-11 w-full rounded-lg border border-stone-200 bg-white px-3 text-sm text-slate-800 transition-colors placeholder:text-stone-400 focus:border-brand-600 focus:outline-hidden focus:ring-2 focus:ring-brand-600/20"
                      />
                    </div>

                    {/* Descripción y Dudas */}
                    <div className="space-y-1.5">
                      <label
                        htmlFor="input-tutoring-details"
                        className="block text-xs font-medium text-slate-700"
                      >
                        Descripción de tus dudas <span className="text-danger">*</span>
                      </label>
                      <textarea
                        id="input-tutoring-details"
                        rows={3}
                        value={details}
                        onChange={(e) => setDetails(e.target.value)}
                        placeholder="Escribe qué temas, ejercicios o preguntas quieres revisar…"
                        required
                        className="min-h-28 w-full resize-y rounded-lg border border-stone-200 bg-white p-3.5 text-sm leading-relaxed text-slate-800 transition-colors placeholder:text-stone-400 hover:border-stone-300 focus:border-brand-600 focus:outline-hidden focus:ring-2 focus:ring-brand-600/20"
                      />
                    </div>
                  </section>

                  {/* Material de Apoyo (Adjunto) */}
                  <section className="space-y-3 rounded-2xl border border-stone-200 bg-white p-3.5 sm:p-4">
                    <div className="flex items-start gap-3">
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-stone-100 text-xs font-semibold text-stone-700 ring-1 ring-stone-200">3</span>
                      <div>
                      <label
                        htmlFor="file-attachment"
                        className="block text-xs font-medium text-slate-700"
                      >
                        Adjunta material{' '}
                        <span className="font-normal text-stone-400">(opcional)</span>
                      </label>
                      <p className="mt-0.5 text-xs text-stone-500">
                        PDF, DOCX o imagen · Máximo 8 MB
                      </p>
                      </div>
                    </div>
                    <div className="rounded-xl border border-dashed border-stone-300 bg-stone-50/70 p-3.5 transition-colors hover:border-brand-500 hover:bg-brand-50/40 focus-within:border-brand-600 focus-within:ring-2 focus-within:ring-brand-600/15 sm:p-4">
                      <input
                        id="file-attachment"
                        type="file"
                        accept=".pdf,.doc,.docx,.png,.jpg,.jpeg,.gif,.webp"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) {
                            if (file.size > 8 * 1024 * 1024) {
                              setSubmitError('El archivo no debe exceder los 8 MB.');
                              e.target.value = '';
                              setAttachmentName(null);
                              setAttachmentUrl(null);
                              setIsReadingFile(false);
                              return;
                            }
                            setSubmitError(null);
                            setAttachmentName(file.name);
                            setIsReadingFile(true);
                            const reader = new FileReader();
                            reader.onload = () => {
                              setAttachmentUrl(reader.result as string);
                              setIsReadingFile(false);
                            };
                            reader.onerror = () => {
                              setSubmitError('Error al leer el archivo seleccionado.');
                              setIsReadingFile(false);
                            };
                            reader.readAsDataURL(file);
                          } else {
                            setAttachmentName(null);
                            setAttachmentUrl(null);
                            setIsReadingFile(false);
                          }
                        }}
                        className="w-full cursor-pointer text-xs text-stone-600 file:mr-3 file:min-h-9 file:cursor-pointer file:rounded-lg file:border file:border-stone-200 file:bg-white file:px-3.5 file:py-2 file:text-xs file:font-semibold file:text-slate-700 file:transition-colors hover:file:bg-stone-100"
                      />
                    </div>

                    {attachmentName && (
                      <div className="flex w-fit items-center gap-2.5 rounded-lg border border-brand-200 bg-brand-50 px-3.5 py-2 text-xs font-semibold text-brand-700">
                        <Paperclip aria-hidden="true" className="w-4 h-4 shrink-0" />
                        <span className="truncate max-w-sm">{attachmentName}</span>
                        {isReadingFile && (
                          <span className="text-[10px] text-warning animate-pulse">
                            (Cargando…)
                          </span>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            setAttachmentName(null);
                            setAttachmentUrl(null);
                            setIsReadingFile(false);
                            const fileInput = document.getElementById(
                              'file-attachment'
                            ) as HTMLInputElement | null;
                            if (fileInput) fileInput.value = '';
                          }}
                          className="text-danger hover:text-danger ml-1 p-0.5 rounded cursor-pointer"
                          title="Quitar archivo adjunto"
                        >
                          <Trash2 aria-hidden="true" className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}
                  </section>

                  {submitError && (
                    <div
                      role="alert"
                    className="flex items-center gap-2 rounded-xl border border-danger-border bg-danger-soft p-3.5 text-xs font-semibold text-danger"
                    >
                      <AlertCircle aria-hidden="true" className="w-4 h-4 shrink-0 text-danger" />
                      <span>{submitError}</span>
                    </div>
                  )}

                  {submitSuccess && (
                    <div className="flex items-center gap-2 rounded-xl border border-brand-200 bg-brand-50 p-3.5 text-xs font-semibold text-brand-700">
                      <Check aria-hidden="true" className="w-4 h-4 shrink-0 text-brand-700" />
                      <span>{submitSuccess}</span>
                    </div>
                  )}

                  <div className="flex flex-col-reverse gap-3 rounded-2xl border border-stone-200 bg-white p-3.5 sm:flex-row sm:items-center sm:justify-between">
                    <p className="text-xs text-stone-500">
                      <span className="text-danger">*</span> Campos obligatorios
                    </p>
                    <button
                      id="btn-submit-tutoring-request"
                      type="submit"
                      disabled={submitting || isReadingFile || matchingAvailabilities.length === 0}
                      className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-lg bg-brand-700 px-5 text-sm font-semibold text-white transition-colors hover:bg-brand-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-700 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
                    >
                      <Send aria-hidden="true" className="w-4 h-4" />
                      <span>
                        {submitting
                          ? 'Enviando solicitud…'
                          : isReadingFile
                            ? 'Procesando archivo adjunto…'
                            : 'Enviar Solicitud de Tutoría'}
                      </span>
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}

          {/* TAB: MIS TUTORÍAS / HISTORIAL */}
          {(activeTab === 'my' || activeTab === 'history') && (
            <div className="space-y-6 animate-in fade-in duration-200">
              {activeTab === 'my' && (
                <section className="flex min-w-0 items-center gap-4">
                  <UserAvatar
                    user={currentUser}
                    size="2xl"
                    className="shrink-0 border border-stone-200"
                  />
                  <div className="min-w-0">
                    <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.12em] text-stone-500">
                      <WelcomeIcon aria-hidden="true" className="h-4 w-4 text-brand-700" />
                      {welcomeGreeting}
                    </p>
                    <h2 className="mt-1 truncate text-xl font-semibold tracking-tight text-slate-900 sm:text-2xl">
                      {formatPersonName(currentUser.fullName)}
                    </h2>
                    <p className="mt-1 text-xs capitalize text-stone-500 sm:text-sm">
                      {welcomeDate} <span aria-hidden="true">·</span> {welcomeTime}
                    </p>
                  </div>
                </section>
              )}
              {/* Page heading */}
              <div className="flex flex-wrap items-center gap-x-4 gap-y-3 rounded-2xl border border-stone-200 bg-white p-5">
                <div className="flex min-w-0 flex-[1_1_19rem] items-center gap-3">
                  {activeTab !== 'my' && (
                    <span
                      aria-hidden="true"
                      className="w-9 h-9 rounded-xl bg-brand-50 border border-brand-200 text-brand-700 flex items-center justify-center shrink-0"
                    >
                      <History aria-hidden="true" className="w-4 h-4" />
                    </span>
                  )}
                  <div>
                    <h2
                      className={`${activeTab === 'my' ? 'text-3xl font-bold leading-tight sm:text-4xl' : 'text-lg font-semibold'} tracking-tight text-slate-900`}
                    >
                      {activeTab === 'my' ? 'Mis tutorías' : 'Historial'}
                    </h2>
                    <p className="text-xs text-stone-500 mt-0.5">
                      {activeTab === 'my'
                        ? 'Consulta tus sesiones activas y gestiona tu participación.'
                        : 'Consulta tus tutorías, filtra por estado o tipo y revisa las sesiones completadas.'}
                    </p>
                  </div>
                </div>
                {activeTab === 'my' && (
                  <div className="flex min-w-0 flex-[2_1_38rem] flex-wrap items-center justify-end gap-2">
                    <span className="px-1 text-xs text-stone-500">
                      {studentHomeSection === 'requests' ? filteredRequestedTutorings.length : studentHomeSection === 'assigned' ? filteredAssignedTutorings.length : filteredGuestTutorings.length} resultados
                    </span>
                    <div className="relative min-w-0 flex-1 sm:w-[17rem] sm:flex-none">
                      <Search aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
                      <input type="search" aria-label="Buscar mis tutorías" placeholder="Buscar materia, tema, código o docente" value={historySearch} onChange={(e) => { setHistorySearch(e.target.value); setHistoryPage(1); }} className="h-10 w-full rounded-lg border border-stone-200 bg-white pl-9 pr-3 text-sm text-slate-800 placeholder:text-stone-400 focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-600/20" />
                    </div>
                    <select aria-label="Filtrar mis tutorías por estado" value={historyStatusFilter} onChange={(e) => { setHistoryStatusFilter(e.target.value); setHistoryPage(1); }} className="h-10 w-full rounded-lg border border-stone-200 bg-white px-3 text-sm text-slate-700 focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-600/20 sm:w-auto">
                      <option value="all">Todos los estados ({visibleSectionTutorings.length})</option>
                      <option value={TutoringStatus.PENDING}>Pendientes</option>
                      <option value={TutoringStatus.APPROVED}>Programadas</option>
                      <option value={TutoringStatus.IN_PROGRESS}>En curso</option>
                    </select>
                    <select aria-label="Filtrar mis tutorías por tipo" value={participationTypeFilter} onChange={(e) => { setParticipationTypeFilter(e.target.value as 'all' | TutoringType); setHistoryPage(1); }} className="h-10 w-full rounded-lg border border-stone-200 bg-white px-3 text-sm text-slate-700 focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-600/20 sm:w-auto">
                      <option value="all">Todos los tipos</option>
                      <option value={TutoringType.GROUP}>Grupales</option>
                      <option value={TutoringType.INDIVIDUAL}>Individuales</option>
                    </select>
                  </div>
                )}
              </div>

              {activeTab === 'my' && (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                  <div role="tablist" aria-label="Secciones de mis tutorías" className="flex min-w-0 flex-wrap gap-2 border-b border-stone-200">
                    {[
                      { id: 'requests' as const, label: 'Solicitadas por mí', count: activeRequestedTutorings.length },
                      { id: 'assigned' as const, label: 'Asignadas por mi docente', count: activeAssignedTutorings.length },
                      { id: 'participations' as const, label: 'Grupales Disponibles', count: activeParticipationTutorings.length },
                    ].map((section) => (
                      <button
                        key={section.id}
                        type="button"
                        role="tab"
                        aria-selected={studentHomeSection === section.id}
                        onClick={() => {
                          setStudentHomeSection(section.id);
                          setHistoryStatusFilter('all');
                          setHistoryPage(1);
                        }}
                        className={`inline-flex min-h-11 items-center gap-2 border-b-2 px-3 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-brand-700 ${studentHomeSection === section.id ? 'border-brand-700 text-brand-800' : 'border-transparent text-stone-600 hover:border-stone-300 hover:text-slate-900'}`}
                      >
                        <span>{section.label}</span>
                        <span className="rounded-full bg-stone-100 px-2 py-0.5 text-[11px] tabular-nums text-stone-600">{section.count}</span>
                      </button>
                    ))}
                  </div>
                  <div className="ml-auto flex h-10 shrink-0 items-center rounded-lg bg-stone-100 p-1 text-xs font-medium">
                    <button type="button" aria-pressed={displayMode === 'list'} onClick={() => setDisplayMode('list')} className={`inline-flex min-h-8 items-center gap-1.5 rounded-md px-3 transition-colors ${displayMode === 'list' ? 'bg-white font-bold text-brand-700 shadow-2xs' : 'text-stone-600 hover:text-stone-900'}`}><List aria-hidden="true" className="h-3.5 w-3.5" /> Lista</button>
                    <button type="button" aria-pressed={displayMode === 'calendar'} onClick={() => setDisplayMode('calendar')} className={`inline-flex min-h-8 items-center gap-1.5 rounded-md px-3 transition-colors ${displayMode === 'calendar' ? 'bg-white font-bold text-brand-700 shadow-2xs' : 'text-stone-600 hover:text-stone-900'}`}><Calendar aria-hidden="true" className="h-3.5 w-3.5" /> Calendario</button>
                  </div>
                  </div>
                </>
              )}

              {activeTab === 'history' && (
                <div className="flex flex-col gap-3 rounded-xl border border-stone-200 bg-white p-3 sm:flex-row sm:items-center">
                  <div className="relative min-w-0 flex-1">
                    <Search aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
                    <input type="search" aria-label="Buscar historial" placeholder="Buscar materia, tema, código o docente" value={historySearch} onChange={(e) => { setHistorySearch(e.target.value); setHistoryPage(1); }} className="h-10 w-full rounded-lg border border-stone-200 bg-white pl-9 pr-3 text-sm text-slate-800 placeholder:text-stone-400 focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-600/20" />
                  </div>
                  <select aria-label="Filtrar historial por estado" value={historyStatusFilter} onChange={(e) => { setHistoryStatusFilter(e.target.value); setHistoryPage(1); }} className="h-10 w-full rounded-lg border border-stone-200 bg-white px-3 text-sm text-slate-700 sm:w-auto">
                    <option value="all">Todos los estados ({historyTutorings.length})</option>
                    <option value={TutoringStatus.COMPLETED}>Finalizadas</option>
                    <option value={TutoringStatus.CANCELLED}>Canceladas</option>
                  </select>
                  <select aria-label="Filtrar historial por tipo" value={historyTypeFilter} onChange={(e) => { setHistoryTypeFilter(e.target.value as 'all' | TutoringType); setHistoryPage(1); }} className="h-10 w-full rounded-lg border border-stone-200 bg-white px-3 text-sm text-slate-700 sm:w-auto">
                    <option value="all">Todos los tipos</option>
                    <option value={TutoringType.GROUP}>Grupales</option>
                    <option value={TutoringType.INDIVIDUAL}>Individuales</option>
                  </select>
                </div>
              )}

              {activeTab === 'my' && displayMode === 'calendar' ? (
                <div className="rounded-2xl border border-stone-200 bg-white p-4 sm:p-6">
                  <TutoringCalendarView
                    tutorings={selectedHomeTutorings.filter(
                      (t) =>
                        t.status !== TutoringStatus.COMPLETED &&
                        t.status !== TutoringStatus.CANCELLED
                    )}
                    currentUser={currentUser}
                    onSelectTutoring={(tut) => setSelectedDetailTutoring(tut)}
                    onSelectDate={(dateStr) => {
                      setReservDate(dateStr);
                      setActiveTab('requests');
                    }}
                  />
                </div>
              ) : activeTab === 'history' ? (
                <section aria-label="Historial de tutorías" className="space-y-4">
                  {studentHistoryTutorings.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-stone-300 bg-white px-4 py-14 text-center">
                      <History aria-hidden="true" className="mx-auto mb-3 h-8 w-8 text-stone-300" />
                      <p className="text-sm font-semibold text-slate-800">No hay tutorías en el historial</p>
                      <p className="mt-1 text-xs text-stone-500">Prueba con otros filtros o términos de búsqueda.</p>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {paginatedStudentHistory.map((tutoring) => {
                        const dt = formatTutoringDateTime(
                          tutoring.reservDate,
                          tutoring.scheduleLabel,
                          tutoring.reservTime
                        );
                        const teacherUser = users.find(
                          (user) => user.id === tutoring.teacherId ||
                            user.fullName?.toLowerCase() === tutoring.teacherName?.toLowerCase()
                        );
                        const isGuest = tutoring.petitionerStudentId !== currentUser.id;
                        const isGroup = (tutoring.type || TutoringType.GROUP) === TutoringType.GROUP;
                        const participantCount = (tutoring.assistants || []).length;

                        return (
                          <TutoringHistoryCard
                            key={tutoring.id}
                            tutoring={tutoring}
                            date={dt.formattedDate}
                            time={dt.timeDisplay}
                            personName={tutoring.teacherName}
                            personLabel="Docente"
                            personAvatar={(
                              <UserAvatar
                                user={teacherUser}
                                name={tutoring.teacherName}
                                photoUrl={teacherUser?.photoUrl}
                                role={UserRole.TEACHER}
                                size="sm"
                                shape="circle"
                                className="border border-stone-200"
                              />
                            )}
                            typeLabel={isGroup ? 'Grupal' : 'Individual'}
                            participantCount={participantCount}
                            actions={(
                              <>
                                <button
                                  type="button"
                                  onClick={() => setSelectedDetailTutoring(tutoring)}
                                  className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-stone-200 px-3 text-xs font-semibold text-slate-700 transition-colors hover:bg-stone-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-700"
                                >
                                  <FileText aria-hidden="true" className="h-4 w-4 text-brand-700" />
                                  Ver detalle
                                </button>
                                {(tutoring.status === TutoringStatus.PENDING || tutoring.status === TutoringStatus.APPROVED) && (
                                  <button
                                    type="button"
                                    disabled={withdrawingTutoringId !== null}
                                    onClick={() => {
                                      if (isGuest) handleWithdraw(tutoring);
                                      else {
                                        setCancellingTutoring(tutoring);
                                        setCancelReason('');
                                        setCancelError(null);
                                      }
                                    }}
                                    className="inline-flex min-h-11 items-center rounded-lg border border-danger-border px-3 text-xs font-medium text-danger transition-colors hover:bg-danger-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-danger disabled:cursor-wait disabled:opacity-60"
                                  >
                                    {isGuest ? (withdrawingTutoringId === tutoring.id ? 'Retirándome…' : 'Retirarme') : 'Cancelar'}
                                  </button>
                                )}
                              </>
                            )}
                          >
                            {tutoring.details && <p className="max-w-3xl text-xs leading-relaxed">{tutoring.details}</p>}
                            {tutoring.status === TutoringStatus.CANCELLED && tutoring.cancelReason && (
                              <p className="text-xs text-rose-700"><span className="font-semibold">Motivo:</span> {tutoring.cancelReason}</p>
                            )}
                            {isGuest && tutoring.status === TutoringStatus.COMPLETED && (
                              <p className="text-xs text-stone-500">Participaste como invitado</p>
                            )}
                            {peerActionError?.tutoringId === tutoring.id && (
                              <p role="alert" className="text-xs font-medium text-danger">{peerActionError.message}</p>
                            )}
                          </TutoringHistoryCard>
                        );
                      })}

                      {historyPageCount > 1 && (
                        <div className="flex flex-col gap-3 rounded-xl border border-stone-200 bg-white px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
                          <p className="text-xs text-stone-500">
                            Mostrando {(visibleHistoryPage - 1) * historyPageSize + 1}–{Math.min(visibleHistoryPage * historyPageSize, studentHistoryTutorings.length)} de {studentHistoryTutorings.length} tutorías
                          </p>
                          <nav aria-label="Paginación del historial" className="flex flex-wrap items-center justify-center gap-1.5">
                            <button type="button" aria-label="Página anterior" disabled={visibleHistoryPage === 1} onClick={() => setHistoryPage((page) => Math.max(1, page - 1))} className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-stone-200 text-stone-600 transition-colors hover:bg-stone-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-700 disabled:cursor-not-allowed disabled:opacity-40">
                              <ChevronLeft aria-hidden="true" className="h-4 w-4" />
                            </button>
                            {Array.from({ length: historyPageCount }, (_, index) => index + 1).map((page) => (
                              <button key={page} type="button" aria-label={`Página ${page}`} aria-current={visibleHistoryPage === page ? 'page' : undefined} onClick={() => setHistoryPage(page)} className={`h-9 min-w-9 rounded-lg px-2.5 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-700 ${visibleHistoryPage === page ? 'bg-brand-700 text-white' : 'border border-stone-200 bg-white text-stone-600 hover:bg-stone-50'}`}>
                                {page}
                              </button>
                            ))}
                            <button type="button" aria-label="Página siguiente" disabled={visibleHistoryPage === historyPageCount} onClick={() => setHistoryPage((page) => Math.min(historyPageCount, page + 1))} className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-stone-200 text-stone-600 transition-colors hover:bg-stone-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-700 disabled:cursor-not-allowed disabled:opacity-40">
                              <ChevronRight aria-hidden="true" className="h-4 w-4" />
                            </button>
                          </nav>
                        </div>
                      )}
                    </div>
                  )}
                </section>
              ) : (
                <div className="space-y-6">
                  {/* Tutorías Solicitadas por Mí */}
                  {studentHomeSection === 'requests' && <section
                    aria-label="Tutorías solicitadas por mí"
                    className="space-y-4"
                  >
                    {filteredRequestedTutorings.length === 0 ? (
                      <div className="rounded-xl border border-dashed border-stone-300 bg-white px-5 py-14 text-center">
                        <BookOpen
                          aria-hidden="true"
                          className="mx-auto mb-3 h-8 w-8 text-stone-300"
                        />
                        <p className="text-sm font-semibold text-slate-800">
                          No hay tutorías para mostrar
                        </p>
                        <p className="mt-1 text-sm text-stone-500">
                          Ajusta la búsqueda o crea una solicitud desde «Solicitar Tutoría».
                        </p>
                      </div>
                    ) : (
                      <div className="tutoring-card-grid">
                        {filteredRequestedTutorings.map(renderStudentTutoringCard)}
                      </div>
                    )}
                  </section>}
                  {studentHomeSection === 'assigned' && (
                    <section aria-label="Tutorías asignadas por mi docente">
                      {filteredAssignedTutorings.length === 0 ? (
                        <div className="rounded-xl border border-dashed border-stone-300 bg-white px-5 py-14 text-center">
                          <BookOpen aria-hidden="true" className="mx-auto mb-3 h-8 w-8 text-stone-300" />
                          <p className="text-sm font-semibold text-slate-800">No tienes tutorías asignadas</p>
                          <p className="mt-1 text-sm text-stone-500">
                            Las tutorías individuales que tu docente programe para ti aparecerán aquí.
                          </p>
                        </div>
                      ) : (
                        <div className="tutoring-card-grid">
                          {filteredAssignedTutorings.map(renderStudentTutoringCard)}
                        </div>
                      )}
                    </section>
                  )}
                  {/* Tutorías como Invitado */}
                  {studentHomeSection === 'participations' && (
                    <section aria-label="Grupales disponibles y participaciones">
                      {filteredGuestTutorings.length === 0 ? (
                        <div className="rounded-xl border border-dashed border-stone-300 bg-white px-5 py-14 text-center">
                          <Users aria-hidden="true" className="mx-auto mb-3 h-8 w-8 text-stone-300" />
                          <p className="text-sm font-semibold text-slate-800">No hay tutorías para mostrar</p>
                          <p className="mt-1 text-sm text-stone-500">
                            {participationTypeFilter === TutoringType.GROUP
                              ? 'Las tutorías abiertas para unirte y las sesiones donde ya participas aparecerán aquí.'
                              : 'Prueba otro tipo de tutoría o cambia los filtros.'}
                          </p>
                        </div>
                      ) : (
                        <div className="tutoring-card-grid">
                          {filteredGuestTutorings.map(renderStudentTutoringCard)}
                        </div>
                      )}
                    </section>
                  )}
                </div>
              )}
            </div>
          )}

          {/* TAB 4: FICHA ESTUDIANTIL */}
          {activeTab === 'profile' && (
            <section
              aria-labelledby="student-profile-title"
              className="mx-auto w-full min-w-0 space-y-4 animate-in fade-in duration-200"
            >
              {profileSuccessMsg && (
                <div
                  role="status"
                  className="flex items-center gap-2.5 rounded-xl border border-brand-200 bg-brand-50 p-3.5 text-sm font-medium text-brand-800"
                >
                  <CheckCircle2 aria-hidden="true" className="h-4 w-4 shrink-0" />
                  <span>{profileSuccessMsg}</span>
                </div>
              )}
              {profileErrorMsg && (
                <div
                  role="alert"
                  className="flex items-center gap-2.5 rounded-xl border border-danger-border bg-danger-soft p-3.5 text-sm font-medium text-danger"
                >
                  <AlertCircle aria-hidden="true" className="h-4 w-4 shrink-0" />
                  <span>{profileErrorMsg}</span>
                </div>
              )}

              <section aria-label="Ficha estudiantil" className="grid min-w-0 grid-cols-1 items-start gap-4 lg:grid-cols-[270px_minmax(0,1fr)] xl:grid-cols-[290px_minmax(0,1fr)]">
                <aside className="min-w-0">
                <header className="flex min-w-0 flex-col items-center gap-4 rounded-2xl border border-stone-200 bg-white p-5 text-center shadow-sm sm:p-6">
                  <div className="flex min-w-0 flex-col items-center gap-4">
                    <UserAvatar
                      user={currentUser}
                      size="2xl"
                      className="shrink-0 border border-stone-200 bg-white shadow-sm"
                    />
                    <div className="min-w-0 w-full">
                      <p className="text-xs font-semibold uppercase tracking-wide text-brand-700">Perfil estudiantil</p>
                      <h2 id="student-profile-title" className="mt-1 break-words text-xl font-semibold tracking-tight text-slate-900 sm:text-2xl">
                        {formatPersonName(currentUser.fullName)}
                      </h2>
                      <p className="mt-1 text-sm text-stone-500">{currentUser.careerName || 'Estudiante FET'}</p>
                      <div className="mt-2 flex flex-wrap justify-center gap-2">
                        <span className="rounded-md bg-stone-100 px-2.5 py-1 text-xs font-medium text-stone-700">
                          {currentUser.semester ? `Semestre ${currentUser.semester}` : 'Semestre por definir'}
                        </span>
                        <span className="rounded-md bg-stone-100 px-2.5 py-1 font-mono text-xs text-stone-700">
                          Matrícula · {currentUser.account || 'N/A'}
                        </span>
                      </div>
                    </div>
                  </div>
                  <input
                      ref={photoInputRef}
                      type="file"
                      accept="image/jpeg,image/png,image/webp,image/jpg"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        e.target.value = '';
                        if (!file) return;
                        if (!file.type.startsWith('image/')) {
                          setProfileErrorMsg(
                            'Por favor selecciona un archivo de imagen válido (.jpg, .png, .webp).'
                          );
                          return;
                        }
                        if (file.size > 8 * 1024 * 1024) {
                          setProfileErrorMsg('La imagen no debe superar los 8 MB.');
                          return;
                        }
                        setProfileErrorMsg(null);
                        setPhotoToCrop(file);
                      }}
                      className="hidden"
                    />
                  <div className="flex w-full shrink-0 flex-col gap-2">
                    <button
                      type="button"
                      onClick={() => photoInputRef.current?.click()}
                      disabled={photoUploading}
                      className="inline-flex min-h-10 items-center justify-center gap-2 rounded-lg bg-brand-700 px-3 text-xs font-semibold text-white transition-colors hover:bg-brand-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-700 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {photoUploading ? (
                        <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white border-t-transparent" />
                      ) : (
                        <UploadCloud aria-hidden="true" className="h-4 w-4" />
                      )}
                      {photoUploading
                        ? 'Guardando foto…'
                        : currentUser.photoUrl
                          ? 'Cambiar foto'
                          : 'Subir foto'}
                    </button>
                    {currentUser.photoUrl && (
                      <button
                        type="button"
                        onClick={handleRemovePhoto}
                        disabled={photoUploading}
                        className="inline-flex min-h-10 items-center justify-center gap-2 rounded-lg border border-stone-200 bg-white px-3 text-xs font-medium text-stone-600 transition-colors hover:border-danger-border hover:bg-danger-soft hover:text-danger focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-700 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        <Trash2 aria-hidden="true" className="h-3.5 w-3.5" />
                        Quitar foto
                      </button>
                    )}
                    <p className="text-center text-[11px] leading-relaxed text-stone-500 sm:max-w-40">Formatos JPG, PNG o WEBP. Visible para docentes y administradores.</p>
                  </div>
                </header>
                </aside>

                <div className="min-w-0 space-y-4">
                  <section aria-labelledby="student-academic-data-title" className="rounded-2xl border border-stone-200 bg-white p-4 shadow-sm sm:p-5">
                    <div className="mb-4 flex items-center gap-3">
                      <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-50 text-brand-700"><GraduationCap aria-hidden="true" className="h-5 w-5" /></span>
                      <div>
                        <h3 id="student-academic-data-title" className="text-sm font-semibold text-slate-900">Información académica</h3>
                        <p className="mt-0.5 text-xs text-stone-500">Datos registrados en tu perfil.</p>
                      </div>
                    </div>
                    <dl className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                      <div className="rounded-lg bg-stone-50 px-3.5 py-3">
                        <dt className="text-[11px] font-medium text-stone-500">Programa académico</dt>
                        <dd className="mt-1 text-sm font-semibold text-slate-800">{currentUser.careerName || 'No asignado'}</dd>
                      </div>
                      <div className="rounded-lg bg-stone-50 px-3.5 py-3">
                        <dt className="text-[11px] font-medium text-stone-500">Semestre vigente</dt>
                        <dd className="mt-1 text-sm font-semibold text-slate-800">{currentUser.semester ? `Semestre ${currentUser.semester}` : 'Por definir'}</dd>
                      </div>
                      <div className="rounded-lg bg-stone-50 px-3.5 py-3 sm:col-span-2">
                        <dt className="text-[11px] font-medium text-stone-500">Fecha de ingreso</dt>
                        <dd className="mt-1 text-sm font-semibold text-slate-800">{formatDateLabel(currentUser.admissionDate, 'No registrada')}</dd>
                      </div>
                    </dl>
                  </section>

                  <div className="grid grid-cols-1 items-stretch gap-4 xl:grid-cols-2">
                    <section aria-labelledby="student-contact-data-title" className="h-full rounded-2xl border border-stone-200 bg-white p-4 shadow-sm sm:p-5">
                      <div className="mb-4 flex items-center gap-3">
                        <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-50 text-brand-700"><UserCheck aria-hidden="true" className="h-5 w-5" /></span>
                        <div>
                          <h3 id="student-contact-data-title" className="text-sm font-semibold text-slate-900">Contacto institucional</h3>
                          <p className="mt-0.5 text-xs text-stone-500">Canal asociado a tu cuenta.</p>
                        </div>
                      </div>
                      <dl className="rounded-lg bg-stone-50 px-3.5 py-3">
                        <dt className="text-[11px] font-medium text-stone-500">Correo institucional</dt>
                        <dd className="mt-1 break-all text-sm font-semibold text-slate-800">{currentUser.email}</dd>
                      </dl>
                    </section>

                    <section aria-label="Seguridad de la cuenta" className="h-full rounded-2xl border border-stone-200 bg-white p-4 shadow-sm sm:p-5">
                      <ChangePasswordSection />
                    </section>
                  </div>
                </div>
              </section>
            </section>
          )}
        </div>
      </div>

      {/* MODAL: CANCEL TUTORING */}
      {cancellingTutoring && (
        <div
          onClick={(event) => {
            if (event.target === event.currentTarget) setCancellingTutoring(null);
          }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 animate-in fade-in"
        >
          <div className="bg-white rounded-2xl shadow-2xl border border-stone-200 w-full max-w-md overflow-hidden">
            <div className="px-6 py-4 bg-danger-soft border-b border-danger-border flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-danger-soft text-danger flex items-center justify-center font-bold text-xs">
                  <Ban aria-hidden="true" className="w-4 h-4" />
                </div>
                <h3 className="font-bold text-danger text-sm">
                  {cancellingTutoring.type === TutoringType.GROUP &&
                  (cancellingTutoring.assistants || []).some(
                    (assistant) => assistant.studentId !== currentUser.id
                  )
                    ? `Retirarme de la tutoría ${cancellingTutoring.code}`
                    : `Cancelar Solicitud ${cancellingTutoring.code}`}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setCancellingTutoring(null)}
                aria-label="Cerrar diálogo de cancelación"
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 cursor-pointer"
              >
                <X aria-hidden="true" className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleConfirmCancel} className="p-6 space-y-4 text-xs">
              <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-1">
                <div className="font-bold text-slate-900">{cancellingTutoring.subject}</div>
                <div className="text-slate-600">
                  Docente: Prof. {cancellingTutoring.teacherName}
                </div>
                {cancellingTutoring.type === TutoringType.GROUP &&
                (cancellingTutoring.assistants || []).some(
                  (assistant) => assistant.studentId !== currentUser.id
                ) ? (
                  <p className="pt-1 text-slate-600">
                    Tu retiro no cancelará la tutoría; los demás participantes podrán asistir. Se
                    notificará al docente.
                  </p>
                ) : null}
              </div>

              <div>
                <label className="block font-bold text-slate-800 uppercase tracking-wider text-[10px] mb-1.5">
                  Motivo de Cancelación (Obligatorio)
                </label>
                <textarea
                  rows={3}
                  value={cancelReason}
                  onChange={(e) => setCancelReason(e.target.value)}
                  required
                  minLength={5}
                  placeholder="Motivo de la cancelación"
                  className="w-full rounded-xl border border-stone-200 p-3 text-xs text-slate-800 focus:outline-hidden focus:ring-2 focus:ring-danger/30 focus:border-danger transition-colors"
                />
              </div>

              {cancelError && (
                <div
                  role="alert"
                  className="p-3.5 bg-danger-soft border border-danger-border text-danger rounded-xl text-xs flex items-center gap-2"
                >
                  <AlertCircle aria-hidden="true" className="w-4 h-4 text-danger shrink-0" />
                  <span>{cancelError}</span>
                </div>
              )}

              <div className="flex justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setCancellingTutoring(null)}
                  className="h-10 px-4 text-stone-700 bg-white border border-stone-200 rounded-xl font-bold hover:bg-stone-50 cursor-pointer"
                >
                  Regresar
                </button>
                <button
                  type="submit"
                  disabled={cancelling}
                  className="h-10 px-5 bg-gradient-to-b from-danger to-rose-800 hover:from-rose-800 hover:to-rose-900 text-white rounded-xl font-bold shadow-xs disabled:opacity-50 transition-colors cursor-pointer"
                >
                  {cancelling
                    ? 'Procesando…'
                    : cancellingTutoring.type === TutoringType.GROUP &&
                        (cancellingTutoring.assistants || []).some(
                          (assistant) => assistant.studentId !== currentUser.id
                        )
                      ? 'Confirmar retiro'
                      : 'Confirmar Cancelación'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* DETAIL MODAL */}
      {selectedDetailTutoring && (
        <StudentTutoringDetailModal
          tutoring={selectedDetailTutoring}
          currentUser={currentUser}
          onClose={() => setSelectedDetailTutoring(null)}
        />
      )}

      {/* ATTACHMENT VIEWER MODAL */}
      {viewingAttachment && (
        <AttachmentViewerModal
          fileName={viewingAttachment.fileName}
          fileUrl={viewingAttachment.fileUrl}
          onClose={() => setViewingAttachment(null)}
        />
      )}

      {photoToCrop && (
        <ProfilePhotoCropModal
          file={photoToCrop}
          onCancel={() => setPhotoToCrop(null)}
          onCrop={(croppedFile) => {
            setPhotoToCrop(null);
            void handlePhotoUploadFile(croppedFile);
          }}
        />
      )}
    </div>
  );
};

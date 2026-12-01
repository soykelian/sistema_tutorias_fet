import React, { useEffect, useState, Fragment } from 'react';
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
import { StatusBadge } from './StatusBadge';
import { TutoringHistoryCard } from './TutoringHistoryCard';
import {
  Play,
  Square,
  Calendar,
  Clock,
  Users,
  Award,
  BookOpen,
  Check,
  AlertCircle,
  ToggleLeft,
  ToggleRight,
  ChevronRight,
  ChevronLeft,
  Plus,
  Trash2,
  Filter,
  Sparkles,
  CheckCircle2,
  Video,
  MapPin,
  X,
  Ban,
  Paperclip,
  FileText,
  GraduationCap,
  List,
  Search,
  ExternalLink,
  History,
  PlusCircle,
  UserCheck,
  Copy,
  Moon,
  House,
  Sun,
} from 'lucide-react';
import { AttachmentViewerModal } from './AttachmentViewerModal';
import { TutoringCalendarView } from './TutoringCalendarView';
import { TutoringDetailModal } from './TutoringDetailModal';
import { UserAvatar } from './UserAvatar';
import { DashboardTopNavigation } from './DashboardTopNavigation';
import { ContextualHelp } from './ContextualHelp';
import { ChangePasswordSection } from './ChangePasswordSection';
import { ProfilePhotoCropModal } from './ProfilePhotoCropModal';
import { compressProfileImage } from '../core/utils/image-utils';
import { formatDateLabel, formatDateTimeLabel, formatScheduleLabel } from '../core/utils/time-formatting';
import { classifyTeacherTutorings } from '../core/domain/services/student-tutoring-classification.service';
import { db } from '../core/infrastructure/database/database';

interface TeacherDashboardProps {
  currentUser: User;
  tutorings: Tutoring[];
  availabilities: TeacherAvailability[];
  schedules: ScheduleSlot[];
  subjects?: SubjectCourse[];
  students?: User[];
  onRefresh: () => void;
  onTutoringUpdated: (tutoring: Tutoring) => void;
}

export const TeacherDashboard: React.FC<TeacherDashboardProps> = ({
  currentUser,
  tutorings,
  availabilities,
  schedules,
  subjects = [],
  students = [],
  onRefresh,
  onTutoringUpdated,
}) => {
  const teacherProfilePhotoInputRef = React.useRef<HTMLInputElement | null>(null);
  const [activeTab, setActiveTab] = useState<
    | 'tutorings'
    | 'convocations'
    | 'history'
    | 'availability'
    | 'subjects'
    | 'profile'
  >('tutorings');
  useEffect(() => {
    const openProfile = () => setActiveTab('profile');
    window.addEventListener('dashboard:open-profile', openProfile);
    return () => window.removeEventListener('dashboard:open-profile', openProfile);
  }, []);
  const welcomeNow = new Date();
  const welcomeHour = welcomeNow.getHours();
  const welcomeGreeting =
    welcomeHour < 12 ? 'Buenos días' : welcomeHour < 19 ? 'Buenas tardes' : 'Buenas noches';
  const WelcomeIcon = welcomeHour < 6 || welcomeHour >= 19 ? Moon : Sun;
  const welcomeDate = formatDateLabel(welcomeNow);
  const welcomeTime = formatScheduleLabel(new Intl.DateTimeFormat('en-GB', {
    hour: '2-digit', minute: '2-digit', hour12: false,
  }).format(welcomeNow));
  const [historyPage, setHistoryPage] = useState(1);

  const [selectedTutoringId, setSelectedTutoringId] = useState<string | null>(null);
  const [copiedTutoringId, setCopiedTutoringId] = useState<string | null>(null);
  useEffect(() => {
    setCopiedTutoringId(null);
  }, [selectedTutoringId]);
  const [displayMode, setDisplayMode] = useState<'list' | 'calendar'>('list');
  const [selectedDetailTutoring, setSelectedDetailTutoring] = useState<Tutoring | null>(null);
  const [tutoringSearch, setTutoringSearch] = useState<string>('');
  const [tutoringStatusFilter, setTutoringStatusFilter] = useState<string>('all');
  const [viewingAttachment, setViewingAttachment] = useState<{
    fileName: string;
    fileUrl: string;
  } | null>(null);
  // Photo Management State for Teacher
  const [photoUploading, setPhotoUploading] = useState(false);
  const [photoSuccessMsg, setPhotoSuccessMsg] = useState<string | null>(null);
  const [photoErrorMsg, setPhotoErrorMsg] = useState<string | null>(null);
  const [photoToCrop, setPhotoToCrop] = useState<File | null>(null);

  const handleTeacherPhotoUpload = async (file: File) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setPhotoErrorMsg('Por favor seleccione un archivo de imagen válido (.jpg, .png, .webp).');
      return;
    }
    if (file.size > 8 * 1024 * 1024) {
      setPhotoErrorMsg('La imagen no debe superar los 8MB.');
      return;
    }

    setPhotoUploading(true);
    setPhotoErrorMsg(null);
    setPhotoSuccessMsg(null);

    try {
      const compressedBase64 = await compressProfileImage(file, 400, 400, 0.88);
      const res = await ApiClient.updateUserProfile(
        currentUser.id,
        { photoUrl: compressedBase64 },
        currentUser
      );
      if (res.success) {
        setPhotoSuccessMsg('¡Foto de perfil actualizada exitosamente!');
        onRefresh();
        setTimeout(() => setPhotoSuccessMsg(null), 4500);
      } else {
        setPhotoErrorMsg(res.error?.message || 'Error al actualizar la foto de perfil.');
      }
    } catch (err: any) {
      setPhotoErrorMsg(err.message || 'Error al procesar la imagen seleccionada.');
    } finally {
      setPhotoUploading(false);
    }
  };

  const handleTeacherPhotoSelect = (file: File) => {
    if (!file.type.startsWith('image/')) {
      setPhotoErrorMsg('Por favor selecciona un archivo de imagen válido (.jpg, .png, .webp).');
      return;
    }
    if (file.size > 8 * 1024 * 1024) {
      setPhotoErrorMsg('La imagen no debe superar los 8 MB.');
      return;
    }
    setPhotoErrorMsg(null);
    setPhotoToCrop(file);
  };

  const handleTeacherRemovePhoto = async () => {
    if (!window.confirm('¿Está seguro de que desea eliminar su foto de perfil actual?')) return;
    setPhotoUploading(true);
    setPhotoErrorMsg(null);
    setPhotoSuccessMsg(null);
    try {
      const res = await ApiClient.updateUserProfile(currentUser.id, { photoUrl: '' }, currentUser);
      if (res.success) {
        setPhotoSuccessMsg('Foto de perfil eliminada correctamente.');
        onRefresh();
        setTimeout(() => setPhotoSuccessMsg(null), 4000);
      } else {
        setPhotoErrorMsg(res.error?.message || 'Error al eliminar la foto.');
      }
    } catch (err: any) {
      setPhotoErrorMsg(err.message || 'Error al eliminar la foto.');
    } finally {
      setPhotoUploading(false);
    }
  };

  // Approval state for teachers
  const [approvingTutoring, setApprovingTutoring] = useState<Tutoring | null>(null);
  const [assignedSpace, setAssignedSpace] = useState<string>('');
  const [assignedBlock, setAssignedBlock] = useState<string>('');
  const [approving, setApproving] = useState(false);
  const [approvalError, setApprovalError] = useState<string | null>(null);
  const [approvalSuccess, setApprovalSuccess] = useState<string | null>(null);
  const [convocationSubjectId, setConvocationSubjectId] = useState('');
  const [convocationSlotId, setConvocationSlotId] = useState('');
  const [convocationType, setConvocationType] = useState<TutoringType>(TutoringType.GROUP);
  const [convocationStudentId, setConvocationStudentId] = useState('');
  const [convocationModality, setConvocationModality] = useState<TutoringModality | ''>('');
  const [convocationTopic, setConvocationTopic] = useState('');
  const [convocationDetails, setConvocationDetails] = useState('');
  const [convocationDate, setConvocationDate] = useState('');
  const [convocationSpace, setConvocationSpace] = useState('');
  const [convocationBlock, setConvocationBlock] = useState('');
  const [convocationAttachmentName, setConvocationAttachmentName] = useState<string | null>(null);
  const [convocationAttachmentUrl, setConvocationAttachmentUrl] = useState<string | null>(null);
  const [readingConvocationAttachment, setReadingConvocationAttachment] = useState(false);
  const [convocationError, setConvocationError] = useState<string | null>(null);
  const [convocationSuccess, setConvocationSuccess] = useState<string | null>(null);
  const [creatingConvocation, setCreatingConvocation] = useState(false);

  const openApproveModal = (tut: Tutoring) => {
    setApprovingTutoring(tut);
    setApprovalError(null);
    if (tut.modality === TutoringModality.PRESENCIAL) {
      setAssignedSpace(tut.space && tut.space !== 'Pendiente aula' ? tut.space : '');
      setAssignedBlock(tut.block || '');
    } else {
      setAssignedSpace('https://meet.google.com/docente-tutoria');
      setAssignedBlock('');
    }
  };

  const handleApprove = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!approvingTutoring) return;
    setApproving(true);
    setApprovalError(null);

    const res = await ApiClient.approveTutoring(
      approvingTutoring.id,
      assignedSpace,
      currentUser,
      assignedBlock
    );
    setApproving(false);

    if (res.success) {
      setApprovingTutoring(null);
      setApprovalSuccess(`¡Tutoría ${approvingTutoring.code} aprobada con éxito!`);
      setTimeout(() => setApprovalSuccess(null), 4000);
      if (res.data) onTutoringUpdated(res.data);
    } else {
      setApprovalError(res.error?.message || 'Error al aprobar la tutoría.');
    }
  };

  const handleCreateConvocation = async (e: React.FormEvent) => {
    e.preventDefault();
    setConvocationError(null);
    const availability = myAvailabilities.find(
      (item) =>
        item.subjectCourseId === convocationSubjectId &&
        item.scheduleSlotId === convocationSlotId &&
        item.isAvailable
    );
    if (!availability) {
      setConvocationError('Selecciona una franja activa de tu disponibilidad.');
      return;
    }
    if (convocationModality === '') {
      setConvocationError('Selecciona la modalidad de la tutoría.');
      return;
    }
    if (convocationType === TutoringType.INDIVIDUAL && !convocationStudentId) {
      setConvocationError('Selecciona el estudiante al que se dirige la tutoría.');
      return;
    }
    setCreatingConvocation(true);
    const result = await ApiClient.createTutoring(
      {
        subject: convocationTopic,
        details: convocationDetails,
        reservDate: convocationDate,
        scheduleSlotId: availability.scheduleSlotId,
        subjectCourseId: availability.subjectCourseId,
        teacherId: currentUser.id,
        modality: convocationModality,
        type: convocationType,
        targetStudentId:
          convocationType === TutoringType.INDIVIDUAL ? convocationStudentId : undefined,
        space: convocationSpace,
        block: convocationBlock,
        attachmentName: convocationAttachmentName,
        attachmentUrl: convocationAttachmentUrl,
      },
      currentUser
    );
    setCreatingConvocation(false);
    if (!result.success) {
      setConvocationError(result.error?.message || 'No fue posible crear la convocatoria.');
      return;
    }
    setConvocationSuccess(
      convocationType === TutoringType.INDIVIDUAL
        ? 'Tutoría individual programada y notificada al estudiante.'
        : 'Tutoría grupal aprobada y publicada. Los estudiantes elegibles ya pueden inscribirse.'
    );
    setConvocationTopic('');
    setConvocationDetails('');
    setConvocationDate('');
    setConvocationStudentId('');
    setConvocationAttachmentName(null);
    setConvocationAttachmentUrl(null);
    const attachmentInput = document.getElementById(
      'teacher-convocation-attachment'
    ) as HTMLInputElement | null;
    if (attachmentInput) attachmentInput.value = '';
    if (result.data) onTutoringUpdated(result.data);
  };

  // Cancel/reject state for teachers
  const [cancellingTutoring, setCancellingTutoring] = useState<Tutoring | null>(null);
  const [cancelReason, setCancelReason] = useState<string>('');
  const [cancelling, setCancelling] = useState(false);
  const [cancelError, setCancelError] = useState<string | null>(null);
  const [cancelSuccess, setCancelSuccess] = useState<string | null>(null);

  const openCancelModal = (tut: Tutoring) => {
    setCancellingTutoring(tut);
    setCancelReason('');
    setCancelError(null);
  };

  const handleCancel = async (e: React.FormEvent) => {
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
      setCancelSuccess(`Tutoría ${cancellingTutoring.code} rechazada.`);
      setTimeout(() => setCancelSuccess(null), 4000);
      if (res.data) onTutoringUpdated(res.data);
    } else {
      setCancelError(res.error?.message || 'Error al rechazar la tutoría.');
    }
  };

  // Filter items for current teacher
  const myTutorings = tutorings.filter(
    (t) =>
      t.teacherId === currentUser.id ||
      t.teacherName?.toLowerCase() === currentUser.fullName?.toLowerCase()
  );

  const myAvailabilities = availabilities.filter(
    (a) =>
      a.teacherId === currentUser.id ||
      a.teacherName?.toLowerCase() === currentUser.fullName?.toLowerCase()
  );
  const availableConvocationAvailabilities = myAvailabilities.filter((item) => item.isAvailable);
  const availableConvocationSubjects = subjects.filter((subject) =>
    availableConvocationAvailabilities.some((item) => item.subjectCourseId === subject.id)
  );
  const convocationSlotsForSubject = availableConvocationAvailabilities.filter(
    (item) => item.subjectCourseId === convocationSubjectId
  );
  const selectedConvocationSubject = subjects.find((item) => item.id === convocationSubjectId);
  const eligibleConvocationStudents = students.filter((student) => {
    if (student.role !== UserRole.STUDENT || !student.isActive || !selectedConvocationSubject)
      return false;
    if (
      selectedConvocationSubject.careerId &&
      student.careerId !== selectedConvocationSubject.careerId
    )
      return false;
    if (
      selectedConvocationSubject.semester &&
      Number(selectedConvocationSubject.semester) > 0 &&
      Number(student.semester) !== Number(selectedConvocationSubject.semester)
    )
      return false;
    return true;
  });

  // Active tutoring in detail/execution modal
  const activeTutoring = selectedTutoringId
    ? tutorings.find((t) => t.id === selectedTutoringId) ||
      myTutorings.find((t) => t.id === selectedTutoringId) ||
      null
    : null;

  // Attendance state
  const [attendanceMap, setAttendanceMap] = useState<Record<string, boolean>>({});
  const [teacherComment, setTeacherComment] = useState('');
  const [savingAttendance, setSavingAttendance] = useState(false);
  const [startingTutoringId, setStartingTutoringId] = useState<string | null>(null);
  const [finishingTutoringId, setFinishingTutoringId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  React.useEffect(() => {
    if (activeTutoring) {
      const initialMap: Record<string, boolean> = {};
      (activeTutoring.assistants || []).forEach((a) => {
        initialMap[a.id] = a.hasAttended;
      });
      setAttendanceMap(initialMap);
      setTeacherComment(activeTutoring.teacherComment || '');
      setActionError(null);
    }
  }, [activeTutoring?.id]);

  const handleStart = async (tutoringId: string) => {
    if (startingTutoringId || finishingTutoringId) return;
    setStartingTutoringId(tutoringId);
    setActionError(null);
    try {
      const res = await ApiClient.startTutoring(tutoringId, currentUser);
      if (res.success && res.data) onTutoringUpdated(res.data);
      else setActionError(res.error?.message || 'Error al iniciar tutoría');
    } finally {
      setStartingTutoringId(null);
    }
  };

  const handleFinish = async (tutoringId: string) => {
    if (startingTutoringId || finishingTutoringId) return;
    setFinishingTutoringId(tutoringId);
    setActionError(null);
    try {
      const records = Object.entries(attendanceMap).map(([astId, hasAttended]) => ({
        assistantId: astId,
        hasAttended: Boolean(hasAttended),
      }));
      const res = await ApiClient.finishTutoring(tutoringId, currentUser, teacherComment, records);
      if (res.success) {
        if (res.data) onTutoringUpdated(res.data);
      } else {
        setActionError(res.error?.message || 'Error al finalizar tutoría');
      }
    } catch (err: any) {
      setActionError(err.message || 'Error al finalizar tutoría');
    } finally {
      setFinishingTutoringId(null);
    }
  };

  const handleSaveAttendance = async () => {
    if (!activeTutoring) return;
    setSavingAttendance(true);
    setActionError(null);
    try {
      const records = Object.entries(attendanceMap).map(([astId, hasAttended]) => ({
        assistantId: astId,
        hasAttended: Boolean(hasAttended),
      }));
      const res = await ApiClient.recordAssistance(activeTutoring.id, records, currentUser);
      if (res.success) {
        if (res.data) onTutoringUpdated(res.data);
      } else {
        setActionError(res.error?.message || 'Error al guardar asistencia');
      }
    } catch (err: any) {
      setActionError(err.message || 'Error al guardar asistencia');
    } finally {
      setSavingAttendance(false);
    }
  };

  // Availability Management State
  const [showAddSlot, setShowAddSlot] = useState(false);
  const [newSubjectId, setNewSubjectId] = useState<string>('');
  const [selectedTimeRanges, setSelectedTimeRanges] = useState<Array<{ startTime: string; finishTime: string }>>([]);
  const [draftStartTime, setDraftStartTime] = useState('');
  const [draftFinishTime, setDraftFinishTime] = useState('');
  const [addingSlot, setAddingSlot] = useState(false);
  const [availabilityFilterSubject, setAvailabilityFilterSubject] = useState<string>('all');
  const [expandedAvailabilitySemesterId, setExpandedAvailabilitySemesterId] = useState<string | null>(null);
  const [expandedAvailabilitySubjectId, setExpandedAvailabilitySubjectId] = useState<string | null>(null);
  const [addSlotSemesterFilter, setAddSlotSemesterFilter] = useState<string>('all');
  const [deleteSlotId, setDeleteSlotId] = useState<string | null>(null);
  const [availabilitySuccessMsg, setAvailabilitySuccessMsg] = useState<string | null>(null);
  const [availabilityErrorMsg, setAvailabilityErrorMsg] = useState<string | null>(null);

  // Teacher Subject Catalog State
  const [teacherCatalog, setTeacherCatalog] = useState<SubjectCourse[]>([]);
  const [catalogSemesterFilter, setCatalogSemesterFilter] = useState<string>('all');
  const [expandedCatalogCareerId, setExpandedCatalogCareerId] = useState<string | null>(null);
  const [expandedCatalogSemesterId, setExpandedCatalogSemesterId] = useState<string | null>(null);

  // El catálogo visible y disponible para el docente se limita a las asignaturas
  // que administración le habilitó en teacher_subjects.
  const allAvailableSubjects = teacherCatalog;

  const catalogCareerGroups = Array.from(
    new Map<string, { careerId: string; careerName: string }>(
      allAvailableSubjects.map((subject) => [
        subject.careerId || 'sin-carrera',
        {
          careerId: subject.careerId || 'sin-carrera',
          careerName: subject.careerName || currentUser.careerName || 'Programa académico',
        },
      ] as const)
    ).values()
  )
    .sort((a, b) => a.careerName.localeCompare(b.careerName, 'es'))
    .map((career) => {
      const careerSubjects = allAvailableSubjects.filter(
        (subject) => (subject.careerId || 'sin-carrera') === career.careerId
      );
      const semesters = Array.from(
        new Set<number>(careerSubjects.map((subject) => subject.semester || 0))
      )
        .filter((semester) =>
          catalogSemesterFilter === 'all' ? true : String(semester) === catalogSemesterFilter
        )
        .sort((a, b) => a - b)
        .map((semester) => ({
          semester,
          subjects: careerSubjects.filter((subject) => (subject.semester || 0) === semester),
        }));
      return { ...career, subjects: careerSubjects, semesters };
    })
    .filter((career) => career.semesters.length > 0);
  const catalogFilteredSubjectCount = catalogCareerGroups.reduce(
    (total, career) => total + career.semesters.reduce((sum, semester) => sum + semester.subjects.length, 0),
    0
  );
  const catalogSemesters = Array.from(
    new Set<number>(
      allAvailableSubjects
        .map((subject) => subject.semester)
        .filter((sem): sem is number => typeof sem === 'number' && sem > 0)
    )
  ).sort((a, b) => a - b);

  const addSlotFilteredSubjects =
    addSlotSemesterFilter === 'all'
      ? teacherCatalog
      : teacherCatalog.filter((s) => String(s.semester) === addSlotSemesterFilter);

  const teacherCatalogSemesters = Array.from<number>(
    new Set(
      teacherCatalog.map((s) => s.semester).filter((sem): sem is number => typeof sem === 'number')
    )
  ).sort((a: number, b: number) => a - b);

  const handleAddSlotSemesterChange = (semester: string) => {
    setAddSlotSemesterFilter(semester);
    const filtered =
      semester === 'all'
        ? teacherCatalog
        : teacherCatalog.filter((s) => String(s.semester) === semester);
    if (filtered.length > 0 && !filtered.some((s) => s.id === newSubjectId)) {
      setNewSubjectId(filtered[0].id);
    }
  };

  const loadTeacherSubjects = async () => {
    if (!currentUser.id) return;
    const res = await ApiClient.getTeacherSubjects(currentUser.id);
    if (res.success && res.data) {
      setTeacherCatalog(res.data);
    }
  };

  React.useEffect(() => {
    loadTeacherSubjects();
  }, [currentUser.id]);

  React.useEffect(() => {
    if (
      teacherCatalog.length > 0 &&
      (!newSubjectId || !teacherCatalog.some((s) => s.id === newSubjectId))
    ) {
      setNewSubjectId(teacherCatalog[0].id);
    }
  }, [teacherCatalog]);

  const handleSaveAvailability = async () => {
    if (!newSubjectId || selectedTimeRanges.length === 0) {
      setAvailabilityErrorMsg('Seleccione una asignatura y al menos una franja horaria.');
      return;
    }

    setAddingSlot(true);
    setAvailabilityErrorMsg(null);
    setAvailabilitySuccessMsg(null);

    try {
      const result = await ApiClient.setTeacherAvailabilityCustomBatch(
        currentUser,
        newSubjectId,
        selectedTimeRanges
      );
      if (!result.success)
        throw new Error(result.error?.message || 'Error al registrar franjas.');

      setAvailabilitySuccessMsg('¡Franjas horarias registradas exitosamente!');
      setTimeout(() => setAvailabilitySuccessMsg(null), 4000);
      setShowAddSlot(false);
      setSelectedTimeRanges([]);
      setDraftStartTime('');
      setDraftFinishTime('');
      onRefresh();
    } catch (err: any) {
      setAvailabilityErrorMsg(err.message || 'Error al registrar franjas.');
    } finally {
      setAddingSlot(false);
    }
  };

  const handleToggleSlot = async (avId: string) => {
    const slot = myAvailabilities.find((a) => a.id === avId);
    if (!slot) return;
    try {
      const res = await ApiClient.toggleTeacherAvailability(avId);
      if (res.success) {
        onRefresh();
      } else {
        setAvailabilityErrorMsg(res.error?.message || 'Error al actualizar estado.');
      }
    } catch (err: any) {
      setAvailabilityErrorMsg(err.message || 'Error al actualizar estado.');
    }
  };

  const handleDeleteSlot = async (avId: string) => {
    if (!confirm('¿Está seguro de eliminar esta franja de disponibilidad?')) return;
    setDeleteSlotId(avId);
    try {
      const res = await ApiClient.deleteTeacherAvailability(avId, currentUser);
      if (res.success) {
        setAvailabilitySuccessMsg('Franja eliminada correctamente.');
        setTimeout(() => setAvailabilitySuccessMsg(null), 3000);
        onRefresh();
      } else {
        setAvailabilityErrorMsg(res.error?.message || 'Error al eliminar franja.');
      }
    } catch (err: any) {
      setAvailabilityErrorMsg(err.message || 'Error al eliminar franja.');
    } finally {
      setDeleteSlotId(null);
    }
  };

  const formatTutoringDateTime = (
    dateStr?: string,
    scheduleLabel?: string,
    reservTime?: string
  ): { formattedDate: string; timeDisplay: string } => ({
    formattedDate: formatDateLabel(dateStr, 'Fecha pendiente'),
    timeDisplay: formatScheduleLabel(reservTime || scheduleLabel) || 'Horario por acordar',
  });

  const formatNumericTutoringDate = (dateStr?: string): string => {
    if (!dateStr) return 'Fecha pendiente';
    return formatDateLabel(dateStr, 'Fecha pendiente');
  };

  // El historial conserva los resultados y cancelaciones para consulta y auditoría.
  const completedTutorings = myTutorings.filter((t) => t.status === TutoringStatus.COMPLETED);
  const cancelledTutorings = myTutorings.filter((t) => t.status === TutoringStatus.CANCELLED);
  const historyTutorings = myTutorings.filter(
    (t) => t.status === TutoringStatus.COMPLETED || t.status === TutoringStatus.CANCELLED
  );
  const historyPageSize = 6;
  const sortedHistoryTutorings = historyTutorings
    .slice()
    .sort((a, b) => new Date(b.reservDate).getTime() - new Date(a.reservDate).getTime());
  const historyPageCount = Math.max(1, Math.ceil(sortedHistoryTutorings.length / historyPageSize));
  const visibleHistoryPage = Math.min(historyPage, historyPageCount);
  const paginatedHistoryTutorings = sortedHistoryTutorings.slice(
    (visibleHistoryPage - 1) * historyPageSize,
    visibleHistoryPage * historyPageSize
  );

  // Las canceladas también salen de asignadas: no son sesiones pendientes de atender.
  const activeTutorings = myTutorings.filter(
    (t) => t.status !== TutoringStatus.COMPLETED && t.status !== TutoringStatus.CANCELLED
  );
  const teacherTutoringSections = classifyTeacherTutorings(myTutorings, currentUser);
  const [tutoringSection, setTutoringSection] = useState<'requests' | 'groups' | 'individuals'>(
    'requests'
  );

  // Filtered tutorings list in Tab Tutorings (Tutorías Asignadas - sin COMPLETED)
  const matchesTutoringFilters = (t: Tutoring) => {
    if (tutoringStatusFilter !== 'all' && String(t.status) !== tutoringStatusFilter) return false;
    if (tutoringSearch.trim()) {
      const q = tutoringSearch.toLowerCase();
      const matchCode = t.code?.toLowerCase().includes(q);
      const matchSub = t.subject?.toLowerCase().includes(q);
      const matchCourse = t.subjectCourseName?.toLowerCase().includes(q);
      const matchPet = t.petitionerStudentName?.toLowerCase().includes(q);
      return matchCode || matchSub || matchCourse || matchPet;
    }
    return true;
  };
  const filteredAllActiveTutorings = activeTutorings.filter(matchesTutoringFilters);
  const selectedTeacherTutorings =
    tutoringSection === 'requests'
      ? teacherTutoringSections.studentRequests
      : tutoringSection === 'groups'
        ? teacherTutoringSections.createdGroups
        : teacherTutoringSections.createdIndividuals;
  const filteredMyTutorings = selectedTeacherTutorings.filter(matchesTutoringFilters);

  return (
    <>
      <div className="dashboard-shell">
        <div className="space-y-3">
          <DashboardTopNavigation
            ariaLabel="Navegación docente"
            activeId={activeTab}
            groups={[
              {
                label: 'Inicio',
                items: [
                  {
                    id: 'home',
                    label: 'Inicio',
                    icon: <House className="h-4 w-4" />,
                    isActive: activeTab === 'tutorings',
                    onSelect: () => setActiveTab('tutorings'),
                  },
                ],
              },
              {
                label: 'Programar tutorías',
                items: [
                  {
                    id: 'convocations',
                    label: 'Programar tutorías',
                    icon: <Users className="h-4 w-4" />,
                    onSelect: () => setActiveTab('convocations'),
                  },
                ],
              },
              {
                label: 'Gestión académica',
                items: [
                  {
                    id: 'availability',
                    label: 'Mi disponibilidad',
                    icon: <Clock className="h-4 w-4" />,
                    count: myAvailabilities.length,
                    onSelect: () => setActiveTab('availability'),
                  },
                  {
                    id: 'subjects',
                    label: 'Mis asignaturas',
                    icon: <GraduationCap className="h-4 w-4" />,
                    count: teacherCatalog.length,
                    onSelect: () => setActiveTab('subjects'),
                  },
                ],
              },
              {
                label: 'Historial',
                items: [
                  {
                    id: 'history',
                    label: 'Historial',
                    icon: <History className="h-4 w-4" />,
                    count: historyTutorings.length,
                    onSelect: () => setActiveTab('history'),
                  },
                ],
              },
            ]}
          />
          <ContextualHelp
            role="teacher"
            activeSectionId={activeTab}
            onNavigate={(section) => setActiveTab(section as typeof activeTab)}
          />
        </div>

        <div className="dashboard-profile-layout dashboard-profile-layout--full">
          {/* MAIN CONTENT AREA */}
          <div className="dashboard-content mx-auto max-w-[90rem]">
            {activeTab === 'tutorings' && (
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
                    {currentUser.fullName}
                  </h2>
                  <p className="mt-1 text-xs capitalize text-stone-500 sm:text-sm">
                    {welcomeDate} <span aria-hidden="true">·</span> {welcomeTime}
                  </p>
                </div>
              </section>
            )}
            {/* ONBOARDING NOTIFICATION IF NO AVAILABILITY */}
            {myAvailabilities.length === 0 && activeTab !== 'availability' && (
              <div className="p-5 rounded-2xl bg-brand-50 border border-warning-border shadow-xs flex flex-col md:flex-row items-start md:items-center justify-between gap-4 animate-in fade-in">
                <div className="flex items-start gap-3.5">
                  <div className="w-10 h-10 rounded-xl bg-brand-600 text-white flex items-center justify-center shrink-0 shadow-xs mt-0.5">
                    <Sparkles aria-hidden="true" className="w-5 h-5 text-white" />
                  </div>
                  <div>
                    <h3 className="font-bold text-slate-900 text-sm">
                      Configure su disponibilidad horaria, Prof. {currentUser.fullName}
                    </h3>
                    <p className="text-xs text-stone-600 mt-1 leading-relaxed">
                      Para que los estudiantes puedan solicitarle asesorías, agregue sus franjas
                      semanales disponibles en la pestaña de disponibilidad.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  id="btn-onboarding-setup-availability"
                  onClick={() => {
                    setActiveTab('availability');
                    setShowAddSlot(true);
                  }}
                  className="h-10 px-4 bg-brand-700 hover:bg-brand-800 text-white text-xs font-bold rounded-xl shadow-xs shrink-0 flex items-center gap-2 cursor-pointer transition-colors"
                >
                  <span>Configurar Horarios</span>
                  <ChevronRight aria-hidden="true" className="w-4 h-4" />
                </button>
              </div>
            )}

            {/* TAB 1: TUTORINGS & RUNNER CONSOLE */}
            {activeTab === 'tutorings' && (
              <div className="space-y-4 animate-in fade-in duration-200">
                <section aria-labelledby="assigned-tutorings-title" className="space-y-4">
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-3 rounded-2xl border border-stone-200 bg-white p-5">
                  <header className="flex min-w-0 flex-[0_1_26rem] flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <h2
                        id="assigned-tutorings-title"
                        className="mt-1 text-3xl font-bold leading-tight tracking-tight text-slate-900 sm:text-4xl"
                      >
                        Tutorías asignadas
                      </h2>
                      <p className="mt-1 text-sm text-stone-500">
                        Gestiona solicitudes, sesiones programadas y asistencia.
                      </p>
                    </div>
                  </header>

                  <div className="flex min-w-0 flex-[1_1_50rem] flex-wrap items-center justify-end gap-2">
                    <span className="px-1 text-xs text-stone-500">
                      {filteredMyTutorings.length} resultados
                    </span>
                    <div className="relative min-w-0 flex-1 sm:w-[17rem] sm:flex-none">
                      <Search
                        aria-hidden="true"
                        className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400"
                      />
                      <input
                        type="search"
                        aria-label="Buscar tutorías asignadas"
                        placeholder="Buscar estudiante, asignatura o código"
                        value={tutoringSearch}
                        onChange={(e) => setTutoringSearch(e.target.value)}
                        className="h-10 w-full rounded-lg border border-stone-200 bg-white pl-9 pr-3 text-sm text-slate-800 placeholder:text-stone-400 focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-600/20"
                      />
                    </div>
                    <select
                      aria-label="Filtrar tutorías por estado"
                      value={tutoringStatusFilter}
                      onChange={(e) => setTutoringStatusFilter(e.target.value)}
                      className="h-10 w-full rounded-lg border border-stone-200 bg-white px-3 text-sm text-slate-700 focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-600/20 sm:w-auto"
                    >
                      <option value="all">Todos los estados ({activeTutorings.length})</option>
                      <option value={TutoringStatus.PENDING}>Pendientes</option>
                      <option value={TutoringStatus.APPROVED}>Programadas</option>
                      <option value={TutoringStatus.IN_PROGRESS}>En curso</option>
                    </select>
                    {(tutoringSearch || tutoringStatusFilter !== 'all') && (
                      <button
                        type="button"
                        onClick={() => {
                          setTutoringSearch('');
                          setTutoringStatusFilter('all');
                        }}
                        className="inline-flex min-h-10 items-center justify-center rounded-lg px-3 text-xs font-semibold text-brand-700 transition-colors hover:bg-brand-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-700"
                      >
                        Limpiar filtros
                      </button>
                    )}
                  </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2">
                  <div
                    role="tablist"
                    aria-label="Secciones de mis tutorías"
                    className="flex min-w-0 flex-wrap gap-2 border-b border-stone-200"
                  >
                    {[
                      {
                        id: 'requests' as const,
                        label: 'Solicitudes de estudiantes',
                        count: teacherTutoringSections.studentRequests.length,
                      },
                      {
                        id: 'groups' as const,
                        label: 'Tutorías grupales creadas por mí',
                        count: teacherTutoringSections.createdGroups.length,
                      },
                      {
                        id: 'individuals' as const,
                        label: 'Tutorías individuales creadas por mí',
                        count: teacherTutoringSections.createdIndividuals.length,
                      },
                    ].map((section) => (
                      <button
                        key={section.id}
                        type="button"
                        role="tab"
                        aria-selected={tutoringSection === section.id}
                        onClick={() => setTutoringSection(section.id)}
                        className={`inline-flex min-h-11 items-center gap-2 border-b-2 px-3 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-brand-700 ${tutoringSection === section.id ? 'border-brand-700 text-brand-800' : 'border-transparent text-stone-600 hover:border-stone-300 hover:text-slate-900'}`}
                      >
                        <span>{section.label}</span>
                        <span className="rounded-full bg-stone-100 px-2 py-0.5 text-[11px] tabular-nums text-stone-600">
                          {section.count}
                        </span>
                      </button>
                    ))}
                  </div>
                  <div className="ml-auto flex h-10 shrink-0 items-center rounded-lg bg-stone-100 p-1 text-xs">
                    <button type="button" aria-pressed={displayMode === 'list'} onClick={() => setDisplayMode('list')} className={`inline-flex h-8 items-center gap-1.5 rounded-md px-3 transition-colors ${displayMode === 'list' ? 'bg-white font-semibold text-brand-800 shadow-2xs' : 'text-stone-600 hover:bg-stone-50'}`}><List aria-hidden="true" className="h-3.5 w-3.5" /> Lista</button>
                    <button type="button" aria-pressed={displayMode === 'calendar'} onClick={() => setDisplayMode('calendar')} className={`inline-flex h-8 items-center gap-1.5 rounded-md px-3 transition-colors ${displayMode === 'calendar' ? 'bg-white font-semibold text-brand-800 shadow-2xs' : 'text-stone-600 hover:bg-stone-50'}`}><Calendar aria-hidden="true" className="h-3.5 w-3.5" /> Calendario</button>
                  </div>
                  </div>

                  {displayMode === 'calendar' ? (
                    <div className="rounded-xl border border-stone-200 bg-white p-3 sm:p-5">
                      <TutoringCalendarView
                        tutorings={filteredAllActiveTutorings}
                        currentUser={currentUser}
                        onSelectTutoring={(tut) => setSelectedTutoringId(tut.id)}
                      />
                    </div>
                  ) : filteredMyTutorings.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-stone-300 bg-white px-4 py-14 text-center">
                      <BookOpen
                        aria-hidden="true"
                        className="mx-auto mb-3 h-8 w-8 text-stone-300"
                      />
                      <p className="text-sm font-semibold text-slate-800">
                      {selectedTeacherTutorings.length === 0
                          ? 'No hay tutorías en esta sección'
                          : 'No encontramos tutorías con esos filtros'}
                      </p>
                      <p className="mt-1 text-xs text-stone-500">
                        {selectedTeacherTutorings.length === 0
                          ? 'Las sesiones de esta sección aparecerán aquí.'
                          : 'Prueba otra búsqueda o selecciona un estado diferente.'}
                      </p>
                      {activeTutorings.length === 0 && (
                        <button
                          type="button"
                          onClick={() => {
                            if (myAvailabilities.length === 0) {
                              setActiveTab('availability');
                              setShowAddSlot(true);
                            } else {
                              setActiveTab('convocations');
                            }
                          }}
                          className="mt-4 inline-flex min-h-10 items-center gap-2 rounded-lg bg-brand-700 px-4 text-xs font-semibold text-white transition-colors hover:bg-brand-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-700"
                        >
                          {myAvailabilities.length === 0
                            ? 'Configurar disponibilidad'
                            : 'Programar tutoría'}
                          <ChevronRight aria-hidden="true" className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  ) : (
                    <div className="tutoring-card-grid">
                      {filteredMyTutorings.map((tut) => {
                        const dt = formatTutoringDateTime(
                          tut.reservDate,
                          tut.scheduleLabel,
                          tut.reservTime
                        );
                        const creatorName = tut.createdByName || tut.petitionerStudentName;
                        const teacherCreator =
                          (tut.createdByRole || tut.creatorRole) === UserRole.TEACHER ||
                          tut.petitionerStudentId === tut.teacherId;
                        const studentUser = db.users.find(
                          (user) =>
                            user.id === (tut.createdByUserId || tut.petitionerStudentId) ||
                            user.fullName === creatorName
                        );
                        const participantCount = (tut.assistants || []).length;

                        return (
                          <article
                            key={tut.id}
                            data-status={tut.status}
                            className="relative flex h-full flex-col gap-2 rounded-xl border border-stone-200 bg-white p-3 shadow-sm transition-[border-color,box-shadow] duration-200 hover:border-stone-300 hover:shadow-md sm:p-4"
                          >
                            <span className="absolute right-4 top-4 rounded-md border border-stone-200 bg-stone-50 px-2 py-1 font-mono text-[11px] font-medium text-stone-500 sm:right-5 sm:top-5">
                              {tut.code}
                            </span>
                            <header className="flex min-w-0 items-center gap-3 pr-14">
                              <div className="flex min-w-0 items-center gap-3">
                                <UserAvatar
                                  user={studentUser}
                                  name={creatorName}
                                  photoUrl={studentUser?.photoUrl}
                                  role={teacherCreator ? UserRole.TEACHER : UserRole.STUDENT}
                                  size="lg"
                                  className="shrink-0 border border-stone-200"
                                />
                                <div className="min-w-0">
                                  <p className="truncate text-lg font-semibold leading-snug text-slate-900">
                                    {creatorName}
                                  </p>
                                  <p className="mt-0.5 text-[10px] text-stone-500">
                                    {teacherCreator ? 'Convocada por el docente' : 'Estudiante solicitante'}
                                  </p>
                                </div>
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
                                    {participantCount} {participantCount === 1 ? 'participante' : 'participantes'}
                                  </span>
                                </div>
                              </div>
                              <div className="min-w-0 sm:justify-self-end sm:text-right">
                                <div className="min-w-0">
                                  <p className="inline-flex items-center gap-1.5 text-[10px] font-medium text-stone-500">
                                    <MapPin aria-hidden="true" className="h-3.5 w-3.5 shrink-0 text-stone-500" />
                                    Espacio
                                  </p>
                                  <p className="mt-0.5 break-words text-xs font-medium text-slate-800">
                                    {tut.space && tut.space.startsWith('http') ? 'Sesión virtual' : tut.space || 'Por asignar'}
                                  </p>
                                </div>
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
                              <button
                                type="button"
                                onClick={() => setSelectedTutoringId(tut.id)}
                                className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-lg bg-brand-700 px-3.5 text-xs font-semibold text-white transition-colors hover:bg-brand-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-700"
                              >
                                Gestionar tutoría
                                <ChevronRight aria-hidden="true" className="h-3.5 w-3.5" />
                              </button>
                            </footer>
                          </article>
                        );
                      })}
                    </div>
                  )}
                </section>

                {/* MODAL: TUTORING DETAIL & EXECUTION CONSOLE */}
                {activeTutoring && (
                  <div
                    onClick={(event) => {
                      if (event.target === event.currentTarget) setSelectedTutoringId(null);
                    }}
                    className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/45 p-3 backdrop-blur-[2px] animate-in fade-in sm:p-6"
                  >
                    <div
                      role="dialog"
                      aria-modal="true"
                      aria-labelledby="manage-tutoring-title"
                      className="flex max-h-[84vh] w-[92vw] max-w-[26rem] flex-col overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-2xl animate-in zoom-in-95"
                    >
                      {/* Header */}
                      <header className="shrink-0 border-b border-stone-200 px-4 py-2.5 sm:px-5 sm:py-3">
                        <div className="flex items-center justify-between gap-3">
                          <div className="flex min-w-0 items-center gap-3">
                            <span
                              aria-hidden="true"
                              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-700"
                            >
                              <BookOpen className="h-5 w-5" />
                            </span>
                            <span className="truncate text-base font-semibold text-brand-700">
                              Tutoría {activeTutoring.code}
                            </span>
                          </div>
                          <div className="flex shrink-0 items-center gap-2">
                            <StatusBadge status={activeTutoring.status} size="sm" />
                            <button
                              type="button"
                              aria-label="Cerrar gestión de tutoría"
                              onClick={() => setSelectedTutoringId(null)}
                              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-stone-500 transition-colors hover:bg-stone-100 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-700"
                            >
                              <X aria-hidden="true" className="h-5 w-5" />
                            </button>
                          </div>
                        </div>
                        <div aria-hidden="true" className="ml-10 mt-2 border-t border-stone-200" />
                        <div className="mt-2">
                          <h2
                            id="manage-tutoring-title"
                            title={activeTutoring.subject}
                            className="break-words text-2xl font-bold leading-tight tracking-tight text-slate-900 sm:text-3xl"
                          >
                            {activeTutoring.subject}
                          </h2>
                          {activeTutoring.subjectCourseName &&
                            activeTutoring.subjectCourseName !== activeTutoring.subject && (
                              <p className="mt-1 flex items-center gap-2 truncate text-sm font-medium text-stone-500 sm:text-base">
                                <GraduationCap aria-hidden="true" className="h-4 w-4 shrink-0 text-stone-400" />
                                {activeTutoring.subjectCourseName}
                              </p>
                            )}
                        </div>
                      </header>

                      {/* Body */}
                      <div className="flex-1 space-y-2 overflow-y-auto px-3 py-2.5 text-xs sm:space-y-2.5 sm:px-5 sm:py-3">
                        <div className="flex min-w-0 items-center justify-between gap-3 rounded-xl border border-stone-200 bg-white p-2.5 sm:p-3">
                          {(() => {
                            const petitionerUser = db.users.find(
                              (u) =>
                                u.id === activeTutoring.petitionerStudentId ||
                                u.fullName === activeTutoring.petitionerStudentName
                            );
                            return (
                              <div className="flex min-w-0 items-center gap-3">
                                <UserAvatar
                                  user={petitionerUser}
                                  name={activeTutoring.petitionerStudentName}
                                  photoUrl={petitionerUser?.photoUrl}
                                  role={UserRole.STUDENT}
                                  size="lg"
                                  className="shrink-0 border border-stone-200"
                                />
                                <div className="min-w-0">
                                  <span className="text-xs font-semibold uppercase tracking-wide text-stone-500">
                                    Solicitante
                                  </span>
                                  <p className="break-words text-base font-semibold text-slate-900">
                                    {activeTutoring.petitionerStudentName}
                                  </p>
                                  {petitionerUser?.careerName && (
                                    <p className="truncate text-sm text-stone-500">
                                      {petitionerUser.careerName}
                                    </p>
                                  )}
                                </div>
                              </div>
                            );
                          })()}
                          <span className={`inline-flex shrink-0 items-center rounded-full px-2.5 py-1 text-xs font-semibold ${activeTutoring.type === TutoringType.INDIVIDUAL ? 'bg-slate-100 text-slate-700' : 'bg-brand-50 text-brand-700'}`}>
                            {activeTutoring.type === TutoringType.INDIVIDUAL ? 'Individual' : 'Grupal'}
                          </span>
                        </div>

                        {activeTutoring.details && (
                          <section className="rounded-xl border border-stone-200 bg-white p-2.5 sm:p-3">
                            <h3 className="flex items-center gap-2 text-base font-semibold text-slate-900">
                              <FileText aria-hidden="true" className="h-5 w-5 text-brand-700" />
                              Descripción y dudas
                            </h3>
                            <p className="mt-1.5 rounded-lg border border-stone-200 bg-stone-50 px-3 py-2 text-sm leading-relaxed text-slate-700">
                              {activeTutoring.details}
                            </p>
                          </section>
                        )}

                        <div aria-label="Fecha, horario y modalidad" className="flex min-w-0 flex-nowrap items-center justify-between gap-1.5 border-y border-stone-100 py-2 text-[10px] font-medium text-slate-800 sm:text-xs">
                          <span className="shrink-0 whitespace-nowrap">{formatNumericTutoringDate(activeTutoring.reservDate)}</span>
                          <span aria-hidden="true" className="h-4 shrink-0 border-l border-stone-300" />
                          <span className="shrink-0 whitespace-nowrap">{formatScheduleLabel(activeTutoring.reservTime || activeTutoring.scheduleLabel) || 'Por acordar'}</span>
                          <span aria-hidden="true" className="h-4 shrink-0 border-l border-stone-300" />
                          <span className="min-w-0 break-words text-center">
                            {activeTutoring.modality === TutoringModality.PRESENCIAL
                              ? `Presencial · ${activeTutoring.space || 'Aula / Laboratorio institucional'}`
                              : 'Virtual · '}
                            {activeTutoring.modality === TutoringModality.VIRTUAL && activeTutoring.space?.startsWith('http') ? (
                              <a href={activeTutoring.space} target="_blank" rel="noreferrer" className="text-brand-700 underline">Abrir enlace</a>
                            ) : activeTutoring.modality === TutoringModality.VIRTUAL ? (activeTutoring.space || 'Enlace pendiente') : null}
                          </span>
                        </div>

                        {(activeTutoring.startTime || activeTutoring.finishTime) && (
                          <div className="flex flex-wrap gap-x-5 gap-y-2 border-t border-stone-100 pt-3 text-xs">
                            {activeTutoring.startTime && (
                              <span className="flex items-center gap-1.5 font-medium text-brand-700">
                                <Play aria-hidden="true" className="h-3 w-3 fill-brand-700" />
                                Inicio: {formatDateTimeLabel(activeTutoring.startTime, activeTutoring.startTime)}
                              </span>
                            )}
                            {activeTutoring.finishTime && (
                              <span className="flex items-center gap-1.5 font-medium text-slate-700">
                                <Square aria-hidden="true" className="h-3 w-3 fill-slate-700" />
                                Cierre: {formatDateTimeLabel(activeTutoring.finishTime, activeTutoring.finishTime)}
                              </span>
                            )}
                          </div>
                        )}

                        {/* Card 2: Documento Adjunto */}
                        {activeTutoring.attachmentName && (
                          <div className="flex items-center justify-between gap-3 rounded-xl border border-stone-200 bg-white p-3">
                            <div className="flex min-w-0 items-center gap-3">
                              <Paperclip
                                aria-hidden="true"
                                className="h-4 w-4 shrink-0 text-brand-700"
                              />
                              <div className="min-w-0">
                                <span className="block text-[10px] font-medium uppercase tracking-wide text-stone-500">
                                  Material adjunto
                                </span>
                                <span className="block truncate text-xs font-semibold text-slate-900">
                                  {activeTutoring.attachmentName}
                                </span>
                              </div>
                            </div>
                            {activeTutoring.attachmentUrl && (
                              <button
                                type="button"
                                onClick={() =>
                                  setViewingAttachment({
                                    fileName: activeTutoring.attachmentName || 'Documento Adjunto',
                                    fileUrl: activeTutoring.attachmentUrl!,
                                  })
                                }
                                className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-lg border border-stone-200 px-3 text-xs font-semibold text-slate-700 transition-colors hover:bg-stone-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-700"
                              >
                                <FileText aria-hidden="true" className="h-3.5 w-3.5" />
                                Ver archivo
                              </button>
                            )}
                          </div>
                        )}

                        {/* Card 3: Control de Asistencia */}
                        <div className="space-y-1.5 rounded-xl border border-stone-200 bg-white p-2.5 sm:p-3">
                          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-100 pb-2">
                            <div className="flex items-center gap-2">
                              <Users aria-hidden="true" className="h-5 w-5 text-brand-700" />
                              <h3 className="text-base font-semibold text-slate-900">Asistencia</h3>
                              <span className="rounded-full bg-stone-100 px-2 py-0.5 text-xs font-medium text-stone-600">
                                {(activeTutoring.assistants || []).length}
                              </span>
                            </div>
                            {(activeTutoring.status === TutoringStatus.IN_PROGRESS ||
                              activeTutoring.status === TutoringStatus.COMPLETED) && (
                              <button
                                type="button"
                                id="btn-save-assistance"
                                onClick={handleSaveAttendance}
                                disabled={savingAttendance}
                                className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-brand-700 px-3 text-xs font-semibold text-white transition-colors hover:bg-brand-800 disabled:opacity-50"
                              >
                                <Check aria-hidden="true" className="h-3.5 w-3.5" />
                                {savingAttendance ? 'Guardando…' : 'Guardar asistencia'}
                              </button>
                            )}
                          </div>

                          <div className="divide-y divide-stone-100">
                            {(activeTutoring.assistants || []).map((ast) => {
                              const astUser = db.users.find(
                                (u) =>
                                  u.id === ast.studentId ||
                                  u.account === ast.studentAccount ||
                                  u.fullName === ast.studentName
                              );
                              return (
                                <div
                                  key={ast.id}
                                  className="flex items-center justify-between gap-3 py-2 first:pt-0 last:pb-0"
                                >
                                  <div className="flex min-w-0 items-center gap-3">
                                    <UserAvatar
                                      user={astUser}
                                      name={ast.studentName}
                                      photoUrl={astUser?.photoUrl}
                                      role={UserRole.STUDENT}
                                      size="md"
                                      className="shrink-0 border border-stone-200"
                                    />
                                    <div className="min-w-0">
                                      <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                                        <span className="break-words">{ast.studentName}</span>
                                        {ast.isPetitioner && (
                                          <span className="shrink-0 rounded-full bg-brand-50 px-2 py-0.5 text-[10px] font-semibold text-brand-700">
                                            Solicitante
                                          </span>
                                        )}
                                      </div>
                                    </div>
                                  </div>
                                  <label className="flex min-h-9 shrink-0 cursor-pointer items-center gap-2 rounded-lg px-2 text-sm font-medium text-slate-700 hover:bg-stone-50">
                                    <input
                                      type="checkbox"
                                      checked={!!attendanceMap[ast.id]}
                                      onChange={(e) =>
                                        setAttendanceMap({
                                          ...attendanceMap,
                                          [ast.id]: e.target.checked,
                                        })
                                      }
                                      disabled={
                                        activeTutoring.status !== TutoringStatus.IN_PROGRESS &&
                                        activeTutoring.status !== TutoringStatus.COMPLETED
                                      }
                                      className="h-4 w-4 rounded border-slate-300 text-brand-700 focus:ring-brand-600"
                                    />
                                    <span
                                      className={
                                        attendanceMap[ast.id] ? 'text-brand-700' : 'text-stone-500'
                                      }
                                    >
                                      {attendanceMap[ast.id] ? 'Presente' : 'Ausente'}
                                    </span>
                                  </label>
                                </div>
                              );
                            })}
                          </div>
                        </div>

                        {/* Card 4: Observaciones del Docente */}
                        {activeTutoring.status === TutoringStatus.IN_PROGRESS && (
                          <div className="space-y-2 rounded-xl border border-stone-200 bg-white p-3">
                            <label
                              htmlFor="teacher-session-observations"
                              className="block text-xs font-semibold text-slate-800"
                            >
                              Observaciones académicas
                            </label>
                            <textarea
                              id="teacher-session-observations"
                              rows={3}
                              value={teacherComment}
                              onChange={(e) => setTeacherComment(e.target.value)}
                              placeholder="Temas reforzados y observaciones"
                              className="w-full rounded-lg border border-stone-200 p-3 text-sm text-slate-800 placeholder:text-stone-400 focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-600/20"
                            />
                          </div>
                        )}

                        {actionError && (
                          <div
                            role="alert"
                            className="flex items-center gap-2 rounded-xl border border-danger-border bg-danger-soft p-3.5 text-xs font-medium text-danger"
                          >
                            <AlertCircle aria-hidden="true" className="h-4 w-4 shrink-0" />
                            <span>{actionError}</span>
                          </div>
                        )}
                      </div>

                      {/* Footer */}
                      <div className="flex shrink-0 flex-col-reverse gap-2 border-t border-stone-200 bg-white px-4 py-2.5 sm:flex-row sm:items-center sm:justify-between sm:px-5">
                        <div className="flex min-w-0 items-center gap-1">
                          <span
                            title={`ID: ${activeTutoring.id}`}
                            className="min-w-0 max-w-[7rem] truncate text-xs text-stone-500 sm:max-w-[8rem]"
                          >
                            ID: {activeTutoring.id}
                          </span>
                          <button
                            type="button"
                            aria-label="Copiar ID de tutoría"
                            title={copiedTutoringId === activeTutoring.id ? 'ID copiado' : 'Copiar ID'}
                            onClick={() => {
                              if (!navigator.clipboard?.writeText) return;
                              void navigator.clipboard
                                .writeText(activeTutoring.id)
                                .then(() => setCopiedTutoringId(activeTutoring.id))
                                .catch(() => setCopiedTutoringId(null));
                            }}
                            className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-stone-500 transition-colors hover:bg-stone-100 hover:text-brand-700 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-brand-700"
                          >
                            {copiedTutoringId === activeTutoring.id ? (
                              <Check aria-hidden="true" className="h-3.5 w-3.5 text-brand-700" />
                            ) : (
                              <Copy aria-hidden="true" className="h-3.5 w-3.5" />
                            )}
                          </button>
                        </div>
                        <div className="flex shrink-0 flex-nowrap items-center justify-end gap-1.5">
                          {/* Action Buttons */}
                          {activeTutoring.status === TutoringStatus.PENDING && (
                            <>
                              <button
                                type="button"
                                onClick={() => openApproveModal(activeTutoring)}
                                className="inline-flex h-8 items-center gap-1 rounded-lg bg-brand-700 px-2.5 text-[11px] font-semibold text-white transition-colors hover:bg-brand-800"
                                title="Aprobar y asignar espacio"
                              >
                                <Check aria-hidden="true" className="h-3 w-3" />
                                <span>Aprobar</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => openCancelModal(activeTutoring)}
                                className="inline-flex h-8 items-center gap-1 rounded-lg border border-danger-border bg-white px-2.5 text-[11px] font-semibold text-danger transition-colors hover:bg-danger-soft"
                                title="Rechazar solicitud"
                              >
                                <Ban aria-hidden="true" className="h-3 w-3" />
                                <span>Rechazar</span>
                              </button>
                            </>
                          )}

                          {activeTutoring.status === TutoringStatus.APPROVED && (
                            <button
                              type="button"
                              id={`btn-start-tutoring-${activeTutoring.id}`}
                              onClick={() => handleStart(activeTutoring.id)}
                              disabled={startingTutoringId !== null || finishingTutoringId !== null}
                              className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-brand-700 px-4 text-xs font-semibold text-white transition-colors hover:bg-brand-800 disabled:cursor-wait disabled:opacity-60"
                              title="Iniciar la tutoría"
                            >
                              {startingTutoringId === activeTutoring.id ? (
                                <span
                                  aria-hidden="true"
                                  className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white border-t-transparent"
                                />
                              ) : (
                                <Play aria-hidden="true" className="h-3.5 w-3.5 fill-white" />
                              )}
                              <span>
                                {startingTutoringId === activeTutoring.id
                                  ? 'Iniciando…'
                                  : 'Iniciar Tutoría'}
                              </span>
                            </button>
                          )}

                          {activeTutoring.status === TutoringStatus.IN_PROGRESS && (
                            <button
                              type="button"
                              id={`btn-finish-tutoring-${activeTutoring.id}`}
                              onClick={() => handleFinish(activeTutoring.id)}
                              disabled={startingTutoringId !== null || finishingTutoringId !== null}
                              className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-brand-700 px-4 text-xs font-semibold text-white transition-colors hover:bg-brand-800 disabled:cursor-wait disabled:opacity-60"
                              title="Concluir la sesión"
                            >
                              {finishingTutoringId === activeTutoring.id ? (
                                <span
                                  aria-hidden="true"
                                  className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white border-t-transparent"
                                />
                              ) : (
                                <Square aria-hidden="true" className="h-3.5 w-3.5 fill-white" />
                              )}
                              <span>
                                {finishingTutoringId === activeTutoring.id
                                  ? 'Finalizando…'
                                  : 'Finalizar Tutoría'}
                              </span>
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() => setSelectedTutoringId(null)}
                            className="inline-flex h-8 items-center justify-center rounded-lg border border-stone-200 px-2.5 text-[11px] font-semibold text-slate-700 transition-colors hover:bg-stone-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-700"
                          >
                            Cerrar
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* TAB HISTORY: HISTORIAL TUTORÍAS */}
            {activeTab === 'convocations' && (
              <section className="mx-auto w-full min-w-0 space-y-4 animate-in fade-in duration-200">
                <header>
                  <p className="text-xs font-medium text-brand-700">Nueva tutoría</p>
                  <h2 className="mt-1 text-xl font-semibold tracking-tight text-slate-900">
                    Convocar sesión o dirigir tutoría
                  </h2>
                  <p className="mt-1 text-sm text-stone-500">
                    Elige una materia y franja activa. Las tutorías individuales se asignan a un
                    estudiante específico; las grupales se publican para estudiantes elegibles.
                  </p>
                </header>
                {convocationSuccess && (
                  <div
                    role="status"
                    className="rounded-xl border border-brand-200 bg-brand-50 p-3 text-sm font-medium text-brand-800"
                  >
                    {convocationSuccess}
                  </div>
                )}
                <form
                  onSubmit={handleCreateConvocation}
                  className="space-y-4"
                >
                  <section
                    aria-labelledby="teacher-convocation-setup-title"
                    className="space-y-4 rounded-xl border border-stone-200 bg-white p-4 shadow-sm sm:p-5"
                  >
                    <div>
                      <h3
                        id="teacher-convocation-setup-title"
                        className="text-sm font-semibold text-slate-900"
                      >
                        1. Define la tutoría
                      </h3>
                      <p className="mt-1 text-xs text-stone-500">
                        Selecciona la materia, el horario y quiénes recibirán la atención.
                      </p>
                    </div>
                    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                      <div className="space-y-1.5">
                        <label
                          htmlFor="teacher-convocation-subject"
                          className="block text-xs font-semibold text-slate-700"
                        >
                          Materia
                        </label>
                        <select
                          id="teacher-convocation-subject"
                          value={convocationSubjectId}
                          onChange={(e) => {
                            setConvocationSubjectId(e.target.value);
                            setConvocationSlotId('');
                            setConvocationStudentId('');
                          }}
                          required
                          className="h-11 w-full rounded-lg border border-stone-200 bg-white px-3 text-sm text-slate-800"
                        >
                          <option value="">Selecciona una materia</option>
                          {availableConvocationSubjects.map((subject) => (
                            <option key={subject.id} value={subject.id}>
                              {subject.name}
                            </option>
                          ))}
                        </select>
                        {availableConvocationSubjects.length === 0 && (
                          <p className="text-xs text-amber-700">
                            Primero configura una materia y una franja activa en Mi Disponibilidad.
                          </p>
                        )}
                      </div>
                      <div className="space-y-1.5">
                        <label
                          htmlFor="teacher-convocation-slot"
                          className="block text-xs font-semibold text-slate-700"
                        >
                          Franja horaria
                        </label>
                        <select
                          id="teacher-convocation-slot"
                          value={convocationSlotId}
                          onChange={(e) => setConvocationSlotId(e.target.value)}
                          required
                          disabled={!convocationSubjectId}
                          className="h-11 w-full rounded-lg border border-stone-200 bg-white px-3 text-sm text-slate-800 disabled:cursor-not-allowed disabled:bg-stone-50 disabled:text-stone-400"
                        >
                          <option value="">
                            {convocationSubjectId
                              ? 'Selecciona una franja horaria'
                              : 'Primero selecciona una materia'}
                          </option>
                          {convocationSlotsForSubject.map((item) => (
                            <option key={item.id} value={item.scheduleSlotId}>
                              {formatScheduleLabel(item.scheduleLabel)}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div className="space-y-1.5">
                        <label
                          htmlFor="teacher-convocation-type"
                          className="block text-xs font-semibold text-slate-700"
                        >
                          Tipo de tutoría
                        </label>
                        <select
                          id="teacher-convocation-type"
                          value={convocationType}
                          onChange={(event) => {
                            setConvocationType(event.target.value as TutoringType);
                            setConvocationStudentId('');
                          }}
                          className="h-11 w-full rounded-lg border border-stone-200 bg-white px-3 text-sm"
                        >
                          <option value={TutoringType.GROUP}>Grupal abierta</option>
                          <option value={TutoringType.INDIVIDUAL}>
                            Individual para un estudiante
                          </option>
                        </select>
                      </div>
                    </div>
                    {convocationType === TutoringType.INDIVIDUAL && (
                      <div className="grid gap-4 sm:grid-cols-2">
                        <div className="space-y-1.5">
                          <label
                            htmlFor="teacher-convocation-student"
                            className="block text-xs font-semibold text-slate-700"
                          >
                            Estudiante
                          </label>
                          <select
                            id="teacher-convocation-student"
                            value={convocationStudentId}
                            onChange={(event) => setConvocationStudentId(event.target.value)}
                            required
                            className="h-11 w-full rounded-lg border border-stone-200 bg-white px-3 text-sm"
                          >
                            <option value="">Selecciona el estudiante</option>
                            {eligibleConvocationStudents.map((student) => (
                              <option key={student.id} value={student.id}>
                                {student.fullName} · {student.account} · {student.careerName} · Sem.{' '}
                                {student.semester ?? '—'}
                              </option>
                            ))}
                          </select>
                          {convocationSubjectId && eligibleConvocationStudents.length === 0 && (
                            <p className="text-xs text-amber-700">
                              No hay estudiantes elegibles para esta asignatura.
                            </p>
                          )}
                        </div>
                      </div>
                    )}
                  </section>
                  <section
                    aria-labelledby="teacher-convocation-schedule-title"
                    className="space-y-4 rounded-xl border border-stone-200 bg-white p-4 shadow-sm sm:p-5"
                  >
                    <div>
                      <h3
                        id="teacher-convocation-schedule-title"
                        className="text-sm font-semibold text-slate-900"
                      >
                        2. Programa la sesión
                      </h3>
                      <p className="mt-1 text-xs text-stone-500">
                        Indica cuándo y en qué modalidad se realizará.
                      </p>
                    </div>
                    <div className="grid gap-4 sm:grid-cols-2">
                      <div className="space-y-1.5">
                        <label
                          htmlFor="teacher-convocation-date"
                          className="block text-xs font-semibold text-slate-700"
                        >
                          Fecha
                        </label>
                        <input
                          id="teacher-convocation-date"
                          type="date"
                          min={(() => {
                            const d = new Date();
                            d.setDate(d.getDate() + 2);
                            return d.toISOString().slice(0, 10);
                          })()}
                          value={convocationDate}
                          onChange={(e) => setConvocationDate(e.target.value)}
                          required
                          className="h-11 w-full rounded-lg border border-stone-200 px-3 text-sm"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <label
                          htmlFor="teacher-convocation-modality"
                          className="block text-xs font-semibold text-slate-700"
                        >
                          Modalidad
                        </label>
                        <select
                          id="teacher-convocation-modality"
                          value={convocationModality}
                          onChange={(e) =>
                            setConvocationModality(
                              e.target.value === ''
                                ? ''
                                : (Number(e.target.value) as TutoringModality)
                            )
                          }
                          required
                          className="h-11 w-full rounded-lg border border-stone-200 bg-white px-3 text-sm"
                        >
                          <option value="">Selecciona modalidad</option>
                          <option value={TutoringModality.PRESENCIAL}>Presencial</option>
                          <option value={TutoringModality.VIRTUAL}>Virtual</option>
                        </select>
                      </div>
                    </div>
                    {convocationModality === TutoringModality.PRESENCIAL ? (
                      <div className="grid gap-4 sm:grid-cols-2">
                        <div className="space-y-1.5">
                          <label
                            htmlFor="teacher-convocation-room"
                            className="block text-xs font-semibold text-slate-700"
                          >
                            Salón
                          </label>
                          <input
                            id="teacher-convocation-room"
                            value={convocationSpace}
                            onChange={(e) => setConvocationSpace(e.target.value)}
                            required
                            maxLength={200}
                            placeholder="Ej.: Salón 101"
                            className="h-11 w-full rounded-lg border border-stone-200 bg-white px-3 text-sm"
                          />
                        </div>
                        <div className="space-y-1.5">
                          <label
                            htmlFor="teacher-convocation-block"
                            className="block text-xs font-semibold text-slate-700"
                          >
                            Bloque / edificio
                          </label>
                          <input
                            id="teacher-convocation-block"
                            value={convocationBlock}
                            onChange={(e) => setConvocationBlock(e.target.value)}
                            required
                            maxLength={50}
                            className="h-11 w-full rounded-lg border border-stone-200 px-3 text-sm"
                          />
                        </div>
                      </div>
                    ) : convocationModality === TutoringModality.VIRTUAL ? (
                      <div className="space-y-1.5">
                        <label
                          htmlFor="teacher-convocation-link"
                          className="block text-xs font-semibold text-slate-700"
                        >
                          Enlace de reunión
                        </label>
                        <input
                          id="teacher-convocation-link"
                          type="url"
                          value={convocationSpace}
                          onChange={(e) => setConvocationSpace(e.target.value)}
                          required
                          placeholder="https://..."
                          className="h-11 w-full rounded-lg border border-stone-200 px-3 text-sm"
                        />
                      </div>
                    ) : null}
                  </section>
                  <section
                    aria-labelledby="teacher-convocation-description-title"
                    className="space-y-4 rounded-xl border border-stone-200 bg-white p-4 shadow-sm sm:p-5"
                  >
                    <div>
                      <h3
                        id="teacher-convocation-description-title"
                        className="text-sm font-semibold text-slate-900"
                      >
                        3. Prepara la convocatoria
                      </h3>
                      <p className="mt-1 text-xs text-stone-500">
                        Explica qué se trabajará y adjunta material si hace falta.
                      </p>
                    </div>
                    <div className="space-y-1.5">
                      <label
                        htmlFor="teacher-convocation-topic"
                        className="block text-xs font-semibold text-slate-700"
                      >
                        Tema de la convocatoria
                      </label>
                      <input
                        id="teacher-convocation-topic"
                        value={convocationTopic}
                        onChange={(e) => setConvocationTopic(e.target.value)}
                        maxLength={70}
                        minLength={3}
                        required
                        placeholder="Ej.: Repaso de derivadas"
                        className="h-11 w-full rounded-lg border border-stone-200 px-3 text-sm"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label
                        htmlFor="teacher-convocation-details"
                        className="block text-xs font-semibold text-slate-700"
                      >
                        Descripción y objetivos
                      </label>
                      <textarea
                        id="teacher-convocation-details"
                        value={convocationDetails}
                        onChange={(e) => setConvocationDetails(e.target.value)}
                        minLength={5}
                        maxLength={2000}
                        required
                        rows={4}
                        placeholder="Indica qué se trabajará y qué deben preparar los estudiantes."
                        className="w-full rounded-lg border border-stone-200 p-3 text-sm"
                      />
                    </div>
                    <div className="space-y-2">
                      <div>
                        <label
                          htmlFor="teacher-convocation-attachment"
                          className="block text-xs font-semibold text-slate-700"
                        >
                          Material de apoyo{' '}
                          <span className="font-normal text-stone-400">(opcional)</span>
                        </label>
                        <p className="mt-0.5 text-xs text-stone-500">
                          PDF, DOC, DOCX o imagen · Máximo 7 MB
                        </p>
                      </div>
                      <div className="rounded-xl border border-dashed border-stone-300 bg-stone-50/70 p-4 transition-colors hover:border-brand-400 hover:bg-brand-50/30">
                        <input
                          id="teacher-convocation-attachment"
                          type="file"
                          accept=".pdf,.doc,.docx,.png,.jpg,.jpeg,.gif,.webp"
                          onChange={(event) => {
                            const file = event.target.files?.[0];
                            if (!file) {
                              setConvocationAttachmentName(null);
                              setConvocationAttachmentUrl(null);
                              return;
                            }
                            if (file.size > 7 * 1024 * 1024) {
                              setConvocationError('El material de apoyo no debe superar los 7 MB.');
                              event.target.value = '';
                              setConvocationAttachmentName(null);
                              setConvocationAttachmentUrl(null);
                              return;
                            }
                            setConvocationError(null);
                            setConvocationAttachmentName(file.name);
                            setReadingConvocationAttachment(true);
                            const reader = new FileReader();
                            reader.onload = () => {
                              setConvocationAttachmentUrl(reader.result as string);
                              setReadingConvocationAttachment(false);
                            };
                            reader.onerror = () => {
                              setConvocationError(
                                'No se pudo leer el material de apoyo. Intenta con otro archivo.'
                              );
                              setConvocationAttachmentName(null);
                              setConvocationAttachmentUrl(null);
                              setReadingConvocationAttachment(false);
                              event.target.value = '';
                            };
                            reader.readAsDataURL(file);
                          }}
                          className="w-full cursor-pointer text-xs text-stone-600 file:mr-3 file:rounded-lg file:border-0 file:bg-white file:px-3.5 file:py-2 file:text-xs file:font-semibold file:text-slate-700 file:shadow-sm hover:file:bg-stone-100"
                        />
                      </div>
                      {convocationAttachmentName && (
                        <div className="flex w-fit items-center gap-2.5 rounded-lg border border-brand-200 bg-brand-50 px-3.5 py-2 text-xs font-semibold text-brand-700">
                          <Paperclip aria-hidden="true" className="h-4 w-4 shrink-0" />
                          <span className="max-w-sm truncate">{convocationAttachmentName}</span>
                          {readingConvocationAttachment && (
                            <span className="animate-pulse text-[10px] text-stone-500">
                              Leyendo…
                            </span>
                          )}
                          <button
                            type="button"
                            onClick={() => {
                              setConvocationAttachmentName(null);
                              setConvocationAttachmentUrl(null);
                              setReadingConvocationAttachment(false);
                              const input = document.getElementById(
                                'teacher-convocation-attachment'
                              ) as HTMLInputElement | null;
                              if (input) input.value = '';
                            }}
                            className="ml-1 rounded p-0.5 text-danger hover:text-rose-800"
                            title="Quitar material de apoyo"
                            aria-label="Quitar material de apoyo"
                          >
                            <Trash2 aria-hidden="true" className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      )}
                    </div>
                  </section>
                  {convocationError && (
                    <div
                      role="alert"
                      className="rounded-lg border border-danger-border bg-danger-soft p-3 text-sm text-danger"
                    >
                      {convocationError}
                    </div>
                  )}
                  <div className="flex justify-end rounded-xl border border-stone-200 bg-white p-4 shadow-sm sm:p-5">
                    <button
                      type="submit"
                      disabled={
                        creatingConvocation ||
                        readingConvocationAttachment ||
                        myAvailabilities.every((item) => !item.isAvailable)
                      }
                      className="inline-flex h-11 items-center gap-2 rounded-lg bg-brand-700 px-4 text-sm font-semibold text-white hover:bg-brand-800 disabled:opacity-50"
                    >
                      <PlusCircle aria-hidden="true" className="h-4 w-4" />
                      {readingConvocationAttachment
                        ? 'Leyendo material…'
                        : creatingConvocation
                          ? 'Programando…'
                          : convocationType === TutoringType.INDIVIDUAL
                            ? 'Programar tutoría individual'
                            : 'Enviar convocatoria grupal'}
                    </button>
                  </div>
                </form>
              </section>
            )}

            {activeTab === 'history' && (
              <section
                aria-labelledby="teacher-history-title"
                className="space-y-4 animate-in fade-in duration-200"
              >
                <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                  <div>
                    <p className="text-xs font-medium text-brand-700">Registro de sesiones</p>
                    <h2
                      id="teacher-history-title"
                      className="mt-1 text-xl font-semibold tracking-tight text-slate-900"
                    >
                      Historial de tutorías
                    </h2>
                    <p className="mt-1 text-sm text-stone-500">
                      Consulta las sesiones finalizadas y las cancelaciones con su motivo.
                    </p>
                  </div>
                  <span className="text-sm text-stone-500">
                    <strong className="font-semibold text-slate-800">
                      {historyTutorings.length}
                    </strong>{' '}
                    registros archivados
                  </span>
                </header>

                {historyTutorings.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-stone-300 bg-white px-4 py-14 text-center">
                    <History aria-hidden="true" className="mx-auto mb-3 h-8 w-8 text-stone-300" />
                    <p className="text-sm font-semibold text-slate-800">
                      Aún no hay registros en el historial
                    </p>
                    <p className="mt-1 text-xs text-stone-500">
                      Las sesiones finalizadas y las tutorías canceladas aparecerán aquí.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {paginatedHistoryTutorings.map((tut) => {
                        const dt = formatTutoringDateTime(
                          tut.reservDate,
                          tut.scheduleLabel,
                          tut.reservTime
                        );
                        const creatorName = tut.createdByName || tut.petitionerStudentName;
                        const teacherCreator =
                          (tut.createdByRole || tut.creatorRole) === UserRole.TEACHER ||
                          tut.petitionerStudentId === tut.teacherId;
                        const studentUser = db.users.find(
                          (user) =>
                            user.id === (tut.createdByUserId || tut.petitionerStudentId) ||
                            user.fullName === creatorName
                        );
                        const participantCount = (tut.assistants || []).length;

                        return (
                          <TutoringHistoryCard
                            key={tut.id}
                            tutoring={tut}
                            date={dt.formattedDate}
                            time={dt.timeDisplay}
                            personName={creatorName}
                            personLabel={teacherCreator ? 'Docente convocante' : 'Estudiante solicitante'}
                            personAvatar={(
                              <UserAvatar
                                user={studentUser}
                                name={creatorName}
                                photoUrl={studentUser?.photoUrl}
                                role={teacherCreator ? UserRole.TEACHER : UserRole.STUDENT}
                                size="sm"
                                shape="circle"
                                className="border border-stone-200"
                              />
                            )}
                            typeLabel={tut.type === TutoringType.INDIVIDUAL ? 'Individual' : 'Grupal'}
                            participantCount={participantCount}
                            actions={(
                              <button
                                type="button"
                                onClick={() => setSelectedDetailTutoring(tut)}
                                className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-stone-200 px-3 text-xs font-semibold text-slate-700 transition-colors hover:bg-stone-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-700"
                              >
                                <FileText aria-hidden="true" className="h-4 w-4 text-brand-700" />
                                Ver detalle
                              </button>
                            )}
                          >
                            {tut.details && <p className="max-w-3xl text-xs leading-relaxed">{tut.details}</p>}
                            {tut.status === TutoringStatus.CANCELLED && tut.cancelReason && (
                              <p className="text-xs text-rose-700"><span className="font-semibold">Motivo:</span> {tut.cancelReason}</p>
                            )}
                            {tut.teacherComment && (
                              <p className="max-w-3xl text-xs leading-relaxed"><span className="font-semibold text-slate-700">Observación:</span> {tut.teacherComment}</p>
                            )}
                          </TutoringHistoryCard>
                        );
                    })}
                    {historyPageCount > 1 && (
                      <div className="flex flex-col gap-3 rounded-xl border border-stone-200 bg-white px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
                        <p className="text-xs text-stone-500">
                          Mostrando {(visibleHistoryPage - 1) * historyPageSize + 1}–
                          {Math.min(visibleHistoryPage * historyPageSize, sortedHistoryTutorings.length)} de{' '}
                          {sortedHistoryTutorings.length} tutorías
                        </p>
                        <nav aria-label="Paginación del historial" className="flex flex-wrap items-center justify-center gap-1.5">
                          <button
                            type="button"
                            aria-label="Página anterior"
                            disabled={visibleHistoryPage === 1}
                            onClick={() => setHistoryPage((page) => Math.max(1, page - 1))}
                            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-stone-200 text-stone-600 transition-colors hover:bg-stone-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-700 disabled:cursor-not-allowed disabled:opacity-40"
                          >
                            <ChevronLeft aria-hidden="true" className="h-4 w-4" />
                          </button>
                          {Array.from({ length: historyPageCount }, (_, index) => index + 1).map((page) => (
                            <button
                              key={page}
                              type="button"
                              aria-label={`Página ${page}`}
                              aria-current={visibleHistoryPage === page ? 'page' : undefined}
                              onClick={() => setHistoryPage(page)}
                              className={`h-9 min-w-9 rounded-lg px-2.5 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-700 ${visibleHistoryPage === page ? 'bg-brand-700 text-white' : 'border border-stone-200 bg-white text-stone-600 hover:bg-stone-50'}`}
                            >
                              {page}
                            </button>
                          ))}
                          <button
                            type="button"
                            aria-label="Página siguiente"
                            disabled={visibleHistoryPage === historyPageCount}
                            onClick={() => setHistoryPage((page) => Math.min(historyPageCount, page + 1))}
                            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-stone-200 text-stone-600 transition-colors hover:bg-stone-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-700 disabled:cursor-not-allowed disabled:opacity-40"
                          >
                            <ChevronRight aria-hidden="true" className="h-4 w-4" />
                          </button>
                        </nav>
                      </div>
                    )}
                  </div>
                )}
              </section>
            )}

            {/* TAB 2: AVAILABILITY MANAGEMENT */}
            {activeTab === 'availability' && (
              <div className="space-y-4 animate-in fade-in duration-200">
                {/* Notifications */}
                {availabilitySuccessMsg && (
                  <div className="p-4 bg-brand-50 border border-brand-200 text-brand-700 rounded-2xl text-xs flex items-center gap-2 font-bold animate-in fade-in">
                    <CheckCircle2 aria-hidden="true" className="w-4 h-4 text-brand-700 shrink-0" />
                    <span>{availabilitySuccessMsg}</span>
                  </div>
                )}
                {availabilityErrorMsg && (
                  <div
                    role="alert"
                    className="p-4 bg-danger-soft border border-danger-border text-danger rounded-2xl text-xs flex items-center gap-2 font-bold animate-in fade-in"
                  >
                    <AlertCircle aria-hidden="true" className="w-4 h-4 text-danger shrink-0" />
                    <span>{availabilityErrorMsg}</span>
                  </div>
                )}

                {/* Availability workspace */}
                <div className="space-y-4">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                    <div className="flex items-center gap-3">
                      <span
                        aria-hidden="true"
                        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-700"
                      >
                        <Clock aria-hidden="true" className="w-4 h-4" />
                      </span>
                      <div>
                        <h2 className="text-xl font-semibold tracking-tight text-slate-900">
                          Mi disponibilidad
                        </h2>
                        <p className="mt-1 text-sm text-stone-500">
                          Organiza por asignatura los horarios que pueden reservar tus estudiantes.
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      id="btn-open-add-slot"
                      onClick={() => {
                        setShowAddSlot(!showAddSlot);
                        if (allAvailableSubjects.length > 0) {
                          const isValid = allAvailableSubjects.some((s) => s.id === newSubjectId);
                          if (!isValid) setNewSubjectId(allAvailableSubjects[0].id);
                        }
                        setSelectedTimeRanges([]);
                        setDraftStartTime('');
                        setDraftFinishTime('');
                      }}
                      className="inline-flex h-10 items-center gap-2 self-start rounded-lg bg-brand-700 px-4 text-xs font-semibold text-white transition-colors hover:bg-brand-800 sm:self-auto"
                    >
                      <Plus aria-hidden="true" className="w-4 h-4" />
                      <span>{showAddSlot ? 'Cerrar configuración' : 'Agregar horario'}</span>
                    </button>
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    <div className="rounded-xl border border-stone-200 bg-white p-3.5">
                      <p className="text-xs text-stone-500">Franjas registradas</p>
                      <p className="mt-1 text-2xl font-semibold tabular-nums text-slate-900">
                        {myAvailabilities.length}
                      </p>
                    </div>
                    <div className="rounded-xl border border-stone-200 bg-white p-3.5">
                      <p className="text-xs text-stone-500">Disponibles</p>
                      <p className="mt-1 text-2xl font-semibold tabular-nums text-brand-700">
                        {myAvailabilities.filter((av) => av.isAvailable).length}
                      </p>
                    </div>
                    <div className="rounded-xl border border-stone-200 bg-white p-3.5">
                      <p className="text-xs text-stone-500">En pausa</p>
                      <p className="mt-1 text-2xl font-semibold tabular-nums text-stone-600">
                        {myAvailabilities.filter((av) => !av.isAvailable).length}
                      </p>
                    </div>
                  </div>

                  {/* FORM TO ADD AVAILABILITY */}
                  {showAddSlot && (
                    <div className="space-y-5 rounded-2xl border border-stone-200 bg-white p-4 shadow-sm animate-in fade-in sm:p-6">
                      <header className="flex flex-col gap-3 border-b border-stone-100 pb-4 sm:flex-row sm:items-start sm:justify-between">
                        <div className="flex items-start gap-3">
                          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-700">
                            <Sparkles aria-hidden="true" className="h-5 w-5" />
                          </span>
                          <div>
                            <h3 className="text-base font-semibold tracking-tight text-slate-900 sm:text-lg">
                              Agregar horario de atención
                            </h3>
                            <p className="mt-1 max-w-2xl text-sm leading-relaxed text-stone-600">
                              Elige una asignatura y marca los bloques semanales en los que puedes atender tutorías.
                            </p>
                          </div>
                        </div>
                        <span className="inline-flex w-fit items-center rounded-full bg-brand-50 px-3 py-1.5 text-xs font-semibold text-brand-800 ring-1 ring-brand-700/10">
                          {selectedTimeRanges.length} franja{selectedTimeRanges.length === 1 ? '' : 's'}{' '}
                          seleccionada{selectedTimeRanges.length === 1 ? '' : 's'}
                        </span>
                      </header>

                      <div className="space-y-4">
                        <section className="rounded-xl border border-stone-200 bg-stone-50/60 p-4 sm:p-5">
                          <div className="mb-3 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                            <label
                              htmlFor="select-add-subject"
                              className="flex items-center gap-2 text-sm font-semibold text-slate-900"
                            >
                              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-white text-xs font-semibold text-brand-800 ring-1 ring-stone-200">1</span>
                              Selecciona la asignatura
                            </label>

                            {/* Compact Semester Dropdown Filter for Teacher Catalog */}
                            {teacherCatalog.length > 0 && teacherCatalogSemesters.length > 1 && (
                              <div className="flex items-center gap-2 self-start sm:self-auto">
                                <label
                                  htmlFor="select-add-slot-semester"
                                  className="text-[11px] font-bold text-stone-500 uppercase tracking-wider flex items-center gap-1 shrink-0"
                                >
                                  <Filter
                                    aria-hidden="true"
                                    className="w-3.5 h-3.5 text-brand-700"
                                  />
                                  <span>Semestre:</span>
                                </label>
                                <select
                                  id="select-add-slot-semester"
                                  value={addSlotSemesterFilter}
                                  onChange={(e) => handleAddSlotSemesterChange(e.target.value)}
                                  className="h-11 text-sm rounded-lg border border-stone-200 bg-white px-3.5 text-slate-800 focus:outline-hidden focus:ring-2 focus:ring-brand-600/20 focus:border-brand-600 transition-colors cursor-pointer"
                                >
                                  <option value="all">
                                    Todas mis materias ({teacherCatalog.length})
                                  </option>
                                  {teacherCatalogSemesters.map((sem) => {
                                    const count = teacherCatalog.filter(
                                      (s) => s.semester === sem
                                    ).length;
                                    return (
                                      <option key={sem} value={String(sem)}>
                                        Semestre {sem} ({count}{' '}
                                        {count === 1 ? 'materia' : 'materias'})
                                      </option>
                                    );
                                  })}
                                </select>
                              </div>
                            )}
                          </div>

                          {teacherCatalog.length === 0 ? (
                            <div className="p-4 bg-warning-soft border border-warning-border rounded-xl space-y-2">
                              <div className="flex items-center gap-2 font-bold text-amber-900 text-xs">
                                <AlertCircle
                                  aria-hidden="true"
                                  className="w-4 h-4 text-warning shrink-0"
                                />
                                <span>Aún no ha asignado materias en su perfil</span>
                              </div>
                              <p className="text-xs text-amber-800 leading-relaxed">
                                Para poder registrar disponibilidad horaria, primero seleccione en
                                la pestaña <strong>"Mis Asignaturas"</strong> las materias que usted
                                imparte.
                              </p>
                              <button
                                type="button"
                                onClick={() => setActiveTab('subjects')}
                                className="mt-1 inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-brand-700 hover:bg-brand-800 text-white rounded-lg font-bold text-xs shadow-2xs transition-colors cursor-pointer"
                              >
                                <GraduationCap aria-hidden="true" className="w-3.5 h-3.5" />
                                <span>Ir a Mis Asignaturas</span>
                              </button>
                            </div>
                          ) : (
                            <>
                              <select
                                id="select-add-subject"
                                value={newSubjectId}
                                onChange={(e) => setNewSubjectId(e.target.value)}
                                className="h-12 w-full rounded-lg border border-stone-200 bg-white px-4 text-sm font-medium text-slate-800 shadow-sm transition focus:outline-hidden focus:ring-2 focus:ring-brand-600/20 focus:border-brand-600 cursor-pointer"
                              >
                                {addSlotFilteredSubjects.length === 0 ? (
                                  <option value="" disabled>
                                    No hay materias asignadas en el semestre seleccionado
                                  </option>
                                ) : (
                                  addSlotFilteredSubjects.map((sub) => (
                                    <option key={sub.id} value={sub.id}>
                                      {sub.name} {sub.semester ? `(Semestre ${sub.semester})` : ''}{' '}
                                      {sub.code ? `— ${sub.code}` : ''}
                                    </option>
                                  ))
                                )}
                              </select>

                              <div className="mt-2 flex flex-col gap-1 text-xs text-stone-500 sm:flex-row sm:items-center sm:justify-between">
                                <span>
                                  Mostrando <strong>{addSlotFilteredSubjects.length}</strong> de{' '}
                                  <strong>{teacherCatalog.length}</strong> materias asignadas{' '}
                                  {addSlotSemesterFilter !== 'all'
                                    ? `del Semestre ${addSlotSemesterFilter}`
                                    : ''}
                                  .
                                </span>
                                {newSubjectId && (
                                  <span className="text-brand-700 font-bold">
                                    Seleccionada:{' '}
                                    {teacherCatalog.find((s) => s.id === newSubjectId)?.name}
                                  </span>
                                )}
                              </div>
                            </>
                          )}
                        </section>

                        <section className="rounded-xl border border-stone-200 bg-stone-50/60 p-4 sm:p-5">
                          <div className="mb-3 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                            <label className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-white text-xs font-semibold text-brand-800 ring-1 ring-stone-200">2</span>
                              Define tus horarios semanales
                            </label>
                          </div>

                          <p className="-mt-1 mb-3 text-xs text-stone-600">
                            Elige la hora de inicio y finalización de cada bloque. Puedes agregar varios.
                          </p>
                          <div className="grid grid-cols-1 items-end gap-3 sm:grid-cols-[1fr_auto_1fr_auto]">
                            <label className="space-y-1.5 text-xs font-medium text-stone-600">
                              <span>Desde</span>
                              <input
                                type="time"
                                value={draftStartTime}
                                onChange={(event) => setDraftStartTime(event.target.value)}
                                className="h-11 w-full rounded-lg border border-stone-200 bg-white px-3 text-sm font-medium text-slate-800 shadow-sm focus:border-brand-700 focus:outline-none focus:ring-2 focus:ring-brand-700/15"
                              />
                            </label>
                            <span className="hidden pb-3 text-stone-400 sm:block">a</span>
                            <label className="space-y-1.5 text-xs font-medium text-stone-600">
                              <span>Hasta</span>
                              <input
                                type="time"
                                value={draftFinishTime}
                                onChange={(event) => setDraftFinishTime(event.target.value)}
                                className="h-11 w-full rounded-lg border border-stone-200 bg-white px-3 text-sm font-medium text-slate-800 shadow-sm focus:border-brand-700 focus:outline-none focus:ring-2 focus:ring-brand-700/15"
                              />
                            </label>
                            <button
                              type="button"
                              disabled={!draftStartTime || !draftFinishTime || draftFinishTime <= draftStartTime}
                              onClick={() => {
                                if (!draftStartTime || !draftFinishTime || draftFinishTime <= draftStartTime) return;
                                const exists = selectedTimeRanges.some(
                                  (range) => range.startTime === draftStartTime && range.finishTime === draftFinishTime
                                );
                                if (!exists) {
                                  setSelectedTimeRanges((current) =>
                                    [...current, { startTime: draftStartTime, finishTime: draftFinishTime }]
                                      .sort((a, b) => a.startTime.localeCompare(b.startTime))
                                  );
                                }
                                setDraftStartTime('');
                                setDraftFinishTime('');
                              }}
                              className="inline-flex h-11 items-center justify-center gap-2 rounded-lg border border-stone-200 bg-white px-4 text-sm font-medium text-slate-700 transition-colors hover:bg-stone-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-700 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                              <Plus aria-hidden="true" className="h-4 w-4" />
                              Agregar hora
                            </button>
                          </div>
                          {selectedTimeRanges.length > 0 && (
                            <ul className="mt-4 divide-y divide-stone-100 overflow-hidden rounded-lg border border-stone-200 bg-white">
                              {selectedTimeRanges.map((range) => (
                                <li key={`${range.startTime}-${range.finishTime}`} className="flex items-center justify-between gap-3 px-3.5 py-2.5">
                                  <span className="flex items-center gap-2.5 text-sm font-medium text-slate-800">
                                    <Clock aria-hidden="true" className="h-4 w-4 text-stone-500" />
                                    {formatScheduleLabel(`${range.startTime} - ${range.finishTime}`)}
                                  </span>
                                  <button
                                    type="button"
                                    aria-label={`Quitar horario ${range.startTime} a ${range.finishTime}`}
                                    onClick={() => setSelectedTimeRanges((current) => current.filter((item) => item.startTime !== range.startTime || item.finishTime !== range.finishTime))}
                                    className="inline-flex h-8 w-8 items-center justify-center rounded-md text-stone-500 transition-colors hover:bg-stone-100 hover:text-stone-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-700"
                                  >
                                    <X aria-hidden="true" className="h-4 w-4" />
                                  </button>
                                </li>
                              ))}
                            </ul>
                          )}
                          {selectedTimeRanges.length === 0 && (
                            <p className="mt-3 rounded-lg border border-dashed border-stone-300 bg-white/70 px-3 py-3 text-center text-xs text-stone-500">
                              Aún no has agregado horarios.
                            </p>
                          )}
                          {schedules.length === 0 && (
                            <p className="mt-3 text-[11px] text-stone-500">
                              Los horarios personalizados estarán disponibles para las solicitudes al guardarlos.
                            </p>
                          )}
                        </section>
                      </div>

                      <div className="flex flex-col-reverse gap-2 border-t border-stone-200 pt-4 sm:flex-row sm:items-center sm:justify-end">
                        <button
                          type="button"
                          onClick={() => {
                            setShowAddSlot(false);
                            setSelectedTimeRanges([]);
                            setDraftStartTime('');
                            setDraftFinishTime('');
                          }}
                          className="h-11 w-full rounded-lg border border-stone-200 bg-white px-4 text-sm font-medium text-stone-700 transition-colors hover:bg-stone-50 cursor-pointer sm:w-auto"
                        >
                          Cancelar
                        </button>
                        <button
                          type="button"
                          id="btn-confirm-add-slot"
                          disabled={
                            addingSlot ||
                            !addSlotFilteredSubjects.some(
                              (subject) => subject.id === newSubjectId
                            ) ||
                            selectedTimeRanges.length === 0
                          }
                          onClick={handleSaveAvailability}
                          className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-brand-700 px-5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-brand-800 cursor-pointer disabled:opacity-50 sm:w-auto"
                        >
                          {addingSlot ? (
                            <>
                              <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                              <span>Guardando…</span>
                            </>
                          ) : (
                            <>
                              <Check aria-hidden="true" className="w-4 h-4" />
                              <span>Guardar disponibilidad ({selectedTimeRanges.length})</span>
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Filter and Availabilities List */}
                  <div className="space-y-4">
                    {myAvailabilities.length > 0 && (
                      <div className="flex flex-col gap-3 rounded-xl border border-stone-200 bg-white p-3.5 sm:flex-row sm:items-center sm:justify-between">
                        <div className="flex items-center gap-2 text-xs font-medium text-stone-600">
                          <Filter aria-hidden="true" className="w-4 h-4 text-brand-700" />
                          <span>Filtrar por Asignatura:</span>
                        </div>
                        <select
                          value={availabilityFilterSubject}
                          onChange={(e) => setAvailabilityFilterSubject(e.target.value)}
                          className="h-10 w-full rounded-lg border border-stone-200 bg-white px-3 text-sm text-slate-800 focus:outline-hidden focus:ring-2 focus:ring-brand-600/30 focus:border-brand-600 cursor-pointer sm:w-auto"
                        >
                          <option value="all">
                            Todas las materias ({myAvailabilities.length} franjas)
                          </option>
                          {Array.from(new Set(myAvailabilities.map((a) => a.subjectCourseId))).map(
                            (subId) => {
                              const av = myAvailabilities.find((a) => a.subjectCourseId === subId);
                              return (
                                <option key={subId} value={subId}>
                                  {av?.subjectCourseName}
                                </option>
                              );
                            }
                          )}
                        </select>
                      </div>
                    )}

                    {(() => {
                      const filteredAvailabilities: TeacherAvailability[] =
                        availabilityFilterSubject === 'all'
                          ? myAvailabilities
                          : myAvailabilities.filter(
                              (a) => a.subjectCourseId === availabilityFilterSubject
                            );

                      if (filteredAvailabilities.length === 0 && !showAddSlot) {
                        return (
                          <div className="p-12 text-center rounded-2xl border-2 border-dashed border-stone-200 bg-stone-50/50 space-y-2">
                            <Clock aria-hidden="true" className="w-9 h-9 text-stone-300 mx-auto" />
                            <h4 className="font-bold text-slate-800 text-sm">
                              {myAvailabilities.length === 0
                                ? 'Aún no tiene horarios configurados'
                                : 'No hay franjas registradas para la materia seleccionada'}
                            </h4>
                            <p className="text-xs text-stone-500 max-w-md mx-auto">
                              Haga clic en "+ Configurar Nuevos Horarios" para definir sus bloques
                              semanales de tutoría.
                            </p>
                          </div>
                        );
                      }

                      const groupedAvailabilities = filteredAvailabilities.reduce<
                        Record<string, TeacherAvailability[]>
                      >((groups, availability) => {
                        (groups[availability.subjectCourseId] ||= []).push(availability);
                        return groups;
                      }, {});

                      const groupedBySemester = Object.entries(groupedAvailabilities).reduce<
                        Record<string, Array<[string, TeacherAvailability[]]>>
                      >((groups, entry) => {
                        const [subjectId, slots] = entry;
                        const semester = subjects.find((item) => item.id === subjectId)?.semester;
                        const key = semester ? String(semester) : 'Sin semestre';
                        (groups[key] ||= []).push(entry);
                        return groups;
                      }, {});
                      const semesterGroups = Object.entries(groupedBySemester).sort(([a], [b]) => {
                        if (a === 'Sin semestre') return 1;
                        if (b === 'Sin semestre') return -1;
                        return Number(a) - Number(b);
                      });

                      return (
                        <div className="space-y-3">
                          {semesterGroups.map(([semester, semesterSubjects]) => {
                            const semesterSlotCount = semesterSubjects.reduce(
                              (total, [, slots]) => total + slots.length,
                              0
                            );
                            return (
                              <section
                                key={semester}
                                className="overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm"
                              >
                                <button
                                  type="button"
                                  aria-expanded={expandedAvailabilitySemesterId === semester}
                                  onClick={() => {
                                    setExpandedAvailabilitySemesterId((current) => {
                                      const next = current === semester ? null : semester;
                                      if (next !== current) setExpandedAvailabilitySubjectId(null);
                                      return next;
                                    });
                                  }}
                                  className="flex w-full cursor-pointer items-center justify-between gap-4 bg-stone-50/80 px-4 py-4 text-left transition-colors hover:bg-stone-100/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand-600/30 sm:px-5"
                                >
                                  <span className="flex min-w-0 items-center gap-3">
                                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-brand-700 ring-1 ring-stone-200">
                                      <GraduationCap aria-hidden="true" className="h-5 w-5" />
                                    </span>
                                    <span className="min-w-0">
                                      <span className="block text-sm font-semibold text-slate-900 sm:text-base">
                                        {semester === 'Sin semestre'
                                          ? semester
                                          : `Semestre ${semester}`}
                                      </span>
                                      <span className="mt-0.5 block text-xs text-stone-500">
                                        {semesterSubjects.length}{' '}
                                        {semesterSubjects.length === 1 ? 'asignatura' : 'asignaturas'}
                                      </span>
                                    </span>
                                  </span>
                                  <span className="flex shrink-0 items-center gap-3 text-xs text-stone-500">
                                    <span className="hidden rounded-full bg-white px-2.5 py-1 ring-1 ring-stone-200 sm:inline-flex">
                                      {semesterSlotCount}{' '}
                                      {semesterSlotCount === 1 ? 'horario' : 'horarios'}
                                    </span>
                                    <ChevronRight aria-hidden="true" className={`h-4 w-4 transition-transform ${expandedAvailabilitySemesterId === semester ? 'rotate-90' : ''}`} />
                                  </span>
                                </button>
                                {expandedAvailabilitySemesterId === semester && (
                                  <div className="space-y-3 border-t border-stone-200 bg-stone-50/40 p-3 sm:p-4">
                                  {semesterSubjects.map(([subjectId, subjectSlots]) => {
                              const subject = subjects.find((item) => item.id === subjectId);
                              return (
                                <section
                                  key={subjectId}
                                  className="overflow-hidden rounded-xl border border-stone-200 bg-white"
                                >
                                  <button
                                    type="button"
                                    aria-expanded={expandedAvailabilitySubjectId === subjectId}
                                    onClick={() => setExpandedAvailabilitySubjectId((current) => current === subjectId ? null : subjectId)}
                                    className="flex w-full cursor-pointer items-center justify-between gap-3 px-4 py-3.5 text-left transition-colors hover:bg-stone-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand-600/30"
                                  >
                                    <span className="flex min-w-0 items-center gap-3">
                                      <BookOpen aria-hidden="true" className="h-4 w-4 shrink-0 text-brand-700" />
                                      <span className="truncate text-sm font-semibold text-slate-900">
                                          {subjectSlots[0]?.subjectCourseName}
                                      </span>
                                    </span>
                                    <span className="flex shrink-0 items-center gap-3">
                                      <span className="rounded-full bg-stone-100 px-2.5 py-1 text-[11px] font-medium text-stone-600">
                                      {subjectSlots.length}{' '}
                                      {subjectSlots.length === 1 ? 'franja' : 'franjas'}
                                      </span>
                                      <ChevronRight aria-hidden="true" className={`h-4 w-4 text-stone-500 transition-transform ${expandedAvailabilitySubjectId === subjectId ? 'rotate-90' : ''}`} />
                                    </span>
                                  </button>
                                  {expandedAvailabilitySubjectId === subjectId && (
                                    <div className="divide-y divide-stone-100 border-t border-stone-100">
                                      {subjectSlots.map((av) => (
                                        <div key={av.id} className="flex flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
                                          <div className="flex min-w-0 items-center gap-3">
                                            <Clock aria-hidden="true" className="h-4 w-4 shrink-0 text-stone-400" />
                                            <span className="text-sm font-medium text-slate-800">
                                              {formatScheduleLabel(av.scheduleLabel)}
                                            </span>
                                            <span className={`inline-flex items-center gap-1.5 text-xs ${av.isAvailable ? 'text-emerald-800' : 'text-stone-500'}`}>
                                              <span aria-hidden="true" className={`h-1.5 w-1.5 rounded-full ${av.isAvailable ? 'bg-emerald-600' : 'bg-stone-400'}`} />
                                              {av.isAvailable ? 'Disponible' : 'En pausa'}
                                            </span>
                                          </div>
                                          <div className="flex items-center gap-2 pl-7 sm:pl-0">
                                          <button
                                            id={`btn-toggle-availability-${av.id}`}
                                            type="button"
                                            onClick={() => handleToggleSlot(av.id)}
                                            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-stone-200 bg-white px-3 text-xs font-medium text-slate-700 transition-colors hover:bg-stone-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600/30"
                                            title={
                                              av.isAvailable ? 'Pausar franja' : 'Activar franja'
                                            }
                                          >
                                            {av.isAvailable ? (
                                              <ToggleRight
                                                aria-hidden="true"
                                                className="h-4 w-4 text-brand-700"
                                              />
                                            ) : (
                                              <ToggleLeft
                                                aria-hidden="true"
                                                className="h-4 w-4 text-stone-400"
                                              />
                                            )}
                                            {av.isAvailable ? 'Pausar' : 'Activar'}
                                          </button>
                                          <button
                                            type="button"
                                            aria-label={`Eliminar horario ${av.scheduleLabel} de ${av.subjectCourseName}`}
                                            disabled={deleteSlotId === av.id}
                                            onClick={() => handleDeleteSlot(av.id)}
                                            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-stone-200 bg-white text-stone-500 transition-colors hover:border-danger-border hover:bg-danger-soft hover:text-danger focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-danger/30 disabled:opacity-50"
                                            title="Eliminar franja horaria"
                                          >
                                            {deleteSlotId === av.id ? (
                                              <div className="h-4 w-4 animate-spin rounded-full border-2 border-rose-600 border-t-transparent" />
                                            ) : (
                                              <Trash2 aria-hidden="true" className="h-4 w-4" />
                                            )}
                                          </button>
                                          </div>
                                        </div>
                                      ))}
                                    </div>
                                  )}
                                </section>
                              );
                                  })}
                                  </div>
                                )}
                              </section>
                            );
                          })}
                        </div>
                      );
                    })()}
                  </div>
                </div>
              </div>
            )}

            {/* TAB 3: SUBJECTS CATALOG */}
            {activeTab === 'subjects' && (
              <section
                aria-labelledby="teacher-subjects-title"
                className="space-y-4 animate-in fade-in duration-200"
              >
                <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
                  <div>
                    <p className="text-xs font-medium text-brand-700">Asignaturas habilitadas</p>
                    <h2
                      id="teacher-subjects-title"
                      className="mt-1 text-xl font-semibold tracking-tight text-slate-900"
                    >
                      Mis asignaturas
                    </h2>
                    <p className="mt-1 text-sm text-stone-500">
                      Materias que el administrador habilitó para ti, organizadas por carrera y semestre.
                    </p>
                  </div>
                  <p className="text-sm text-stone-500">
                    {catalogCareerGroups.length}{' '}
                    {catalogCareerGroups.length === 1 ? 'carrera asignada' : 'carreras asignadas'}
                  </p>
                </header>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <div className="rounded-xl border border-stone-200 bg-white p-3.5">
                    <p className="text-xs text-stone-500">Materias habilitadas</p>
                    <p className="mt-1 text-2xl font-semibold tabular-nums text-brand-700">
                      {teacherCatalog.length}
                    </p>
                  </div>
                  <div className="rounded-xl border border-stone-200 bg-white p-3.5">
                    <p className="text-xs text-stone-500">Carreras asignadas</p>
                    <p className="mt-1 text-2xl font-semibold tabular-nums text-slate-900">
                      {catalogCareerGroups.length}
                    </p>
                  </div>
                  <div className="rounded-xl border border-stone-200 bg-white p-3.5">
                    <p className="text-xs text-stone-500">Semestres disponibles</p>
                    <p className="mt-1 text-2xl font-semibold tabular-nums text-slate-900">
                      {catalogSemesters.length}
                    </p>
                  </div>
                </div>

                <div className="overflow-hidden rounded-xl border border-stone-200 bg-white">
                  <div className="flex flex-col gap-3 border-b border-stone-200 bg-stone-50/70 p-3.5 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <h3 className="text-sm font-semibold text-slate-900">
                        Materias habilitadas
                      </h3>
                      <p className="mt-0.5 text-xs text-stone-500">
                        Estas son las materias autorizadas para tus tutorías.
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <label
                        htmlFor="select-catalog-semester-filter"
                        className="text-xs text-stone-500"
                      >
                        Semestre
                      </label>
                      <select
                        id="select-catalog-semester-filter"
                        value={catalogSemesterFilter}
                        onChange={(e) => setCatalogSemesterFilter(e.target.value)}
                        aria-label="Filtrar mis materias por semestre"
                        className="h-9 rounded-lg border border-stone-200 bg-white px-3 text-xs text-slate-800 focus:outline-hidden focus:ring-2 focus:ring-brand-600/30 focus:border-brand-600 cursor-pointer"
                      >
                        <option value="all">Todos</option>
                        {catalogSemesters.map((sem) => (
                          <option key={sem} value={String(sem)}>
                            Semestre {sem}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {allAvailableSubjects.length === 0 ? (
                    <div className="px-4 py-14 text-center">
                      <BookOpen
                        aria-hidden="true"
                        className="mx-auto mb-3 h-8 w-8 text-stone-300"
                      />
                      <p className="text-sm font-semibold text-slate-800">
                        Aún no tienes asignaturas habilitadas
                      </p>
                      <p className="mt-1 text-xs text-stone-500">
                        Solicita al administrador que te asigne las materias que vas a impartir.
                      </p>
                    </div>
                  ) : catalogFilteredSubjectCount === 0 ? (
                    <div className="px-4 py-14 text-center text-sm text-stone-500">
                      No hay materias en el semestre seleccionado.
                    </div>
                  ) : (
                    <div className="space-y-3 bg-stone-50/50 p-3 sm:p-4">
                      {catalogCareerGroups.map((career) => {
                        const assignedCount = career.semesters.reduce(
                          (total, semester) => total + semester.subjects.length,
                          0
                        );
                        const isCareerOpen = expandedCatalogCareerId === career.careerId;
                        return (
                          <section key={career.careerId} className="overflow-hidden rounded-xl border border-stone-200 bg-white shadow-sm">
                            <button
                              type="button"
                              aria-expanded={isCareerOpen}
                              onClick={() => {
                                setExpandedCatalogCareerId((current) => {
                                  const next = current === career.careerId ? null : career.careerId;
                                  if (next !== current) setExpandedCatalogSemesterId(null);
                                  return next;
                                });
                              }}
                              className="flex w-full items-center justify-between gap-3 bg-white px-4 py-4 text-left transition-colors hover:bg-stone-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand-600/30 sm:px-5"
                            >
                              <span className="flex min-w-0 items-center gap-3">
                                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-700">
                                  <GraduationCap aria-hidden="true" className="h-5 w-5" />
                                </span>
                                <span className="min-w-0">
                                  <span className="block truncate text-sm font-semibold text-slate-900 sm:text-base">{career.careerName}</span>
                                  <span className="mt-0.5 block text-xs text-stone-500">
                                    {career.semesters.reduce((sum, semester) => sum + semester.subjects.length, 0)} materias habilitadas
                                  </span>
                                </span>
                              </span>
                              <span className="flex shrink-0 items-center gap-3 text-xs text-stone-500">
                                <span className="hidden rounded-full bg-stone-50 px-2.5 py-1 sm:inline-flex">{assignedCount} habilitadas</span>
                                <ChevronRight aria-hidden="true" className={`h-4 w-4 transition-transform ${isCareerOpen ? 'rotate-90' : ''}`} />
                              </span>
                            </button>
                            {isCareerOpen && (
                              <div className="space-y-2 border-t border-stone-200 bg-stone-50/50 p-3 sm:p-4">
                                {career.semesters.map((group) => {
                                  const semesterId = `${career.careerId}:${group.semester}`;
                                  const isSemesterOpen = expandedCatalogSemesterId === semesterId;
                                  const semesterAssignedCount = group.subjects.filter((subject) =>
                                    teacherCatalog.some((assigned) => assigned.id === subject.id)
                                  ).length;
                                  return (
                                    <section key={semesterId} className="overflow-hidden rounded-lg border border-stone-200 bg-white">
                                      <button
                                        type="button"
                                        aria-expanded={isSemesterOpen}
                                        onClick={() => setExpandedCatalogSemesterId((current) => current === semesterId ? null : semesterId)}
                                        className="flex w-full items-center justify-between gap-3 px-3.5 py-3 text-left transition-colors hover:bg-stone-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand-600/30 sm:px-4"
                                      >
                                        <span className="flex items-center gap-2.5">
                                          <BookOpen aria-hidden="true" className="h-4 w-4 text-brand-700" />
                                          <span className="text-sm font-semibold text-slate-800">
                                            {group.semester ? `Semestre ${group.semester}` : 'Sin semestre'}
                                          </span>
                                        </span>
                                        <span className="flex items-center gap-3 text-xs text-stone-500">
                                          <span>{semesterAssignedCount} materias</span>
                                          <ChevronRight aria-hidden="true" className={`h-4 w-4 transition-transform ${isSemesterOpen ? 'rotate-90' : ''}`} />
                                        </span>
                                      </button>
                                      {isSemesterOpen && (
                                        <div className="grid grid-cols-1 gap-2 border-t border-stone-100 bg-stone-50/50 p-3 md:grid-cols-2">
                                          {group.subjects.map((subject) => (
                                            <div
                                              key={subject.id}
                                              className="flex min-h-16 items-center gap-3 rounded-lg border border-brand-700/20 bg-brand-50/60 px-3.5 py-3"
                                            >
                                              <BookOpen aria-hidden="true" className="h-4 w-4 shrink-0 text-brand-700" />
                                              <span className="min-w-0 flex-1">
                                                <span className="block text-sm font-medium leading-5 text-slate-900">{subject.name}</span>
                                                <span className="mt-0.5 block text-[11px] text-stone-500">Código {subject.code || 'sin código'}</span>
                                              </span>
                                              <span className="shrink-0 text-[11px] font-medium text-brand-800">Habilitada</span>
                                            </div>
                                          ))}
                                        </div>
                                      )}
                                    </section>
                                  );
                                })}
                              </div>
                            )}
                          </section>
                        );
                      })}
                    </div>
                  )}
                </div>
              </section>
            )}

          </div>

          {/* SUCCESS TOASTS */}
          {approvalSuccess && (
            <div className="fixed bottom-6 right-6 z-50 bg-brand-600 text-white px-5 py-3.5 rounded-xl shadow-2xl text-xs font-bold flex items-center gap-2.5 animate-in slide-in-from-bottom-4">
              <CheckCircle2 aria-hidden="true" className="w-5 h-5" />
              <span>{approvalSuccess}</span>
            </div>
          )}

          {cancelSuccess && (
            <div className="fixed bottom-6 right-6 z-50 bg-danger text-white px-5 py-3.5 rounded-xl shadow-2xl text-xs font-bold flex items-center gap-2.5 animate-in slide-in-from-bottom-4">
              <Ban aria-hidden="true" className="w-5 h-5" />
              <span>{cancelSuccess}</span>
            </div>
          )}

          {/* TAB 5: FICHA DOCENTE */}
          {activeTab === 'profile' && (
            <div className="mx-auto w-full min-w-0 space-y-4 animate-in fade-in duration-200">
              <header>
                <p className="text-xs font-medium text-brand-700">Mi cuenta</p>
                <h2 className="mt-1 text-xl font-semibold tracking-tight text-slate-900">
                  Ficha profesional
                </h2>
                <p className="mt-1 text-sm text-stone-500">
                  Consulta tu información profesional, asignaturas autorizadas y disponibilidad.
                </p>
              </header>

              {photoSuccessMsg && (
                <div className="p-4 bg-brand-50 border border-brand-200 text-brand-700 rounded-2xl text-xs flex items-center gap-2.5 font-bold animate-in slide-in-from-top-2 shadow-xs">
                  <CheckCircle2 aria-hidden="true" className="w-5 h-5 text-brand-700 shrink-0" />
                  <span>{photoSuccessMsg}</span>
                </div>
              )}

              {photoErrorMsg && (
                <div
                  role="alert"
                  className="p-4 bg-danger-soft border border-danger-border text-danger rounded-2xl text-xs flex items-center gap-2.5 font-bold animate-in slide-in-from-top-2 shadow-xs"
                >
                  <AlertCircle aria-hidden="true" className="w-5 h-5 text-danger shrink-0" />
                  <span>{photoErrorMsg}</span>
                </div>
              )}

              <section aria-label="Perfil profesional docente" className="grid min-w-0 grid-cols-1 items-start gap-4 lg:grid-cols-[270px_minmax(0,1fr)] xl:grid-cols-[290px_minmax(0,1fr)]">
                <aside className="min-w-0">
                  <section className="flex min-w-0 flex-col items-center gap-4 rounded-2xl border border-stone-200 bg-white p-5 text-center shadow-sm sm:p-6">
                    <div className="flex shrink-0 justify-center">
                      <UserAvatar user={currentUser} size="2xl" className="border border-stone-200 bg-white shadow-sm" />
                    </div>
                    <input
                      ref={teacherProfilePhotoInputRef}
                      type="file"
                      accept="image/jpeg,image/png,image/webp,image/jpg"
                      onChange={(event) => {
                        const file = event.target.files?.[0];
                        event.target.value = '';
                        if (file) handleTeacherPhotoSelect(file);
                      }}
                      className="hidden"
                    />
                    <div className="min-w-0 w-full">
                      <p className="text-xs font-semibold uppercase tracking-wide text-brand-700">Perfil docente</p>
                      <h3 className="mt-1 break-words text-xl font-semibold tracking-tight text-slate-900 sm:text-2xl">{currentUser.fullName}</h3>
                      <p className="mt-1 text-sm text-stone-500">{currentUser.careerName || 'Docente Institucional'}</p>
                    </div>
                    <div className="w-full space-y-2 border-y border-stone-100 py-3">
                      <div className="text-[11px] font-medium text-stone-500">Tipo de perfil</div>
                      <div className="text-sm font-semibold text-slate-800">Docente titular FET</div>
                      <div className="pt-1 font-mono text-xs text-stone-600">Código docente · {currentUser.account || 'N/A'}</div>
                    </div>
                    <div className="flex w-full flex-col gap-2">
                      <button
                        type="button"
                        onClick={() => teacherProfilePhotoInputRef.current?.click()}
                        disabled={photoUploading}
                        className="inline-flex min-h-10 items-center justify-center rounded-lg bg-brand-700 px-3 text-xs font-semibold text-white transition-colors hover:bg-brand-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-700 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        {photoUploading ? 'Guardando foto…' : currentUser.photoUrl ? 'Cambiar foto' : 'Subir foto'}
                      </button>
                      {currentUser.photoUrl && (
                        <button
                          type="button"
                          onClick={handleTeacherRemovePhoto}
                          disabled={photoUploading}
                          className="inline-flex min-h-10 items-center justify-center rounded-lg border border-stone-200 bg-white px-3 text-xs font-medium text-stone-600 transition-colors hover:border-danger-border hover:bg-danger-soft hover:text-danger disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          Quitar foto
                        </button>
                      )}
                    </div>
                    <p className="text-[11px] leading-relaxed text-stone-500">Formatos JPG, PNG o WEBP. Visible para estudiantes y administradores.</p>
                  </section>
                </aside>

                <div className="min-w-0 space-y-4">
                  <section aria-labelledby="teacher-profile-data-title" className="rounded-2xl border border-stone-200 bg-white p-4 shadow-sm sm:p-5">
                    <div className="mb-4 flex items-center gap-3">
                      <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-50 text-brand-700"><GraduationCap aria-hidden="true" className="h-5 w-5" /></span>
                      <div>
                        <h3 id="teacher-profile-data-title" className="text-sm font-semibold text-slate-900">Información profesional</h3>
                        <p className="mt-0.5 text-xs text-stone-500">Datos institucionales de tu perfil.</p>
                      </div>
                    </div>
                    <dl className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                      <div className="rounded-lg bg-stone-50 px-3.5 py-3">
                        <dt className="text-[11px] font-medium text-stone-500">Tipo de perfil</dt>
                        <dd className="mt-1 text-sm font-semibold text-slate-800">Docente titular FET</dd>
                      </div>
                      <div className="rounded-lg bg-stone-50 px-3.5 py-3">
                        <dt className="text-[11px] font-medium text-stone-500">Programa / Facultad</dt>
                        <dd className="mt-1 text-sm font-semibold text-slate-800">{currentUser.careerName || 'Docente Institucional'}</dd>
                      </div>
                      <div className="rounded-lg bg-stone-50 px-3.5 py-3">
                        <dt className="text-[11px] font-medium text-stone-500">Correo institucional</dt>
                        <dd className="mt-1 break-all text-sm font-semibold text-slate-800">{currentUser.email}</dd>
                      </div>
                    </dl>
                  </section>
                  <div className="grid grid-cols-1 items-stretch gap-4 xl:grid-cols-2">
                  <section aria-labelledby="teacher-profile-subjects-title" className="h-full rounded-2xl border border-stone-200 bg-white p-4 shadow-sm sm:p-5">
                    <div className="mb-4 flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-50 text-brand-700"><BookOpen aria-hidden="true" className="h-5 w-5" /></span>
                        <div>
                          <h3 id="teacher-profile-subjects-title" className="text-sm font-semibold text-slate-900">Asignaturas autorizadas</h3>
                          <p className="mt-0.5 text-xs text-stone-500">Materias disponibles para tus tutorías.</p>
                        </div>
                      </div>
                      <span className="rounded-full bg-stone-100 px-2.5 py-1 text-xs font-semibold tabular-nums text-stone-600">{teacherCatalog.length}</span>
                    </div>
                    {teacherCatalog.length === 0 ? (
                      <p className="rounded-lg border border-dashed border-stone-200 bg-stone-50 px-3.5 py-4 text-xs leading-relaxed text-stone-500">
                        No tienes asignaturas registradas en tu catálogo. El administrador puede asignártelas desde el panel.
                      </p>
                    ) : (
                      <div className="flex flex-wrap gap-2">
                        {teacherCatalog.map((sub) => (
                          <span key={sub.id} className="inline-flex items-center rounded-lg border border-stone-200 bg-stone-50 px-3 py-2 text-xs font-medium text-slate-800">{sub.name}</span>
                        ))}
                      </div>
                    )}
                  </section>

                  <section aria-labelledby="teacher-profile-availability-title" className="h-full rounded-2xl border border-stone-200 bg-white p-4 shadow-sm sm:p-5">
                    <div className="flex items-center gap-3">
                      <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-50 text-brand-700"><Clock aria-hidden="true" className="h-5 w-5" /></span>
                      <div>
                        <h3 id="teacher-profile-availability-title" className="text-sm font-semibold text-slate-900">Disponibilidad semanal</h3>
                        <p className="mt-0.5 text-xs text-stone-500">Franjas activas para solicitudes.</p>
                      </div>
                    </div>
                    <p className="mt-4 flex items-baseline gap-2 text-sm text-stone-600">
                      <strong className="text-3xl font-semibold tabular-nums tracking-tight text-slate-900">{myAvailabilities.filter((availability) => availability.isAvailable).length}</strong>
                      <span>horarios disponibles</span>
                    </p>
                    <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-stone-100">
                      <div className="h-full rounded-full bg-brand-700" style={{ width: `${myAvailabilities.length ? (myAvailabilities.filter((availability) => availability.isAvailable).length / myAvailabilities.length) * 100 : 0}%` }} />
                    </div>
                    <p className="mt-2 text-[11px] text-stone-500">de {myAvailabilities.length} franjas registradas</p>
                  </section>
                  </div>

                  <section aria-label="Seguridad de la cuenta" className="rounded-2xl border border-stone-200 bg-white p-4 shadow-sm sm:p-5">
                    <ChangePasswordSection />
                  </section>
                </div>
              </section>
            </div>
          )}
        </div>
      </div>

      {/* MODAL: APPROVE TUTORING */}
      {approvingTutoring && (
        <div
          onClick={(event) => {
            if (event.target === event.currentTarget) setApprovingTutoring(null);
          }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 animate-in fade-in"
        >
          <div className="bg-white rounded-2xl shadow-2xl border border-stone-200 w-full max-w-md overflow-hidden">
            <div className="px-6 py-4 bg-gradient-to-r from-[#fffaed] to-[#fbf7ee] border-b border-stone-200 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-brand-600/15 text-brand-700 flex items-center justify-center font-bold text-xs">
                  <Check aria-hidden="true" className="w-4 h-4" />
                </div>
                <h3 className="font-bold text-slate-900 text-sm">
                  Aprobar Tutoría {approvingTutoring.code}
                </h3>
              </div>
              <button
                onClick={() => setApprovingTutoring(null)}
                aria-label="Cerrar diálogo de aprobación"
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 cursor-pointer"
              >
                <X aria-hidden="true" className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleApprove} className="p-6 space-y-4 text-xs">
              <div className="bg-stone-50 p-4 rounded-xl border border-stone-200 space-y-1.5">
                <div className="font-bold text-slate-900 text-sm">{approvingTutoring.subject}</div>
                <div className="text-stone-600">
                  Estudiante: <strong>{approvingTutoring.petitionerStudentName}</strong>
                </div>
                <div className="text-stone-500 text-[11px] pt-1.5 border-t border-stone-200/70 flex items-center gap-3">
                  <span>📅 {formatDateLabel(approvingTutoring.reservDate)}</span>
                  <span>⏰ {formatScheduleLabel(approvingTutoring.reservTime || approvingTutoring.scheduleLabel)}</span>
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-800 uppercase tracking-wider text-[10px] mb-1.5">
                  {approvingTutoring.modality === TutoringModality.PRESENCIAL
                    ? 'Salón y Bloque Asignados'
                    : 'Enlace de Reunión Virtual (Google Meet / Teams)'}
                </label>
                {approvingTutoring.modality === TutoringModality.PRESENCIAL ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <input
                      type="text"
                      value={assignedSpace}
                      onChange={(e) => setAssignedSpace(e.target.value)}
                      required
                      maxLength={200}
                      placeholder="Salón o aula"
                      className="w-full rounded-xl border border-stone-200 p-3 text-xs text-slate-800 font-medium focus:outline-hidden focus:ring-2 focus:ring-brand-600/30 focus:border-brand-600 transition-colors"
                    />
                    <input
                      type="text"
                      value={assignedBlock}
                      onChange={(e) => setAssignedBlock(e.target.value)}
                      required
                      maxLength={50}
                      placeholder="Bloque o edificio"
                      className="w-full rounded-xl border border-stone-200 p-3 text-xs text-slate-800 font-medium focus:outline-hidden focus:ring-2 focus:ring-brand-600/30 focus:border-brand-600 transition-colors"
                    />
                  </div>
                ) : (
                  <input
                    type="text"
                    value={assignedSpace}
                    onChange={(e) => setAssignedSpace(e.target.value)}
                    required
                    placeholder="Enlace de videollamada"
                    className="w-full rounded-xl border border-stone-200 p-3 text-xs text-slate-800 font-medium focus:outline-hidden focus:ring-2 focus:ring-brand-600/30 focus:border-brand-600 transition-colors"
                  />
                )}
              </div>

              {approvingTutoring.type === 'GROUP' && <div></div>}

              {approvalError && (
                <div
                  role="alert"
                  className="p-3.5 bg-danger-soft border border-danger-border text-danger rounded-xl text-xs flex items-center gap-2"
                >
                  <AlertCircle aria-hidden="true" className="w-4 h-4 text-danger shrink-0" />
                  <span>{approvalError}</span>
                </div>
              )}

              <div className="flex justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setApprovingTutoring(null)}
                  className="h-10 px-4 text-stone-700 bg-white border border-stone-200 rounded-xl font-bold hover:bg-stone-50 cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={approving}
                  className="h-10 px-5 bg-brand-700 hover:bg-brand-800 text-white rounded-xl font-bold shadow-xs disabled:opacity-50 transition-colors cursor-pointer"
                >
                  {approving ? 'Aprobando…' : 'Confirmar Aprobación'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: CANCEL / REJECT TUTORING */}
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
                  Rechazar Solicitud {cancellingTutoring.code}
                </h3>
              </div>
              <button
                onClick={() => setCancellingTutoring(null)}
                aria-label="Cerrar diálogo de cancelación"
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 cursor-pointer"
              >
                <X aria-hidden="true" className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCancel} className="p-6 space-y-4 text-xs">
              <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-1">
                <div className="font-bold text-slate-900">{cancellingTutoring.subject}</div>
                <div className="text-slate-600">
                  Estudiante: {cancellingTutoring.petitionerStudentName}
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-800 uppercase tracking-wider text-[10px] mb-1.5">
                  Motivo de Rechazo (Obligatorio)
                </label>
                <textarea
                  rows={3}
                  value={cancelReason}
                  onChange={(e) => setCancelReason(e.target.value)}
                  required
                  minLength={5}
                  placeholder="Motivo del rechazo"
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
                  {cancelling ? 'Rechazando…' : 'Confirmar Rechazo'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ATTACHMENT VIEWER MODAL */}
      {viewingAttachment && (
        <AttachmentViewerModal
          fileName={viewingAttachment.fileName}
          fileUrl={viewingAttachment.fileUrl}
          onClose={() => setViewingAttachment(null)}
        />
      )}

      {selectedDetailTutoring && (
        <TutoringDetailModal
          tutoring={selectedDetailTutoring}
          currentUser={currentUser}
          onClose={() => setSelectedDetailTutoring(null)}
          variant="teacher-history"
        />
      )}

      {photoToCrop && (
        <ProfilePhotoCropModal
          file={photoToCrop}
          onCancel={() => setPhotoToCrop(null)}
          onCrop={(croppedFile) => {
            setPhotoToCrop(null);
            void handleTeacherPhotoUpload(croppedFile);
          }}
        />
      )}
    </>
  );
};

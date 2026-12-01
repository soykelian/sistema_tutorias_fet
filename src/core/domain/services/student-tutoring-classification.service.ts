import { SubjectCourse, Tutoring, TutoringStatus, TutoringType, User, UserRole } from '../../types';

export interface StudentTutoringSections {
  requests: Tutoring[];
  invitations: Tutoring[];
  participations: Tutoring[];
  availableGroups: Tutoring[];
  history: Tutoring[];
}

const isHistorical = (tutoring: Tutoring) =>
  tutoring.status === TutoringStatus.COMPLETED || tutoring.status === TutoringStatus.CANCELLED;

const isActive = (tutoring: Tutoring) => !isHistorical(tutoring);

const isTeacherCreated = (tutoring: Tutoring) =>
  (tutoring.createdByRole || tutoring.creatorRole) === UserRole.TEACHER ||
  tutoring.petitionerStudentId === tutoring.teacherId;

const isStudentRequester = (tutoring: Tutoring, student: User) =>
  !isTeacherCreated(tutoring) && tutoring.petitionerStudentId === student.id;

const isEligibleForSubject = (
  tutoring: Tutoring,
  student: User,
  subjectsById: Map<string, SubjectCourse>
) => {
  const subject = tutoring.subjectCourseId ? subjectsById.get(tutoring.subjectCourseId) : undefined;
  if (student.careerId && subject?.careerId && subject.careerId !== student.careerId) return false;
  if (
    student.semester &&
    subject?.semester &&
    Number(subject.semester) !== Number(student.semester)
  ) {
    return false;
  }
  return true;
};

const isNotPast = (date?: string) => {
  if (!date) return true;
  const todayInBogota = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Bogota',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
  return date >= todayInBogota;
};

/**
 * Assign each tutoring to one student-facing bucket. Invitations are empty until
 * the product has an explicit invite/response state; teacher-directed sessions
 * currently arrive already confirmed and are therefore participations.
 */
export const classifyStudentTutorings = (
  tutorings: Tutoring[],
  student: User,
  subjects: SubjectCourse[],
  pendingInvitationIds: Set<string> = new Set()
): StudentTutoringSections => {
  const uniqueTutorings = [...new Map(tutorings.map((tutoring) => [tutoring.id, tutoring])).values()];
  const subjectsById = new Map(subjects.map((subject) => [subject.id, subject]));
  const sections: StudentTutoringSections = {
    requests: [],
    invitations: [],
    participations: [],
    availableGroups: [],
    history: [],
  };

  uniqueTutorings.forEach((tutoring) => {
    const isRequester = isStudentRequester(tutoring, student);
    const isParticipant =
      tutoring.petitionerStudentId === student.id ||
      (tutoring.assistants || []).some((assistant) => assistant.studentId === student.id);

    if (isHistorical(tutoring)) {
      if (isParticipant) sections.history.push(tutoring);
      return;
    }

    if (!isActive(tutoring)) return;
    if (isRequester) {
      sections.requests.push(tutoring);
      return;
    }
    if (
      (tutoring.type || TutoringType.GROUP) === TutoringType.GROUP &&
      tutoring.status === TutoringStatus.PENDING
    ) {
      return;
    }
    if (pendingInvitationIds.has(tutoring.id)) {
      sections.invitations.push(tutoring);
      return;
    }
    if (isParticipant) {
      sections.participations.push(tutoring);
      return;
    }
    if (
      (tutoring.type || TutoringType.GROUP) === TutoringType.GROUP &&
      tutoring.status === TutoringStatus.APPROVED &&
      isEligibleForSubject(tutoring, student, subjectsById) &&
      isNotPast(tutoring.reservDate) &&
      (tutoring.maxParticipants == null ||
        (tutoring.assistants || []).length < tutoring.maxParticipants)
    ) {
      sections.availableGroups.push(tutoring);
    }
  });

  return sections;
};

export const classifyTeacherTutorings = (
  tutorings: Tutoring[],
  teacher: User
): {
  studentRequests: Tutoring[];
  createdGroups: Tutoring[];
  createdIndividuals: Tutoring[];
  history: Tutoring[];
} => {
  const uniqueTutorings = [...new Map(tutorings.map((tutoring) => [tutoring.id, tutoring])).values()];
  const active = uniqueTutorings.filter(isActive);
  const createdByTeacher = (tutoring: Tutoring) =>
    tutoring.createdByUserId === teacher.id ||
    ((tutoring.createdByRole || tutoring.creatorRole) === UserRole.TEACHER &&
      tutoring.teacherId === teacher.id &&
      tutoring.petitionerStudentId === teacher.id);

  return {
    studentRequests: active.filter((tutoring) => !createdByTeacher(tutoring)),
    createdGroups: active.filter(
      (tutoring) =>
        createdByTeacher(tutoring) &&
        (tutoring.type || TutoringType.GROUP) === TutoringType.GROUP
    ),
    createdIndividuals: active.filter(
      (tutoring) =>
        createdByTeacher(tutoring) &&
        (tutoring.type || TutoringType.GROUP) === TutoringType.INDIVIDUAL
    ),
    history: uniqueTutorings.filter(isHistorical),
  };
};

export const classifyAdminTutorings = (tutorings: Tutoring[]) => {
  const uniqueTutorings = [...new Map(tutorings.map((tutoring) => [tutoring.id, tutoring])).values()];
  return {
    studentRequests: uniqueTutorings.filter((tutoring) => !isTeacherCreated(tutoring)),
    teacherCreated: uniqueTutorings.filter(isTeacherCreated),
    active: uniqueTutorings.filter(isActive),
    history: uniqueTutorings.filter(isHistorical),
  };
};

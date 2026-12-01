import { Tutoring, TutoringType, UserRole } from '../types';

/** Teacher-created group sessions are managed by their teacher and administrators. */
export const isTeacherCreatedGroupTutoring = (tutoring: Tutoring): boolean =>
  (tutoring.type || TutoringType.GROUP) === TutoringType.GROUP &&
  ((tutoring.createdByRole || tutoring.creatorRole) === UserRole.TEACHER ||
    tutoring.petitionerStudentId === tutoring.teacherId);

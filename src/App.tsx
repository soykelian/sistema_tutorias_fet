import React, { Suspense, lazy, useEffect, useRef, useState } from 'react';
import { Callout, Code, Progress, Skeleton } from '@radix-ui/themes';
import { Info } from 'lucide-react';
import { Navbar } from './components/Navbar';
const StudentDashboard = lazy(() =>
  import('./components/StudentDashboard').then((module) => ({ default: module.StudentDashboard }))
);
const TeacherDashboard = lazy(() =>
  import('./components/TeacherDashboard').then((module) => ({ default: module.TeacherDashboard }))
);
const AdminDashboard = lazy(() =>
  import('./components/AdminDashboard').then((module) => ({ default: module.AdminDashboard }))
);
const RegisterModal = lazy(() =>
  import('./components/RegisterModal').then((module) => ({ default: module.RegisterModal }))
);
const TestsModal = lazy(() =>
  import('./components/TestsModal').then((module) => ({ default: module.TestsModal }))
);
import { AuthView } from './components/AuthView';
import { ChangePasswordView } from './components/ChangePasswordView';
const TutoringDetailModal = lazy(() =>
  import('./components/TutoringDetailModal').then((module) => ({
    default: module.TutoringDetailModal,
  }))
);
import { ApiClient } from './core/presentation/api-client';
import { db } from './core/infrastructure/database/database';
import {
  BinnacleEntry,
  Career,
  InstitutionInfo,
  Notification,
  ScheduleSlot,
  SectionClassroom,
  SubjectCourse,
  TeacherAvailability,
  Tutoring,
  User,
  UserRole,
} from './core/types';
import {
  ShieldCheck,
  UserCheck,
  BookOpen,
  Clock,
  LogOut,
  LogIn,
  UserPlus,
  MapPin,
  Phone,
  Mail,
} from 'lucide-react';

export default function App() {
  // Session authentication state - starts at null so user sees Login / Register screen
  const [currentUser, setCurrentUser] = useState<User | null>(() => {
    try {
      const stored = localStorage.getItem('gt_auth_user');
      if (stored) {
        const parsed = JSON.parse(stored);
        if (parsed && parsed.id) return parsed;
      }
    } catch (e) {}
    return null;
  });
  const [isRestoringSession, setIsRestoringSession] = useState(() => {
    try {
      return Boolean(localStorage.getItem('gt_auth_user'));
    } catch {
      return false;
    }
  });

  const [dbHealth, setDbHealth] = useState<{
    status: string;
    database: string;
    error?: string;
  } | null>(null);
  const [apiRequestActive, setApiRequestActive] = useState(false);
  const [apiBusy, setApiBusy] = useState(false);
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [allUsers, setAllUsers] = useState<User[]>(() => [...db.users]);
  // Las tutorías visibles deben venir de la API persistida; no mostrar fixtures
  // locales si la carga falla o todavía no termina.
  const [tutorings, setTutorings] = useState<Tutoring[]>([]);
  const [subjects, setSubjects] = useState<SubjectCourse[]>(() => [...db.subjects]);
  const [careers, setCareers] = useState<Career[]>(() => [...db.careers]);
  const [schedules, setSchedules] = useState<ScheduleSlot[]>(() => [...db.scheduleSlots]);
  const [sections, setSections] = useState<SectionClassroom[]>(() => [...db.sections]);
  const [availabilities, setAvailabilities] = useState<TeacherAvailability[]>(() => [
    ...db.teacherAvailability,
  ]);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [binnacle, setBinnacle] = useState<BinnacleEntry[]>([]);
  const [institution, setInstitution] = useState<InstitutionInfo>(() => ({ ...db.institution }));
  const [analytics, setAnalytics] = useState<any>(null);
  const refreshTimerRef = useRef<number | null>(null);

  useEffect(() => {
    const handleApiActivity = (event: Event) => {
      const detail = (event as CustomEvent<{ active: boolean; busy: boolean }>).detail;
      setApiRequestActive(Boolean(detail?.active));
      setApiBusy(Boolean(detail?.busy));
    };
    window.addEventListener('gt:api-activity', handleApiActivity);
    return () => window.removeEventListener('gt:api-activity', handleApiActivity);
  }, []);

  // Modals state
  const [showRegisterModal, setShowRegisterModal] = useState(false);
  const [showTests, setShowTests] = useState(false);
  const [selectedTutoringDetail, setSelectedTutoringDetail] = useState<Tutoring | null>(null);

  // Refresh all state from reactive database
  const refreshData = async () => {
    // Catálogos públicos siempre; datos sensibles solo con sesión (evita 401s en login)
    const hasSession = (() => {
      try {
        return !!localStorage.getItem('gt_auth_user');
      } catch {
        return false;
      }
    })();
    const isAdmin = currentUser?.role === UserRole.ADMIN;
    const [health, uRes, tRes, sRes, schRes, secRes, avRes, bRes, instRes, anRes, cRes, nRes] =
      await Promise.all([
        ApiClient.getHealth(),
        hasSession
          ? ApiClient.getUsers()
          : Promise.resolve({ success: false as const, data: undefined }),
        hasSession
          ? ApiClient.getTutorings()
          : Promise.resolve({ success: false as const, data: undefined }),
        ApiClient.getSubjects(),
        ApiClient.getScheduleSlots(),
        ApiClient.getSections(),
        ApiClient.getTeacherAvailability(),
        isAdmin
          ? ApiClient.getBinnacle()
          : Promise.resolve({ success: false as const, data: undefined }),
        ApiClient.getInstitution(),
        isAdmin
          ? ApiClient.getAnalytics()
          : Promise.resolve({ success: false as const, data: undefined }),
        ApiClient.getCareers(),
        currentUser
          ? ApiClient.getNotifications(currentUser.id)
          : Promise.resolve({ success: false as const, data: undefined }),
      ]);

    setDbHealth(health);
    if (uRes.data) {
      setAllUsers(uRes.data);
      // Sync in-memory db so components reading db.users directly get fresh data (e.g. photoUrl)
      db.users = uRes.data;
    }
    if (tRes.data) setTutorings(tRes.data);
    if (sRes.data) setSubjects(sRes.data);
    if (schRes.data) setSchedules(schRes.data);
    if (secRes.data) setSections(secRes.data);
    if (avRes.data) setAvailabilities(avRes.data);
    if (bRes.data) setBinnacle(bRes.data);
    if (instRes.data) setInstitution(instRes.data);
    if (anRes.data) setAnalytics(anRes.data);
    if (cRes.data) setCareers(cRes.data);

    if (currentUser) {
      if (nRes.data) setNotifications(nRes.data);

      // Keep current user updated if changed in DB and session is still valid
      const updatedCurr = uRes.data?.find((u) => u.id === currentUser.id);
      if (updatedCurr && localStorage.getItem('gt_auth_user')) {
        setCurrentUser(updatedCurr);
      } else if (!uRes.data && localStorage.getItem('gt_auth_user')) {
        // Offline fallback: sync currentUser from in-memory db (e.g. after photo upload)
        const dbUser = db.users.find((u) => u.id === currentUser.id);
        if (dbUser) {
          setCurrentUser({ ...dbUser });
        }
      }
    }
  };

  // Never trust the cached profile as the source of authentication or password policy.
  useEffect(() => {
    if (!currentUser) {
      setIsRestoringSession(false);
      return;
    }
    let active = true;
    ApiClient.getAuthMe()
      .then((result) => {
        if (!active) return;
        if (result.success && result.data) {
          setCurrentUser(result.data);
          try {
            localStorage.setItem('gt_auth_user', JSON.stringify(result.data));
            localStorage.setItem('gt_auth_user_id', result.data.id);
          } catch {}
        } else {
          try {
            localStorage.removeItem('gt_auth_user');
            localStorage.removeItem('gt_auth_user_id');
            localStorage.removeItem('gt_auth_token');
          } catch {}
          setCurrentUser(null);
          void ApiClient.logout();
        }
        setIsRestoringSession(false);
      })
      .catch(() => {
        if (!active) return;
        try {
          localStorage.removeItem('gt_auth_user');
          localStorage.removeItem('gt_auth_user_id');
          localStorage.removeItem('gt_auth_token');
        } catch {}
        setCurrentUser(null);
        setIsRestoringSession(false);
        void ApiClient.logout();
      });
    return () => {
      active = false;
    };
  }, []);

  const scheduleRefreshData = () => {
    if (refreshTimerRef.current !== null) window.clearTimeout(refreshTimerRef.current);
    refreshTimerRef.current = window.setTimeout(() => {
      refreshTimerRef.current = null;
      void refreshData();
    }, 0);
  };

  const updateTutoring = (updated: Tutoring) => {
    setTutorings((current) => {
      const existing = current.some((tutoring) => tutoring.id === updated.id);
      return existing
        ? current.map((tutoring) => (tutoring.id === updated.id ? updated : tutoring))
        : [updated, ...current];
    });
    if (currentUser) {
      void ApiClient.getNotifications(currentUser.id).then((result) => {
        if (result.data) setNotifications(result.data);
      });
      if (currentUser.role === UserRole.ADMIN) {
        void ApiClient.getAnalytics().then((result) => {
          if (result.data) setAnalytics(result.data);
        });
      }
    }
  };

  const removeTutoringParticipant = (tutoringId: string, studentId: string) => {
    setTutorings((current) =>
      current.map((tutoring) =>
        tutoring.id === tutoringId
          ? {
              ...tutoring,
              assistants: tutoring.assistants.filter(
                (assistant) => assistant.studentId !== studentId
              ),
            }
          : tutoring
      )
    );
  };

  // Subscribe to DB notifications
  useEffect(() => {
    if (isRestoringSession) return;
    refreshData();
    // Keep the public login screen's database status fresh after sign-out or a reconnect.
    const healthTimer = !currentUser
      ? window.setInterval(() => {
          void ApiClient.getHealth().then(setDbHealth);
        }, 10_000)
      : null;
    const unsubscribe = db.subscribe(() => {
      // If user logged out (no storage), do not trigger state refresh that could re-bind
      if (!localStorage.getItem('gt_auth_user')) return;
      scheduleRefreshData();
    });
    return () => {
      if (healthTimer !== null) window.clearInterval(healthTimer);
      unsubscribe();
    };
  }, [currentUser?.id, isRestoringSession]);

  // Renovación deslizante de sesión (token 2h): refresca cada 90 min si hay sesión
  useEffect(() => {
    if (!currentUser) return;
    const id = window.setInterval(
      async () => {
        try {
          const res = await ApiClient.refreshSession();
          if (!res.success) {
            handleLogout();
          }
        } catch {
          /* offline: se reintenta en el siguiente ciclo */
        }
      },
      90 * 60 * 1000
    );
    return () => window.clearInterval(id);
  }, [currentUser?.id]);

  // Handle Login success
  const handleLoginSuccess = (user: User) => {
    try {
      localStorage.setItem('gt_auth_user_id', user.id);
      localStorage.setItem('gt_auth_user', JSON.stringify(user));
    } catch (e) {}
    setCurrentUser(user);
  };

  // Handle password change (clears mustChangePassword and refresh session)
  const handlePasswordChanged = (user: User) => {
    try {
      localStorage.setItem('gt_auth_user', JSON.stringify(user));
    } catch (e) {}
    setCurrentUser(user);
  };

  // Handle Logout (limpia cookie HttpOnly en servidor + sesión local)
  const handleLogout = () => {
    void ApiClient.logout().finally(async () => {
      setDbHealth(await ApiClient.getHealth());
    });
    try {
      localStorage.clear(); // Limpiar de raíz todo token, usuario y clave temporal
    } catch (e) {}
    setCurrentUser(null);
    setAuthMode('login');
  };

  // Optimistic read: actualiza el badge al instante y reconcilia en segundo plano.
  // (ApiClient notifica a los listeners y refreshData reconcilia sin vaciar la vista.)
  const handleMarkNotificationRead = async (id: string) => {
    const prev = notifications;
    setNotifications((ns) => ns.map((n) => (n.id === id ? { ...n, isRead: true } : n)));
    const res = await ApiClient.markNotificationRead(id);
    if (!res.success) setNotifications(prev);
  };

  const handleMarkAllNotificationsRead = async () => {
    if (!currentUser) return;
    const prev = notifications;
    setNotifications((ns) => ns.map((n) => ({ ...n, isRead: true })));
    const res = await ApiClient.markAllNotificationsRead(currentUser.id);
    if (!res.success) setNotifications(prev);
  };

  // Role Switcher helper
  const handleSwitchRole = (role: UserRole) => {
    const targetUser = allUsers.find((u) => u.role === role);
    if (targetUser) {
      handleLoginSuccess(targetUser);
    }
  };

  // Banner if DB is not connected
  const renderDbBanner = () => {
    if (dbHealth && dbHealth.status !== 'ok') {
      return (
        <Callout.Root color="amber" role="status" className="rounded-none border-x-0 border-t-0">
          <Callout.Icon><Info size={16} /></Callout.Icon>
          <Callout.Text className="text-xs">
            <strong className="mr-2">Aviso PostgreSQL</strong>
            PostgreSQL local no está conectado. Verifica que el servicio esté activo y que{' '}
            <Code>PGHOST</Code>, <Code>PGUSER</Code> y <Code>PGPASSWORD</Code> en <Code>.env</Code>{' '}
            correspondan a tu instalación local.
          </Callout.Text>
        </Callout.Root>
      );
    }
    return null;
  };

  // If user is not authenticated, display full Login / Register screen
  if (isRestoringSession) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-app-background text-sm text-stone-700">
        Verificando sesión…
      </div>
    );
  }

  if (!currentUser) {
    return (
      <>
        {renderDbBanner()}
        <AuthView
          initialMode={authMode}
          onLoginSuccess={handleLoginSuccess}
          onOpenTests={() => setShowTests(true)}
        />
        {showTests && (
          <Suspense fallback={null}>
            <TestsModal onClose={() => setShowTests(false)} />
          </Suspense>
        )}
      </>
    );
  }

  // Force password change for accounts with a temporary credential
  if (currentUser.mustChangePassword) {
    return (
      <>
        {renderDbBanner()}
        <ChangePasswordView
          currentUser={currentUser}
          onPasswordChanged={handlePasswordChanged}
          onLogout={handleLogout}
        />
      </>
    );
  }

  return (
    <div className="min-h-screen bg-app-background text-stone-900 flex flex-col font-sans antialiased selection:bg-brand-600 selection:text-white">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-[70] focus:bg-white focus:text-brand-800 focus:px-4 focus:py-2 focus:rounded-lg focus:font-bold focus:text-xs"
      >
        Saltar al contenido principal
      </a>
      {apiRequestActive && (
        <Progress aria-label="Procesando acción" className="pointer-events-none fixed inset-x-0 top-0 z-[80] h-1" value={apiBusy ? 72 : 35} />
      )}
      {renderDbBanner()}
      {/* Top Navbar */}
      <Navbar
        currentUser={currentUser}
        allUsers={allUsers}
        notifications={notifications}
        tutorings={tutorings}
        onSelectUser={handleLoginSuccess}
        onMarkRead={handleMarkNotificationRead}
        onMarkAllRead={handleMarkAllNotificationsRead}
        onSelectTutoring={(tut) => setSelectedTutoringDetail(tut)}
        onOpenRegister={() => setShowRegisterModal(true)}
        onOpenTests={() => setShowTests(true)}
        onOpenProfile={() => window.dispatchEvent(new Event('dashboard:open-profile'))}
        onLogout={handleLogout}
        onOpenAuth={(mode) => {
          setAuthMode(mode || 'login');
          setCurrentUser(null);
        }}
      />

      {/* Main Content Area */}
      <main id="main-content" className="w-full flex-1 px-4 py-6 sm:px-6 lg:px-8 2xl:px-10">
        {apiBusy && (
          <div
            role="status"
            aria-live="polite"
            className="mb-4 flex items-center gap-2 rounded-lg border border-brand-200 bg-white px-3 py-2 text-xs font-medium text-brand-800 shadow-xs"
          >
            <span
              aria-hidden="true"
              className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-brand-600 border-t-transparent"
            />
            Procesando tu solicitud…
          </div>
        )}
        {currentUser.role === UserRole.STUDENT && (
          <Suspense
            fallback={
              <div role="status" aria-label="Cargando panel estudiantil" className="space-y-4 rounded-xl border border-stone-200 bg-stone-50 p-5">
                <Skeleton width="36%" height="1.5rem" />
                <Skeleton width="100%" height="5rem" />
                <Skeleton width="100%" height="5rem" />
              </div>
            }
          >
            <StudentDashboard
              currentUser={currentUser}
              tutorings={tutorings}
              users={allUsers}
              subjects={subjects}
              schedules={schedules}
              availabilities={availabilities}
              onRefresh={scheduleRefreshData}
              onTutoringUpdated={updateTutoring}
              onParticipantWithdrawn={removeTutoringParticipant}
            />
          </Suspense>
        )}

        {currentUser.role === UserRole.TEACHER && (
          <Suspense
            fallback={
              <div role="status" aria-label="Cargando panel docente" className="space-y-4 rounded-xl border border-stone-200 bg-stone-50 p-5">
                <Skeleton width="36%" height="1.5rem" />
                <Skeleton width="100%" height="5rem" />
                <Skeleton width="100%" height="5rem" />
              </div>
            }
          >
            <TeacherDashboard
              currentUser={currentUser}
              tutorings={tutorings}
              availabilities={availabilities}
              schedules={schedules}
              subjects={subjects}
              students={allUsers}
              onRefresh={scheduleRefreshData}
              onTutoringUpdated={updateTutoring}
            />
          </Suspense>
        )}

        {currentUser.role === UserRole.ADMIN && (
          <Suspense
            fallback={
              <div role="status" aria-label="Cargando panel administrativo" className="space-y-4 rounded-xl border border-stone-200 bg-stone-50 p-5">
                <Skeleton width="36%" height="1.5rem" />
                <Skeleton width="100%" height="5rem" />
                <Skeleton width="100%" height="5rem" />
              </div>
            }
          >
            <AdminDashboard
              currentUser={currentUser}
              tutorings={tutorings}
              subjects={subjects}
              careers={careers}
              users={allUsers}
              binnacle={binnacle}
              schedules={schedules}
              sections={sections}
              onRefresh={scheduleRefreshData}
              onTutoringUpdated={updateTutoring}
              analytics={analytics}
              onOpenRegister={() => setShowRegisterModal(true)}
              onOpenTests={() => setShowTests(true)}
            />
          </Suspense>
        )}
      </main>

      {/* Footer institucional */}
      <footer className="mt-auto border-t border-stone-200 bg-white text-stone-600">
        <div className="mx-auto w-full max-w-[1600px] px-4 py-3 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 items-center gap-3 text-center sm:grid-cols-3 sm:gap-4">
            <div className="flex items-center justify-center gap-2.5 sm:justify-start">
              <img src="/logo-fet-verde.png" alt="FET" className="h-8 w-11 shrink-0 object-contain" />
              <div className="text-left">
                <p className="text-xs font-semibold leading-4 text-slate-900">Tutorías FET</p>
                <p className="text-[10px] leading-4 text-stone-500">Fundación Escuela Tecnológica de Neiva</p>
              </div>
            </div>

            <address className="not-italic text-[10px] leading-4 text-stone-600">
              <p><MapPin aria-hidden="true" className="mr-1 inline h-3 w-3 text-brand-700" />Kilómetro 12, vía Neiva – Rivera</p>
              <p>Calle 12 #5-59, Neiva, Huila</p>
            </address>

            <div className="text-[10px] leading-4 sm:text-right">
              <a href="mailto:gestiontutorias@fet.edu.co" className="inline-flex items-center gap-1.5 font-medium text-slate-700 transition-colors hover:text-brand-800 focus-visible:rounded-sm focus-visible:outline-2 focus-visible:outline-brand-700">
                <Mail aria-hidden="true" className="h-3 w-3 text-brand-700" />
                gestiontutorias@fet.edu.co
              </a>
              <p className="mt-0.5 flex items-center justify-center gap-1.5 text-stone-500 sm:justify-end">
                <Phone aria-hidden="true" className="h-3 w-3 text-brand-700" />
                6088674935 · (+57) 3223041567
              </p>
            </div>
          </div>

          <div className="mt-2 border-t border-stone-100 pt-2 text-center text-[10px] text-stone-500">
            © {new Date().getFullYear()} Fundación Escuela Tecnológica de Neiva - FET. Todos los derechos reservados.
          </div>
        </div>
      </footer>

      {/* MODALS */}
      {selectedTutoringDetail && (
        <Suspense fallback={null}>
          <TutoringDetailModal
            tutoring={selectedTutoringDetail}
            currentUser={currentUser}
            onClose={() => setSelectedTutoringDetail(null)}
            variant="notification"
          />
        </Suspense>
      )}

      {showRegisterModal && (
        <Suspense fallback={null}>
          <RegisterModal
            careers={careers}
            onClose={() => setShowRegisterModal(false)}
            onSuccess={scheduleRefreshData}
          />
        </Suspense>
      )}

      {showTests && (
        <Suspense fallback={null}>
          <TestsModal onClose={() => setShowTests(false)} />
        </Suspense>
      )}

    </div>
  );
}

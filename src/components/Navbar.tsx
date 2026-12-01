import React, { useEffect, useRef, useState } from 'react';
import { Notification, Tutoring, User } from '../core/types';
import { Bell, LogOut } from 'lucide-react';
import { NotificationDropdown } from './NotificationDropdown';
import { Badge, IconButton } from '@radix-ui/themes';
import { UserAvatar } from './UserAvatar';

interface NavbarProps {
  currentUser: User;
  allUsers: User[];
  notifications: Notification[];
  tutorings: Tutoring[];
  onSelectUser: (user: User) => void;
  onMarkRead: (id: string) => void;
  onMarkAllRead: () => void;
  onSelectTutoring: (tutoring: Tutoring) => void;
  onOpenRegister: () => void;
  onOpenTests: () => void;
  onOpenProfile: () => void;
  onLogout: () => void;
  onOpenAuth: (mode?: 'login' | 'register') => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  currentUser,
  notifications,
  tutorings,
  onMarkRead,
  onMarkAllRead,
  onSelectTutoring,
  onOpenProfile,
  onLogout,
}) => {
  const unreadCount = notifications.filter((n) => !n.isRead).length;
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const bellRef = useRef<HTMLButtonElement>(null);
  const profileMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!profileMenuOpen) return;
    const closeMenu = (event: PointerEvent) => {
      if (event.target instanceof Node && !profileMenuRef.current?.contains(event.target)) {
        setProfileMenuOpen(false);
      }
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setProfileMenuOpen(false);
    };
    document.addEventListener('pointerdown', closeMenu);
    document.addEventListener('keydown', closeOnEscape);
    return () => {
      document.removeEventListener('pointerdown', closeMenu);
      document.removeEventListener('keydown', closeOnEscape);
    };
  }, [profileMenuOpen]);

  const closeNotif = () => {
    setNotifOpen(false);
  };

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-stone-200 shadow-2xs">
      <div className="w-full px-4 sm:px-6 lg:px-8 2xl:px-10">
        <div className="flex min-h-16 flex-wrap items-center justify-between gap-x-4 gap-y-2 py-2 md:flex-nowrap md:py-0">
          {/* Brand */}
          <div className="order-1 ml-0 flex shrink-0 items-center gap-3 md:order-1 lg:order-none">
            <img
              src="/logo-fet-verde.png"
              alt="Logo de la Fundación Escuela Tecnológica"
              className="h-10 w-14 shrink-0 object-contain"
            />
            <div className="hidden min-w-0 md:block">
              <span className="whitespace-nowrap text-sm font-bold tracking-tight text-stone-900 sm:text-base">
                Agendamientos Tutorías FET
              </span>
              <p className="hidden text-[11px] text-stone-500 sm:block">
                Fundación Escuela Tecnológica (FET)
              </p>
            </div>
          </div>

          {/* Role navigation is portaled here from the active dashboard. */}
          <div
            id="dashboard-navigation-slot"
            className="order-3 min-w-0 basis-full lg:order-none lg:ml-1 lg:flex-1 lg:basis-0 lg:border-l lg:border-stone-300 lg:pl-3 [&>nav]:lg:ml-0 [&>nav]:lg:w-fit"
          />

          {/* Right Navigation: Current User Profile & Actions */}
          <div className="order-2 ml-auto flex w-auto min-w-0 shrink-0 items-center justify-start gap-2 md:order-3 md:gap-4 lg:order-none">
            <div className="flex shrink-0 items-center gap-2 sm:gap-3">
            {/* Notification button + anchored dropdown */}
            <div className="relative">
              <IconButton
                id="btn-open-notifications"
                ref={bellRef}
                onClick={() => setNotifOpen((v) => !v)}
                aria-expanded={notifOpen}
                aria-haspopup="dialog"
                aria-controls="notification-panel"
                aria-label={
                  unreadCount > 0 ? `Notificaciones, ${unreadCount} sin leer` : 'Notificaciones'
                }
                variant={notifOpen ? 'soft' : 'ghost'}
                color={notifOpen ? 'grass' : 'gray'}
                radius="large"
                className="relative !h-11 !w-11"
                title={
                  unreadCount > 0 ? `${unreadCount} notificaciones sin leer` : 'Notificaciones'
                }
              >
                <Bell aria-hidden="true" className="h-[18px] w-[18px]" />
                {unreadCount > 0 && (
                  <Badge
                    aria-hidden="true"
                    color="grass"
                    variant="solid"
                    radius="full"
                    className="absolute -right-1 -top-1 !min-w-[18px] !justify-center !border-2 !border-white !px-1 !text-[9px] !leading-none"
                  >
                    {unreadCount > 99 ? '99+' : unreadCount}
                  </Badge>
                )}
              </IconButton>
              {notifOpen && (
                <NotificationDropdown
                  notifications={notifications}
                  tutorings={tutorings}
                  onMarkRead={onMarkRead}
                  onMarkAllRead={onMarkAllRead}
                  onSelectTutoring={onSelectTutoring}
                  onClose={closeNotif}
                  triggerRef={bellRef}
                />
              )}
            </div>
            </div>
            <div ref={profileMenuRef} className="relative">
              <button
                type="button"
                aria-label={`Abrir menú de ${currentUser.fullName}`}
                aria-haspopup="menu"
                aria-expanded={profileMenuOpen}
                onClick={() => setProfileMenuOpen((open) => !open)}
                title={currentUser.fullName}
                className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-full transition duration-150 hover:scale-105 hover:ring-2 hover:ring-green-700/50 hover:ring-offset-2 active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-700"
              >
                <UserAvatar user={currentUser} size="sm" shape="circle" className="border border-stone-200" />
              </button>
              {profileMenuOpen && (
                <div role="menu" aria-label="Menú de usuario" className="absolute right-0 top-full z-50 mt-2 w-64 overflow-hidden rounded-xl border border-stone-200 bg-white py-1 text-slate-700 shadow-xl">
                  <div className="border-b border-stone-100 px-4 py-3">
                    <p className="truncate text-xs font-semibold uppercase text-slate-900">{currentUser.fullName}</p>
                    <p className="mt-1 truncate text-xs text-stone-500">{currentUser.email}</p>
                  </div>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setProfileMenuOpen(false);
                      onOpenProfile();
                    }}
                    className="flex min-h-10 w-full items-center px-4 text-left text-sm hover:bg-green-50 focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-green-700"
                  >
                    Mi perfil
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setProfileMenuOpen(false);
                      onLogout();
                    }}
                    className="flex min-h-10 w-full items-center gap-2 border-t border-stone-100 px-4 text-left text-sm text-red-700 hover:bg-red-50 focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-red-700"
                  >
                    <LogOut aria-hidden="true" className="h-3.5 w-3.5" />
                    Cerrar sesión
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </header>
  );
};

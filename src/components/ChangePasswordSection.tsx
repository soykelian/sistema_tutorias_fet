import React, { useEffect, useRef, useState } from 'react';
import { AlertCircle, CheckCircle2, KeyRound, X } from 'lucide-react';
import { ApiClient } from '../core/presentation/api-client';

export const ChangePasswordSection: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);

  const closeDialog = () => {
    setIsOpen(false);
    requestAnimationFrame(() => triggerRef.current?.focus());
  };

  useEffect(() => {
    if (!isOpen) return;
    dialogRef.current?.focus();
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !loading) closeDialog();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, loading]);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setSuccess(null);

    if (newPassword.trim().length < 10) {
      setError('La nueva contraseña debe tener al menos 10 caracteres.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('La nueva contraseña y su confirmación no coinciden.');
      return;
    }

    setLoading(true);
    try {
      const result = await ApiClient.changePassword(newPassword, confirmPassword, currentPassword);
      if (!result.success) {
        setError(result.error?.message || 'No se pudo actualizar la contraseña.');
        return;
      }

      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setSuccess('Tu contraseña se actualizó correctamente.');
    } catch {
      setError('Ocurrió un error al actualizar la contraseña. Inténtalo de nuevo.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <section aria-labelledby="change-password-title">
        <div className="mb-3 flex items-center gap-2 border-b border-stone-100 pb-3">
          <KeyRound aria-hidden="true" className="h-4 w-4 text-brand-700" />
          <div>
            <h3 id="change-password-title" className="text-sm font-semibold text-slate-900">
              Seguridad de la cuenta
            </h3>
            <p className="mt-0.5 text-xs text-stone-500">Cambia tu contraseña de acceso.</p>
          </div>
        </div>
        <button
          ref={triggerRef}
          type="button"
          aria-haspopup="dialog"
          aria-expanded={isOpen}
          onClick={() => {
            setError(null);
            setSuccess(null);
            setIsOpen(true);
          }}
          className="inline-flex min-h-11 w-full items-center justify-between gap-3 rounded-lg border border-stone-200 bg-white px-3.5 text-left text-sm font-medium text-slate-800 transition-colors hover:border-brand-300 hover:bg-brand-50/40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-700"
        >
          <span className="inline-flex items-center gap-2.5">
            <KeyRound aria-hidden="true" className="h-4 w-4 text-brand-700" />
            Cambiar contraseña
          </span>
          <span aria-hidden="true" className="text-xs text-stone-500">
            Abrir
          </span>
        </button>
      </section>

      {isOpen && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-slate-950/55 p-4 backdrop-blur-sm"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !loading) closeDialog();
          }}
        >
          <div
            ref={dialogRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="change-password-dialog-title"
            tabIndex={-1}
            className="my-auto w-full max-w-lg rounded-2xl border border-stone-200 bg-white shadow-2xl outline-none"
          >
            <div className="flex items-start justify-between gap-4 border-b border-stone-100 px-5 py-4 sm:px-6">
              <div className="flex items-start gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-brand-200 bg-brand-50 text-brand-700">
                  <KeyRound aria-hidden="true" className="h-5 w-5" />
                </span>
                <div>
                  <h2
                    id="change-password-dialog-title"
                    className="text-base font-semibold text-slate-900"
                  >
                    Cambiar contraseña
                  </h2>
                  <p className="mt-1 text-xs leading-relaxed text-stone-500">
                    Confirma tu contraseña actual y establece una nueva de al menos 10 caracteres.
                  </p>
                </div>
              </div>
              <button
                type="button"
                aria-label="Cerrar ventana de cambio de contraseña"
                onClick={closeDialog}
                disabled={loading}
                className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-stone-500 transition-colors hover:bg-stone-100 hover:text-slate-800 disabled:opacity-50"
              >
                <X aria-hidden="true" className="h-4 w-4" />
              </button>
            </div>

            <div className="p-5 sm:p-6">
              {error && (
                <div
                  role="alert"
                  className="mb-4 flex items-start gap-2 rounded-lg border border-danger-border bg-danger-soft p-3 text-xs text-danger"
                >
                  <AlertCircle aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{error}</span>
                </div>
              )}
              {success && (
                <div
                  role="status"
                  className="mb-4 flex items-center gap-2 rounded-lg border border-brand-200 bg-brand-50 p-3 text-xs font-medium text-brand-800"
                >
                  <CheckCircle2 aria-hidden="true" className="h-4 w-4 shrink-0" />
                  <span>{success}</span>
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-3.5">
                <label className="block text-xs font-medium text-slate-700">
                  Contraseña actual
                  <input
                    type="password"
                    autoComplete="current-password"
                    value={currentPassword}
                    onChange={(event) => setCurrentPassword(event.target.value)}
                    required
                    className="mt-1.5 min-h-11 w-full rounded-lg border border-stone-200 bg-white px-3 text-sm text-slate-900 outline-none transition focus:border-brand-600 focus:ring-2 focus:ring-brand-100"
                  />
                </label>
                <label className="block text-xs font-medium text-slate-700">
                  Nueva contraseña
                  <input
                    type="password"
                    autoComplete="new-password"
                    value={newPassword}
                    onChange={(event) => setNewPassword(event.target.value)}
                    minLength={10}
                    maxLength={100}
                    required
                    className="mt-1.5 min-h-11 w-full rounded-lg border border-stone-200 bg-white px-3 text-sm text-slate-900 outline-none transition focus:border-brand-600 focus:ring-2 focus:ring-brand-100"
                  />
                </label>
                <label className="block text-xs font-medium text-slate-700">
                  Confirmar nueva contraseña
                  <input
                    type="password"
                    autoComplete="new-password"
                    value={confirmPassword}
                    onChange={(event) => setConfirmPassword(event.target.value)}
                    minLength={10}
                    maxLength={100}
                    required
                    className="mt-1.5 min-h-11 w-full rounded-lg border border-stone-200 bg-white px-3 text-sm text-slate-900 outline-none transition focus:border-brand-600 focus:ring-2 focus:ring-brand-100"
                  />
                </label>
                <div className="flex flex-col-reverse gap-2 border-t border-stone-100 pt-4 sm:flex-row sm:justify-end">
                  <button
                    type="button"
                    onClick={closeDialog}
                    disabled={loading}
                    className="inline-flex min-h-11 items-center justify-center rounded-lg border border-stone-200 px-4 text-xs font-medium text-slate-700 transition-colors hover:bg-stone-50 disabled:opacity-50"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    disabled={loading}
                    className="inline-flex min-h-11 items-center justify-center rounded-lg bg-brand-700 px-4 text-xs font-semibold text-white transition-colors hover:bg-brand-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-700 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {loading ? 'Actualizando…' : 'Actualizar contraseña'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

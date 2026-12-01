import React from 'react';
import { TutoringStatus } from '../core/types';
import { Badge } from '@radix-ui/themes';

interface StatusBadgeProps {
  status: TutoringStatus;
  size?: 'sm' | 'md';
}

/**
 * Yafa-UI: estado como dot semántico 6px + texto neutro plano.
 * Sin cápsula, sin fondo tintado ni borde. El color solo está en el dot.
 * Se mantienen los ids para compatibilidad con tests.
 */
export const StatusBadge: React.FC<StatusBadgeProps> = ({ status, size = 'sm' }) => {
  const badge = (label: string, color: 'amber' | 'grass' | 'blue' | 'red' | 'gray') => (
    <Badge size={size} variant="soft" color={color} radius="full">
      {label}
    </Badge>
  );
  switch (status) {
    case TutoringStatus.PENDING:
      return (
        <span id="badge-status-pending">
          {badge('Pendiente', 'amber')}
        </span>
      );

    case TutoringStatus.APPROVED:
      return (
        <span id="badge-status-approved">
          {badge('Programada', 'grass')}
        </span>
      );

    case TutoringStatus.IN_PROGRESS:
      return (
        <span id="badge-status-inprogress">
          {badge('En Proceso', 'blue')}
        </span>
      );

    case TutoringStatus.COMPLETED:
      return (
        <span id="badge-status-completed">
          {badge('Finalizada', 'grass')}
        </span>
      );

    case TutoringStatus.CANCELLED:
      return (
        <span id="badge-status-cancelled">
          {badge('Cancelada', 'red')}
        </span>
      );

    default:
      return (
        <span id="badge-status-unknown">
          {badge('Desconocido', 'gray')}
        </span>
      );
  }
};

/** Muestra fechas de la interfaz con el formato numérico DD/MM/AAAA. */
export function formatDateLabel(value?: string | Date | null, fallback = ''): string {
  if (!value) return fallback;

  if (value instanceof Date) {
    if (Number.isNaN(value.getTime())) return fallback;
    return `${String(value.getDate()).padStart(2, '0')}/${String(value.getMonth() + 1).padStart(2, '0')}/${value.getFullYear()}`;
  }

  const dateOnly = value.trim().match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (dateOnly) return `${dateOnly[3]}/${dateOnly[2]}/${dateOnly[1]}`;

  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return fallback || value;
  return `${String(parsed.getDate()).padStart(2, '0')}/${String(parsed.getMonth() + 1).padStart(2, '0')}/${parsed.getFullYear()}`;
}

/** Formatea marcas de fecha/hora comunes de la aplicación para mostrarlas en la UI. */
export function formatDateTimeLabel(value?: string | null, fallback = ''): string {
  if (!value) return fallback;
  const normalized = value.trim();
  const iso = normalized.match(/^(\d{4}-\d{2}-\d{2})[T ](\d{1,2}:\d{2})(?::\d{2})?/);
  const dayFirst = normalized.match(/^(\d{2})[-/](\d{2})[-/](\d{4})\s+(\d{1,2}:\d{2}(?:\s*[ap]m?)?)/i);
  if (iso) return `${formatDateLabel(iso[1])} · ${formatScheduleLabel(iso[2])}`;
  if (dayFirst) {
    return `${dayFirst[1]}/${dayFirst[2]}/${dayFirst[3]} · ${formatScheduleLabel(dayFirst[4])}`;
  }
  return formatScheduleLabel(normalized) || fallback;
}

/** Normaliza fechas y horarios ISO/24 h incluidos en textos informativos. */
export function formatDateTimeText(value?: string | null): string {
  if (!value) return '';
  return value
    .replace(/\b(\d{4})-(\d{2})-(\d{2})\b/g, (_match, year: string, month: string, day: string) =>
      `${day}/${month}/${year}`
    )
    .replace(/\b(\d{1,2}):(\d{2})(?:\s*([ap])\.?\s*m\.?)?/gi, (_match, hourText: string, minuteText: string, meridiem?: string) =>
      formatScheduleLabel(`${hourText}:${minuteText}${meridiem ? ` ${meridiem}m` : ''}`)
    );
}

/** Muestra horarios almacenados como hora civil de 12 horas, incluidos rangos. */
export function formatScheduleLabel(label?: string | null): string {
  if (!label) return '';

  return label.replace(/\b(\d{1,2}):(\d{2})(?:\s*([ap])\.?\s*m\.?)?/gi, (_match, hourText: string, minuteText: string, meridiem?: string) => {
    const hour = Number(hourText);
    const minute = Number(minuteText);
    if (hour > 23 || minute > 59) return _match;

    if (meridiem) {
      const suffix = meridiem.toLowerCase() === 'a' ? 'a. m.' : 'p. m.';
      const normalizedHour = hour % 12 || 12;
      return `${normalizedHour}:${minuteText} ${suffix}`;
    }

    return new Intl.DateTimeFormat('es-CO', {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    }).format(new Date(2000, 0, 1, hour, minute));
  });
}

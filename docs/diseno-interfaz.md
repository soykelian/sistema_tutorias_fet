# Guía de diseño de la interfaz FET

Usar esta guía al crear o modificar tarjetas, cuadros de información y modales del sistema de tutorías. Mantener los datos y las acciones propios de cada rol; los cambios visuales no deben cambiar reglas de negocio.

## Identidad visual

- Interfaz clara, institucional y compacta, alineada con la identidad verde de FET.
- Usar superficies blancas sobre fondos neutros claros, texto azul oscuro y verde institucional para acciones primarias, iconos y selección activa.
- Usar bordes finos y neutros, radios amplios pero discretos y sombras suaves.
- Diferenciar estados con etiquetas de color suaves y texto legible. No depender solo del color para comunicar el estado.
- Mantener jerarquía clara: tema o título primero, contexto y personas después, metadatos en tamaño secundario.

## Tarjetas de tutoría

- Mantener tarjetas compactas y de altura contenida; evitar grandes espacios vacíos y tarjetas anidadas sin necesidad.
- Mantener el título del tema en una línea. Si no cabe, truncarlo con puntos suspensivos y conservar el texto completo accesible mediante `title` o el detalle.
- En las tarjetas de historial, mostrar completos los nombres de asignaturas y materias en una sola línea. Dar más espacio al título y, en vistas muy estrechas, permitir desplazamiento horizontal dentro del título sin recortarlo.
- Adaptar la ubicación de tipo y participantes al espacio: si caben junto al tema, mostrarlos en la misma línea; si el tema es largo, colocarlos en la siguiente línea sin expandir innecesariamente la tarjeta.
- Agrupar fecha y horario de forma consistente y reservar espacio para las acciones principales.
- Alinear entre tarjetas identificador, espacio/modalidad, estado y botones. Los textos variables deben poder truncarse sin empujar otros controles.
- En pantallas estrechas, apilar solo lo necesario; no permitir que botones o etiquetas se superpongan.

## Formularios de página

- Mantener formularios centrados y limitar su ancho a una medida legible (referencia: `max-w-4xl` para solicitudes de tutoría), en vez de estirar los campos por todo el viewport.
- Agrupar los campos relacionados en secciones compactas, con etiquetas cercanas, controles de altura moderada y columnas que se adapten al espacio disponible.
- En móvil, pasar a una columna; mantener ayuda y errores junto al campo correspondiente.
- Centrar también los contenidos principales de Inicio e Historial (referencia: `max-w-5xl`) y conservar filtros, resúmenes y tarjetas dentro del mismo eje visual.
- En el panel docente, mantener ese mismo ancho centrado en todas las secciones, incluidas programación, disponibilidad, asignaturas y perfil.

## Cuadros y diálogos de todo el sistema

- Todos los cuadros emergentes (detalles, confirmaciones, formularios, selectores de archivo y ayuda) comparten superficies blancas, borde neutro fino, esquinas redondeadas, sombra discreta y fondo oscurecido suave. Mantener el ancho según la tarea: compacto para información y confirmaciones, más amplio para formularios, medios o contenido que lo necesite.
- Usar `92vw` como límite responsive. Como referencia, el modal de tutoría usa ancho máximo de `26rem` (416 px) y alto máximo de `84vh`.
- Si el contenido supera el alto disponible, permitir desplazamiento sin cortar acciones esenciales. En cuadros con encabezado y pie fijos, el desplazamiento va en el cuerpo.
- Encabezado: título y contexto visibles, jerarquía compacta y botón para cerrar en una ubicación consistente. En detalles de tutoría, mostrar código y estado en la primera fila; debajo, tema destacado y asignatura como contexto secundario.
- Cuerpo con espacios verticales reducidos y bloques simples con borde sutil. Evitar tarjetas anidadas innecesarias.
- Mostrar nombres completos en cuadros de edición, detalle y gestión. Permitir que ocupen varias líneas; truncar con puntos suspensivos solo identificadores y textos secundarios, no nombres de personas.
- Mostrar fecha en formato numérico `DD/MM/AAAA`; presentar horario en una línea.
- Usar el mismo formato numérico `DD/MM/AAAA` y horario de 12 horas en todas las pantallas y roles del sistema, incluidas tarjetas, historiales, calendarios, perfiles, detalles y registros. Mantener los formatos de almacenamiento y envío de datos sin cambios.
- Distribuir Fecha, Horario y Modalidad en una misma fila cuando el ancho lo permita. Dar a Modalidad el espacio necesario para mostrar valores habituales como «Presencial · 101» o «Virtual · Enlace pendiente». Truncar solo valores largos de espacio y mantener el valor completo disponible en el detalle o el atributo `title`.
- Pie compacto: identificador truncado con `…` y botón pequeño para copiar el identificador completo cuando aplique; acciones principales y cierre alineados en una sola fila cuando quepan.
- Al cerrar y volver a abrir, reiniciar el indicador visual de copiado.
- En móvil, conservar el ancho dentro del viewport y permitir desplazamiento vertical interno. No cortar acciones esenciales.

## Comportamiento por rol

- Compartir estructura visual, pero conservar la lógica y las acciones actuales del rol: estudiante, docente y administrador.
- En vistas de estudiante, identificar claramente quién creó/convocó la tutoría, quién es el docente y quiénes participan; mostrar acciones de unirse o retirarse solo donde correspondan.
- En vistas docentes y administrativas, conservar las acciones de gestionar, aprobar, rechazar, iniciar, finalizar o administrar según los permisos existentes.
- No agregar acciones, permisos, cambios de estado ni datos ficticios como parte de una mejora visual.

## Componentes y alcance

- Reutilizar componentes y estilos existentes siempre que sea posible; evitar crear una variante visual por cada tutoría.
- Los valores largos o nuevos deben adaptarse automáticamente mediante reglas de truncado, distribución flexible y diseño responsive.
- Aplicar los patrones a registros presentes y futuros, sin condicionar el diseño a identificadores o contenido de tutorías específicas.

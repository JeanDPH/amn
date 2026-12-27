const formateadorFecha = new Intl.DateTimeFormat("es-ES", {
  day: "numeric",
  month: "short",
  year: "numeric",
});

export function formatearFecha(iso: string): string {
  const fecha = new Date(iso);
  if (Number.isNaN(fecha.getTime())) return "—";
  return formateadorFecha.format(fecha).replace(".", "");
}

export function fechaHoyLegible(): string {
  return formateadorFecha.format(new Date()).replace(".", "");
}

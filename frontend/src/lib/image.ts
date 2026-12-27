const TIPOS_PERMITIDOS = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
  "image/avif",
]);

const TAMANO_MAXIMO = 8 * 1024 * 1024; // 8 MB
const ANCHO_DESTINO = 420;
const ALTO_DESTINO = 560;

/**
 * Prepara la imagen para guardarla en localStorage:
 * 1) Valida tipo y tamaño.
 * 2) Recorta al centro con proporción 3:4.
 * 3) Redimensiona a 420×560 y la convierte a JPEG.
 *
 * El backend replica esta misma lógica con Pillow en POST /api/imagenes.
 */
export async function procesarImagen(file: File): Promise<string> {
  if (!TIPOS_PERMITIDOS.has(file.type)) {
    throw new Error("Formato no válido. Usa JPG, PNG, WEBP, GIF o AVIF.");
  }
  if (file.size > TAMANO_MAXIMO) {
    throw new Error("La imagen pesa demasiado. El máximo es 8 MB.");
  }

  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    throw new Error("No se pudo leer la imagen. Prueba con otro archivo.");
  }

  try {
    const origenAncho = bitmap.width;
    const origenAlto = bitmap.height;
    const ratioDestino = ANCHO_DESTINO / ALTO_DESTINO;
    const ratioOrigen = origenAncho / origenAlto;

    let anchoRecorte = origenAncho;
    let altoRecorte = origenAlto;
    let origenX = 0;
    let origenY = 0;

    if (ratioOrigen > ratioDestino) {
      anchoRecorte = Math.round(origenAlto * ratioDestino);
      origenX = Math.round((origenAncho - anchoRecorte) / 2);
    } else {
      altoRecorte = Math.round(origenAncho / ratioDestino);
      origenY = Math.round((origenAlto - altoRecorte) / 2);
    }

    const canvas = document.createElement("canvas");
    canvas.width = ANCHO_DESTINO;
    canvas.height = ALTO_DESTINO;
    const contexto = canvas.getContext("2d");
    if (!contexto) {
      throw new Error("Tu navegador no permite procesar imágenes.");
    }

    // Fondo cálido por si la imagen original es PNG con transparencia.
    contexto.fillStyle = "#ebe4d8";
    contexto.fillRect(0, 0, ANCHO_DESTINO, ALTO_DESTINO);
    contexto.imageSmoothingEnabled = true;
    contexto.imageSmoothingQuality = "high";
    contexto.drawImage(
      bitmap,
      origenX,
      origenY,
      anchoRecorte,
      altoRecorte,
      0,
      0,
      ANCHO_DESTINO,
      ALTO_DESTINO,
    );

    const dataUrl = canvas.toDataURL("image/jpeg", 0.82);
    if (!dataUrl.startsWith("data:image/jpeg")) {
      throw new Error("No se pudo procesar la imagen.");
    }
    return dataUrl;
  } finally {
    bitmap.close();
  }
}

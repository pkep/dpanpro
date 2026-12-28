/**
 * Upload des photos client à la création d'une intervention.
 *
 * Principe : la préview base64 (`data:image/...`) est conservée **uniquement en
 * mémoire** pour l'UI (vignettes). À la soumission, on uploade les `File` vers
 * Storage et on ne persiste **que les URLs** — jamais la préview base64.
 */

export interface PreviewedPhoto {
  file: File;
  /** Data-URL base64 utilisée seulement pour l'aperçu (jamais persistée). */
  preview: string;
  name: string;
}

export const CLIENT_PHOTOS_BUCKET = 'interventions';
export const CLIENT_PHOTOS_TEMP_FOLDER = 'temp';

/**
 * Upload les photos sélectionnées et renvoie leurs URLs publiques.
 *
 * `upload` est injectable pour les tests (évite d'importer la factory).
 * En cas d'échec, l'erreur remonte : l'appelant décide d'annuler la création.
 */
export async function uploadInterventionPhotos(
  photos: { file: File }[],
  upload?: (files: File[]) => Promise<string[]>,
  folder: string = CLIENT_PHOTOS_TEMP_FOLDER,
): Promise<string[]> {
  if (photos.length === 0) return [];
  if (upload) return upload(photos.map((p) => p.file));
  return defaultUpload(photos.map((p) => p.file), folder);
}

async function defaultUpload(files: File[], folder = CLIENT_PHOTOS_TEMP_FOLDER): Promise<string[]> {
  const { services } = await import('@/services/factory');
  return services.storage.uploadFiles(CLIENT_PHOTOS_BUCKET, files, folder);
}

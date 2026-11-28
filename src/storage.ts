export interface OACollAsset {
  dataUrl?: string;
  mimeType?: string;
}

export interface OACollParsed {
  metadata?: {
    title?: string;
    artist?: string;
    album?: string;
    year?: number;
    genre?: string;
    durationSeconds?: number;
    lyrics?: string;
  };
  assets?: {
    cover?: OACollAsset;
    audio?: OACollAsset;
  };
  lyrics?: string;
  audioData?: string;
  coverImage?: string;
}

export function parseOAColl(rawContent: string) {
  try {
    const parsed: OACollParsed = JSON.parse(rawContent);

    const title = parsed.metadata?.title || 'Sin título';
    const artist = parsed.metadata?.artist || 'Artista desconocido';
    const album = parsed.metadata?.album;
    const year = parsed.metadata?.year;
    const genre = parsed.metadata?.genre;
    const durationSeconds = parsed.metadata?.durationSeconds;

    // Extracción tolerante adaptada a diferentes estructuras de .oacoll
    const audioData = parsed.assets?.audio?.dataUrl || parsed.audioData || '';
    const coverImage = parsed.assets?.cover?.dataUrl || parsed.coverImage || '';
    const lyrics = parsed.lyrics || parsed.metadata?.lyrics || '';

    return {
      title,
      artist,
      album,
      year,
      genre,
      durationSeconds,
      audioData,
      coverImage,
      lyrics
    };
  } catch (err) {
    console.error('Error al parsear el contenido del archivo .oacoll:', err);
    throw new Error('Formato de archivo .oacoll inválido.');
  }
}
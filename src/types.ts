export interface OACollAsset {
  mimeType: string;
  dataUrl: string;
}

export interface OACollFile {
  format: string;
  version: string;
  createdAt?: string;
  metadata: {
    id?: string;
    title: string;
    artist: string;
    album?: string;
    year?: number;
    genre?: string;
    durationSeconds?: number;
  };
  lyrics?: {
    hasLyrics: boolean;
    isSyncedLRC: boolean;
    content: string;
  };
  assets: {
    cover?: OACollAsset;
    audio?: OACollAsset;
  };
}

export interface SongRecord {
  id: string;
  title: string;
  artist: string;
  album?: string;
  coverImage: string;
  audioData: string;
  lyrics?: string;
  isFavorite: boolean;
  addedAt: number;
}

export interface Playlist {
  id: string;
  name: string;
  songIds: string[];
}
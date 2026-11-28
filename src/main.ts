
import { open, ask } from '@tauri-apps/plugin-dialog';
import { readTextFile } from '@tauri-apps/plugin-fs';
import { Store } from '@tauri-apps/plugin-store';
import { SongRecord, Playlist } from './types';

let songs: SongRecord[] = [];
let playlists: Playlist[] = [];
let currentSong: SongRecord | null = null;
let currentQueue: SongRecord[] = [];
let currentIndex: number = 0;
let currentView: 'library' | 'favorites' | { playlistId: string } = 'library';

let isShuffle = false;
let isLoop = false;
const audioElement = new Audio();

let store: Store | null = null;

// Comprobar si la vista actual corresponde a una playlist
function isPlaylistView(
  view: typeof currentView
): view is { playlistId: string } {
  return typeof view === 'object' && view !== null && 'playlistId' in view;
}

// Inicializar y cargar el almacén persistente de Tauri
async function initStore() {
  try {
    store = await Store.load('store.json');

    const savedSongs = await store.get<SongRecord[]>('oacoll_songs');
    if (savedSongs) songs = savedSongs;

    const savedPlaylists = await store.get<Playlist[]>('oacoll_playlists');
    if (savedPlaylists) playlists = savedPlaylists;

    console.log('📂 Datos cargados desde el disco correctamente:', {
      songs: songs.length,
      playlists: playlists.length
    });
  } catch (err) {
    console.error('Error al inicializar el store de Tauri:', err);
  }
}

// Guardar datos en el disco de forma persistente
async function saveData() {
  if (!store) return;

  try {
    await store.set('oacoll_songs', songs);
    await store.set('oacoll_playlists', playlists);
    await store.save();
    console.log('💾 Datos guardados en el disco correctamente.');
  } catch (err) {
    console.error('Error al guardar datos en el store:', err);
  }
}

document.addEventListener('DOMContentLoaded', async () => {
  await initStore();

  const importBtn = document.getElementById('import-btn') as HTMLButtonElement;
  const songsGrid = document.getElementById('songs-grid') as HTMLDivElement;
  const playPauseBtn = document.getElementById('play-pause-btn') as HTMLButtonElement;
  const prevBtn = document.getElementById('prev-btn') as HTMLButtonElement;
  const nextBtn = document.getElementById('next-btn') as HTMLButtonElement;
  const shuffleBtn = document.createElement('button');
  const loopBtn = document.createElement('button');

  const playerCover = document.getElementById('player-cover') as HTMLImageElement;
  const playerTitle = document.getElementById('player-title') as HTMLHeadingElement;
  const playerArtist = document.getElementById('player-artist') as HTMLParagraphElement;
  const seekBar = document.getElementById('seek-bar') as HTMLInputElement;
  const volumeSlider = document.getElementById('volume-slider') as HTMLInputElement;
  const currentTimeEl = document.getElementById('current-time') as HTMLSpanElement;
  const totalDurationEl = document.getElementById('total-duration') as HTMLSpanElement;
  const pageTitle = document.getElementById('page-title') as HTMLHeadingElement;

  const navLibrary = document.getElementById('nav-library') as HTMLButtonElement;
  const navFavorites = document.getElementById('nav-favorites') as HTMLButtonElement;
  const createPlaylistBtn = document.getElementById('create-playlist-btn') as HTMLButtonElement;
  const playlistsList = document.getElementById('playlists-list') as HTMLUListElement;

  // Insertar controles de Shuffle y Loop
  const controlButtonsContainer = document.querySelector('.control-buttons');

  if (controlButtonsContainer) {
    shuffleBtn.textContent = '🔀';
    shuffleBtn.title = 'Aleatorio (Shuffle)';
    shuffleBtn.style.cssText =
      'background:none; border:none; cursor:pointer; font-size:1rem; color:#9ba1a6;';

    loopBtn.textContent = '🔁';
    loopBtn.title = 'Repetir (Loop)';
    loopBtn.style.cssText =
      'background:none; border:none; cursor:pointer; font-size:1rem; color:#9ba1a6;';

    controlButtonsContainer.prepend(shuffleBtn);
    controlButtonsContainer.appendChild(loopBtn);
  }

  function getDisplayedSongs(): SongRecord[] {
    if (currentView === 'favorites') {
      return songs.filter(s => s.isFavorite);
    }

    if (isPlaylistView(currentView)) {
      const playlistId = currentView.playlistId;
      const pl = playlists.find(p => p.id === playlistId);

      if (!pl) return [];

      return pl.songIds
        .map(id => songs.find(s => s.id === id))
        .filter(Boolean) as SongRecord[];
    }

    return songs;
  }

  function renderSongs() {
    if (!songsGrid) return;

    songsGrid.innerHTML = '';

    const displayedSongs = getDisplayedSongs();
    let viewHeaderHTML = '';

    if (currentView === 'favorites') {
      pageTitle.textContent = '⭐ Tus Favoritos';

      viewHeaderHTML = `
        <div style="grid-column: 1/-1; margin-bottom: 10px;">
          <button id="play-all-btn" style="background:#1ed760; color:#000; border:none; padding:10px 20px; border-radius:500px; font-weight:bold; cursor:pointer;">
            ▶ Reproducir todo
          </button>
        </div>
      `;
    } else if (isPlaylistView(currentView)) {
      const playlistId = currentView.playlistId;
      const pl = playlists.find(p => p.id === playlistId);

      pageTitle.textContent = pl ? `📁 ${pl.name}` : 'Playlist';

      viewHeaderHTML = `
        <div style="grid-column: 1/-1; display: flex; gap: 10px; margin-bottom: 10px; flex-wrap:wrap; align-items:center;">
          <button id="play-all-btn" style="background:#1ed760; color:#000; border:none; padding:10px 20px; border-radius:500px; font-weight:bold; cursor:pointer;">
            ▶ Reproducir todo
          </button>
          <button id="rename-playlist-btn" style="background:#222; color:#fff; border:1px solid #444; padding:8px 14px; border-radius:8px; cursor:pointer;">
            ✏️ Renombrar
          </button>
          <button id="delete-playlist-btn" style="background:#3a1111; color:#ff6b6b; border:1px solid #5a1a1a; padding:8px 14px; border-radius:8px; cursor:pointer;">
            🗑️ Eliminar
          </button>
        </div>
      `;
    } else {
      pageTitle.textContent = '🏠 Biblioteca';

      viewHeaderHTML = `
        <div style="grid-column: 1/-1; margin-bottom: 10px;">
          <button id="play-all-btn" style="background:#1ed760; color:#000; border:none; padding:10px 20px; border-radius:500px; font-weight:bold; cursor:pointer;">
            ▶ Reproducir todo
          </button>
        </div>
      `;
    }

    songsGrid.innerHTML += viewHeaderHTML;

    document.getElementById('play-all-btn')?.addEventListener('click', () => {
      if (displayedSongs.length > 0) {
        currentQueue = [...displayedSongs];
        currentIndex = 0;
        playSong(currentQueue[0]);
      }
    });

    // Eventos de administración de playlists
    if (isPlaylistView(currentView)) {
      const playlistId = currentView.playlistId;

      document.getElementById('rename-playlist-btn')?.addEventListener('click', async () => {
        const pl = playlists.find(p => p.id === playlistId);
        if (!pl) return;

        const newName = prompt('Nuevo nombre para la playlist:', pl.name);

        if (newName && newName.trim()) {
          pl.name = newName.trim();

          await saveData();
          renderPlaylists();
          renderSongs();
        }
      });

      document.getElementById('delete-playlist-btn')?.addEventListener('click', async () => {
        const userConfirmed = await ask(
          '¿Estás seguro de eliminar esta playlist?',
          { title: 'Open Audio Collection' }
        );

        if (!userConfirmed) return;

        playlists = playlists.filter(p => p.id !== playlistId);

        currentView = 'library';
        setActiveNav(navLibrary);

        await saveData();
        renderPlaylists();
        renderSongs();
      });
    }

    if (displayedSongs.length === 0) {
      songsGrid.innerHTML += `
        <div class="empty-state" style="grid-column: 1/-1;">
          <p>No hay canciones aquí todavía. Importa archivos .oacoll o añade pistas a esta sección.</p>
        </div>
      `;

      renderPlaylists();
      return;
    }

    displayedSongs.forEach((song) => {
      const card = document.createElement('div');
      card.className = 'song-card';

      let playlistOptionsHTML = '';

      if (isPlaylistView(currentView)) {
        playlistOptionsHTML = `
          <button class="remove-from-pl" title="Quitar de playlist" style="background:none; border:none; cursor:pointer; font-size:0.9rem; color:#ff6b6b;">
            ➖
          </button>
        `;
      } else {
        playlistOptionsHTML = `
          <select class="add-to-pl-select" style="background:#222; color:#fff; border:1px solid #444; border-radius:4px; font-size:0.7rem; padding:2px;">
            <option value="">➕ Añadir a...</option>
        `;

        playlists.forEach(pl => {
          playlistOptionsHTML += `<option value="${pl.id}">${pl.name}</option>`;
        });

        playlistOptionsHTML += '</select>';
      }

      card.innerHTML = `
        <div class="card-image-wrapper">
          <img src="${song.coverImage || ''}" alt="${song.title}" />
        </div>

        <div class="song-info">
          <div class="song-details" style="cursor:pointer; flex:1; overflow:hidden;">
            <h3 style="font-size:0.9rem; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">
              ${song.title}
            </h3>
            <p style="font-size:0.75rem; color:#9ba1a6; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">
              ${song.artist}
            </p>
          </div>

          <div style="display:flex; gap:6px; align-items:center;">
            ${playlistOptionsHTML}

            <button class="fav-card-btn ${song.isFavorite ? 'active' : ''}" title="Favorito" style="background:none; border:none; cursor:pointer; font-size:1.1rem; color:${song.isFavorite ? '#1ed760' : '#9ba1a6'};">
              ${song.isFavorite ? '★' : '☆'}
            </button>

            ${!isPlaylistView(currentView)
              ? `<button class="delete-song-btn" title="Eliminar de biblioteca" style="background:none; border:none; cursor:pointer; font-size:0.9rem; color:#ff6b6b;">✕</button>`
              : ''
            }
          </div>
        </div>
      `;

      card.querySelector('.song-details')!.addEventListener('click', () => {
        currentQueue = [...displayedSongs];
        currentIndex = currentQueue.findIndex(s => s.id === song.id);
        playSong(song);
      });

      card.querySelector('img')!.addEventListener('click', () => {
        currentQueue = [...displayedSongs];
        currentIndex = currentQueue.findIndex(s => s.id === song.id);
        playSong(song);
      });

      // Quitar canción de una playlist
      if (isPlaylistView(currentView)) {
        const playlistId = currentView.playlistId;

        card.querySelector('.remove-from-pl')?.addEventListener('click', async (e) => {
          e.stopPropagation();

          const pl = playlists.find(p => p.id === playlistId);

          if (pl) {
            pl.songIds = pl.songIds.filter(id => id !== song.id);

            await saveData();
            renderSongs();
          }
        });
      } else {
        // Añadir canción a una playlist
        const select = card.querySelector('.add-to-pl-select') as HTMLSelectElement;

        select?.addEventListener('change', async (e) => {
          e.stopPropagation();

          const playlistId = select.value;

          if (playlistId) {
            const pl = playlists.find(p => p.id === playlistId);

            if (pl && !pl.songIds.includes(song.id)) {
              pl.songIds.push(song.id);

              await saveData();
              alert(`¡Añadida a ${pl.name}!`);
            }
          }

          select.value = '';
        });
      }

      // Favoritos
      card.querySelector('.fav-card-btn')!.addEventListener('click', async (e) => {
        e.stopPropagation();

        song.isFavorite = !song.isFavorite;

        await saveData();
        renderSongs();
      });

      // Eliminar canción de la biblioteca
      card.querySelector('.delete-song-btn')?.addEventListener('click', async (e) => {
        e.stopPropagation();

        const userConfirmed = await ask(
          `¿Estás seguro de eliminar "${song.title}" de tu biblioteca?`,
          { title: 'Open Audio Collection' }
        );

        if (!userConfirmed) return;

        songs = songs.filter(s => s.id !== song.id);

        playlists.forEach(pl => {
          pl.songIds = pl.songIds.filter(id => id !== song.id);
        });

        await saveData();
        renderSongs();
      });

      songsGrid.appendChild(card);
    });

    renderPlaylists();
  }

  function renderPlaylists() {
    if (!playlistsList) return;

    playlistsList.innerHTML = '';

    playlists.forEach(pl => {
      const li = document.createElement('li');
      const btn = document.createElement('button');

      btn.textContent = `📁 ${pl.name}`;

      if (isPlaylistView(currentView) && currentView.playlistId === pl.id) {
        btn.classList.add('active');
      }

      btn.addEventListener('click', () => {
        currentView = { playlistId: pl.id };
        setActiveNav(null);
        renderSongs();
      });

      li.appendChild(btn);
      playlistsList.appendChild(li);
    });
  }

  function setActiveNav(activeBtn: HTMLElement | null) {
    navLibrary.classList.remove('active');
    navFavorites.classList.remove('active');

    if (activeBtn) activeBtn.classList.add('active');

    renderPlaylists();
  }

  navLibrary.addEventListener('click', () => {
    currentView = 'library';

    setActiveNav(navLibrary);
    renderSongs();
  });

  navFavorites.addEventListener('click', () => {
    currentView = 'favorites';

    setActiveNav(navFavorites);
    renderSongs();
  });

  // Crear playlist
  createPlaylistBtn.addEventListener('click', async () => {
    const name = prompt('Nombre de la nueva playlist:');

    if (name && name.trim()) {
      const newPlaylist: Playlist = {
        id: crypto.randomUUID(),
        name: name.trim(),
        songIds: []
      };

      playlists.push(newPlaylist);

      await saveData();
      renderPlaylists();

      currentView = { playlistId: newPlaylist.id };
      renderSongs();
    }
  });

  // Reproducción
  function playSong(song: SongRecord) {
    currentSong = song;

    audioElement.src = song.audioData;
    audioElement.play().catch((err) => {
      console.error('Error al reproducir audio:', err);
    });

    if (playPauseBtn) playPauseBtn.textContent = '⏸';
    if (playerTitle) playerTitle.textContent = song.title;
    if (playerArtist) playerArtist.textContent = song.artist;
    if (playerCover) playerCover.src = song.coverImage || '';
  }

  function playNext() {
    if (currentQueue.length === 0) return;

    if (isShuffle) {
      currentIndex = Math.floor(Math.random() * currentQueue.length);
    } else {
      currentIndex = (currentIndex + 1) % currentQueue.length;
    }

    playSong(currentQueue[currentIndex]);
  }

  function playPrev() {
    if (currentQueue.length === 0) return;

    currentIndex = (currentIndex - 1 + currentQueue.length) % currentQueue.length;
    playSong(currentQueue[currentIndex]);
  }

  playPauseBtn.addEventListener('click', () => {
    if (!currentSong) return;

    if (audioElement.paused) {
      audioElement.play();
      playPauseBtn.textContent = '⏸';
    } else {
      audioElement.pause();
      playPauseBtn.textContent = '▶';
    }
  });

  nextBtn.addEventListener('click', playNext);
  prevBtn.addEventListener('click', playPrev);

  // Shuffle
  shuffleBtn.addEventListener('click', () => {
    isShuffle = !isShuffle;
    shuffleBtn.style.color = isShuffle ? '#1ed760' : '#9ba1a6';
  });

  // Loop
  loopBtn.addEventListener('click', () => {
    isLoop = !isLoop;
    loopBtn.style.color = isLoop ? '#1ed760' : '#9ba1a6';
  });

  audioElement.addEventListener('ended', () => {
    if (isLoop && currentSong) {
      audioElement.play();
    } else {
      playNext();
    }
  });

  // Volumen
  volumeSlider.addEventListener('input', () => {
    audioElement.volume = parseFloat(volumeSlider.value);
  });

  // Progreso de reproducción
  audioElement.addEventListener('timeupdate', () => {
    if (audioElement.duration && seekBar) {
      const progress = (audioElement.currentTime / audioElement.duration) * 100;

      seekBar.value = progress.toString();

      if (currentTimeEl) {
        currentTimeEl.textContent = formatTime(audioElement.currentTime);
      }

      if (totalDurationEl) {
        totalDurationEl.textContent = formatTime(audioElement.duration);
      }
    }
  });

  seekBar.addEventListener('input', () => {
    if (audioElement.duration) {
      const time = (parseFloat(seekBar.value) / 100) * audioElement.duration;
      audioElement.currentTime = time;
    }
  });

  function formatTime(seconds: number): string {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);

    return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
  }

  // Importar archivos .oacoll
  importBtn.addEventListener('click', async () => {
    try {
      const selected = await open({
        multiple: true,
        filters: [
          {
            name: 'Open Audio Collection',
            extensions: ['oacoll']
          }
        ]
      });

      if (!selected) return;

      const paths = Array.isArray(selected) ? selected : [selected];
      const importedSongs: SongRecord[] = [];

      for (const filePath of paths) {
        try {
          const content = await readTextFile(filePath);
          const parsed = JSON.parse(content);

          const title = parsed.metadata?.title || parsed.title || 'Sin título';
          const artist = parsed.metadata?.artist || parsed.artist || 'Artista desconocido';
          const album = parsed.metadata?.album || parsed.album;

          const audioData =
            parsed.assets?.audio?.dataUrl ||
            parsed.assets?.audioData ||
            parsed.audioData;

          const coverImage =
            parsed.assets?.cover?.dataUrl ||
            parsed.assets?.coverImage ||
            parsed.coverImage ||
            '';

          const lyrics =
            parsed.lyrics?.content ||
            parsed.lyrics ||
            parsed.metadata?.lyrics;

          if (audioData) {
            importedSongs.push({
              id: parsed.metadata?.id || crypto.randomUUID(),
              title,
              artist,
              album,
              coverImage,
              audioData,
              lyrics: typeof lyrics === 'string' ? lyrics : undefined,
              isFavorite: false,
              addedAt: Date.now()
            });
          }
        } catch (err) {
          console.error(`Error leyendo ${filePath}:`, err);
        }
      }

      if (importedSongs.length > 0) {
        songs = [...songs, ...importedSongs];

        await saveData();
        renderSongs();

        if (!currentSong) {
          currentQueue = [...songs];
          currentIndex = 0;
          playSong(importedSongs[0]);
        }
      }
    } catch (error) {
      console.error('Error al abrir diálogo:', error);
    }
  });

  renderSongs();
  renderPlaylists();
});

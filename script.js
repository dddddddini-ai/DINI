const menuButton = document.querySelector(".menu-toggle");
const navigation = document.querySelector(".nav");
menuButton.addEventListener("click", () => {
  const isOpen = navigation.classList.toggle("open");
  menuButton.setAttribute("aria-expanded", String(isOpen));
});
navigation.querySelectorAll("a").forEach(link => link.addEventListener("click", () => {
  navigation.classList.remove("open");
  menuButton.setAttribute("aria-expanded", "false");
}));
document.getElementById("year").textContent = new Date().getFullYear();

// Единый плейлист: одновременно может звучать только один трек.
const tracks = Array.from(document.querySelectorAll(".track-row audio"));
const rows = Array.from(document.querySelectorAll(".track-row"));
const status = document.getElementById("playlist-status");
const playlistBar = document.querySelector(".playlist-bar");
const playlistPlay = document.getElementById("playlist-play");
const playlistPrev = document.getElementById("playlist-prev");
const playlistNext = document.getElementById("playlist-next");
let currentIndex = -1;

function updatePlaylist(index) {
  currentIndex = index;
  rows.forEach((row, i) => {
    row.classList.toggle("is-current", i === index);
    if (i === index) row.setAttribute("aria-current", "true");
    else row.removeAttribute("aria-current");
  });
  if (status) {
    status.textContent = index < 0 ? "Готов к прослушиванию · " + tracks.length + " треков" :
      (index + 1) + " / " + tracks.length + " · " + rows[index].querySelector("h3").textContent;
  }
}
function stopAndReset(audio) {
  if (!audio) return;
  audio.pause();
  try { audio.currentTime = 0; } catch (_) {}
}
function pauseOthers(active) {
  tracks.forEach(audio => {
    if (audio !== active) stopAndReset(audio);
  });
}
function playTrack(index) {
  if (!tracks.length) return;
  const nextIndex = (index + tracks.length) % tracks.length;
  const audio = tracks[nextIndex];
  // При выборе другого трека предыдущий не должен сохранять старую позицию.
  if (currentIndex >= 0 && currentIndex !== nextIndex) stopAndReset(tracks[currentIndex]);
  pauseOthers(audio);
  updatePlaylist(nextIndex);
  audio.play().then(() => {
    playlistBar?.classList.add("is-playing");
    if (playlistPlay) playlistPlay.innerHTML = "Ⅱ <span>Пауза</span>";
  }).catch(() => {
    if (status) status.textContent = "Нажми ▶ на выбранном треке, чтобы начать";
  });
}
tracks.forEach((audio, index) => {
  audio.addEventListener("play", () => {
    pauseOthers(audio);
    updatePlaylist(index);
    playlistBar?.classList.add("is-playing");
    if (playlistPlay) playlistPlay.innerHTML = "Ⅱ <span>Пауза</span>";
  });
  audio.addEventListener("pause", () => {
    if (index === currentIndex && tracks.every(track => track.paused)) {
      playlistBar?.classList.remove("is-playing");
      if (playlistPlay) playlistPlay.innerHTML = "▶ <span>Продолжить</span>";
    }
  });
  audio.addEventListener("ended", () => {
    // После полного прослушивания возвращаем ползунок в начало.
    try { audio.currentTime = 0; } catch (_) {}
    if (index === currentIndex) {
      if (index < tracks.length - 1) playTrack(index + 1);
      else {
        playlistBar?.classList.remove("is-playing");
        if (playlistPlay) playlistPlay.innerHTML = "▶ <span>Слушать снова</span>";
        updatePlaylist(-1);
      }
    }
  });
});
playlistPlay?.addEventListener("click", () => {
  if (currentIndex >= 0 && !tracks[currentIndex].paused) {
    tracks[currentIndex].pause();
    return;
  }
  playTrack(currentIndex >= 0 ? currentIndex : 0);
});
playlistPrev?.addEventListener("click", () => playTrack(currentIndex > 0 ? currentIndex - 1 : 0));
playlistNext?.addEventListener("click", () => playTrack(currentIndex < 0 ? 0 : currentIndex + 1));

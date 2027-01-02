const menuButton = document.querySelector(".menu-toggle");
const navigation = document.querySelector(".nav");
menuButton?.addEventListener("click", () => {
  const isOpen = navigation?.classList.toggle("open") || false;
  menuButton.setAttribute("aria-expanded", String(isOpen));
});
navigation?.querySelectorAll("a").forEach(link => link.addEventListener("click", () => {
  navigation.classList.remove("open");
  menuButton?.setAttribute("aria-expanded", "false");
}));
const yearNode = document.getElementById("year");
if (yearNode) yearNode.textContent = new Date().getFullYear();

// Единый плейлист: одновременно может звучать только один трек.
const tracks = Array.from(document.querySelectorAll(".track-row audio"));
const rows = Array.from(document.querySelectorAll(".track-row"));
const status = document.getElementById("playlist-status");
const playlistBar = document.querySelector(".playlist-bar");
const playlistPlay = document.getElementById("playlist-play");
const playlistPrev = document.getElementById("playlist-prev");
const playlistNext = document.getElementById("playlist-next");
let repeatPlaylist = false;
let currentIndex = -1;

// Обработчик через делегирование: надёжно работает и при перестроении панели.
function renderRepeatMode() {
  const off = document.getElementById("playlist-repeat-off");
  const on = document.getElementById("playlist-repeat-on");
  if (off) {
    off.classList.toggle("is-selected", !repeatPlaylist);
    off.setAttribute("aria-pressed", String(!repeatPlaylist));
    off.setAttribute("aria-label", "Повтор плейлиста выключен");
  }
  if (on) {
    on.classList.toggle("is-selected", repeatPlaylist);
    on.setAttribute("aria-pressed", String(repeatPlaylist));
    on.setAttribute("aria-label", "Повтор плейлиста включён");
  }
}
document.addEventListener("click", event => {
  const button = event.target.closest("#playlist-repeat-off, #playlist-repeat-on");
  if (!button) return;
  event.preventDefault();
  repeatPlaylist = button.id === "playlist-repeat-on";
  renderRepeatMode();
  const liveStatus = document.getElementById("playlist-status");
  if (liveStatus) {
    const currentText = currentIndex < 0
      ? "Готов к прослушиванию · " + tracks.length + " треков"
      : (currentIndex + 1) + " / " + tracks.length + " · " + rows[currentIndex].querySelector("h3").textContent;
    liveStatus.textContent = currentText + (repeatPlaylist ? " · повтор ON" : " · повтор OFF");
  }
}, true);
renderRepeatMode();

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
      else if (repeatPlaylist) playTrack(0);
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


/* Ссылки для публикации отдельных треков */
const shareStyle = document.createElement("style");
shareStyle.textContent = `
.track-lyrics-toggle{display:inline-flex;align-items:center;justify-content:center;align-self:flex-start;margin-top:12px;min-width:76px;min-height:34px;padding:7px 13px;border:1px solid rgba(141,187,208,.55);background:rgba(141,187,208,.08);color:#dce9ef;font:700 10px "DM Sans",sans-serif;letter-spacing:1.8px;cursor:pointer;transition:background .2s,border-color .2s}
.track-lyrics-toggle:hover{background:rgba(141,187,208,.18);border-color:#b4d2df}
.track-lyrics{margin-top:12px;padding:18px 20px;background:rgba(4,15,25,.55);border-left:2px solid #8dbbd0;color:#dce9ef;white-space:pre-wrap;line-height:1.85}
.track-lyrics[hidden]{display:none}
.track-lyrics-placeholder{margin:0;color:#91a5b4;font-size:12px}
@media(max-width:760px){.track-lyrics{padding:14px;font-size:12px}.track-lyrics-toggle{min-height:32px;margin-top:10px}}

.track-share{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin-top:12px}
.track-share-label{font-size:9px;letter-spacing:1.5px;text-transform:uppercase;color:#91a5b4;margin-right:3px}
.track-share button,.track-share a{display:inline-flex;align-items:center;justify-content:center;gap:7px;min-height:34px;padding:7px 10px;border:1px solid rgba(220,233,239,.2);background:rgba(220,233,239,.04);color:#dce9ef;text-decoration:none;font:600 10px "DM Sans",sans-serif;cursor:pointer;transition:background .2s,border-color .2s}
.track-share button:hover,.track-share a:hover{background:rgba(141,187,208,.14);border-color:#8dbbd0}
.track-share .share-icon{width:17px;height:17px;display:block;fill:currentColor}
.track-share .share-copy{color:#dce9ef}
.track-share .share-vk{color:#9fc8e8}
.track-share .share-tg{color:#75c9e8}
.track-share .share-feedback{font-size:10px;color:#a9d7bd;min-width:1px}
@media(max-width:760px){.track-share{gap:6px;margin-top:9px}.track-share-label{width:100%;margin-bottom:1px}.track-share button,.track-share a{min-height:32px;padding:6px 8px;font-size:9px}.track-share .share-icon{width:16px;height:16px}}
`;
document.head.appendChild(shareStyle);

const trackLyrics = {
  "gaz-v-pol": `ГАЗ В ПОЛ

[Интро]
Сброс настроек! (Сброс... сброс...)
Холодный старт!
Минус лишний балласт —
Я выхожу из карт!

[Припев]
Ещё один год за спиной — в архив! (В архив!)
Ещё одна трасса вперёд — на разрыв! (На разрыв!)
Выжгли дотла всё, что тянет на дно,
Мне на чужие советы давно всё равно!

Ещё один год за спиной — в архив! (В архив!)
Ещё одна трасса вперёд — на разрыв! (На разрыв!)
Пульс на пределе, ни шагу назад —
Я забираю себе этот ледяной град!

[Куплет 1]
Ты думал, я сломаюсь и буду скулить? (Скулить!)
У меня в голове только план, как рулить!
Все ваши драмы — дешёвый контент,
Я удаляю вас в один момент.

Холодный экран, ноль входящих звонков,
Я сбил со своих запястий замки от оков.
Кто не успел — тот остался в пыли,
Мои корабли уже сдали мели!

[Бридж]
Тик-так... (Так... так...)
Время на ноль!

Я сам себе босс, я сам себе боль!
Никаких тормозов! Никаких стоп-слов!
К этой гонке на выживание каждый готов!

[Финальный припев]
Ещё один год за спиной — в архив! (В архив!)
Ещё одна трасса вперёд — на разрыв! (На разрыв!)
Выжгли дотла всё, что тянет на дно,
Мне на чужие советы давно всё равно!

Ещё один год за спиной — в архив! (В архив!)
Ещё одна трасса вперёд — на разрыв! (На разрыв!)
Пульс на пределе, ни шагу назад —
Я забираю себе этот ледяной град!

[Аутро]
Архив закрыт. Газ в пол.`
};

const trackSlugs = ["gaz-v-pol","pustota","ne-moy-gorod","nas-szhigayut-mosty","prosto-rastit-tebya","pustoy-bereg","pod-raznym-dozhdem","ya-voron","katis"];
const vkIcon = '<svg class="share-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M3.2 7.1c.2 5.1 2.8 9.8 8.1 9.8h.3v-3.1c1.9.2 3.3 1.5 4 3.1h3.3c-.7-2.5-2.5-4-3.7-4.6 1.2-.8 2.7-2.5 3.2-5.2h-3.1c-.5 2-1.9 3.8-3.7 4V7.1H8.5v7.1c-1.9-.5-3.8-3.4-3.9-7.1H3.2z"/></svg>';
const telegramIcon = '<svg class="share-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M21.5 4.2 18.3 20c-.2 1.1-.9 1.4-1.8.9l-5-3.7-2.4 2.3c-.3.3-.5.5-1 .5l.4-5.1 9.3-8.4c.4-.4-.1-.6-.6-.2L5.7 13.5.8 12c-1.1-.3-1.1-1 .2-1.5L20 3.1c.9-.3 1.7.2 1.5 1.1z"/></svg>';

rows.forEach((row, index) => {
  const title = row.querySelector("h3")?.textContent?.trim() || "Трек DINI";
  const audio = row.querySelector("audio");
  if (!audio) return;
  audio.setAttribute("controlsList", "nodownload noplaybackrate");
  audio.setAttribute("disableRemotePlayback", "");
  audio.setAttribute("draggable", "false");
  audio.addEventListener("contextmenu", event => event.preventDefault());
  audio.addEventListener("dragstart", event => event.preventDefault());

  const slug = trackSlugs[index] || ("track-" + (index + 1));
  // Отдельная ссылка на композицию: без якоря раздела, с явным указанием трека.
  const shareUrl = new URL(window.location.pathname, window.location.origin);
  shareUrl.searchParams.set("track", slug);
  shareUrl.searchParams.set("play", "1");
  const encodedUrl = encodeURIComponent(shareUrl.href);
  const encodedTitle = encodeURIComponent("DINI — " + title);
  const share = document.createElement("div");
  share.className = "track-share";
  share.setAttribute("aria-label", "Поделиться треком " + title);
  share.innerHTML = `
    <span class="track-share-label">Поделиться</span>
    <button class="share-copy" type="button" aria-label="Скопировать ссылку на трек">↗ Скопировать ссылку</button>
    <a class="share-vk" href="https://vk.com/share.php?url=${encodedUrl}&title=${encodedTitle}" target="_blank" rel="noopener noreferrer" aria-label="Поделиться в VK">${vkIcon}</a>
    <a class="share-tg" href="https://t.me/share/url?url=${encodedUrl}&text=${encodedTitle}" target="_blank" rel="noopener noreferrer" aria-label="Поделиться в Telegram">${telegramIcon}</a>
    <span class="share-feedback" role="status" aria-live="polite"></span>`;

  row.querySelector(".track-info").appendChild(share);

  // Кнопка раскрытия текста песни под конкретным треком.
  const lyrics = document.createElement("section");
  lyrics.className = "track-lyrics";
  lyrics.hidden = true;
  lyrics.setAttribute("aria-label", "Текст песни «" + title + "»");
  if (trackLyrics[slug]) {
    lyrics.textContent = trackLyrics[slug];
  } else {
    lyrics.innerHTML = '<p class="track-lyrics-placeholder">Текст этой песни пока не добавлен.</p>';
  }
  const lyricsButton = document.createElement("button");
  lyricsButton.type = "button";
  lyricsButton.className = "track-lyrics-toggle";
  lyricsButton.textContent = "TEXT";
  lyricsButton.setAttribute("aria-expanded", "false");
  lyricsButton.addEventListener("click", () => {
    const isOpen = !lyrics.hidden;
    lyrics.hidden = isOpen;
    lyricsButton.setAttribute("aria-expanded", String(!isOpen));
    lyricsButton.textContent = isOpen ? "TEXT" : "CLOSE TEXT";
  });
  row.querySelector(".track-info").appendChild(lyricsButton);
  row.querySelector(".track-info").appendChild(lyrics);

  share.querySelector(".share-copy").addEventListener("click", async () => {
    const feedback = share.querySelector(".share-feedback");
    try {
      await navigator.clipboard.writeText(shareUrl.href);
      feedback.textContent = "Ссылка скопирована";
    } catch (_) {
      const field = document.createElement("textarea");
      field.value = shareUrl.href;
      field.style.position = "fixed";
      field.style.opacity = "0";
      document.body.appendChild(field);
      field.select();
      const copied = document.execCommand("copy");
      field.remove();
      feedback.textContent = copied ? "Ссылка скопирована" : "Не удалось скопировать";
    }
    window.setTimeout(() => { feedback.textContent = ""; }, 2600);
  });
});

// Персональная ссылка открывает именно выбранную композицию.
const requestedParams = new URLSearchParams(window.location.search);
const requestedSlug = requestedParams.get("track");
const shouldPlayRequestedTrack = requestedParams.get("play") === "1";
if (requestedSlug) {
  const requestedIndex = trackSlugs.indexOf(requestedSlug);
  if (requestedIndex >= 0) {
    updatePlaylist(requestedIndex);
    const openRequestedTrack = () => {
      rows[requestedIndex].scrollIntoView({ behavior: "smooth", block: "center" });
      if (shouldPlayRequestedTrack) {
        // Браузер может запретить звук без жеста пользователя.
        // В этом случае выбранная песня остаётся на экране и доступна для запуска.
        window.setTimeout(() => playTrack(requestedIndex), 450);
      }
    };
    if (document.readyState === "complete") openRequestedTrack();
    else window.addEventListener("load", openRequestedTrack, { once: true });
  }
}


/* DINI — cinematic scroll reveals and subtle pointer depth */
(() => {
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const hero = document.querySelector(".hero");
  const heroPhoto = document.querySelector(".hero-photo");
  const heroCopy = document.querySelector(".hero-copy");
  if (!reduceMotion && hero && window.matchMedia("(pointer:fine)").matches) {
    let frame = 0;
    hero.addEventListener("pointermove", event => {
      if (frame) cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const rect = hero.getBoundingClientRect();
        const x = (event.clientX - rect.left) / rect.width - .5;
        const y = (event.clientY - rect.top) / rect.height - .5;
        hero.classList.add("is-pointer-active");
        if (heroPhoto) heroPhoto.style.transform = `scale(1.07) translate3d(${x * -13}px,${y * -10}px,0)`;
        if (heroCopy) heroCopy.style.transform = `translate3d(${x * 5}px,${y * 4}px,0)`;
      });
    }, {passive:true});
    hero.addEventListener("pointerleave", () => {
      hero.classList.remove("is-pointer-active");
      if (heroPhoto) heroPhoto.style.transform = "";
      if (heroCopy) heroCopy.style.transform = "";
    });
  }

  const revealItems = [
    ...document.querySelectorAll(".track-row"),
    ...document.querySelectorAll(".section-top,.section-heading,.about-layout,.contact h2,.contact>p,.contact-link")
  ];
  if (!reduceMotion && "IntersectionObserver" in window) {
    revealItems.forEach((item, index) => {
      item.classList.add(item.classList.contains("track-row") ? "motion-hidden" : "motion-hidden-block");
      item.style.transitionDelay = `${(index % 4) * 90}ms`;
    });
    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        entry.target.classList.remove("motion-hidden","motion-hidden-block");
        entry.target.classList.add(entry.target.classList.contains("track-row") ? "motion-visible" : "motion-visible-block");
        observer.unobserve(entry.target);
      });
    }, {threshold:.14,rootMargin:"0px 0px -45px 0px"});
    revealItems.forEach(item => observer.observe(item));
  }

  if (!reduceMotion && window.matchMedia("(pointer:fine)").matches) {
    document.querySelectorAll(".track-row").forEach(card => {
      card.addEventListener("pointermove", event => {
        if (card.classList.contains("motion-hidden")) return;
        const r = card.getBoundingClientRect();
        const px = (event.clientX-r.left)/r.width-.5;
        const py = (event.clientY-r.top)/r.height-.5;
        card.style.transform = `perspective(1100px) rotateY(${px*1.6}deg) rotateX(${py*-1.2}deg) translateY(-3px)`;
      });
      card.addEventListener("pointerleave", () => { card.style.transform = ""; });
    });
  }
})();

/* DINI — умеренный гибрид: киношная атмосфера, частицы и реакция на звук */
(() => {
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const hero = document.querySelector(".hero");
  const playlist = document.querySelector(".playlist-bar");
  if (!hero || !playlist) return;

  const style = document.createElement("style");
  style.textContent = `
    .dini-particles{position:absolute;inset:0;width:100%;height:100%;z-index:1;pointer-events:none;opacity:.72}
    .hero-copy,.hero-bottom{position:relative;z-index:2}
    .dini-visualizer{display:block;width:100%;height:46px;margin:12px 0 0;opacity:.82}
    .playlist-bar{position:relative;overflow:hidden}
    .playlist-bar:after{content:"";position:absolute;inset:0;pointer-events:none;background:linear-gradient(110deg,transparent 15%,rgba(141,187,208,.055) 50%,transparent 85%);transform:translateX(-100%);transition:transform 1.1s ease}
    .playlist-bar.is-playing:after{transform:translateX(100%)}
    .playlist-now,.playlist-controls{position:relative;z-index:1}
    @media(max-width:760px){.dini-visualizer{height:34px;margin-top:8px}.dini-particles{opacity:.5}}
    @media(prefers-reduced-motion:reduce){.dini-particles{display:none}.playlist-bar:after{display:none}}
  `;
  document.head.appendChild(style);

  // Тонкая пылевая/звёздная глубина в первом экране.
  const particles = document.createElement("canvas");
  particles.className = "dini-particles";
  particles.setAttribute("aria-hidden","true");
  hero.prepend(particles);
  const pctx = particles.getContext("2d");
  let dots = [], particleFrame = 0, width = 0, height = 0;
  const resizeParticles = () => {
    const rect = hero.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 1.6);
    width = rect.width; height = rect.height;
    particles.width = Math.round(width*dpr);
    particles.height = Math.round(height*dpr);
    pctx.setTransform(dpr,0,0,dpr,0,0);
    dots = Array.from({length:Math.max(24,Math.min(54,Math.round(width/24)))},() => ({
      x:Math.random()*width,y:Math.random()*height,
      r:.5+Math.random()*1.25,dx:(Math.random()-.5)*.16,dy:-.08-Math.random()*.16,
      a:.18+Math.random()*.42,phase:Math.random()*Math.PI*2
    }));
  };
  const drawParticles = t => {
    pctx.clearRect(0,0,width,height);
    dots.forEach((p,i) => {
      p.x += p.dx; p.y += p.dy;
      if(p.y < -5){p.y=height+5;p.x=Math.random()*width}
      if(p.x < -5) p.x=width+5;
      if(p.x > width+5) p.x=-5;
      const shimmer = .72 + Math.sin(t*.00055+p.phase)*.28;
      pctx.beginPath();pctx.arc(p.x,p.y,p.r,0,Math.PI*2);
      pctx.fillStyle="rgba(190,224,237,"+(p.a*shimmer)+")";pctx.fill();
      for(let j=i+1;j<dots.length;j++){
        const q=dots[j],dx=p.x-q.x,dy=p.y-q.y,dist=Math.hypot(dx,dy);
        if(dist<105){
          pctx.beginPath();pctx.moveTo(p.x,p.y);pctx.lineTo(q.x,q.y);
          pctx.strokeStyle="rgba(151,198,217,"+((1-dist/105)*.075)+")";
          pctx.lineWidth=.7;pctx.stroke();
        }
      }
    });
    if(!document.hidden && !reduceMotion) particleFrame=requestAnimationFrame(drawParticles);
  };
  if(!reduceMotion){
    resizeParticles();
    if("ResizeObserver" in window) new ResizeObserver(resizeParticles).observe(hero);
    else window.addEventListener("resize",resizeParticles,{passive:true});
    particleFrame=requestAnimationFrame(drawParticles);
    document.addEventListener("visibilitychange",()=>{
      if(document.hidden){cancelAnimationFrame(particleFrame)}
      else if(!reduceMotion) particleFrame=requestAnimationFrame(drawParticles);
    });
  }

  // Компактная iOS-подобная звуковая волна находится в панели каждого трека.
  const audioRows=new Map();
  document.querySelectorAll(".track-row audio").forEach(audio=>{
    const line=document.createElement("div");
    line.className="track-audio-line";
    const canvas=document.createElement("canvas");
    canvas.className="dini-visualizer";
    canvas.setAttribute("aria-hidden","true");
    audio.parentNode.insertBefore(line,audio);
    line.append(audio,canvas);
    audioRows.set(audio,{canvas,ctx:canvas.getContext("2d")});
  });
  const audioStyle=document.createElement("style");
  audioStyle.textContent=`
    .track-audio-line{display:flex;align-items:center;gap:14px;width:100%;margin:12px 0 2px;min-width:0}
    .track-audio-line audio{display:block;flex:1 1 72%;width:72%;min-width:0;height:38px}
    .dini-visualizer{display:block;flex:0 0 25%;width:25%;max-width:150px;height:34px;margin:0;opacity:.9}
    .track-row .track-info .track-audio-line{margin-top:8px}
    @media(max-width:760px){
      .track-audio-line{gap:7px;margin:8px 0 1px}
      .track-audio-line audio{flex-basis:68%;width:68%;height:34px}
      .dini-visualizer{flex-basis:29%;width:29%;height:27px;max-width:92px;margin:0}
    }
  `;
  document.head.appendChild(audioStyle);
  let audioContext=null,activeAnalyser=null,activeAudio=null,visualFrame=0;
  const audioNodes=new WeakMap();
  const resizeVisualizers=()=>{
    audioRows.forEach(({canvas,ctx})=>{
      const rect=canvas.getBoundingClientRect(),dpr=Math.min(window.devicePixelRatio||1,1.6);
      canvas.width=Math.max(1,Math.round(rect.width*dpr));
      canvas.height=Math.max(1,Math.round(rect.height*dpr));
      ctx.setTransform(dpr,0,0,dpr,0,0);
    });
  };
  resizeVisualizers();
  if("ResizeObserver" in window){
    const observer=new ResizeObserver(resizeVisualizers);
    audioRows.forEach(({canvas})=>observer.observe(canvas));
  }else window.addEventListener("resize",resizeVisualizers,{passive:true});
  const drawVisualizer=()=>{
    audioRows.forEach(({canvas,ctx},audio)=>{
      const w=canvas.clientWidth,h=canvas.clientHeight;
      if(!w||!h)return;
      ctx.clearRect(0,0,w,h);
      const count=Math.max(18,Math.min(34,Math.floor(w/4.2)));
      const gap=2.2,barW=(w-gap*(count-1))/count;
      let values=null;
      if(activeAudio===audio&&activeAnalyser){
        values=new Uint8Array(activeAnalyser.frequencyBinCount);
        activeAnalyser.getByteFrequencyData(values);
      }
      for(let i=0;i<count;i++){
        const sample=values?values[Math.floor(i*values.length/count)]/255:0;
        const idle=.10+Math.abs(Math.sin(i*.48+performance.now()*.0015))*.07;
        const level=activeAudio===audio&&!audio.paused?Math.max(.13,sample):idle*.45;
        const bh=Math.max(2.5,level*(h*.9)),x=i*(barW+gap),y=(h-bh)/2;
        ctx.fillStyle=activeAudio===audio&&!audio.paused
          ? "rgba(181,218,232,"+(.5+level*.48)+")"
          : "rgba(141,187,208,.25)";
        ctx.beginPath();
        ctx.roundRect(x,y,barW,bh,Math.min(barW/2,bh/2));
        ctx.fill();
      }
    });
    if(!document.hidden)visualFrame=requestAnimationFrame(drawVisualizer);
  };
  const startVisualizer=async audio=>{
    activeAudio=audio;
    try{
      const AudioContextClass=window.AudioContext||window.webkitAudioContext;
      if(!AudioContextClass)return;
      if(!audioContext)audioContext=new AudioContextClass();
      if(audioContext.state==="suspended")await audioContext.resume();
      let node=audioNodes.get(audio);
      if(!node){
        const source=audioContext.createMediaElementSource(audio);
        const analyser=audioContext.createAnalyser();
        analyser.fftSize=128;
        analyser.smoothingTimeConstant=.86;
        source.connect(analyser);
        analyser.connect(audioContext.destination);
        node={analyser};
        audioNodes.set(audio,node);
      }
      activeAnalyser=node.analyser;
    }catch(error){activeAnalyser=null}
  };
  document.querySelectorAll(".track-row audio").forEach(audio=>{
    audio.addEventListener("play",()=>startVisualizer(audio));
    audio.addEventListener("pause",()=>{
      if(activeAudio===audio){activeAudio=null;activeAnalyser=null}
    });
    audio.addEventListener("ended",()=>{
      if(activeAudio===audio){activeAudio=null;activeAnalyser=null}
    });
  });
  visualFrame=requestAnimationFrame(drawVisualizer);
  document.addEventListener("visibilitychange",()=>{
    if(document.hidden)cancelAnimationFrame(visualFrame);
    else visualFrame=requestAnimationFrame(drawVisualizer);
  });
})();

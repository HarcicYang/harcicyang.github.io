(function () {
    "use strict";

    const ui = {
        shell: document.getElementById("playerShell"),
        library: document.getElementById("library"),
        stage: document.getElementById("stage"),
        playlist: document.getElementById("playlist"),
        libraryCount: document.getElementById("libraryCount"),
        mobileLibraryButton: document.getElementById("mobileLibraryButton"),
        artwork: document.getElementById("artwork"),
        coverArt: document.getElementById("coverArt"),
        artworkNumber: document.getElementById("artworkNumber"),
        trackKicker: document.getElementById("trackKicker"),
        title: document.getElementById("title"),
        artist: document.getElementById("artist"),
        album: document.getElementById("album"),
        lyrics: document.getElementById("lyrics"),
        message: document.getElementById("message"),
        messageText: document.getElementById("messageText"),
        progress: document.getElementById("progress"),
        currentTime: document.getElementById("currentTime"),
        duration: document.getElementById("duration"),
        previous: document.getElementById("previousBtn"),
        next: document.getElementById("nextBtn"),
        playPause: document.getElementById("playPauseBtn")
    };

    const state = {
        playlist: [],
        currentIndex: -1,
        audio: null,
        isPlaying: false,
        loadSequence: 0,
        lyricLines: [],
        activeLyric: null,
        customUrl: false,
        usesCoverColor: false
    };

    const mobileQuery = window.matchMedia("(max-width: 768px)");
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const coverCache = new Map();

    function setMessage(text, kind) {
        ui.message.hidden = !text;
        ui.message.classList.toggle("is-loading", kind === "loading");
        ui.message.classList.toggle("is-error", kind === "error");
        ui.messageText.textContent = text || "";
    }

    function formatTime(seconds) {
        if (!Number.isFinite(seconds) || seconds < 0) return "0:00";
        const minutes = Math.floor(seconds / 60);
        const remainder = Math.floor(seconds % 60);
        return `${minutes}:${String(remainder).padStart(2, "0")}`;
    }

    function numberLabel(index) {
        return String(index + 1).padStart(2, "0");
    }

    function scrollToStage() {
        if (!mobileQuery.matches) return;
        requestAnimationFrame(() => {
            ui.shell.scrollTo({
                top: ui.stage.offsetTop,
                behavior: reducedMotion.matches ? "auto" : "smooth"
            });
        });
    }

    function scrollToLibrary() {
        if (!mobileQuery.matches) return;
        ui.shell.scrollTo({
            top: 0,
            behavior: reducedMotion.matches ? "auto" : "smooth"
        });
    }

    function renderPlaylist() {
        const fragment = document.createDocumentFragment();

        state.playlist.forEach((track, index) => {
            const item = document.createElement("li");
            item.className = "playlist-item";
            item.style.setProperty("--item-index", index);

            const button = document.createElement("button");
            button.type = "button";
            button.className = "track-button";
            button.dataset.index = String(index);
            button.setAttribute("aria-label", `选择 ${track.title}，${track.artist}`);

            const isActive = index === state.currentIndex;
            button.classList.toggle("is-active", isActive);
            if (isActive) button.setAttribute("aria-current", "true");

            const number = document.createElement("span");
            number.className = "track-number";
            number.textContent = numberLabel(index);

            const meta = document.createElement("span");
            meta.className = "playlist-meta";
            const title = document.createElement("strong");
            title.textContent = track.title;
            const artist = document.createElement("span");
            artist.textContent = track.artist || "未知艺术家";
            meta.append(title, artist);

            button.append(number, meta);
            button.addEventListener("click", () => selectTrack(index));
            item.append(button);
            fragment.append(item);
        });

        ui.playlist.replaceChildren(fragment);

        const activeItem = ui.playlist.querySelector(".track-button.is-active");
        if (activeItem) {
            requestAnimationFrame(() => {
                const item = activeItem.closest(".playlist-item");
                const target = item.offsetTop - (ui.playlist.clientHeight - item.offsetHeight) / 2;
                ui.playlist.scrollTo({ top: Math.max(0, target), behavior: "auto" });
            });
        }
    }

    function setLyricsPlaceholder(text) {
        const placeholder = document.createElement("p");
        placeholder.className = "lyrics-placeholder";
        placeholder.textContent = text;
        ui.lyrics.replaceChildren(placeholder);
        ui.lyrics.scrollTop = 0;
        state.lyricLines = [];
        state.activeLyric = null;
    }

    function resetTrackView(track, index) {
        const artist = track.artist || "未知艺术家";
        const album = track.album || "未收录专辑";

        ui.trackKicker.textContent = `SIDE A / TRACK ${numberLabel(index)}`;
        ui.artworkNumber.textContent = `NO. ${numberLabel(index)}`;
        ui.title.textContent = track.title || "未命名曲目";
        ui.artist.textContent = artist;
        ui.album.textContent = `专辑 / ${album}`;
        ui.currentTime.textContent = "0:00";
        ui.duration.textContent = "0:00";
        ui.progress.value = "0";
        ui.progress.disabled = true;
        ui.progress.style.setProperty("--fill", "0%");
        ui.playPause.disabled = true;
        ui.previous.disabled = state.playlist.length < 2;
        ui.next.disabled = state.playlist.length < 2;
        setLyricsPlaceholder("歌词正在路上…");
        ui.artwork.dataset.hasArt = "false";
        ui.coverArt.onload = null;
        ui.coverArt.onerror = null;
        ui.coverArt.removeAttribute("src");
        ui.coverArt.alt = "";
        document.title = `${track.title || "正在播放"} · Harcic 的歌单`;
    }

    function restoreSiteColors() {
        const root = document.documentElement;
        if (!state.usesCoverColor && !root.hasAttribute("data-cover-background")) return;
        state.usesCoverColor = false;
        root.removeAttribute("data-cover-background");
        if (window.RcitratColor) window.RcitratColor.restore();
        else if (typeof window.loadBg === "function") window.loadBg();
    }

    function coverColor(image) {
        const canvas = document.createElement("canvas");
        canvas.width = 28;
        canvas.height = 28;
        const context = canvas.getContext("2d", { willReadFrequently: true });
        if (!context) return null;

        context.drawImage(image, 0, 0, canvas.width, canvas.height);
        const pixels = context.getImageData(0, 0, canvas.width, canvas.height).data;
        let red = 0;
        let green = 0;
        let blue = 0;
        let count = 0;
        for (let index = 0; index < pixels.length; index += 16) {
            if (pixels[index + 3] < 160) continue;
            red += pixels[index];
            green += pixels[index + 1];
            blue += pixels[index + 2];
            count += 1;
        }
        if (!count) return null;
        return [red, green, blue].map((channel) => Math.round(channel / count));
    }

    function applyCoverVisual(image, coverUrl) {
        const root = document.documentElement;
        const safeUrl = coverUrl.replace(/["\\\r\n]/g, (character) => encodeURIComponent(character));
        root.style.setProperty("--bg-image", `url("${safeUrl}")`);
        root.setAttribute("data-cover-background", "true");

        if (!window.RcitratColor) return;
        const rgb = coverColor(image);
        if (!rgb) return;
        state.usesCoverColor = true;
        window.RcitratColor.setTransientPair(rgb, rgb);
    }

    function setPlaying(isPlaying) {
        state.isPlaying = Boolean(isPlaying && state.audio && !state.audio.paused);
        ui.shell.classList.toggle("is-playing", state.isPlaying);
        ui.playPause.classList.toggle("is-playing", state.isPlaying);
        ui.playPause.setAttribute("aria-label", state.isPlaying ? "暂停" : "播放");
        if ("mediaSession" in navigator) {
            navigator.mediaSession.playbackState = state.isPlaying ? "playing" : "paused";
        }
    }

    function updateProgress() {
        const audio = state.audio;
        if (!audio || !Number.isFinite(audio.duration) || audio.duration <= 0) return;

        const percentage = Math.min(100, Math.max(0, (audio.currentTime / audio.duration) * 100));
        ui.progress.value = String(percentage);
        ui.progress.style.setProperty("--fill", `${percentage}%`);
        ui.currentTime.textContent = formatTime(audio.currentTime);
        updateLyricHighlight(audio.currentTime);
    }

    function parseLyrics(source) {
        const result = [];
        const timestampPattern = /\[(\d{1,3}):(\d{2})(?:[.:](\d{1,3}))?\]/g;
        const metadataPattern = /^\[(ar|al|ti|by|offset|re|ve):/i;

        source.replace(/^\uFEFF/, "").split(/\r?\n/).forEach((rawLine) => {
            const line = rawLine.trim();
            if (!line || metadataPattern.test(line)) return;

            const times = [];
            const text = line.replace(timestampPattern, (_match, minutes, seconds, fraction) => {
                const decimal = fraction ? Number(`0.${fraction}`) : 0;
                times.push(Number(minutes) * 60 + Number(seconds) + decimal);
                return "";
            }).trim();

            if (!text) return;
            if (times.length === 0) {
                result.push({ time: null, text });
                return;
            }

            times.forEach((time) => result.push({ time, text }));
        });

        return result.sort((a, b) => {
            if (a.time === null && b.time === null) return 0;
            if (a.time === null) return -1;
            if (b.time === null) return 1;
            return a.time - b.time;
        });
    }

    function renderLyrics(lines) {
        if (lines.length === 0) {
            setLyricsPlaceholder("这首歌没有附带歌词，把注意力留给旋律。");
            return;
        }

        const fragment = document.createDocumentFragment();
        const timedLines = [];
        lines.forEach((line) => {
            const element = document.createElement("p");
            element.className = "lyrics-line";
            element.textContent = line.text;
            if (line.time !== null) {
                element.dataset.time = String(line.time);
                timedLines.push(element);
            }
            fragment.append(element);
        });

        ui.lyrics.replaceChildren(fragment);
        ui.lyrics.scrollTop = 0;
        state.lyricLines = timedLines;
        state.activeLyric = null;

    }

    function updateLyricHighlight(currentTime) {
        let current = null;
        for (let index = state.lyricLines.length - 1; index >= 0; index -= 1) {
            if (Number(state.lyricLines[index].dataset.time) <= currentTime) {
                current = state.lyricLines[index];
                break;
            }
        }

        if (current === state.activeLyric) return;
        if (state.activeLyric) state.activeLyric.classList.remove("is-active");
        if (current) {
            current.classList.add("is-active");
            const target = current.offsetTop - ui.lyrics.clientHeight / 2 + current.offsetHeight / 2;
            ui.lyrics.scrollTo({
                top: Math.max(0, target),
                behavior: reducedMotion.matches ? "auto" : "smooth"
            });
        }
        state.activeLyric = current;
    }

    async function loadLyrics(track, sequence) {
        if (!track.lyrics) {
            if (sequence === state.loadSequence) {
                setLyricsPlaceholder("这首歌没有附带歌词，把注意力留给旋律。");
            }
            return;
        }

        try {
            const response = await fetch(track.lyrics);
            if (!response.ok) throw new Error(`HTTP ${response.status}`);
            const lyrics = parseLyrics(await response.text());
            if (sequence === state.loadSequence) renderLyrics(lyrics);
        } catch (error) {
            console.warn("Lyrics could not be loaded:", error);
            if (sequence === state.loadSequence) {
                setLyricsPlaceholder("歌词没有加载出来，音频播放不受影响。");
            }
        }
    }

    function pictureUrl(picture) {
        const bytes = new Uint8Array(picture.data);
        let type = String(picture.format || "image/jpeg").toLowerCase();
        if (!type.includes("/")) type = `image/${type.replace("jpg", "jpeg")}`;
        return URL.createObjectURL(new Blob([bytes], { type }));
    }

    async function coverForTrack(track) {
        const key = track.url;
        if (coverCache.has(key)) return coverCache.get(key);

        const request = (async () => {
            if (track.cover) return track.cover;
            if (!window.jsmediatags) return null;

            const readTags = (source) => new Promise((resolve) => {
                window.jsmediatags.read(source, {
                    onSuccess(tag) {
                        const picture = tag.tags && tag.tags.picture;
                        resolve(picture ? pictureUrl(picture) : null);
                    },
                    onError() {
                        resolve(null);
                    }
                });
            });

            try {
                const response = await fetch(key, { method: "HEAD" });
                if (response.ok && /bytes/i.test(response.headers.get("accept-ranges") || "")) {
                    const cover = await readTags(key);
                    if (cover) return cover;
                }
            } catch {
                // Fall through to the full-file reader used by static servers without ranges.
            }

            try {
                const response = await fetch(key);
                if (!response.ok) return null;
                return await readTags(await response.blob());
            } catch {
                return null;
            }
        })();

        coverCache.set(key, request);
        return request;
    }

    async function loadArtwork(track, sequence) {
        const coverUrl = await coverForTrack(track);
        if (sequence !== state.loadSequence || !coverUrl) return;

        const image = new Image();
        image.onload = () => {
            if (sequence !== state.loadSequence) return;
            ui.coverArt.onload = null;
            ui.coverArt.onerror = () => {
                ui.artwork.dataset.hasArt = "false";
                ui.coverArt.alt = "";
            };
            ui.coverArt.src = coverUrl;
            ui.coverArt.alt = `${track.title} 的封面`;
            ui.artwork.dataset.hasArt = "true";
            applyCoverVisual(image, coverUrl);
            updateMediaSession(track, coverUrl);
        };
        image.src = coverUrl;
    }

    function updateMediaSession(track, artwork) {
        if (!("mediaSession" in navigator) || typeof MediaMetadata === "undefined") return;

        navigator.mediaSession.metadata = new MediaMetadata({
            title: track.title || "未命名曲目",
            artist: track.artist || "未知艺术家",
            album: track.album || "",
            artwork: artwork ? [{ src: artwork }] : []
        });
    }

    function setupAudioEvents(audio, sequence, autoplay) {
        let autoplayStarted = false;
        const isCurrent = () => audio === state.audio && sequence === state.loadSequence;

        audio.addEventListener("loadedmetadata", () => {
            if (!isCurrent()) return;
            ui.duration.textContent = formatTime(audio.duration);
            ui.playPause.disabled = false;
            ui.progress.disabled = false;
            setMessage("");
        });

        audio.addEventListener("canplay", () => {
            if (!isCurrent() || !autoplay || autoplayStarted) return;
            autoplayStarted = true;
            audio.play().catch((error) => {
                if (!isCurrent()) return;
                console.error("Playback could not start:", error);
                setPlaying(false);
                setMessage("浏览器没有允许自动续播，请点一下播放。", "error");
            });
        });

        audio.addEventListener("playing", () => {
            if (!isCurrent()) return;
            setPlaying(true);
            setMessage("");
        });

        audio.addEventListener("pause", () => {
            if (!isCurrent()) return;
            setPlaying(false);
        });

        audio.addEventListener("waiting", () => {
            if (!isCurrent() || audio.paused) return;
            setMessage("正在缓冲音频…", "loading");
        });

        audio.addEventListener("timeupdate", () => {
            if (isCurrent()) updateProgress();
        });

        audio.addEventListener("ended", () => {
            if (!isCurrent()) return;
            setPlaying(false);
            ui.progress.style.setProperty("--fill", "100%");
        });

        audio.addEventListener("error", () => {
            if (!isCurrent()) return;
            const code = audio.error ? `MEDIA_ERR_${audio.error.code}` : "未知错误";
            setPlaying(false);
            ui.playPause.disabled = true;
            ui.progress.disabled = true;
            setMessage(`音频加载失败（${code}）`, "error");
        });
    }

    function loadTrack(index, options) {
        const track = state.playlist[index];
        if (!track) return;

        const settings = options || {};
        const sequence = ++state.loadSequence;
        state.currentIndex = index;
        restoreSiteColors();

        if (state.audio) {
            const previousAudio = state.audio;
            state.audio = null;
            previousAudio.pause();
            previousAudio.removeAttribute("src");
            previousAudio.load();
        }

        resetTrackView(track, index);
        setPlaying(false);
        setMessage("正在加载音频…", "loading");
        updateMediaSession(track);

        const audio = new Audio();
        state.audio = audio;
        audio.preload = "metadata";
        setupAudioEvents(audio, sequence, Boolean(settings.autoplay));
        audio.src = track.url;
        audio.load();

        loadLyrics(track, sequence);
        loadArtwork(track, sequence);
    }

    function updateTrackQuery(index) {
        if (state.customUrl) return;
        const url = new URL(window.location.href);
        url.searchParams.set("index", String(index));
        window.history.replaceState(null, "", url);
    }

    function selectTrack(index, options) {
        const settings = options || {};
        if (index < 0 || index >= state.playlist.length) return;

        const wasPlaying = state.isPlaying;
        const alreadyLoaded = index === state.currentIndex && state.audio;
        if (!alreadyLoaded) {
            state.currentIndex = index;
            renderPlaylist();
            updateTrackQuery(index);
            loadTrack(index, {
                autoplay: settings.autoplay === undefined ? wasPlaying : settings.autoplay
            });
        }

        if (settings.scrollToPlayer !== false) scrollToStage();
    }

    function moveTrack(direction) {
        if (state.playlist.length === 0) return;
        const base = state.currentIndex < 0 ? (direction > 0 ? -1 : 0) : state.currentIndex;
        const next = (base + direction + state.playlist.length) % state.playlist.length;
        selectTrack(next, {
            autoplay: state.isPlaying,
            scrollToPlayer: false
        });
    }

    async function togglePlayback() {
        const audio = state.audio;
        if (!audio || ui.playPause.disabled) return;

        if (!audio.paused) {
            audio.pause();
            return;
        }

        setMessage("正在连接音频…", "loading");
        try {
            await audio.play();
        } catch (error) {
            console.error("Playback failed:", error);
            setPlaying(false);
            setMessage("播放没有启动，请再试一次。", "error");
        }
    }

    function readInitialRoute() {
        const params = new URLSearchParams(window.location.search);
        const customUrl = params.get("url");
        let index = Number.parseInt(params.get("index"), 10);

        if (customUrl) {
            try {
                const resolved = new URL(customUrl, window.location.href);
                if (resolved.protocol === "http:" || resolved.protocol === "https:") {
                    state.playlist.unshift({
                        url: resolved.href,
                        title: "来自链接的歌曲",
                        artist: "临时曲目",
                        album: "外部链接"
                    });
                    state.customUrl = true;
                    index = 0;
                }
            } catch {
                index = -1;
            }
        }

        return {
            index: Number.isInteger(index) && index >= 0 && index < state.playlist.length ? index : -1,
            requestedTrack: params.has("index") || state.customUrl
        };
    }

    function bindControls() {
        ui.playPause.addEventListener("click", togglePlayback);
        ui.previous.addEventListener("click", () => moveTrack(-1));
        ui.next.addEventListener("click", () => moveTrack(1));
        ui.mobileLibraryButton.addEventListener("click", scrollToLibrary);

        ui.progress.addEventListener("input", () => {
            const audio = state.audio;
            if (!audio || !Number.isFinite(audio.duration) || audio.duration <= 0) return;
            const percentage = Number(ui.progress.value);
            ui.progress.style.setProperty("--fill", `${percentage}%`);
            audio.currentTime = (percentage / 100) * audio.duration;
            ui.currentTime.textContent = formatTime(audio.currentTime);
            updateLyricHighlight(audio.currentTime);
        });

        document.addEventListener("keydown", (event) => {
            if (event.code !== "Space" || event.repeat) return;
            if (event.target.closest("button, a, input, textarea, select")) return;
            event.preventDefault();
            togglePlayback();
        });

        const onViewportChange = (event) => {
            if (!event.matches) ui.shell.scrollTo({ top: 0, behavior: "auto" });
        };
        if (mobileQuery.addEventListener) {
            mobileQuery.addEventListener("change", onViewportChange);
        } else {
            mobileQuery.addListener(onViewportChange);
        }

        if ("mediaSession" in navigator) {
            const setHandler = (name, handler) => {
                try {
                    navigator.mediaSession.setActionHandler(name, handler);
                } catch {
                    // Some browsers expose Media Session but only support part of it.
                }
            };
            setHandler("play", togglePlayback);
            setHandler("pause", togglePlayback);
            setHandler("previoustrack", () => moveTrack(-1));
            setHandler("nexttrack", () => moveTrack(1));
            setHandler("seekto", (details) => {
                if (!state.audio || typeof details.seekTime !== "number") return;
                state.audio.currentTime = details.seekTime;
            });
        }
    }

    async function init() {
        bindControls();

        try {
            const response = await fetch("./list.json");
            if (!response.ok) throw new Error(`HTTP ${response.status}`);
            const playlist = await response.json();
            if (!Array.isArray(playlist)) throw new Error("歌单格式不正确");

            state.playlist = playlist.filter((track) => track && track.url).map((track) => ({
                url: track.url,
                title: track.title || track.url.split("/").pop().replace(/\.[^.]+$/, ""),
                artist: track.artist || "未知艺术家",
                album: track.album || "未收录专辑",
                lyrics: track.lyrics || "",
                cover: track.cover || ""
            }));

            ui.libraryCount.textContent = `${numberLabel(state.playlist.length - 1)} 首`;
            if (state.playlist.length === 0) {
                setMessage("歌单里还没有歌曲。", "error");
                return;
            }

            const route = readInitialRoute();
            ui.libraryCount.textContent = `${String(state.playlist.length).padStart(2, "0")} 首`;

            if (route.index >= 0) {
                state.currentIndex = route.index;
                renderPlaylist();
                loadTrack(route.index, { autoplay: false });
                if (mobileQuery.matches && route.requestedTrack) scrollToStage();
            } else {
                state.currentIndex = mobileQuery.matches ? -1 : 0;
                renderPlaylist();
                if (state.currentIndex >= 0) loadTrack(state.currentIndex, { autoplay: false });
            }
        } catch (error) {
            console.error("Player initialization failed:", error);
            setMessage("歌单加载失败，请刷新页面再试。", "error");
        }
    }

    init();
})();

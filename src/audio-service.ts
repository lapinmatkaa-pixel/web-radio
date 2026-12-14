import Hls from 'hls.js';
import { ref } from 'vue';
import type { Ref } from 'vue';

export default class AudioService {
  public audio: HTMLAudioElement;
  public volume: Ref<number>;
  public paused: Ref<boolean>;
  public error: Ref<MediaError | null>;
  public waiting: Ref<boolean>;
  public duration: Ref<number>;
  public currentTime: Ref<number>;
  private hls: Hls | null = null;

  constructor() {
    this.audio = new Audio();
    this.audio.preload = 'none';
    this.audio.crossOrigin = 'anonymous';

    this.volume = ref(this.audio.volume);
    this.audio.onvolumechange = () => {
      this.volume.value = this.audio.volume;
    };

    this.waiting = ref(false);
    this.audio.onloadstart = () => {
      this.waiting.value = true;
    };
    this.audio.onwaiting = () => {
      this.waiting.value = true;
    };
    this.audio.oncanplay = () => {
      this.waiting.value = false;
    };
    this.audio.oncanplaythrough = () => {
      this.waiting.value = false;
    };

    this.paused = ref(this.audio.paused);
    this.audio.onpause = () => {
      this.paused.value = true;
      this.waiting.value = false;
    };
    this.audio.onplaying = () => {
      this.paused.value = false;
      this.waiting.value = false;
      this.error.value = null;
    };

    this.error = ref(this.audio.error);
    this.audio.onerror = () => {
      if (this.audio.crossOrigin) {
        const currentSrc = this.audio.src;
        this.audio.crossOrigin = null;
        this.audio.src = currentSrc;
        this.play();
        return;
      }
      this.error.value = this.audio.error;
      this.waiting.value = false;
    };
    this.audio.onplay = () => {
      this.error.value = null;
    };

    this.duration = ref(0);
    this.audio.onprogress = () => {
      if (this.audio.buffered.length > 0) {
        this.duration.value = this.audio.buffered.end(this.audio.buffered.length - 1);
      }
    };

    this.currentTime = ref(this.audio.currentTime);
    this.audio.ontimeupdate = () => {
      this.currentTime.value = this.audio.currentTime;
    };
  }

  private destroyHls() {
    if (this.hls) {
      this.hls.destroy();
      this.hls = null;
    }
  }

  public setSource(newValue: string) {
    this.audio.pause();
    this.destroyHls();

    const isHls = /\.m3u8(\?.*)?$/i.test(newValue);
    if (isHls && Hls.isSupported()) {
      this.hls = new Hls({
        enableWorker: true,
        lowLatencyMode: true,
        backBufferLength: 30,
      });
      this.hls.loadSource(newValue);
      this.hls.attachMedia(this.audio);
      this.hls.on(Hls.Events.ERROR, (_event, data) => {
        if (data.fatal) {
          if (data.type === Hls.ErrorTypes.NETWORK_ERROR) {
            this.hls?.startLoad();
          } else if (data.type === Hls.ErrorTypes.MEDIA_ERROR) {
            this.hls?.recoverMediaError();
          } else {
            this.destroyHls();
            this.waiting.value = false;
          }
        }
      });
      return;
    }

    this.audio.crossOrigin = 'anonymous';
    this.audio.src = newValue;
    this.audio.load();
  }

  public async play() {
    try {
      await this.audio.play();
    } catch (err) {
      this.waiting.value = false;
      this.paused.value = true;
      console.warn('[AudioService] Oynatma başlatılamadı:', err);
    }
  }

  public pause() {
    this.audio.pause();
    this.destroyHls();
    this.audio.removeAttribute('src');
    this.audio.load();
  }

  public load() {
    this.audio.load();
  }

  public setVolume(newValue: number) {
    this.audio.volume = Math.min(1, Math.max(0, newValue));
  }

  public changeCurrentTime(change: number) {
    if (Number.isFinite(this.audio.duration)) {
      this.audio.currentTime += change;
    }
  }
}

import { formatLanguage } from '@/utils';
import { useStorage } from '@vueuse/core';
import { defineStore } from 'pinia';
import { Country, Language, RadioBrowserClient } from 'radiobrowser-api-client';
import { ref } from 'vue';

const ALLOWED_LANGUAGES = ['tr', 'fi', 'en'];

export const useAppStore = defineStore('app', () => {
  const apiClient = new RadioBrowserClient('web-radio.github.io', '0.2.0');

  const exploreViewCountry = useStorage<string>('exploreViewCountry', 'auto');
  function setExploreViewCountry(country: string) {
    exploreViewCountry.value = country;
  }
  const exploreViewLanguage = useStorage<string>('exploreViewLanguage', 'all');

  const theme = useStorage<'dark' | 'light'>('webradio-theme', 'dark');
  function applyTheme(val: 'dark' | 'light') {
    theme.value = val;
    if (val === 'light') {
      document.documentElement.dataset.theme = 'light';
    } else {
      delete document.documentElement.dataset.theme;
    }
  }

  const language = useStorage<string>(
    'language',
    formatLanguage(navigator.language)
  );
  if (!ALLOWED_LANGUAGES.includes(language.value)) {
    language.value = 'tr';
  }

  const fullscreen = ref(false);
  function toggleFullscreen() {
    const fullscreenElement = document.querySelector('.player-bar-fullscreen') as HTMLElement | null;
    if (!fullscreenElement) {
      fullscreen.value = !fullscreen.value;
      return;
    }
    if (!fullscreenElement.onfullscreenchange) {
      fullscreenElement.onfullscreenchange = () => {
        fullscreen.value = Boolean(document.fullscreenElement);
      };
    }
    if (!document.fullscreenElement) {
      if (fullscreenElement.requestFullscreen) {
        fullscreenElement.requestFullscreen().catch(() => {
          fullscreen.value = !fullscreen.value;
        });
      } else {
        fullscreen.value = !fullscreen.value;
      }
    } else if (document.exitFullscreen) {
      document.exitFullscreen().catch(() => {
        fullscreen.value = false;
      });
    }
  }

  const countries = ref<Country[]>([]);
  function setCountries(newValue: Country[]) {
    countries.value = newValue;
  }

  const languages = ref<Language[]>([]);
  function setLanguages(newValue: Language[]) {
    languages.value = newValue;
  }

  return {
    exploreViewCountry,
    setExploreViewCountry,
    exploreViewLanguage,
    theme,
    applyTheme,
    language,
    apiClient,
    fullscreen,
    toggleFullscreen,
    countries,
    setCountries,
    languages,
    setLanguages,
  };
});

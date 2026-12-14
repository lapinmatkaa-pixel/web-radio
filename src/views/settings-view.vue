<script setup lang="ts">
import { BaseDropdown, CenterContainer } from '@/components';
import { useAppStore, usePlayerStore } from '@/stores';
import Languages from '@/translations/languages.json';
import { getFlagEmoji } from '@/utils';
import { storeToRefs } from 'pinia';
import { computed, onMounted, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import UsedAPIs from '@/assets/used-apis.json';

const appStore = useAppStore();
const playerStore = usePlayerStore();
const { locale, t } = useI18n();
const loadingCountriesError = ref(false);
const loadingCountries = ref(true);
const backupStatus = ref('');
const fileInput = ref<HTMLInputElement | null>(null);
const countries = ref<{ text: string; value: string }[] | null>(null);
const { exploreViewCountry, language } = storeToRefs(appStore);

const themeOptions = computed(() => [
  { text: t('settings.themeDark'), value: 'dark' },
  { text: t('settings.themeLight'), value: 'light' },
]);

const selectedTheme = computed({
  get: () => appStore.theme,
  set: (val: 'dark' | 'light') => appStore.applyTheme(val),
});

watch(
  language,
  (newLang) => {
    if (newLang && ['tr', 'fi', 'en'].includes(newLang)) {
      locale.value = newLang;
    }
  },
  { immediate: true }
);

async function loadCountries() {
  loadingCountries.value = true;
  loadingCountriesError.value = false;
  try {
    const cached = sessionStorage.getItem('webradio-countries-cache');
    if (cached) {
      countries.value = JSON.parse(cached);
      loadingCountries.value = false;
      return;
    }
    const formatted = (await appStore.apiClient.getCountries({})).map(
      (country) => ({
        text: `${getFlagEmoji(
          country.code.toUpperCase()
        )} [${country.code.toUpperCase()}] ${country.name}`,
        value: country.code,
      })
    );
    countries.value = formatted;
    sessionStorage.setItem('webradio-countries-cache', JSON.stringify(formatted));
  } catch {
    loadingCountriesError.value = true;
  }
  loadingCountries.value = false;
}

function exportBackup() {
  const payload = {
    version: 1,
    exportedAt: new Date().toISOString(),
    language: appStore.language,
    theme: appStore.theme,
    exploreViewCountry: appStore.exploreViewCountry,
    votedStations: playerStore.votedStations,
    history: playerStore.history,
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], {
    type: 'application/json',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `webradio-backup-${new Date().toISOString().slice(0, 10)}.json`;
  link.click();
  URL.revokeObjectURL(url);
}

function triggerImport() {
  fileInput.value?.click();
}

function handleImport(event: Event) {
  const target = event.target as HTMLInputElement;
  const file = target.files?.[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = () => {
    try {
      const parsed = JSON.parse(String(reader.result));
      if (Array.isArray(parsed.votedStations)) {
        playerStore.votedStations = [...new Set<string>(parsed.votedStations.map((id: unknown) => String(id)))];
      }
      if (Array.isArray(parsed.history)) {
        playerStore.history = [...new Set<string>(parsed.history.map((id: unknown) => String(id)))].slice(0, 50);
      }
      if (typeof parsed.exploreViewCountry === 'string') {
        appStore.setExploreViewCountry(parsed.exploreViewCountry);
      }
      if (typeof parsed.language === 'string' && ['tr', 'fi', 'en'].includes(parsed.language)) {
        appStore.language = parsed.language;
      }
      if (parsed.theme === 'dark' || parsed.theme === 'light') {
        appStore.applyTheme(parsed.theme);
      }
      backupStatus.value = 'ok';
      setTimeout(() => {
        backupStatus.value = '';
      }, 3000);
    } catch {
      backupStatus.value = 'err';
    }
    target.value = '';
  };
  reader.readAsText(file);
}

onMounted(async () => await loadCountries());
</script>

<template>
  <div class="settings" v-if="!loadingCountries && !loadingCountriesError">
    <p class="headline">{{ $t('nav.settings') }}</p>
    <section class="settings__form">
      <base-dropdown
        v-model="exploreViewCountry"
        :showOptionAll="true"
        :label="$t('settings.countryExploreView')"
        :options="countries!"
      />
      <base-dropdown
        v-model="appStore.language"
        :showOptionAll="false"
        :label="$t('settings.applicationLanguage')"
        :options="Languages"
      />
      <base-dropdown
        v-model="selectedTheme"
        :showOptionAll="false"
        :label="$t('settings.theme')"
        :options="themeOptions"
      />
      <button class="block-button" @click="playerStore.clearHistory()">
        {{ $t('settings.clearHistory') }}
      </button>
      <button class="block-button" @click="exportBackup">
        {{ $t('settings.exportBackup') }}
      </button>
      <button class="block-button" @click="triggerImport">
        {{ $t('settings.importBackup') }}
      </button>
      <input
        ref="fileInput"
        type="file"
        accept="application/json"
        style="display: none"
        @change="handleImport"
      />
      <p v-if="backupStatus === 'ok'" class="backup-notice">
        {{ $t('settings.backupImported') }}
      </p>
      <p v-else-if="backupStatus === 'err'" class="backup-notice backup-notice--err">
        {{ $t('error') }}
      </p>
      <div class="about">
        <div class="about__title">{{ $t('settings.about') }}</div>
        <div class="about__text">
          {{ $t('settings.apis') }}:
          <ul>
            <li v-for="(api, index) in UsedAPIs" :key="index">
              <a :href="api.homepage" target="_blank">
                {{ api.name }}
              </a>
            </li>
          </ul>
          <a href="https://github.com/lapinmatkaa-pixel/web-radio" target="_blank">GitHub</a>
          <div style="text-align: center">
            2023 - {{ new Date().getFullYear() }}
          </div>
        </div>
      </div>
    </section>
  </div>
  <center-container v-if="loadingCountries" type="loading" />
  <center-container
    v-if="loadingCountriesError"
    type="info"
    icon="error"
    :text="$t('error')"
    buttonIcon="refresh"
    @buttonClick="loadCountries"
  />
</template>

<style scoped lang="scss">
.settings {
  display: flex;
  flex-direction: column;
  .settings__form {
    display: flex;
    flex-direction: column;
    gap: 15px;
    .backup-notice {
      margin: 0;
      font-size: 14px;
      color: #4ade80;
      &--err {
        color: #f87171;
      }
    }
    .about {
      padding: 15px;
      background: #ffffff04;
      border: 1px solid #ffffff10;
      font-size: 15px;
      border-radius: 7px;
      ul {
        margin: 10px 0;
        padding: 0 15px;
      }
      .about__title {
        font-size: 22px;
        font-weight: 600;
      }
      a {
        color: #fff;
        text-decoration: none;
        &:hover {
          text-decoration: underline;
        }
      }
    }
  }
}
</style>

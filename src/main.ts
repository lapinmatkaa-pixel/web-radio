import { createPinia } from 'pinia';
import { createApp } from 'vue';
import { createI18n } from 'vue-i18n';

import App from '@/App.vue';
import router from '@/router';

import '@/assets/main.scss';
import 'leaflet/dist/leaflet.css';
import 'v-dropdown-menu/css';

import enTranslations from '@/translations/en.json';
import fiTranslations from '@/translations/fi.json';
import trTranslations from '@/translations/tr.json';
import { useAppStore } from '@/stores';

const app = createApp(App);

app.use(createPinia());
const appStore = useAppStore();
if (!['tr', 'fi', 'en'].includes(appStore.language)) {
  appStore.language = 'tr';
}

export const i18n = createI18n({
  legacy: false,
  locale: appStore.language,
  fallbackLocale: 'en',
  messages: {
    tr: trTranslations,
    fi: fiTranslations,
    en: enTranslations,
  },
});
app.use(i18n);
app.use(router);

app.mount('#app');

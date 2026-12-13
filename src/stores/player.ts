import AudioService from '@/audio-service';
import { createMetadataClient } from '@radiolise/metadata-client';
import { StorageSerializers, useStorage } from '@vueuse/core';
import { defineStore } from 'pinia';
import type { Station } from 'radiobrowser-api-client';
import { ref } from 'vue';
import { useAppStore } from './app';

export const usePlayerStore = defineStore('playerStore', () => {
  const metadataClient = createMetadataClient({
    url: 'wss://backend.radiolise.com/api/data-service',
  });
  const trackTitle = ref<string | null>(null);
  function setTrackTitle(title: string) {
    trackTitle.value = title;
  }

  const votedStations = useStorage<string[]>('votedStations', []);
  function voteForStation(station_: Station) {
    if (!votedStations.value.includes(station_.stationUUID)) {
      const { apiClient } = useAppStore();
      apiClient.voteForStation(station_.stationUUID);
      votedStations.value.push(station_.stationUUID);
    }
  }

  const history = useStorage<string[]>('history', []);
  function addStationToHistory() {
    if (!station.value?.stationUUID) return;
    const newHistory = [station.value.stationUUID, ...history.value];
    history.value = [...new Set(newHistory)].slice(0, 50);
  }
  function clearHistory() {
    history.value = [];
  }

  const station = useStorage<Station | null>('station', null, undefined, {
    serializer: StorageSerializers.object,
  });
  const audio = new AudioService();

  function registerClick() {
    if (!station.value?.stationUUID) return;
    const { apiClient } = useAppStore();
    apiClient.click(station.value.stationUUID).catch(() => {});
  }

  function startStream(targetStation: Station) {
    const streamUrl = targetStation.urlResolved || targetStation.url;
    audio.setSource(streamUrl);
    audio.play();
    if (targetStation.name) {
      document.title = `WebRadio - ${targetStation.name}`;
    }
    trackTitle.value = null;
    try {
      metadataClient.trackStream(streamUrl);
    } catch {
      // Metadata sunucusu erişilemezse radyo ses akışını etkileme
    }
  }

  function play(newStation: Station) {
    if (station.value?.stationUUID !== newStation.stationUUID) {
      station.value = newStation;
      addStationToHistory();
      registerClick();
      startStream(newStation);
      return;
    }

    if (audio.paused.value) {
      startStream(newStation);
      return;
    }

    audio.pause();
  }

  return {
    audio,
    station,
    play,
    trackTitle,
    metadataClient,
    setTrackTitle,
    votedStations,
    voteForStation,
    history,
    clearHistory,
  };
});

import axios from 'axios';

export async function getUserCountryCode(): Promise<string> {
  try {
    const { data } = await axios.get('https://freeipapi.com/api/json', {
      timeout: 4000,
    });
    if (data?.countryCode) {
      return String(data.countryCode).toUpperCase();
    }
  } catch {
    // Birincil API zaman aşımı veya rate-limit durumunda yedek servise geç
  }

  try {
    const { data } = await axios.get('https://ipapi.co/json/', {
      timeout: 4000,
    });
    if (data?.country_code) {
      return String(data.country_code).toUpperCase();
    }
  } catch {
    // Çevrimdışı veya tüm servisler kapalıysa varsayılan ülke koduna düş
  }

  return 'FI';
}

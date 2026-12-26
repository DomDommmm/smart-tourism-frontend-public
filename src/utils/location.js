import { apiRequest, buildQueryString } from './api';

export const reverseGeocodeLocation = async (location, signal) => {
  if (!location) return null;

  const query = buildQueryString({
    lat: location.lat,
    lng: location.lng
  });

  try {
    // Trỏ API về Backend (BE sẽ gọi ra ngoài và handle rate limit)
    const response = await apiRequest(`/geocode/reverse?${query}`, {
      signal,
      auth: false
    });

    return response.data?.formattedAddress || response.data?.displayName || null;
  } catch (error) {
    console.error('Lỗi khi gọi API dịch địa chỉ từ Backend:', error);
    return null;
  }
};

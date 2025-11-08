// src/utils/wifiValidator.js

// Your restaurant's location (latitude, longitude)
const ALLOWED_LOCATION = {
  lat: 8.35602, // Replace with your restaurant latitude
  lng: 80.50302, // Replace with your restaurant longitude
  radius: 0.1, // Allowed radius in kilometers (100 meters)
};

// Calculate distance between two coordinates
function calculateDistance(lat1, lon1, lat2, lon2) {
  const R = 6371; // Radius of Earth in kilometers
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

// Check if user is in the allowed location using Geolocation API
export const checkLocationAccess = () => {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(new Error("Geolocation is not supported by your browser"));
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const userLat = position.coords.latitude;
        const userLng = position.coords.longitude;

        const distance = calculateDistance(
          userLat,
          userLng,
          ALLOWED_LOCATION.lat,
          ALLOWED_LOCATION.lng
        );

        console.log(`User is ${distance.toFixed(2)} km from restaurant`);

        if (distance <= ALLOWED_LOCATION.radius) {
          resolve({
            allowed: true,
            distance: distance.toFixed(2),
            message: "You are in the restaurant area",
          });
        } else {
          resolve({
            allowed: false,
            distance: distance.toFixed(2),
            message: `You must be within ${ALLOWED_LOCATION.radius} km of the restaurant to checkout`,
          });
        }
      },
      (error) => {
        reject(new Error(`Location access denied: ${error.message}`));
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 0,
      }
    );
  });
};

// Alternative: Check using IP-based location (requires external API)
export const checkIPLocation = async () => {
  try {
    const response = await fetch("https://ipapi.co/json/");
    const data = await response.json();

    const distance = calculateDistance(
      data.latitude,
      data.longitude,
      ALLOWED_LOCATION.lat,
      ALLOWED_LOCATION.lng
    );

    console.log(`IP Location: ${distance.toFixed(2)} km from restaurant`);

    return {
      allowed: distance <= ALLOWED_LOCATION.radius,
      distance: distance.toFixed(2),
      city: data.city,
      country: data.country_name,
      ip: data.ip,
    };
  } catch (error) {
    console.error("IP location check failed:", error);
    throw error;
  }
};

# Geolocation Configuration & Browser API Integration

## 1. Browser Geolocation API
The client interface interacts with `navigator.geolocation.getCurrentPosition`:

```javascript
navigator.geolocation.getCurrentPosition(
  (position) => {
    const lat = position.coords.latitude;
    const lng = position.coords.longitude;
    // Pass to /api/customer/services?latitude=lat&longitude=lng
  },
  (error) => {
    // Graceful fallback to manual state & city dropdown
  },
  { timeout: 10000, enableHighAccuracy: true }
);
```

## 2. Reverse Geocoding & Coordinate Resolution
The backend utility `backend/utils/geoUtils.js` provides `resolveCoordinates(input)`:
1. Performs direct lookup against the pre-compiled `INDIAN_LOCATIONS_DATABASE`.
2. Falls back to State / Regional centers if a town name is ambiguous.
3. Automatically sets default coordinates to Ulikkal, Kannur, Kerala `[75.6027, 11.9866]` for Kerala providers.


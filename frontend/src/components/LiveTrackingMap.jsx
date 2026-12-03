import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Navigation, MapPin, Clock, Phone, RefreshCw, AlertCircle, Radio } from 'lucide-react';

/**
 * Interactive OpenStreetMap / Leaflet Live Tracking Component
 * Polls GET /api/customer/bookings/:id/track for real provider GPS coordinates,
 * customer pickup location, real Haversine distance, and live ETA.
 */
const LiveTrackingMap = ({ bookingId, token, initialBooking }) => {
  const mapContainerRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const customerMarkerRef = useRef(null);
  const providerMarkerRef = useRef(null);
  const routeLineRef = useRef(null);

  const [trackData, setTrackData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchTracking = async () => {
    if (!bookingId || !token) return;
    try {
      const res = await fetch(`/api/customer/bookings/${bookingId}/track`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.message || 'Unable to fetch live location.');
      }
      setTrackData(data);
      setError('');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  // Poll live tracking every 3.5 seconds while visible
  useEffect(() => {
    fetchTracking();
    const timer = setInterval(() => {
      if (document.visibilityState === 'visible') {
        fetchTracking();
      }
    }, 3500);
    return () => clearInterval(timer);
  }, [bookingId, token]);

  // Initialize and update Leaflet map when coordinates change
  useEffect(() => {
    if (!mapContainerRef.current || !trackData) return;

    const custCoords = trackData.customerCoordinates; // [lng, lat]
    const provLat = trackData.providerLocation?.latitude;
    const provLng = trackData.providerLocation?.longitude;

    const hasCust = Array.isArray(custCoords) && custCoords.length === 2 && custCoords[0] && custCoords[1];
    const hasProv = provLat !== null && provLat !== undefined && provLng !== null && provLng !== undefined;

    if (!hasCust && !hasProv) return;

    const centerLat = hasProv ? provLat : custCoords[1];
    const centerLng = hasProv ? provLng : custCoords[0];

    if (!mapInstanceRef.current) {
      mapInstanceRef.current = L.map(mapContainerRef.current, {
        center: [centerLat, centerLng],
        zoom: 14,
        zoomControl: true
      });

      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; OpenStreetMap contributors',
        maxZoom: 19
      }).addTo(mapInstanceRef.current);
    }

    const map = mapInstanceRef.current;

    const makeIcon = (color, label) =>
      L.divIcon({
        className: 'custom-tracking-pin',
        html: `<div style="display:flex;flex-direction:column;align-items:center;transform:translate(-50%,-100%);">
          <div style="background:${color};color:#fff;font-size:10px;font-weight:700;padding:3px 8px;border-radius:9999px;white-space:nowrap;box-shadow:0 4px 12px rgba(0,0,0,0.4);border:2px solid #fff;">${label}</div>
          <div style="width:12px;height:12px;border-radius:9999px;background:${color};border:2.5px solid #fff;margin-top:2px;box-shadow:0 2px 6px rgba(0,0,0,0.4);"></div>
        </div>`,
        iconSize: [0, 0],
        iconAnchor: [0, 0]
      });

    const boundsPoints = [];

    if (hasCust) {
      const cLatLng = [custCoords[1], custCoords[0]];
      boundsPoints.push(cLatLng);
      if (!customerMarkerRef.current) {
        customerMarkerRef.current = L.marker(cLatLng, {
          icon: makeIcon('#7C3AED', 'Your Location')
        }).addTo(map);
      } else {
        customerMarkerRef.current.setLatLng(cLatLng);
      }
    }

    if (hasProv) {
      const pLatLng = [provLat, provLng];
      boundsPoints.push(pLatLng);
      if (!providerMarkerRef.current) {
        providerMarkerRef.current = L.marker(pLatLng, {
          icon: makeIcon('#10B981', trackData.provider?.name || 'Provider')
        }).addTo(map);
      } else {
        providerMarkerRef.current.setLatLng(pLatLng);
      }
    }

    // Draw route line (fetch real OSRM road geometry with straight-line fallback)
    if (hasCust && hasProv) {
      const pLatLng = [provLat, provLng];
      const cLatLng = [custCoords[1], custCoords[0]];

      const drawPolyline = (coords) => {
        if (routeLineRef.current) {
          routeLineRef.current.setLatLngs(coords);
        } else {
          routeLineRef.current = L.polyline(coords, {
            color: '#8B5CF6',
            weight: 4,
            opacity: 0.85,
            dashArray: '8, 6'
          }).addTo(map);
        }
      };

      drawPolyline([pLatLng, cLatLng]);

      fetch(
        `https://router.project-osrm.org/route/v1/driving/${provLng},${provLat};${custCoords[0]},${custCoords[1]}?overview=full&geometries=geojson`
      )
        .then((r) => r.json())
        .then((osrm) => {
          const coords = osrm?.routes?.[0]?.geometry?.coordinates;
          if (Array.isArray(coords) && coords.length > 1) {
            drawPolyline(coords.map(([lng, lat]) => [lat, lng]));
          }
        })
        .catch(() => {});
    }

    if (boundsPoints.length === 2) {
      map.fitBounds(boundsPoints, { padding: [50, 50], maxZoom: 15 });
    } else if (boundsPoints.length === 1) {
      map.setView(boundsPoints[0], 14);
    }
  }, [trackData]);

  // Cleanup map on unmount
  useEffect(() => {
    return () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
        customerMarkerRef.current = null;
        providerMarkerRef.current = null;
        routeLineRef.current = null;
      }
    };
  }, []);

  const loc = trackData?.providerLocation || {};
  const hasAnyCoords =
    (trackData?.customerCoordinates?.length === 2) ||
    (loc.latitude !== null && loc.latitude !== undefined && loc.longitude !== null && loc.longitude !== undefined);

  return (
    <div className="space-y-4">
      {/* Live Status Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700">
          <div className="text-[10px] font-bold uppercase text-slate-400 flex items-center gap-1">
            <Radio className={`w-3 h-3 ${loc.hasLiveGps ? 'text-emerald-500 animate-pulse' : 'text-amber-500'}`} />
            GPS Signal
          </div>
          <div className="text-xs font-bold text-slate-900 dark:text-white mt-1">
            {loc.hasLiveGps ? 'Live GPS Active' : 'Profile / Pending GPS'}
          </div>
        </div>

        <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700">
          <div className="text-[10px] font-bold uppercase text-slate-400 flex items-center gap-1">
            <Navigation className="w-3 h-3 text-purple-500" />
            Distance
          </div>
          <div className="text-xs font-bold text-slate-900 dark:text-white mt-1">
            {loc.distanceKm !== null && loc.distanceKm !== undefined
              ? loc.distanceKm < 1
                ? `${Math.round(loc.distanceKm * 1000)} meters away`
                : `${loc.distanceKm} km away`
              : 'Calculating...'}
          </div>
        </div>

        <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700">
          <div className="text-[10px] font-bold uppercase text-slate-400 flex items-center gap-1">
            <Clock className="w-3 h-3 text-blue-500" />
            Estimated Arrival
          </div>
          <div className="text-xs font-bold text-slate-900 dark:text-white mt-1">
            {trackData?.status === 'ARRIVED'
              ? 'Provider Arrived!'
              : loc.etaMinutes !== null && loc.etaMinutes !== undefined
              ? `~${loc.etaMinutes} mins`
              : 'Awaiting provider journey start'}
          </div>
        </div>
      </div>

      {error && (
        <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-400 text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Map Canvas */}
      {loading ? (
        <div className="h-72 rounded-2xl bg-slate-900/50 border border-slate-700 flex items-center justify-center text-xs text-slate-400">
          <RefreshCw className="w-4 h-4 animate-spin mr-2" /> Loading live map & coordinates...
        </div>
      ) : hasAnyCoords ? (
        <div className="rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-700 shadow-inner">
          <div ref={mapContainerRef} className="w-full h-72 sm:h-80 z-0" />
        </div>
      ) : (
        <div className="h-56 rounded-2xl bg-slate-100 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 flex flex-col items-center justify-center text-center p-6">
          <MapPin className="w-8 h-8 text-purple-500 mb-2" />
          <p className="text-xs font-bold text-slate-700 dark:text-slate-200">
            Waiting for Provider GPS Coordinates
          </p>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 max-w-sm">
            Live map tracking activates as soon as the provider starts their journey and shares browser location permissions.
          </p>
        </div>
      )}

      {/* Provider Info Footer */}
      {trackData?.provider && (
        <div className="flex items-center justify-between p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-xs">
          <div>
            <p className="font-bold text-slate-900 dark:text-white">{trackData.provider.name}</p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Booking #{trackData.bookingNumber || initialBooking?.bookingNumber} • Status: {trackData.status}
            </p>
          </div>
          {trackData.provider.phone && (
            <a
              href={`tel:${trackData.provider.phone}`}
              className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl font-bold flex items-center gap-1.5 transition"
            >
              <Phone className="w-3.5 h-3.5" />
              Call Provider
            </a>
          )}
        </div>
      )}
    </div>
  );
};

export default LiveTrackingMap;

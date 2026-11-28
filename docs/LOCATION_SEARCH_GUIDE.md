# Location-Based Service Search & "Near Me" Guide

## 1. Overview
SkillConnect features real trigonometric Haversine distance calculations and MongoDB `2dsphere` geospatial indexing for locating local service providers in Kerala and nationwide across India.

## 2. API Query Parameters
- `GET /api/customer/services`
  - `latitude`, `longitude`: Precise client GPS coordinates from the browser Geolocation API.
  - `radius`: Search radius filter in kilometers (`5`, `10`, `25`, `50`, `100`, or `5000` for all India).
  - `city`, `district`, `state`: Fallback manual location filtering when GPS is unavailable.
  - `sortBy`:
    - `nearest`: Sorts ascending by true calculated distance.
    - `rating`: Sorts descending by provider average customer review score.
    - `experience`: Sorts descending by verified trade experience years.
    - `price_asc` / `price_desc`: Sorts by service rate.
    - `newest`: Sorts by newest listing.

## 3. Distance Calculation
Calculated via the Haversine formula:
$$\Delta\sigma = 2 \arcsin\left(\sqrt{\sin^2\left(\frac{\Delta\phi}{2}\right) + \cos\phi_1 \cos\phi_2 \sin^2\left(\frac{\Delta\lambda}{2}\right)}\right)$$
$$d = R \cdot \Delta\sigma \quad (R = 6371\text{ km})$$

Formatted intuitively:
- Distances under 1 km: formatted in meters (e.g., `450 m away`).
- Distances 1 km or higher: formatted to 1 decimal place (e.g., `1.4 km away`).


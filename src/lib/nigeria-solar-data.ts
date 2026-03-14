/** Nigerian states solar insolation data (peak sun hours per day)
 *  Source: Nigerian Meteorological Agency (NiMet) & Solar GIS data
 *  Values represent annual average daily solar radiation in kWh/m²/day
 */

export interface NigeriaStateData {
  state: string;
  peakSunHours: number;
  zone: "North-West" | "North-East" | "North-Central" | "South-West" | "South-East" | "South-South";
  lat: number;
  lng: number;
}

export const NIGERIA_SOLAR_DATA: NigeriaStateData[] = [
  // North-West (highest insolation)
  { state: "Sokoto", peakSunHours: 6.8, zone: "North-West", lat: 13.06, lng: 5.24 },
  { state: "Zamfara", peakSunHours: 6.5, zone: "North-West", lat: 12.17, lng: 6.25 },
  { state: "Katsina", peakSunHours: 6.5, zone: "North-West", lat: 13.01, lng: 7.60 },
  { state: "Kano", peakSunHours: 6.4, zone: "North-West", lat: 12.00, lng: 8.52 },
  { state: "Jigawa", peakSunHours: 6.4, zone: "North-West", lat: 12.23, lng: 9.56 },
  { state: "Kebbi", peakSunHours: 6.6, zone: "North-West", lat: 12.45, lng: 4.20 },
  { state: "Kaduna", peakSunHours: 6.0, zone: "North-West", lat: 10.52, lng: 7.43 },

  // North-East
  { state: "Borno", peakSunHours: 6.7, zone: "North-East", lat: 11.85, lng: 13.15 },
  { state: "Yobe", peakSunHours: 6.5, zone: "North-East", lat: 12.29, lng: 11.44 },
  { state: "Bauchi", peakSunHours: 6.2, zone: "North-East", lat: 10.31, lng: 9.84 },
  { state: "Gombe", peakSunHours: 6.2, zone: "North-East", lat: 10.29, lng: 11.17 },
  { state: "Adamawa", peakSunHours: 6.0, zone: "North-East", lat: 9.33, lng: 12.50 },
  { state: "Taraba", peakSunHours: 5.7, zone: "North-East", lat: 7.87, lng: 10.71 },

  // North-Central
  { state: "Niger", peakSunHours: 6.0, zone: "North-Central", lat: 9.93, lng: 5.60 },
  { state: "FCT Abuja", peakSunHours: 5.8, zone: "North-Central", lat: 9.06, lng: 7.49 },
  { state: "Plateau", peakSunHours: 5.8, zone: "North-Central", lat: 9.22, lng: 9.52 },
  { state: "Nasarawa", peakSunHours: 5.6, zone: "North-Central", lat: 8.49, lng: 8.52 },
  { state: "Benue", peakSunHours: 5.5, zone: "North-Central", lat: 7.34, lng: 8.77 },
  { state: "Kwara", peakSunHours: 5.4, zone: "North-Central", lat: 8.97, lng: 4.39 },
  { state: "Kogi", peakSunHours: 5.3, zone: "North-Central", lat: 7.80, lng: 6.74 },

  // South-West
  { state: "Oyo", peakSunHours: 5.1, zone: "South-West", lat: 7.85, lng: 3.93 },
  { state: "Osun", peakSunHours: 5.0, zone: "South-West", lat: 7.56, lng: 4.52 },
  { state: "Ekiti", peakSunHours: 5.0, zone: "South-West", lat: 7.72, lng: 5.31 },
  { state: "Ondo", peakSunHours: 4.8, zone: "South-West", lat: 7.10, lng: 4.84 },
  { state: "Ogun", peakSunHours: 4.8, zone: "South-West", lat: 7.16, lng: 3.35 },
  { state: "Lagos", peakSunHours: 4.6, zone: "South-West", lat: 6.52, lng: 3.38 },

  // South-East
  { state: "Anambra", peakSunHours: 4.8, zone: "South-East", lat: 6.21, lng: 6.94 },
  { state: "Enugu", peakSunHours: 4.9, zone: "South-East", lat: 6.44, lng: 7.50 },
  { state: "Ebonyi", peakSunHours: 4.8, zone: "South-East", lat: 6.26, lng: 8.09 },
  { state: "Imo", peakSunHours: 4.6, zone: "South-East", lat: 5.57, lng: 7.06 },
  { state: "Abia", peakSunHours: 4.6, zone: "South-East", lat: 5.45, lng: 7.52 },

  // South-South (lowest insolation — higher rainfall & cloud cover)
  { state: "Edo", peakSunHours: 4.7, zone: "South-South", lat: 6.63, lng: 5.93 },
  { state: "Delta", peakSunHours: 4.5, zone: "South-South", lat: 5.89, lng: 5.68 },
  { state: "Cross River", peakSunHours: 4.5, zone: "South-South", lat: 5.87, lng: 8.60 },
  { state: "Akwa Ibom", peakSunHours: 4.4, zone: "South-South", lat: 5.01, lng: 7.93 },
  { state: "Rivers", peakSunHours: 4.3, zone: "South-South", lat: 4.85, lng: 6.92 },
  { state: "Bayelsa", peakSunHours: 4.2, zone: "South-South", lat: 4.77, lng: 6.07 },
];

/** Find the nearest Nigerian state based on coordinates */
export function findNearestState(lat: number, lng: number): NigeriaStateData | null {
  // Check if coordinates are roughly within Nigeria (lat 4-14, lng 2-15)
  if (lat < 3 || lat > 15 || lng < 1 || lng > 16) return null;

  let nearest: NigeriaStateData | null = null;
  let minDist = Infinity;

  for (const state of NIGERIA_SOLAR_DATA) {
    const dist = Math.sqrt(
      Math.pow(lat - state.lat, 2) + Math.pow(lng - state.lng, 2)
    );
    if (dist < minDist) {
      minDist = dist;
      nearest = state;
    }
  }

  return nearest;
}

/** Get peak sun hours by state name */
export function getPeakSunHoursByState(stateName: string): number {
  const state = NIGERIA_SOLAR_DATA.find(
    (s) => s.state.toLowerCase() === stateName.toLowerCase()
  );
  return state?.peakSunHours ?? 5.0;
}

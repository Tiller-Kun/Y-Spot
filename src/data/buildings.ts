import type { Building } from '../types/spot';

// Positions on the campus map, 0–1 across the drawing in campusMap.ts (Baekyang-ro straight up the
// middle, main gate at the bottom), from OpenStreetMap (© OpenStreetMap contributors, ODbL).
// Buildings sit at the middle of their footprint (Engineering Halls: the middle of Halls I–IV);
// outdoor spots at their own point, with Baekyang-ro's pin just beside the road.
// Confirm on the campus walk-through.
// Relative imports only: scripts/generate-seed.mts loads this file with plain Node.

export const sampleBuildings: Building[] = [
  // Id kept from when this pin was Underwood Hall; it now marks the courtyard in front of it.
  { id: 'underwood-hall', name: 'Underwood Courtyard', nameKo: '언더우드관 앞뜰', mapX: 0.2837, mapY: 0.35 },
  { id: 'engineering-hall', name: 'Engineering Halls', nameKo: '공학관', mapX: 0.1375, mapY: 0.8079 },
  { id: 'central-library', name: 'Central Library', nameKo: '중앙도서관', mapX: 0.197, mapY: 0.5976 },
  // Just north of the Central Library, beside Baekyang-ro.
  { id: 'baekyang-hall', name: 'Baekyang Hall', nameKo: '백양관', mapX: 0.224, mapY: 0.4880 },
  { id: 'student-union', name: 'Student Union', nameKo: '학생회관', mapX: 0.338, mapY: 0.5957 },
  { id: 'learn-us', name: 'Learn Us', nameKo: '런어스', mapX: 0.2137, mapY: 0.6987 },
  { id: 'baekyang-ro', name: 'Baekyang-ro', nameKo: '백양로', mapX: 0.2478, mapY: 0.8443 },
  { id: 'business-school', name: 'School of Business', nameKo: '경영관', mapX: 0.3512, mapY: 0.4381 },
  { id: 'baekyang-nuri', name: 'Baekyang Nuri (The Commons)', nameKo: '백양누리', mapX: 0.2556, mapY: 0.6732 },
  { id: 'widang-hall', name: 'Widang Hall', nameKo: '위당관', mapX: 0.1694, mapY: 0.2313 },
  { id: 'eagle-statue', name: 'Eagle Statue', nameKo: '독수리상', mapX: 0.257, mapY: 0.6403 },
  // Northeast corner of campus.
  { id: 'new-millennium-hall', name: 'New Millennium Hall', nameKo: '새천년관', mapX: 0.695, mapY: 0.2248 },
  { id: 'kli', name: 'Korean Language Institute', nameKo: '한국어학당', mapX: 0.752, mapY: 0.3065 },
  { id: 'sk-global-house', name: 'SK Global House', nameKo: 'SK국제학사', mapX: 0.7615, mapY: 0.2546 },
];

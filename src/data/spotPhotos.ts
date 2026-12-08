import type { ImageSourcePropType } from 'react-native';

// Photos bundled with the app, keyed by spot id (see sampleSpots.ts):
//   assets/spots/originals/<spot-id>.jpg    the cover: best resolution we have (max 1600px, ideally 1200+)
//   assets/spots/originals/<spot-id>-2.jpg  optional extra photos, swiped to in the full-screen viewer
// The first photo in each list is the cover, used on the card and the spot page; each place crops it
// to its own shape, so keep the seats/tables near the middle of the photo.
// Each one needs its own static require(): Metro can't bundle a path built at runtime.
// The repo is public: photos show the space only, with no faces, names or screens.
// Relative paths only in src/data/ (scripts/generate-seed.mts runs these files with plain Node).
//
// Sources (third-party photos; check the license before a public release):
//   central-library-reading-room: "Exploring Learning Spaces and Libraries in Asia: Yonsei University Library"
//     (blogspot P1000207.JPG), cropped to the upper floor between the pillars so no faces or screens show
//   y-smart-space: shared through the app's photo upload (2026-12-06), faces blurred by hand
//   y-smart-space-2: "Exploring Learning Spaces and Libraries in Asia: Yonsei University"
//     (blogspot P1000199.JPG), faces blurred (scripts/blur-y-smart-space.py)
//   engineering-lounge: CIEE blog "Is Yonsei Pretty Big?" (ciee.org, 2022-09)
//   business-school-lobby: "연대경영관" (sematskill.com, 2023-05)
//   sk-global-house, sk-global-house-2: our own photos (2026-12-08), lounge areas, no people
//   alumni-plaza: our own photo (2026-12-08), heads of the few people in it blurred
//   engineering-research-park, -2: our own photos (2026-12-08), B1 food hall and the entrance, no people
//   learn-us-gazebo, -2: our own photos (2026-12-08), the swings (one person, seen from behind) and the sign
//   kli-lobby: our own photo (2026-12-08), faces blurred by hand
//   new-millennium-hall: our own photo (2026-12-08), 1st floor lounge, faces lightly blurred
//   international-affairs-plaza, -2, -3: our own photos (2026-12-08), group table, couch area, entrance; no people
//   eagle-statue-benches, -2: our own photos (2026-12-08), sunny and overcast views; one nearby face lightly blurred
//   baekyang-nuri, -2: our own photos (2026-12-08), study tables and the Global Lounge; faces lightly blurred
//   baekyang-ro-benches: our own photo (2026-12-08), cropped to the statue and benches; three small faces blurred
//   underwood-courtyard: our own photo (2026-12-08), Underwood Hall and the statue; people are tiny and facing away
//   widang-hall-lobby: photo sent by the team (2026-12-08), lobby tables and vending machines; five faces blurred
//   baekyang-hall-lobby: our own photo (2026-12-08), cropped to the 2F seating; three faces blurred

export const spotPhotos: Partial<Record<string, ImageSourcePropType[]>> = {
  'central-library-reading-room': [require('../../assets/spots/originals/central-library-reading-room.jpg')],
  'y-smart-space': [
    require('../../assets/spots/originals/y-smart-space.jpg'),
    require('../../assets/spots/originals/y-smart-space-2.jpg'),
  ],
  'engineering-lounge': [require('../../assets/spots/originals/engineering-lounge.jpg')],
  'business-school-lobby': [require('../../assets/spots/originals/business-school-lobby.jpg')],
  'sk-global-house': [
    require('../../assets/spots/originals/sk-global-house.jpg'),
    require('../../assets/spots/originals/sk-global-house-2.jpg'),
  ],
  'alumni-plaza': [require('../../assets/spots/originals/alumni-plaza.jpg')],
  'engineering-research-park': [
    require('../../assets/spots/originals/engineering-research-park.jpg'),
    require('../../assets/spots/originals/engineering-research-park-2.jpg'),
  ],
  'learn-us-gazebo': [
    require('../../assets/spots/originals/learn-us-gazebo.jpg'),
    require('../../assets/spots/originals/learn-us-gazebo-2.jpg'),
  ],
  'kli-lobby': [require('../../assets/spots/originals/kli-lobby.jpg')],
  'new-millennium-hall': [require('../../assets/spots/originals/new-millennium-hall.jpg')],
  'international-affairs-plaza': [
    require('../../assets/spots/originals/international-affairs-plaza.jpg'),
    require('../../assets/spots/originals/international-affairs-plaza-2.jpg'),
    require('../../assets/spots/originals/international-affairs-plaza-3.jpg'),
  ],
  'eagle-statue-benches': [
    require('../../assets/spots/originals/eagle-statue-benches.jpg'),
    require('../../assets/spots/originals/eagle-statue-benches-2.jpg'),
  ],
  'baekyang-nuri': [
    require('../../assets/spots/originals/baekyang-nuri.jpg'),
    require('../../assets/spots/originals/baekyang-nuri-2.jpg'),
  ],
  'baekyang-ro-benches': [require('../../assets/spots/originals/baekyang-ro-benches.jpg')],
  'underwood-courtyard': [require('../../assets/spots/originals/underwood-courtyard.jpg')],
  'widang-hall-lobby': [require('../../assets/spots/originals/widang-hall-lobby.jpg')],
  'baekyang-hall-lobby': [require('../../assets/spots/originals/baekyang-hall-lobby.jpg')],
};

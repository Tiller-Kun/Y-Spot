import type { ImageSourcePropType } from 'react-native';

// Photos bundled with the app, keyed by spot id (see sampleSpots.ts). Each spot has two files:
//   assets/spots/originals/<spot-id>.jpg  full photo at the best resolution we have (max 1600px wide):
//                                         the spot detail header and the full-screen viewer
//   assets/spots/<spot-id>.jpg            288x432 (2:3, 3x the 96x144 card thumbnail) crop of the
//                                         seats/tables, JPEG quality 80: the SpotCard thumbnail
// Each one needs its own static require(): Metro can't bundle a path built at runtime.
// The repo is public: photos show the space only, with no faces, names or screens.
// Relative paths only in src/data/ (scripts/generate-seed.mts runs these files with plain Node).
//
// Sources (third-party photos; check the license before a public release):
//   central-library-reading-room: "Exploring Learning Spaces and Libraries in Asia: Yonsei University Library"
//     (blogspot P1000207.JPG), cropped to the upper floor between the pillars so no faces or screens show
//   y-smart-space: "Exploring Learning Spaces and Libraries in Asia: Yonsei University"
//     (blogspot P1000199.JPG), faces and screens blurred
//   engineering-lounge: CIEE blog "Is Yonsei Pretty Big?" (ciee.org, 2022-09)
//   business-school-lobby: "연대경영관" (sematskill.com, 2023-05)

export const spotPhotos: Partial<Record<string, ImageSourcePropType>> = {
  'central-library-reading-room': require('../../assets/spots/originals/central-library-reading-room.jpg'),
  'y-smart-space': require('../../assets/spots/originals/y-smart-space.jpg'),
  'engineering-lounge': require('../../assets/spots/originals/engineering-lounge.jpg'),
  'business-school-lobby': require('../../assets/spots/originals/business-school-lobby.jpg'),
};

export const spotThumbnails: Partial<Record<string, ImageSourcePropType>> = {
  'central-library-reading-room': require('../../assets/spots/central-library-reading-room.jpg'),
  'y-smart-space': require('../../assets/spots/y-smart-space.jpg'),
  'engineering-lounge': require('../../assets/spots/engineering-lounge.jpg'),
  'business-school-lobby': require('../../assets/spots/business-school-lobby.jpg'),
};

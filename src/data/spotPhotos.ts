import type { ImageSourcePropType } from 'react-native';

// Photos bundled with the app, keyed by spot id (see sampleSpots.ts).
// Files live in assets/spots/<spot-id>.jpg, about 800px wide and compressed.
// Each one needs its own static require(): Metro can't bundle a path built at runtime.
// The repo is public: photos show the space only, with no faces, names or screens.
// Relative paths only in src/data/ (scripts/generate-seed.mts runs these files with plain Node).
//
// Add a photo like this:
//   'central-library-reading-room': require('../../assets/spots/central-library-reading-room.jpg'),

export const spotPhotos: Partial<Record<string, ImageSourcePropType>> = {};

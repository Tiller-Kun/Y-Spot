import Ionicons from '@expo/vector-icons/Ionicons';
import * as ImagePicker from 'expo-image-picker';
import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { ActivityIndicator, Alert, Image, Platform, Pressable, ScrollView, View } from 'react-native';

import { RibbonBackground, RibbonClear } from '@/components/RibbonBackground';
import { EmptyState } from '@/components/ScreenStates';
import { Text } from '@/components/Text';
import { radius, spacing } from '@/constants/theme';
import { useNow } from '@/hooks/useNow';
import { useRemotePhotos } from '@/hooks/useRemotePhotos';
import { blurMethod, blurPhoto, discardPhoto, PhotoBlurError } from '@/services/photoBlur';
import { newPhotoId, uploadSpotPhoto } from '@/services/photos';
import { useCampus } from '@/state/AppProviders';
import { usePhotos, type SharedPhoto } from '@/state/PhotosProvider';
import { useRecent } from '@/state/RecentProvider';
import { timeAgo } from '@/utils/time';
import { makeStyles, useTheme } from '@/state/ThemeProvider';

const PHOTO_RULES = [
  'Avoid faces and people where you can (faces are blurred automatically)',
  'No names, ID cards, screens or documents',
  'Show the space and how full it is',
];

// quality 1: the blur step re-encodes the photo once, so don't compress it twice.
/** Alert.alert does nothing on react-native-web, so fall back to the browser's alert there. */
function notify(title: string, message: string) {
  if (Platform.OS === 'web') window.alert(`${title}\n\n${message}`);
  else Alert.alert(title, message);
}

const PICKER_OPTIONS = { mediaTypes: ['images'] as ImagePicker.MediaType[], quality: 1, exif: false };

// After tapping "Select" on a spot: optionally share a photo, then see recent
// photos of the space (a "live-ish" look at how busy it is).
export default function SelectSpotScreen() {
  const styles = useStyles();
  const { colors, font } = useTheme();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { getSpot } = useCampus();
  const { photosFor, addPhoto, markUploaded } = usePhotos();
  const { addVisit } = useRecent();
  const now = useNow();
  const [agreed, setAgreed] = useState(false);
  const [blurring, setBlurring] = useState(false);
  /** Blurred and waiting for the user to check it before it's shared. */
  const [preview, setPreview] = useState<SharedPhoto | null>(null);
  /** Blurs left today with the Floutage API, once known. */
  const [apiRemaining, setApiRemaining] = useState<number | null>(null);
  /** The preview was blurred by Floutage because on-device blur failed. */
  const [fellBack, setFellBack] = useState(false);
  const method = blurMethod();
  const remote = useRemotePhotos(id);
  /** Ids of this phone's photos that are uploading right now. */
  const [uploading, setUploading] = useState<string[]>([]);
  const localPhotos = photosFor(id);

  // Everyone's shared photos, plus this phone's photos that aren't online (yet), newest first.
  const photos = useMemo<RecentPhoto[]>(() => {
    const online = new Set(remote.photos.map((p) => p.storagePath));
    const shared: RecentPhoto[] = remote.photos.map((p) => ({ key: p.id, uri: p.url, takenAt: p.takenAt, label: null }));
    const local: RecentPhoto[] = localPhotos
      .filter((p) => !p.storagePath || !online.has(p.storagePath))
      .map((p) => ({
        key: p.id,
        uri: p.uri,
        takenAt: p.takenAt,
        label: uploading.includes(p.id) ? 'Uploading…' : p.storagePath ? null : 'Only on this phone',
      }));
    return [...shared, ...local].sort((a, b) => b.takenAt.localeCompare(a.takenAt));
  }, [remote.photos, localPhotos, uploading]);

  const spot = getSpot(id);
  if (!spot) {
    return <EmptyState icon="help-circle-outline" title="Spot Not Found" body="It may have been removed or renamed." />;
  }

  const finish = async (result: ImagePicker.ImagePickerResult) => {
    if (result.canceled) return;
    const asset = result.assets[0];
    const photoId = newPhotoId(spot.id);
    setBlurring(true);
    try {
      const blurred = await blurPhoto(asset.uri, { width: asset.width, height: asset.height }, photoId);
      setPreview({
        id: photoId,
        spotId: spot.id,
        uri: blurred.uri,
        takenAt: new Date().toISOString(),
        facesBlurred: blurred.facesBlurred,
        storagePath: null,
      });
      setFellBack(method === 'device' && blurred.method === 'api');
      if (blurred.remainingToday != null) setApiRemaining(blurred.remainingToday);
    } catch (e) {
      // Fail closed: nothing is saved if the blur didn't work.
      const reason = e instanceof PhotoBlurError ? e.reason : 'failed';
      if (reason === 'limit') setApiRemaining(0);
      notify(
        reason === 'limit' ? 'Daily limit reached' : 'Couldn’t blur this photo',
        reason === 'failed' ? `Nothing was saved. Please try again or pick another photo. (${(e as Error).message})` : (e as Error).message,
      );
    } finally {
      setBlurring(false);
    }
  };

  const sharePreview = () => {
    if (!preview) return;
    const photo = preview;
    addPhoto(photo);
    setUploading((ids) => [...ids, photo.id]);
    uploadSpotPhoto(photo)
      .then((path) => {
        if (!path) return; // no backend: it stays on this phone
        markUploaded(photo.id, path);
        remote.reload();
      })
      .catch((e: unknown) =>
        notify(
          'Saved on this phone only',
          `The photo couldn’t be uploaded, so others can’t see it. (${e instanceof Error ? e.message : 'Upload failed'})`,
        ),
      )
      .finally(() => setUploading((ids) => ids.filter((x) => x !== photo.id)));
    setPreview(null);
    setAgreed(false);
  };

  const discardPreview = () => {
    if (preview) discardPhoto(preview.uri);
    setPreview(null);
  };

  const takePhoto = async () => {
    const { granted } = await ImagePicker.requestCameraPermissionsAsync();
    if (!granted) {
      Alert.alert('Camera is off', 'Allow camera access in Settings, or choose a photo instead.');
      return;
    }
    finish(await ImagePicker.launchCameraAsync(PICKER_OPTIONS));
  };

  const choosePhoto = async () => finish(await ImagePicker.launchImageLibraryAsync(PICKER_OPTIONS));

  // Log the visit, close the popup and the detail page behind it, and land on the Activity tab.
  const studyHere = () => {
    if (preview) discardPhoto(preview.uri); // an unshared preview isn't kept
    addVisit(spot.id);
    router.dismissAll();
    router.navigate('/saved');
  };

  return (
    <View style={styles.screen}>
      <View style={styles.scroll}>
        <RibbonBackground />
        <ScrollView style={styles.scroll} contentContainerStyle={styles.content}>
          <RibbonClear style={{ gap: 2 }}>
            <Text style={font.title}>{spot.name}</Text>
            <Text style={font.caption}>Sharing a photo is optional. Tap Study Here when you’re ready to settle in.</Text>
          </RibbonClear>

          <View style={styles.card}>
            <Text style={font.heading}>Share A Photo (Optional)</Text>
            <Text style={font.body}>Help others see how the space looks right now. Please keep it anonymous:</Text>
            {PHOTO_RULES.map((rule) => (
              <View key={rule} style={styles.row}>
                <Ionicons name="checkmark-circle-outline" size={18} color={colors.primary} />
                <Text style={[font.body, { flex: 1 }]}>{rule}</Text>
              </View>
            ))}

            <Pressable
              style={styles.row}
              onPress={() => setAgreed((a) => !a)}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: agreed }}
            >
              <Ionicons name={agreed ? 'checkbox' : 'square-outline'} size={24} color={colors.primary} />
              <Text style={[font.body, { flex: 1 }]}>My photo has no names, screens or other personal information.</Text>
            </Pressable>

            {preview ? (
              <View style={styles.preview}>
                <Image
                  source={{ uri: preview.uri }}
                  style={styles.previewPhoto}
                  resizeMode="contain"
                  accessibilityLabel="Your blurred photo" />
                <Text style={font.body}>
                  {preview.facesBlurred === 0
                    ? 'No faces found.'
                    : `${preview.facesBlurred} ${preview.facesBlurred === 1 ? 'face' : 'faces'} blurred.`}{' '}
                {fellBack ? 'Blurring on your phone didn’t work, so Floutage blurred this one. ' : ''}
                  Check that no faces, names or screens are still visible.
                </Text>
                <View style={styles.buttons}>
                  <ShareButton icon="trash-outline" label="Discard" onPress={discardPreview} disabled={false} secondary />
                  <ShareButton icon="checkmark" label="Share Photo" onPress={sharePreview} disabled={false} />
                </View>
              </View>
            ) : blurring ? (
              <View style={[styles.row, styles.blurring]}>
                <ActivityIndicator color={colors.primary} />
                <Text style={font.body}>Blurring faces…</Text>
              </View>
            ) : (
              <View style={styles.buttons}>
                <ShareButton
                  icon="camera-outline"
                  label="Take Photo"
                  onPress={takePhoto}
                  disabled={!agreed}
                />
                <ShareButton
                  icon="images-outline"
                  label="Choose Photo"
                  onPress={choosePhoto}
                  disabled={!agreed}
                />
              </View>
            )}
            <Text style={styles.note}>
              {method === 'device'
                ? 'Faces are blurred on your phone before saving. If that fails, the photo is sent to Floutage, an outside service, to blur instead. The original isn’t kept, and shared photos are visible to everyone.'
                : `Photos are sent to Floutage, an outside service, to blur faces. The original isn’t kept, and shared photos are visible to everyone.${
                    apiRemaining != null ? ` ${apiRemaining} free ${apiRemaining === 1 ? 'blur' : 'blurs'} left today.` : ' About 10 free blurs a day.'
                  }`}
            </Text>
          </View>

          <View style={styles.card}>
            <View style={[styles.row, styles.recentHeader]}>
              <Text style={[font.heading, { flex: 1 }]}>Recent Photos</Text>
              {remote.loading ? (
                <ActivityIndicator color={colors.primary} />
              ) : (
                <Pressable onPress={remote.reload} hitSlop={10} accessibilityRole="button" accessibilityLabel="Refresh photos">
                  <Ionicons name="refresh" size={20} color={colors.primary} />
                </Pressable>
              )}
            </View>
            {remote.failed && <Text style={font.caption}>Couldn’t load everyone’s photos. Showing yours only.</Text>}
            {photos.length === 0 ? (
              <Text style={font.caption}>No photos yet. Be the first to share one.</Text>
            ) : (
              <View style={styles.grid}>
                {photos.map((p) => (
                  <View key={p.key} style={styles.tile}>
                    <Image source={{ uri: p.uri }} style={styles.photo} accessibilityLabel={`Photo of ${spot.name}`} />
                    <Text style={styles.ago}>
                      {timeAgo(p.takenAt, now)}
                      {p.label ? ` · ${p.label}` : ''}
                    </Text>
                  </View>
                ))}
              </View>
            )}
          </View>
        </ScrollView>
      </View>
      <View style={styles.footer}>
        <Pressable
          style={[styles.studyButton, blurring && { opacity: 0.4 }]}
          onPress={studyHere}
          disabled={blurring}
          accessibilityRole="button"
        >
          <Ionicons name="book-outline" size={20} color={colors.surface} />
          <Text style={styles.buttonText}>Study Here</Text>
        </Pressable>
      </View>
    </View>
  );
}

interface RecentPhoto {
  key: string;
  uri: string;
  takenAt: string;
  /** Shown after the time for this phone's photos that aren't online. */
  label: string | null;
}

function ShareButton({
  icon,
  label,
  onPress,
  disabled,
  secondary,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  onPress: () => void;
  disabled: boolean;
  secondary?: boolean;
}) {
  const styles = useStyles();
  const { colors } = useTheme();
  const fg = secondary ? colors.text : colors.surface;
  return (
    <Pressable
      style={[styles.button, secondary && styles.buttonSecondary, disabled && { opacity: 0.4 }]}
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
    >
      <Ionicons name={icon} size={20} color={fg} />
      <Text style={[styles.buttonText, { color: fg }]}>{label}</Text>
    </Pressable>
  );
}

const useStyles = makeStyles(({ colors }) => ({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.lg, gap: spacing.lg },
  card: {
    padding: spacing.lg,
    gap: spacing.md,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  buttons: { flexDirection: 'row', gap: spacing.md },
  button: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.md,
    borderRadius: radius.md,
    backgroundColor: colors.primary,
  },
  buttonSecondary: { backgroundColor: colors.background, borderWidth: 1, borderColor: colors.border },
  buttonText: { color: colors.surface, fontSize: 15, fontWeight: '700' },
  blurring: { justifyContent: 'center', paddingVertical: spacing.md },
  preview: { gap: spacing.md },
  previewPhoto: { width: '100%', aspectRatio: 4 / 3, borderRadius: radius.md, backgroundColor: colors.primaryLight },
  note: { fontSize: 12, color: colors.warning },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md },
  tile: { width: '47%', gap: spacing.xs },
  photo: { width: '100%', aspectRatio: 1, borderRadius: radius.md, backgroundColor: colors.primaryLight },
  ago: { fontSize: 12, color: colors.textMuted },
  scroll: { flex: 1 },
  studyButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'stretch',
    gap: spacing.sm,
    paddingVertical: spacing.lg,
    borderRadius: radius.md,
    backgroundColor: colors.primary,
  },
  footer: { padding: spacing.lg, backgroundColor: colors.surface, borderTopWidth: 1, borderTopColor: colors.border },
  recentHeader: { justifyContent: 'space-between' },
}));

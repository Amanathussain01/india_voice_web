
import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ActivityIndicator,
  Pressable,
} from 'react-native';
import { useVideoPlayer, VideoView } from 'expo-video';
import { SafeAreaView } from 'react-native-safe-area-context';

const LIVE_STREAM_URL =
  'https://d1msejlow1t3l4.cloudfront.net/fta/indiavoice/playlist.m3u8';

export default function LiveTVScreen() {
  const [isLoading, setIsLoading] = React.useState(true);
  const [hasError, setHasError] = React.useState(false);

  const player = useVideoPlayer(LIVE_STREAM_URL, (instance) => {
    instance.loop = false;
    instance.play();
  });

  React.useEffect(() => {
    const statusSubscription = player.addListener(
      'statusChange',
      (event) => {
        if (event.status === 'readyToPlay') {
          setIsLoading(false);
          setHasError(false);
        } else if (event.status === 'error') {
          setIsLoading(false);
          setHasError(true);
        } else if (event.status === 'loading') {
          setIsLoading(true);
        }
      }
    );

    return () => statusSubscription.remove();
  }, [player]);

  const retry = () => {
    setHasError(false);
    setIsLoading(true);
    player.replace(LIVE_STREAM_URL);
    player.play();
  };

  return (
    <SafeAreaView style={styles.container}>
      <Text style={styles.heading}>India Voice Live TV</Text>

      <View style={styles.liveRow}>
        <View style={styles.liveDot} />
        <Text style={styles.liveText}>LIVE</Text>
      </View>

      <View style={styles.videoContainer}>
        <VideoView
  player={player}
  style={styles.video}
  nativeControls
  contentFit="contain"
/>

        {isLoading && !hasError && (
          <View style={styles.overlay}>
            <ActivityIndicator size="large" color="#ffffff" />
            <Text style={styles.overlayText}>Loading Live TV...</Text>
          </View>
        )}

        {hasError && (
          <View style={styles.overlay}>
            <Text style={styles.errorText}>
              Live stream is currently unavailable.
            </Text>
            <Pressable style={styles.retryButton} onPress={retry}>
              <Text style={styles.retryText}>Try Again</Text>
            </Pressable>
          </View>
        )}
      </View>

      <Text style={styles.description}>
        Watch India Voice News Channel live.
      </Text>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#101114',
    padding: 16,
  },
  heading: {
    color: '#ffffff',
    fontSize: 23,
    fontWeight: 'bold',
    marginTop: 12,
  },
  liveRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 12,
    marginBottom: 16,
  },
  liveDot: {
    width: 9,
    height: 9,
    borderRadius: 5,
    backgroundColor: '#ff3030',
    marginRight: 7,
  },
  liveText: {
    color: '#ff4444',
    fontWeight: 'bold',
  },
  videoContainer: {
    width: '100%',
    aspectRatio: 16 / 9,
    backgroundColor: '#000000',
    borderRadius: 10,
    overflow: 'hidden',
  },
  video: {
    width: '100%',
    height: '100%',
  },
  overlay: {
  position: 'absolute',
  top: 0,
  right: 0,
  bottom: 0,
  left: 0,
  backgroundColor: '#000000',
  alignItems: 'center',
  justifyContent: 'center',
  padding: 15,
},
  overlayText: {
    color: '#ffffff',
    marginTop: 12,
  },
  errorText: {
    color: '#ffffff',
    textAlign: 'center',
    marginBottom: 15,
  },
  retryButton: {
    backgroundColor: '#e32636',
    paddingHorizontal: 22,
    paddingVertical: 10,
    borderRadius: 6,
  },
  retryText: {
    color: '#ffffff',
    fontWeight: 'bold',
  },
  description: {
    color: '#aaaaaa',
    marginTop: 18,
    fontSize: 14,
  },
});

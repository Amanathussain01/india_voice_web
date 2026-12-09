import { useLocalSearchParams } from 'expo-router';
import { View, Text, StyleSheet } from 'react-native';
import { WebView } from 'react-native-webview';

export default function VideoPlayerScreen() {
  const { videoId, title } = useLocalSearchParams<{
    videoId: string;
    title: string;
  }>();

  return (
    <View style={styles.container}>
      <Text style={styles.title}>{title}</Text>

    <WebView
  source={{
    html: `
      <!DOCTYPE html>
      <html>
        <head>
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <style>
            * { margin: 0; padding: 0; }
            html, body {
              width: 100%;
              height: 100%;
              background: #000;
              overflow: hidden;
            }
            iframe {
              width: 100%;
              height: 100%;
              border: 0;
            }
          </style>
        </head>
        <body>
          <iframe
            src="https://www.youtube.com/embed/${videoId}?autoplay=1&playsinline=1&origin=https://www.youtube.com"
            allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
            allowfullscreen>
          </iframe>
        </body>
      </html>
    `,
    baseUrl: 'https://www.youtube.com',
  }}
  javaScriptEnabled
  domStorageEnabled
  allowsFullscreenVideo
  mediaPlaybackRequiresUserAction={false}
  style={styles.player}
/>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
  },
  title: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
    padding: 15,
  },
  player: {
    flex: 1,
    backgroundColor: '#000',
  },
});
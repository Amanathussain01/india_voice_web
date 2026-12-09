
import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  Image,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { WebView } from 'react-native-webview';
import { useRouter } from 'expo-router';
import { API_BASE } from '../../constants/api';


type VideoItem = {
  id: string;
  title?: string;
  url: string;
  thumbnail?: string;
  videoId?: string;
  createdAt?: string;
};

function getYouTubeId(item: VideoItem): string | null {
  if (item.videoId) return item.videoId;

  const url = item.url || '';

  const match = url.match(
    /(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/
  );

  return match ? match[1] : null;
}

function getVideoId(video: VideoItem) {
  if (video.videoId) return video.videoId;

  const match = video.url.match(
    /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)([^&?/]+)/
  );

  return match?.[1] || '';
}

export default function VideoScreen() {
    const router = useRouter();
  const [videos, setVideos] = useState<VideoItem[]>([]);
  const [selectedVideo, setSelectedVideo] = useState<VideoItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const loadVideos = async () => {
    try {
      setError('');

      const response = await fetch(
        `${API_BASE}/api/public/youtube-videos`
      );

      if (!response.ok) {
        throw new Error('Videos load nahi ho paaye.');
      }

      const data = await response.json();
      const list = data.videos || [];

      setVideos(list);

      if (selectedVideo) {
        const updated = list.find(
          (item: VideoItem) => item.id === selectedVideo.id
        );
        setSelectedVideo(updated || null);
      }
    } catch (err: any) {
      setError(err.message || 'Something went wrong');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadVideos();
  }, []);

  const renderVideo = ({ item }: { item: VideoItem }) => {
    const videoId = getVideoId(item);
    const thumbnail =
      item.thumbnail ||
      (videoId
        ? `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`
        : '');

    return (
      <TouchableOpacity
        style={styles.card}
        activeOpacity={0.85}
       onPress={() => {
  const videoId = getYouTubeId(item);
  if (!videoId) {
    alert('Invalid YouTube video URL');
    return;
  }

  router.push({
    pathname: '/video-player',
    params: { videoId, title: item.title },
  });
}}
      >
        {thumbnail ? (
          <Image source={{ uri: thumbnail }} style={styles.thumbnail} />
        ) : (
          <View style={styles.thumbnailPlaceholder}>
            <Text style={styles.playIcon}>▶</Text>
          </View>
        )}

        <View style={styles.cardInfo}>
          <Text style={styles.videoTitle} numberOfLines={2}>
            {item.title || 'India Voice Video'}
          </Text>
          <Text style={styles.watchText}>▶ Watch Video</Text>
        </View>
      </TouchableOpacity>
    );
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#E51C32" />
        <Text style={styles.loadingText}>Loading videos...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.heading}>India Voice Videos</Text>
        <Text style={styles.subheading}>
          Latest videos from India Voice
        </Text>
      </View>

      {selectedVideo && getVideoId(selectedVideo) ? (
        <View style={styles.playerContainer}>
          <View style={styles.playerHeader}>
            <Text style={styles.playerTitle} numberOfLines={2}>
              {selectedVideo.title || 'India Voice Video'}
            </Text>

            <TouchableOpacity onPress={() => setSelectedVideo(null)}>
              <Text style={styles.closeButton}>✕</Text>
            </TouchableOpacity>
          </View>

          <WebView
            source={{
              uri: `https://www.youtube.com/embed/${getVideoId(
                selectedVideo
              )}?autoplay=1&playsinline=1`,
            }}
            style={styles.player}
            allowsFullscreenVideo
            javaScriptEnabled
            domStorageEnabled
          />
        </View>
      ) : null}

      {error ? (
        <View style={styles.center}>
          <Text style={styles.errorText}>{error}</Text>
          <TouchableOpacity style={styles.retryButton} onPress={loadVideos}>
            <Text style={styles.retryText}>Try Again</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          data={videos}
          keyExtractor={(item) => item.id}
          renderItem={renderVideo}
          contentContainerStyle={styles.list}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => {
                setRefreshing(true);
                loadVideos();
              }}
            />
          }
          ListEmptyComponent={
            <View style={styles.center}>
              <Text style={styles.emptyTitle}>No Videos Available</Text>
              <Text style={styles.loadingText}>
                Dashboard se add kiye gaye videos yahan dikhenge.
              </Text>
            </View>
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F6F8',
  },
  header: {
    backgroundColor: '#FFFFFF',
    padding: 18,
  },
  heading: {
    fontSize: 23,
    fontWeight: '900',
    color: '#172033',
    paddingTop: 50,
  },
  subheading: {
    fontSize: 13,
    color: '#777',
    marginTop: 5,
  },
  list: {
    padding: 14,
    paddingBottom: 25,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    marginBottom: 14,
    overflow: 'hidden',
    elevation: 2,
  },
  thumbnail: {
    width: '100%',
    height: 205,
    backgroundColor: '#DDD',
  },
  thumbnailPlaceholder: {
    height: 205,
    backgroundColor: '#222',
    justifyContent: 'center',
    alignItems: 'center',
  },
  playIcon: {
    fontSize: 45,
    color: '#FFFFFF',
  },
  cardInfo: {
    padding: 18,
  },
  videoTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#172033',
  },
  watchText: {
    color: '#E51C32',
    fontWeight: '700',
    marginTop: 8,
  },
  playerContainer: {
    backgroundColor: '#FFFFFF',
    margin: 12,
    borderRadius: 10,
    overflow: 'hidden',
  },
  playerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 12,
  },
  playerTitle: {
    flex: 1,
    fontWeight: '800',
    color: '#172033',
    marginRight: 10,
  },
  closeButton: {
    color: '#E51C32',
    fontSize: 21,
    fontWeight: '800',
  },
  player: {
    height: 225,
    backgroundColor: '#000000',
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 25,
  },
  loadingText: {
    color: '#777',
    marginTop: 10,
    textAlign: 'center',
  },
  emptyTitle: {
    fontSize: 19,
    fontWeight: '800',
    color: '#172033',
  },
  errorText: {
    color: '#D00000',
    textAlign: 'center',
  },
  retryButton: {
    marginTop: 12,
    backgroundColor: '#E51C32',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 8,
  },
  retryText: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
});

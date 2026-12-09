
import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  StatusBar,
  Image,
  ActivityIndicator,
  RefreshControl,
  Animated,
  Easing,
} from 'react-native';

import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { API_BASE } from '../../constants/api';


const defaultCategories = [
  'होम',
  'देश',
  'विदेश',
  'राजनीति',
  'बिहार',
  'उत्तर प्रदेश',
  'खेल',
  'मनोरंजन',
];

type NewsItem = {
  id: string;
  title: string;
  summary?: string;
  excerpt?: string;
  category?: string;
  categories?: string[];
  image?: string;
  date?: string;
  publishedAt?: string;
  authorName?: string;
  href?: string;
  breakingUpdate?: boolean;
  slug?: string;
  text?: string;
  headline?: string;
};

export default function HomeScreen() {
  const router = useRouter();

  const [selectedCategory, setSelectedCategory] = useState('होम');
  const [news, setNews] = useState<NewsItem[]>([]);
  const [categories, setCategories] = useState(defaultCategories);
  const [breakingNews, setBreakingNews] = useState<NewsItem[]>([]);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  // Ticker animation
  const tickerX = React.useRef(new Animated.Value(0)).current;
  const [tickerWidth, setTickerWidth] = useState(0);

  // Fetch latest news
  const loadNews = async () => {
    try {
      console.log('API_BASE:', API_BASE);
      console.log('News URL:', `${API_BASE}/api/public/posts`);
      setError('');

      const categoryQuery =
        selectedCategory !== 'होम'
          ? `?category=${encodeURIComponent(selectedCategory)}`
          : '';

      const response = await fetch(
        `${API_BASE}/api/public/posts${categoryQuery}`
      );

      if (!response.ok) {
        throw new Error('News load nahi ho paayi');
      }

      const data = await response.json();

      setNews(
        Array.isArray(data.posts) ? data.posts : []
      );
    } catch (err) {
      console.log('News API Error:', err);

      setError(
        'News load nahi ho pa rahi. Internet aur backend check karein.'
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  // Fetch categories and breaking news
  const loadExtraData = async () => {
    // Categories API
    try {
      const response = await fetch(
        `${API_BASE}/api/public/categories`
      );

      const data = await response.json();

      if (
        Array.isArray(data.categories) &&
        data.categories.length > 0
      ) {
        const names = data.categories
          .map((item: any) =>
            typeof item === 'string' ? item : item.name
          )
          .filter(Boolean);

        setCategories([
          'होम',
          ...names.filter(
            (name: string) => name !== 'होम'
          ),
        ]);
      }
    } catch (err) {
      console.log('Categories API Error:', err);
    }

    // Breaking News API
    try {
      const response = await fetch(
        `${API_BASE}/api/public/breaking-updates`
      );

      if (!response.ok) {
        throw new Error('Breaking news load failed');
      }

      const data = await response.json();

      if (Array.isArray(data.items)) {
        const validNews = data.items
          .map((item: any, index: number) => ({
            ...item,
            id: String(item.id ?? item._id ?? index),
            title: String(
              item.title ?? item.text ?? item.headline ?? ''
            ).trim(),
          }))
          .filter((item: NewsItem) => item.title.length > 0);

        setBreakingNews(validNews);
      }
    } catch (err) {
      console.log('Breaking API Error:', err);
    }
  };

  // Load news when category changes
  useEffect(() => {
    loadNews();
  }, [selectedCategory]);

  // Load categories and breaking news
  useEffect(() => {
    loadExtraData();
  }, []);

  // Pull to refresh
  const onRefresh = () => {
    setRefreshing(true);
    loadNews();
    loadExtraData();
  };

  // Continuous ticker animation
  useEffect(() => {
    if (!tickerWidth || breakingNews.length === 0) {
      return;
    }

    tickerX.stopAnimation();
    tickerX.setValue(0);

    const speed = 45;
    const duration = (tickerWidth / speed) * 1000;

    const animation = Animated.loop(
  Animated.timing(tickerX, {
    toValue: -tickerWidth,
    duration,
    easing: Easing.linear,
    useNativeDriver: true,
    isInteraction: false,
  })
);

    animation.start();

    return () => {
      animation.stop();
    };
  }, [tickerWidth, breakingNews]);

  const heroNews = news[0];
  const latestNews = news.slice(1);

  const getCategory = (item: NewsItem) =>
    item.category || item.categories?.[0] || 'खबर';

  const getDate = (item: NewsItem) =>
    item.date ||
    (item.publishedAt
      ? new Date(item.publishedAt).toLocaleDateString('hi-IN')
      : 'ताजा खबर');

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" />

      {/* HEADER */}
      <View style={styles.header}>
        <View>
          <Text style={styles.logo}>
            INDIA <Text style={styles.logoRed}>VOICE</Text>
          </Text>

          <Text style={styles.tagline}>
            आपकी आवाज, आपकी खबर
          </Text>
        </View>

        <TouchableOpacity style={styles.searchButton}>
          <Text style={styles.searchIcon}>⌕</Text>
        </TouchableOpacity>
      </View>

      {/* JOB APPLICATION */}
      <TouchableOpacity
        style={styles.liveButton}
        onPress={() => router.push('/job-application')}
        activeOpacity={0.85}
      >
        <View style={styles.liveDot} />
        <Text style={styles.liveText}>JOB</Text>

        <Text style={styles.liveSubtext}>
          India Voice से जुड़ें – Apply Now
        </Text>

        <Text style={styles.liveArrow}>→</Text>
      </TouchableOpacity>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
          />
        }
      >
        {/* BREAKING NEWS TICKER */}
        <View style={styles.breakingContainer}>
          <View style={styles.breakingLabel}>
            <View style={styles.breakingDot} />

            <Text style={styles.breakingLabelText} numberOfLines={1}>
              NEWS FLASH
            </Text>
          </View>

          <View style={styles.tickerWindow}>
            {breakingNews.length > 0 ? (
              <ScrollView
                horizontal
                scrollEnabled={false}
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.tickerScrollContent}
              >
                <Animated.View
                  style={[
                    styles.tickerTrack,
                    { transform: [{ translateX: tickerX }] },
                  ]}
                >
                  <View
                    style={styles.tickerGroup}
                    onLayout={(e) => {
                      const w = e.nativeEvent.layout.width;
                      if (w > 0) setTickerWidth(w);
                    }}
                  >
                    {breakingNews.map((item, index) => (
                      <Text
                        key={`first-${item.id}-${index}`}
                        style={styles.tickerText}
                        numberOfLines={1}
                      >
                        {String(item.title || "").replace(/\s+/g, " ")}
                      </Text>
                    ))}
                  </View>

                  <View style={styles.tickerGroup}>
                    {breakingNews.map((item, index) => (
                      <Text
                        key={`second-${item.id}-${index}`}
                        style={styles.tickerText}
                        numberOfLines={1}
                      >
                        {String(item.title || "").replace(/\s+/g, " ")}
                      </Text>
                    ))}
                  </View>
                </Animated.View>
              </ScrollView>
            ) : (
              <Text style={styles.tickerText} numberOfLines={1}>
                अभी कोई News Flash नहीं है।
              </Text>
            )}
          </View>
        </View>

        {/* CATEGORIES */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>
            खबरों की दुनिया
          </Text>
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.categoryList}
        >
          {categories.map((category) => (
            <TouchableOpacity
              key={category}
              onPress={() => setSelectedCategory(category)}
              style={[
                styles.categoryChip,
                selectedCategory === category &&
                  styles.selectedChip,
              ]}
            >
              <Text
                style={[
                  styles.categoryText,
                  selectedCategory === category &&
                    styles.selectedCategoryText,
                ]}
              >
                {category}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        {/* TOP HEADLINE */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>
            आज की बड़ी खबर
          </Text>

          <Text style={styles.viewAll}>सभी देखें →</Text>
        </View>

        {loading && !heroNews ? (
          <View style={styles.loadingWrap}>
            <ActivityIndicator
              size="large"
              color="#E51C32"
            />

            <Text style={styles.newsTime}>
              खबरें लोड हो रही हैं...
            </Text>
          </View>
        ) : error && !heroNews ? (
          <View style={styles.loadingWrap}>
            <Text style={styles.errorText}>{error}</Text>

            <TouchableOpacity
              style={styles.retryButton}
              onPress={() => {
                setLoading(true);
                loadNews();
              }}
            >
              <Text style={styles.retryText}>
                दोबारा कोशिश करें
              </Text>
            </TouchableOpacity>
          </View>
        ) : heroNews ? (
          <TouchableOpacity
            style={styles.heroCard}
            onPress={() => {
              if (heroNews.slug) {
                router.push(`/news/${heroNews.slug}`);
              }
            }}
          >
            <View style={styles.heroImage}>
              {heroNews.image ? (
                <Image
                  source={{ uri: heroNews.image }}
                  style={styles.heroPhoto}
                  resizeMode="cover"
                />
              ) : (
                <Text style={styles.heroEmoji}>🇮🇳</Text>
              )}

              <View style={styles.heroImageLabel}>
                <Text style={styles.heroImageLabelText}>
                  TOP HEADLINE
                </Text>
              </View>
            </View>

            <View style={styles.heroContent}>
              <Text style={styles.heroCategory}>
                {getCategory(heroNews)}
              </Text>

              <Text style={styles.heroTitle}>
                {heroNews.title}
              </Text>

              <Text style={styles.newsTime}>
                {getDate(heroNews)} •{' '}
                {heroNews.authorName || 'India Voice'}
              </Text>
            </View>
          </TouchableOpacity>
        ) : (
          <Text style={styles.emptyText}>
            अभी कोई खबर उपलब्ध नहीं है।
          </Text>
        )}

        {/* LATEST NEWS */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>
            ताजा खबरें
          </Text>

          <Text style={styles.viewAll}>और देखें →</Text>
        </View>

        {latestNews.map((item) => (
          <TouchableOpacity
            key={item.id}
            style={styles.newsCard}
            onPress={() => {
              if (item.slug) {
                router.push(`/news/${item.slug}`);
              }
            }}
          >
            {item.image ? (
              <Image
                source={{ uri: item.image }}
                style={styles.newsImage}
                resizeMode="cover"
              />
            ) : (
              <View style={styles.newsImage}>
                <Text style={styles.newsEmoji}>📰</Text>
              </View>
            )}

            <View style={styles.newsContent}>
              <Text style={styles.newsCategory}>
                {getCategory(item)}
              </Text>

              <Text
                style={styles.newsTitle}
                numberOfLines={3}
              >
                {item.title}
              </Text>

              <Text style={styles.newsTime}>
                {getDate(item)}
              </Text>
            </View>
          </TouchableOpacity>
        ))}

        {!loading && news.length === 1 && (
          <Text style={styles.emptyText}>
            और खबरें जल्द आएंगी।
          </Text>
        )}

        {/* FOOTER */}
        <View style={styles.footer}>
          <Text style={styles.footerLogo}>
            INDIA VOICE
          </Text>

          <Text style={styles.footerText}>
            आपकी आवाज, आपकी खबर
          </Text>

          <Text style={styles.copyright}>
            © 2026 India Voice. All Rights Reserved.
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F6F7F9',
  },

  header: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 18,
    paddingVertical: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },

  logo: {
    fontSize: 25,
    fontWeight: '900',
    color: '#172033',
    letterSpacing: -1,
  },

  logoRed: {
    color: '#E51C32',
  },

  tagline: {
    color: '#777777',
    fontSize: 11,
    marginTop: 2,
  },

  searchButton: {
    width: 42,
    height: 42,
    borderRadius: 22,
    backgroundColor: '#F3F3F3',
    alignItems: 'center',
    justifyContent: 'center',
  },

  searchIcon: {
    fontSize: 28,
    color: '#222222',
  },

  liveButton: {
    backgroundColor: '#172033',
    marginHorizontal: 15,
    marginTop: 10,
    padding: 13,
    borderRadius: 9,
    flexDirection: 'row',
    alignItems: 'center',
  },

  liveDot: {
    height: 9,
    width: 9,
    borderRadius: 5,
    backgroundColor: '#FF263C',
    marginRight: 8,
  },

  liveText: {
    color: '#FFFFFF',
    fontWeight: '900',
    fontSize: 13,
  },

  liveSubtext: {
    color: '#D7DCE5',
    fontSize: 12,
    flex: 1,
    marginLeft: 8,
  },

  liveArrow: {
    color: '#FFFFFF',
    fontSize: 16,
  },

  scrollContent: {
    paddingBottom: 20,
  },

  // BREAKING NEWS
  breakingContainer: {
    flexDirection: 'row',
    height: 48,
    backgroundColor: '#101C35',
    marginTop: 12,
    marginHorizontal: 15,
    borderRadius: 8,
    overflow: 'hidden',
    alignItems: 'center',
  },

  breakingLabel: {
    backgroundColor: '#E51C32',
    height: '100%',
    paddingHorizontal: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },

  breakingDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: '#FFFFFF',
  },

  breakingLabelText: {
    color: '#FFFFFF',
    fontWeight: '900',
    fontSize: 10,
  },

  tickerWindow: {
    flex: 1,
    height: '100%',
    overflow: 'hidden',
    justifyContent: 'center',
  },

  tickerScrollContent: {
    alignItems: 'center',
  },

  tickerTrack: {
    flexDirection: 'row',
    alignItems: 'center',
  },

  tickerGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    flexShrink: 0,
  },

  tickerItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    flexShrink: 0,
  },

  tickerDiamond: {
    color: '#E51C32',
    fontSize: 11,
    marginRight: 7,
  },

 tickerText: {
  color: '#FFFFFF',
  fontSize: 13,
  fontWeight: '600',
  marginRight: 40,
  flexShrink: 0,
},

  // SECTION
  sectionHeader: {
    marginHorizontal: 17,
    marginTop: 23,
    marginBottom: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },

  sectionTitle: {
    color: '#172033',
    fontSize: 18,
    fontWeight: '900',
  },

  viewAll: {
    color: '#E51C32',
    fontSize: 12,
    fontWeight: '700',
  },

  // CATEGORIES
  categoryList: {
    paddingHorizontal: 15,
    gap: 9,
  },

  categoryChip: {
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: 20,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E8E9ED',
  },

  selectedChip: {
    backgroundColor: '#E51C32',
    borderColor: '#E51C32',
  },

  categoryText: {
    color: '#4C5260',
    fontWeight: '600',
    fontSize: 12,
  },

  selectedCategoryText: {
    color: '#FFFFFF',
  },

  // HERO NEWS
  heroCard: {
    marginHorizontal: 15,
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    overflow: 'hidden',
    elevation: 2,
  },

  heroImage: {
    height: 175,
    backgroundColor: '#DCE8F9',
    justifyContent: 'center',
    alignItems: 'center',
  },

  heroEmoji: {
    fontSize: 75,
  },

  heroPhoto: {
    width: '100%',
    height: '100%',
    position: 'absolute',
  },

  heroImageLabel: {
    position: 'absolute',
    bottom: 10,
    left: 12,
    backgroundColor: '#E51C32',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 4,
  },

  heroImageLabelText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '900',
  },

  heroContent: {
    padding: 14,
  },

  heroCategory: {
    color: '#E51C32',
    fontSize: 12,
    fontWeight: '800',
  },

  heroTitle: {
    fontSize: 18,
    lineHeight: 27,
    color: '#172033',
    fontWeight: '900',
    marginTop: 7,
  },

  newsTime: {
    fontSize: 11,
    color: '#9297A1',
    marginTop: 8,
  },

  // LATEST NEWS
  newsCard: {
    marginHorizontal: 15,
    marginBottom: 11,
    padding: 10,
    backgroundColor: '#FFFFFF',
    borderRadius: 10,
    flexDirection: 'row',
    gap: 12,
  },

  newsImage: {
    width: 105,
    height: 100,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },

  newsEmoji: {
    fontSize: 40,
  },

  newsContent: {
    flex: 1,
    justifyContent: 'center',
  },

  newsCategory: {
    color: '#E51C32',
    fontSize: 11,
    fontWeight: '800',
  },

  newsTitle: {
    color: '#202838',
    fontSize: 13,
    lineHeight: 20,
    fontWeight: '800',
    marginTop: 5,
  },

  // FOOTER
  footer: {
    alignItems: 'center',
    padding: 25,
  },

  footerLogo: {
    fontSize: 20,
    fontWeight: '900',
    color: '#E51C32',
  },

  footerText: {
    color: '#777777',
    fontSize: 12,
    marginTop: 5,
  },

  copyright: {
    color: '#A0A0A0',
    fontSize: 10,
    marginTop: 12,
  },

  // LOADING AND ERRORS
  loadingWrap: {
    padding: 30,
    alignItems: 'center',
    justifyContent: 'center',
  },

  errorText: {
    color: '#E51C32',
    fontSize: 13,
    textAlign: 'center',
    marginBottom: 12,
  },

  retryButton: {
    backgroundColor: '#E51C32',
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 7,
  },

  retryText: {
    color: '#FFFFFF',
    fontWeight: '700',
  },

  emptyText: {
    textAlign: 'center',
    color: '#777777',
    padding: 20,
  },
});

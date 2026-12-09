
import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Image,
  ActivityIndicator,
  TouchableOpacity,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { WebView } from 'react-native-webview';
import { useSavedNews } from '@/context/SavedNewsContext';
import { API_BASE, SUMMARY_API } from '../../constants/api';

type NewsItem = {
  id: string;
  title: string;
  summary?: string;
  content?: string;
  image?: string;
  categories?: string[];
  category?: string;
  authorName?: string;
  date?: string;
  publishedAt?: string;
};

export default function NewsDetailScreen() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const router = useRouter();
  const { toggleSave, isSaved } = useSavedNews();

  const [webViewHeight, setWebViewHeight] = useState(500);
  const [news, setNews] = useState<NewsItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [summaryLanguage, setSummaryLanguage] = useState<'hi' | 'en'>('hi');
const [aiSummary, setAiSummary] = useState('');
const [summaryLoading, setSummaryLoading] = useState(false);
const [summaryError, setSummaryError] = useState('');

  useEffect(() => {
    const loadNews = async () => {
      try {
        setLoading(true);
        setError('');

        const response = await fetch(
          `${API_BASE}/api/public/posts/${encodeURIComponent(slug)}`
        );

        if (!response.ok) {
          throw new Error('News nahi mil paayi');
        }

        const data = await response.json();

        if (!data.post) {
          throw new Error('Article not found');
        }

        setNews(data.post);
      } catch (err) {
        console.log('Detail API Error:', err);
        setError('News load nahi ho paayi. Dobara try karein.');
      } finally {
        setLoading(false);
      }
    };

    if (slug) loadNews();
  }, [slug]);

  const generateAISummary = async () => {
  if (!slug) return;

  setSummaryLoading(true);
  setSummaryError('');
  console.log('CURRENT NEWS SLUG:', slug);

  try {
    const response = await fetch(SUMMARY_API, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        slug,
        language: summaryLanguage,
      }),
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || 'Summary generate nahi ho paayi.');
    }

    if (!data.summary) {
      throw new Error('AI ne empty summary return ki.');
    }

    setAiSummary(data.summary);
  } catch (err) {
    console.log('AI Summary Error:', err);
    setSummaryError(
      err instanceof Error
        ? err.message
        : 'Summary generate nahi ho paayi.'
    );
  } finally {
    setSummaryLoading(false);
  }
};

  const articleHTML = `
    <!DOCTYPE html>
    <html>
      <head>
        <meta name="viewport" content="width=device-width, initial-scale=1.0">

        <style>
          body {
            font-family: -apple-system, sans-serif;
            font-size: 17px;
            line-height: 1.8;
            color: #303642;
            margin: 0;
            padding: 4px;
            overflow-wrap: break-word;
          }

          p {
            margin-bottom: 18px;
          }

          h1, h2, h3 {
            color: #172033;
            line-height: 1.5;
          }

          img {
            max-width: 100%;
            height: auto;
          }

          a {
            color: #E51C32;
          }
        </style>

        <script>
          function sendHeight() {
            const height = document.documentElement.scrollHeight;

            if (window.ReactNativeWebView) {
              window.ReactNativeWebView.postMessage(String(height));
            }
          }

          window.addEventListener('load', sendHeight);
          window.addEventListener('resize', sendHeight);

          window.addEventListener('load', function() {
            document.querySelectorAll('img').forEach(function(img) {
              img.addEventListener('load', sendHeight);
              img.addEventListener('error', sendHeight);
            });
          });

          setTimeout(sendHeight, 500);
          setTimeout(sendHeight, 1500);
          setTimeout(sendHeight, 3000);
        </script>
      </head>

      <body>
        ${news?.content || '<p>Article content available nahi hai.</p>'}
      </body>
    </html>
  `;


  if (loading) {
    return (
      <SafeAreaView style={styles.center}>
        <Stack.Screen options={{ title: 'News Detail' }} />
        <ActivityIndicator size="large" color="#E51C32" />
        <Text style={styles.statusText}>खबर लोड हो रही है...</Text>
      </SafeAreaView>
    );
  }

  if (error || !news) {
    return (
      <SafeAreaView style={styles.center}>
        <Stack.Screen options={{ title: 'News Detail' }} />
        <Text style={styles.errorText}>
          {error || 'News nahi mili'}
        </Text>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => router.back()}
        >
          <Text style={styles.backButtonText}>वापस जाएं</Text>
        </TouchableOpacity>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <Stack.Screen
        options={{
          title: 'India Voice',
          headerBackTitle: 'Back',
          headerTintColor: '#172033',
        }}
      />

      <ScrollView showsVerticalScrollIndicator={false}>
        {news.image ? (
          <Image
            source={{ uri: news.image }}
            style={styles.image}
            resizeMode="cover"
          />
        ) : null}

        <View style={styles.content}>
            <TouchableOpacity
  style={styles.bookmarkButton}
  onPress={() =>
    toggleSave({
      id: news.id,
      slug,
      title: news.title,
      image: news.image,
      summary: news.summary,
      category: news.category || news.categories?.[0],
      date: news.date || news.publishedAt,
    })
  }
>
  <Text style={styles.bookmarkButtonText}>
    {isSaved(news.id) ? '🔖 Saved' : '🔖 Save News'}
  </Text>
</TouchableOpacity>
          <Text style={styles.category}>
            {news.category || news.categories?.[0] || 'खबर'}
          </Text>

          <Text style={styles.title}>{news.title}</Text>

          <Text style={styles.meta}>
            {news.date ||
              (news.publishedAt
                ? new Date(news.publishedAt).toLocaleDateString('hi-IN')
                : '')}
            {'  •  '}
            {news.authorName || 'India Voice'}
          </Text>

          {!!news.summary && (
            <Text style={styles.summary}>{news.summary}</Text>
          )}


<View style={styles.aiSummaryCard}>
  <Text style={styles.aiSummaryTitle}>
    ✨ AI News Summary
  </Text>

  <Text style={styles.aiSummarySubtext}>
    खबर का छोटा और आसान सार पढ़ें।
  </Text>

  <View style={styles.aiLanguageRow}>
    <TouchableOpacity
      style={[
        styles.aiLanguageButton,
        summaryLanguage === 'hi' && styles.aiLanguageButtonActive,
      ]}
      onPress={() => {
        setSummaryLanguage('hi');
        setAiSummary('');
        setSummaryError('');
      }}
      disabled={summaryLoading}
    >
      <Text
        style={[
          styles.aiLanguageText,
          summaryLanguage === 'hi' && styles.aiLanguageTextActive,
        ]}
      >
        हिंदी
      </Text>
    </TouchableOpacity>

    <TouchableOpacity
      style={[
        styles.aiLanguageButton,
        summaryLanguage === 'en' && styles.aiLanguageButtonActive,
      ]}
      onPress={() => {
        setSummaryLanguage('en');
        setAiSummary('');
        setSummaryError('');
      }}
      disabled={summaryLoading}
    >
      <Text
        style={[
          styles.aiLanguageText,
          summaryLanguage === 'en' && styles.aiLanguageTextActive,
        ]}
      >
        English
      </Text>
    </TouchableOpacity>
  </View>

  <TouchableOpacity
    style={[
      styles.aiGenerateButton,
      summaryLoading && styles.aiGenerateButtonDisabled,
    ]}
    onPress={generateAISummary}
    disabled={summaryLoading}
  >
    {summaryLoading ? (
      <ActivityIndicator color="#FFFFFF" />
    ) : (
      <Text style={styles.aiGenerateButtonText}>
        ✨ {aiSummary ? 'Regenerate Summary' : 'Generate AI Summary'}
      </Text>
    )}
  </TouchableOpacity>

  {summaryLoading && (
    <Text style={styles.aiSummaryLoading}>
      AI खबर पढ़कर सारांश तैयार कर रहा है...
    </Text>
  )}

  {!!summaryError && (
    <Text style={styles.aiSummaryError}>{summaryError}</Text>
  )}

  {!!aiSummary && (
    <View style={styles.aiSummaryResult}>
      <Text style={styles.aiSummaryResultTitle}>
        ✨ AI द्वारा तैयार सारांश
      </Text>
      <Text style={styles.aiSummaryText}>{aiSummary}</Text>
    </View>
  )}
</View>


          <View style={styles.divider} />

          

<WebView
  originWhitelist={['*']}
  source={{ html: articleHTML }}
  style={[styles.webview, { height: webViewHeight }]}
  scrollEnabled={false}
  automaticallyAdjustContentInsets={false}
  javaScriptEnabled={true}
  domStorageEnabled={false}
  onMessage={(event) => {
    const height = Number(event.nativeEvent.data);

    if (Number.isFinite(height) && height > 0) {
      setWebViewHeight(height);
    }
  }}
/>


        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 25,
    backgroundColor: '#FFFFFF',
  },
  statusText: {
    marginTop: 12,
    color: '#777777',
  },
  errorText: {
    color: '#E51C32',
    textAlign: 'center',
  },
  backButton: {
    backgroundColor: '#E51C32',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 8,
    marginTop: 15,
  },
  backButtonText: {
    color: '#FFFFFF',
    fontWeight: 'bold',
  },
  image: {
    width: '100%',
    height: 240,
    backgroundColor: '#EEEEEE',
  },
  content: {
    padding: 17,
  },
  category: {
    color: '#E51C32',
    fontSize: 13,
    fontWeight: '800',
    marginBottom: 9,
  },
  title: {
    fontSize: 23,
    lineHeight: 34,
    fontWeight: '900',
    color: '#172033',
  },
  meta: {
    color: '#9297A1',
    fontSize: 12,
    marginTop: 13,
  },
  summary: {
    color: '#4C5260',
    fontSize: 16,
    lineHeight: 25,
    fontWeight: '600',
    marginTop: 20,
  },
  divider: {
    height: 1,
    backgroundColor: '#EEEEEE',
    marginVertical: 18,
  },
  webview: {
  width: '100%',
  backgroundColor: '#FFFFFF',
},

  aiSummaryCard: {
    backgroundColor: '#FFF7F7',
    borderWidth: 1,
    borderColor: '#F5DADA',
    borderRadius: 14,
    padding: 15,
    marginTop: 20,
    marginBottom: 15,
  },
  aiSummaryTitle: {
    fontSize: 18,
    fontWeight: '900',
    color: '#172033',
  },
  aiSummarySubtext: {
    fontSize: 13,
    color: '#777777',
    marginTop: 6,
  },
  aiLanguageRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 15,
    marginBottom: 14,
  },
  aiLanguageButton: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E0E0E0',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
  },
  aiLanguageButtonActive: {
    backgroundColor: '#E51C32',
    borderColor: '#E51C32',
  },
  aiLanguageText: {
    color: '#444444',
    fontWeight: '700',
  },
  aiLanguageTextActive: {
    color: '#FFFFFF',
  },
  aiGenerateButton: {
    backgroundColor: '#E51C32',
    paddingVertical: 13,
    borderRadius: 9,
    alignItems: 'center',
  },
  aiGenerateButtonDisabled: {
    opacity: 0.6,
  },
  aiGenerateButtonText: {
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 14,
  },
  aiSummaryLoading: {
    color: '#777777',
    textAlign: 'center',
    marginTop: 12,
  },
  aiSummaryError: {
    color: '#E51C32',
    marginTop: 12,
    fontSize: 13,
  },
  aiSummaryResult: {
    backgroundColor: '#FFFFFF',
    padding: 13,
    borderRadius: 9,
    marginTop: 15,
  },
  aiSummaryResultTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: '#E51C32',
    marginBottom: 8,
  },
  aiSummaryText: {
    fontSize: 15,
    lineHeight: 24,
    color: '#303747',
  },
  bookmarkButton: {
  alignSelf: 'flex-end',
  backgroundColor: '#FFF1F2',
  paddingHorizontal: 16,
  paddingVertical: 10,
  borderRadius: 8,
  marginBottom: 15,
},
bookmarkButtonText: {
  color: '#E51C32',
  fontWeight: '800',
},

});

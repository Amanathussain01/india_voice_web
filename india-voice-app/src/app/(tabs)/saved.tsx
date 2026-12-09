
import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  Image,
  TouchableOpacity,
} from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useSavedNews } from '@/context/SavedNewsContext';

export default function SavedScreen() {
  const router = useRouter();
  const { savedNews, toggleSave } = useSavedNews();

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Saved News</Text>
        <Text style={styles.count}>{savedNews.length} Saved</Text>
      </View>

      <FlatList
        data={savedNews}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Text style={styles.emptyIcon}>🔖</Text>
            <Text style={styles.emptyTitle}>No Saved News</Text>
            <Text style={styles.emptyText}>
              Aapki bookmark ki hui news yahan dikhegi.
            </Text>
          </View>
        }
        renderItem={({ item }) => (
          <View style={styles.card}>
            <TouchableOpacity
              style={styles.newsContent}
              onPress={() =>
                router.push({
                  pathname: '/news/[slug]',
                  params: { slug: item.slug || item.id },
                })
              }
            >
              {item.image ? (
                <Image
                  source={{ uri: item.image }}
                  style={styles.image}
                />
              ) : (
                <View style={styles.imagePlaceholder}>
                  <Text>INDIA VOICE</Text>
                </View>
              )}

              <View style={styles.details}>
                <Text style={styles.category}>
                  {item.category || 'खबर'}
                </Text>
                <Text style={styles.newsTitle} numberOfLines={3}>
                  {item.title}
                </Text>
                <Text style={styles.date}>
                  {item.date || ''}
                </Text>
              </View>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.removeButton}
              onPress={() => toggleSave(item)}
            >
              <Text style={styles.removeText}>Remove 🔖</Text>
            </TouchableOpacity>
          </View>
        )}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F6F8',
  },
  header: {
    padding: 18,
    backgroundColor: '#FFFFFF',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  title: {
    fontSize: 23,
    fontWeight: '900',
    color: '#172033',
  },
  count: {
    color: '#E51C32',
    fontWeight: '700',
  },
  list: {
    padding: 15,
    flexGrow: 1,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    marginBottom: 15,
    padding: 12,
  },
  newsContent: {
    flexDirection: 'row',
  },
  image: {
    width: 105,
    height: 105,
    borderRadius: 9,
    backgroundColor: '#EEEEEE',
  },
  imagePlaceholder: {
    width: 105,
    height: 105,
    borderRadius: 9,
    backgroundColor: '#FDEBED',
    justifyContent: 'center',
    alignItems: 'center',
  },
  details: {
    flex: 1,
    marginLeft: 12,
  },
  category: {
    color: '#E51C32',
    fontSize: 12,
    fontWeight: '800',
    marginBottom: 5,
  },
  newsTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: '#172033',
    lineHeight: 21,
  },
  date: {
    fontSize: 11,
    color: '#888888',
    marginTop: 7,
  },
  removeButton: {
    alignSelf: 'flex-end',
    paddingVertical: 9,
    paddingHorizontal: 12,
    marginTop: 5,
  },
  removeText: {
    color: '#E51C32',
    fontWeight: '700',
  },
  empty: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 30,
  },
  emptyIcon: {
    fontSize: 45,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: '#172033',
    marginTop: 12,
  },
  emptyText: {
    color: '#777777',
    textAlign: 'center',
    marginTop: 8,
  },
});

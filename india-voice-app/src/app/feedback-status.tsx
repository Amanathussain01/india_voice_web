
import React, { useCallback, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  RefreshControl,
  Alert,
} from 'react-native';
import { useFocusEffect } from 'expo-router';
import { useAuth } from '@/context/AuthContext';
import { API_BASE } from '../constants/api';


type Submission = {
  id?: string;
  _id?: string;
  title?: string;
  status?: string;
  areaName?: string;
  createdAt?: string;
  assignedReporter?: string | { name?: string };
  reporter?: string | { name?: string };
};

export default function FeedbackStatusScreen() {
  const { user, authFetch } = useAuth();

  const [news, setNews] = useState<Submission[]>([]);
  const [grievances, setGrievances] = useState<Submission[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const getList = (data: any): Submission[] => {
    if (Array.isArray(data)) return data;
    if (Array.isArray(data?.posts)) return data.posts;
    if (Array.isArray(data?.grievances)) return data.grievances;
    if (Array.isArray(data?.data)) return data.data;
    return [];
  };

  const loadSubmissions = async () => {
    try {
      const [newsResponse, grievanceResponse] = await Promise.all([
        authFetch('/api/community/posts/mine'),
        authFetch('/api/community/grievances/mine'),
      ]);

      if (!newsResponse.ok || !grievanceResponse.ok) {
        throw new Error('Unable to load submissions.');
      }

      const newsData = await newsResponse.json();
      const grievanceData = await grievanceResponse.json();

      setNews(getList(newsData));
      setGrievances(getList(grievanceData));
    } catch (error: any) {
      Alert.alert('Error', error.message || 'Something went wrong.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      if (user) {
        loadSubmissions();
      } else {
        setLoading(false);
      }
    }, [user])
  );

  const getStatusColor = (status?: string) => {
    const value = (status || '').toLowerCase();

    if (value.includes('publish') || value.includes('approv')) {
      return '#15803d';
    }
    if (value.includes('reject')) return '#dc2626';
    return '#d97706';
  };

  const renderCard = (item: Submission, type: string) => {
    const reporter =
      typeof item.assignedReporter === 'object'
        ? item.assignedReporter?.name
        : item.assignedReporter ||
          (typeof item.reporter === 'object'
            ? item.reporter?.name
            : item.reporter);

    return (
      <View style={styles.card} key={item.id || item._id || item.title}>
        <Text style={styles.cardTitle}>
          {item.title || 'Untitled submission'}
        </Text>

        <Text style={styles.meta}>
          Type: {type}
        </Text>

        <Text style={styles.meta}>
          Area: {item.areaName || 'Not available'}
        </Text>

        <Text style={styles.meta}>
          Date: {item.createdAt
            ? new Date(item.createdAt).toLocaleDateString()
            : 'Not available'}
        </Text>

        <Text style={styles.meta}>
          Assigned Reporter: {reporter || 'Not assigned'}
        </Text>

        <View style={styles.statusRow}>
          <Text style={styles.statusLabel}>Status:</Text>
          <Text
            style={[
              styles.status,
              { color: getStatusColor(item.status) },
            ]}
          >
            {item.status || 'Pending'}
          </Text>
        </View>
      </View>
    );
  };

  if (!user) {
    return (
      <View style={styles.center}>
        <Text style={styles.heading}>Login Required</Text>
        <Text>Please login to view your submissions.</Text>
      </View>
    );
  }

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#dc2626" />
        <Text style={styles.loadingText}>Loading submissions...</Text>
      </View>
    );
  }

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={() => {
            setRefreshing(true);
            loadSubmissions();
          }}
        />
      }
    >
      <Text style={styles.heading}>My Submissions</Text>
      <Text style={styles.subtitle}>
        Track your news and grievance updates.
      </Text>

      <Text style={styles.sectionTitle}>
        My Submitted News ({news.length})
      </Text>

      {news.length ? (
        news.map(item => renderCard(item, 'News'))
      ) : (
        <Text style={styles.empty}>No news submissions found.</Text>
      )}

      <Text style={styles.sectionTitle}>
        My Grievances ({grievances.length})
      </Text>

      {grievances.length ? (
        grievances.map(item => renderCard(item, 'Grievance'))
      ) : (
        <Text style={styles.empty}>No grievances found.</Text>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  content: {
    padding: 18,
    paddingBottom: 40,
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
    backgroundColor: '#f5f5f5',
  },
  heading: {
    fontSize: 25,
    fontWeight: 'bold',
    color: '#171717',
    marginBottom: 8,
    paddingTop: 50,
  },
  subtitle: {
    fontSize: 14,
    color: '#666',
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 19,
    fontWeight: 'bold',
    color: '#222',
    marginTop: 15,
    marginBottom: 12,
  },
  card: {
    backgroundColor: '#fff',
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#eee',
  },
  cardTitle: {
    fontSize: 17,
    fontWeight: 'bold',
    color: '#222',
    marginBottom: 10,
  },
  meta: {
    fontSize: 13,
    color: '#555',
    marginBottom: 7,
  },
  statusRow: {
    flexDirection: 'row',
    marginTop: 8,
    alignItems: 'center',
  },
  statusLabel: {
    fontWeight: 'bold',
    color: '#333',
    marginRight: 6,
  },
  status: {
    fontWeight: 'bold',
    textTransform: 'capitalize',
  },
  empty: {
    color: '#777',
    backgroundColor: '#fff',
    padding: 16,
    borderRadius: 10,
  },
  loadingText: {
    marginTop: 10,
    color: '#555',
  },
});

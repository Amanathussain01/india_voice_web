
import React, {
  createContext,
  useContext,
  useEffect,
  useState,
  ReactNode,
} from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

export type SavedNewsItem = {
  id: string;
  slug?: string;
  title: string;
  image?: string;
  summary?: string;
  category?: string;
  date?: string;
};

type SavedNewsContextType = {
  savedNews: SavedNewsItem[];
  toggleSave: (news: SavedNewsItem) => Promise<void>;
  isSaved: (id: string) => boolean;
};

const STORAGE_KEY = 'india_voice_saved_news';

const SavedNewsContext = createContext<SavedNewsContextType | undefined>(
  undefined
);

export function SavedNewsProvider({ children }: { children: ReactNode }) {
  const [savedNews, setSavedNews] = useState<SavedNewsItem[]>([]);

  useEffect(() => {
    const loadSavedNews = async () => {
      try {
        const stored = await AsyncStorage.getItem(STORAGE_KEY);
        if (stored) setSavedNews(JSON.parse(stored));
      } catch (error) {
        console.log('Saved news load error:', error);
      }
    };

    loadSavedNews();
  }, []);

  const toggleSave = async (news: SavedNewsItem) => {
    const exists = savedNews.some((item) => item.id === news.id);

    const updated = exists
      ? savedNews.filter((item) => item.id !== news.id)
      : [news, ...savedNews];

    setSavedNews(updated);

    try {
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    } catch (error) {
      console.log('Saved news storage error:', error);
    }
  };

  const isSaved = (id: string) =>
    savedNews.some((item) => item.id === id);

  return (
    <SavedNewsContext.Provider value={{ savedNews, toggleSave, isSaved }}>
      {children}
    </SavedNewsContext.Provider>
  );
}

export function useSavedNews() {
  const context = useContext(SavedNewsContext);

  if (!context) {
    throw new Error('useSavedNews must be used inside SavedNewsProvider');
  }

  return context;
}

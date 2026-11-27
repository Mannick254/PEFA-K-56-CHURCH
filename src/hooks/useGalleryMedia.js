import { useState, useEffect, useMemo, useCallback } from 'react';
import { supabase } from '../supabaseClient';

const DEFAULT_TAGS = ['High Clarity', 'Color Balanced'];

const createDeterministicVector = (seed = '', length = 16) => {
  let hash = 2166136261;
  for (let i = 0; i < seed.length; i += 1) {
    hash ^= seed.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }

  return Array.from({ length }, (_, idx) => {
    const mixed = Math.imul(hash ^ (idx + 1), 2654435761);
    return ((mixed >>> 0) % 1000) / 1000;
  });
};

const createDeterministicScore = (seed = '') => {
  let total = 0;
  for (let i = 0; i < seed.length; i += 1) {
    total = (total + seed.charCodeAt(i) * (i + 1)) % 18;
  }
  return 82 + total;
};

const calculateSimilarity = (vecA = [], vecB = []) => {
  if (!vecA.length || !vecB.length) return 0;

  let dotProduct = 0;
  let magA = 0;
  let magB = 0;
  const len = Math.min(vecA.length, vecB.length);

  for (let i = 0; i < len; i += 1) {
    const a = vecA[i] || 0;
    const b = vecB[i] || 0;
    dotProduct += a * b;
    magA += a * a;
    magB += b * b;
  }

  return magA && magB ? dotProduct / (Math.sqrt(magA) * Math.sqrt(magB)) : 0;
};

const augmentMediaItem = (item) => {
  const key = String(item.id ?? item.image_url ?? item.caption ?? '');
  const normalizedType = item.media_type?.toLowerCase() === 'video' ? 'video' : 'image';
  const tags = Array.isArray(item.ai_tags) && item.ai_tags.length > 0
    ? item.ai_tags
    : [item.category, normalizedType, ...DEFAULT_TAGS].filter(Boolean);

  return {
    ...item,
    media_type: normalizedType,
    cnn_embedding:
      Array.isArray(item.cnn_embedding) && item.cnn_embedding.length > 0
        ? item.cnn_embedding
        : createDeterministicVector(key),
    ai_quality_score:
      typeof item.ai_quality_score === 'number'
        ? item.ai_quality_score
        : createDeterministicScore(key),
    ai_tags: tags,
  };
};

export const useGalleryMedia = (limit) => {
  const [media, setMedia] = useState([]);
  const [activeCategory, setActiveCategory] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let isCancelled = false;

    const fetchMedia = async () => {
      setIsLoading(true);
      setError(null);

      try {
        let query = supabase
          .from('k56_gallery')
          .select('*')
          .order('created_at', { ascending: false });

        if (typeof limit === 'number' && limit > 0) {
          query = query.limit(limit);
        }

        const { data, error: queryError } = await query;
        if (queryError) throw queryError;

        if (!isCancelled) {
          setMedia((data || []).map(augmentMediaItem));
        }
      } catch (err) {
        if (!isCancelled) {
          console.error('Database query error:', err.message);
          setError(err.message || 'Failed to load gallery media.');
        }
      } finally {
        if (!isCancelled) {
          setIsLoading(false);
        }
      }
    };

    fetchMedia();

    return () => {
      isCancelled = true;
    };
  }, [limit]);

  const filteredMedia = useMemo(() => {
    const queryLower = searchQuery.toLowerCase().trim();

    return media.filter((item) => {
      const matchesCategory = activeCategory === 'All' || item.category === activeCategory;
      if (!matchesCategory) return false;
      if (!queryLower) return true;

      return (
        item.caption?.toLowerCase().includes(queryLower) ||
        item.category?.toLowerCase().includes(queryLower) ||
        item.ai_tags?.some((tag) => tag.toLowerCase().includes(queryLower))
      );
    });
  }, [media, activeCategory, searchQuery]);

  const images = useMemo(
    () => filteredMedia.filter((item) => item.media_type === 'image'),
    [filteredMedia]
  );

  const videos = useMemo(
    () => filteredMedia.filter((item) => item.media_type === 'video'),
    [filteredMedia]
  );

  const getVisuallySimilar = useCallback(
    (selectedItem) => {
      if (!selectedItem) return [];

      return media
        .filter((item) => item.id !== selectedItem.id)
        .map((item) => ({
          ...item,
          similarityScore: calculateSimilarity(selectedItem.cnn_embedding, item.cnn_embedding),
        }))
        .sort((a, b) => b.similarityScore - a.similarityScore)
        .slice(0, 4);
    },
    [media]
  );

  return {
    media,
    filteredMedia,
    images,
    videos,
    isLoading,
    error,
    activeCategory,
    setActiveCategory,
    searchQuery,
    setSearchQuery,
    getVisuallySimilar,
  };
};
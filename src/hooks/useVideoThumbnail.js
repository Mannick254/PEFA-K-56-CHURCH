import { useState, useEffect } from 'react';
import { generateThumbnail } from '../lib/generateThumbnail';

export const useVideoThumbnail = (videoUrl) => {
  const [thumbnail, setThumbnail] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!videoUrl) {
        setIsLoading(false);
        return;
    };

    const getThumbnail = async () => {
        setIsLoading(true);
        setError(null);
        try {
            const generatedThumbnail = await generateThumbnail(videoUrl);
            setThumbnail(generatedThumbnail);
        } catch (err) {
            setError(err);
            console.error("Error generating thumbnail:", err);
        } finally {
            setIsLoading(false);
        }
    };

    getThumbnail();
  }, [videoUrl]);

  return { thumbnail, isLoading, error };
};
export const generateThumbnail = (videoUrl) => {
  return new Promise((resolve, reject) => {
      const video = document.createElement('video');
      video.src = videoUrl;
      video.crossOrigin = 'anonymous';
      video.muted = true;
      video.playsInline = true;

      const cleanup = () => {
          video.removeEventListener('seeked', onSeeked);
          video.removeEventListener('loadeddata', onLoadedData);
          video.removeEventListener('error', onError);
      };

      const onSeeked = () => {
          try {
              const canvas = document.createElement('canvas');
              canvas.width = video.videoWidth || 640;
              canvas.height = video.videoHeight || 360;
              const ctx = canvas.getContext('2d');
              ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
              resolve(canvas.toDataURL('image/jpeg', 0.85));
          } catch (error) {
              reject(error);
          } finally {
              cleanup();
          }
      };

      const onLoadedData = () => {
          video.currentTime = 0.1; // Seek to a very early frame
      };
      
      const onError = (e) => {
          cleanup();
          reject(new Error(`Failed to load video: ${videoUrl}`.concat(e?.message ? ` - ${e.message}` : '')));
      };

      video.addEventListener('loadeddata', onLoadedData);
      video.addEventListener('seeked', onSeeked);
      video.addEventListener('error', onError);

      // Required for programmatic video elements to start loading
      video.load();
  });
};
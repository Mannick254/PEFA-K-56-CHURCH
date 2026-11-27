import { useLayoutEffect, useState } from 'react';

const useFitText = (text, { width, height, fontFamily, maxFontSize }) => {
  const [fontSize, setFontSize] = useState(maxFontSize);

  useLayoutEffect(() => {
    if (!text || !width || !height) {
      setFontSize(maxFontSize);
      return;
    }

    const measureElement = document.createElement('div');
    measureElement.style.position = 'absolute';
    measureElement.style.visibility = 'hidden';
    measureElement.style.height = 'auto';
    measureElement.style.width = `${width}px`;
    measureElement.style.fontFamily = fontFamily;
    measureElement.style.whiteSpace = 'pre-line';
    measureElement.innerText = text;
    document.body.appendChild(measureElement);

    let low = 10;
    let high = maxFontSize;
    let optimalFontSize = low;

    while (low <= high) {
      const mid = Math.floor((low + high) / 2);
      measureElement.style.fontSize = `${mid}px`;

      if (measureElement.offsetHeight <= height) {
        optimalFontSize = mid;
        low = mid + 1;
      } else {
        high = mid - 1;
      }
    }

    setFontSize(optimalFontSize);
    document.body.removeChild(measureElement);

  }, [text, width, height, fontFamily, maxFontSize]);

  return fontSize;
};

export default useFitText;
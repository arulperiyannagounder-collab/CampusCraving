import { useState } from 'react';
import { FALLBACK_FOOD_IMAGE, getFoodImage } from '../data/foodImages';

interface FoodImageProps {
  imageKey?: string;
  src?: string;
  alt: string;
  className?: string;
  imgClassName?: string;
  eager?: boolean;
}

export function FoodImage({
  imageKey,
  src,
  alt,
  className = '',
  imgClassName = '',
  eager = false,
}: FoodImageProps) {
  const initialSrc = src || getFoodImage(imageKey);
  const [imgSrc, setImgSrc] = useState(initialSrc);
  const [loaded, setLoaded] = useState(false);

  return (
    <div className={`relative overflow-hidden bg-orange-50/70 ${className}`}>
      {!loaded && (
        <div className="absolute inset-0 animate-pulse bg-gradient-to-r from-orange-50 via-amber-50/80 to-orange-50" />
      )}
      <img
        src={imgSrc}
        alt={alt}
        loading={eager ? 'eager' : 'lazy'}
        onLoad={() => setLoaded(true)}
        onError={() => {
          if (imgSrc !== FALLBACK_FOOD_IMAGE) {
            setImgSrc(FALLBACK_FOOD_IMAGE);
          }
          setLoaded(true);
        }}
        className={`h-full w-full object-cover transition-all duration-500 ${
          loaded ? 'opacity-100' : 'opacity-0'
        } ${imgClassName}`}
      />
    </div>
  );
}

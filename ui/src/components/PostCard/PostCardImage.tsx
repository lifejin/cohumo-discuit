import clsx from 'clsx';
import { useCallback, useLayoutEffect, useState } from 'react';
import { Image } from '../../serverTypes';
import ServerImage from '../ServerImage';

export interface ImageProps {
  image: Image;
  isMobile: boolean;
  loading?: React.ImgHTMLAttributes<HTMLImageElement>['loading'];
}

const PostCardImage = ({ image, isMobile, loading = 'lazy' }: ImageProps) => {
  const maxImageHeight = 520;
  const maxImageHeightMobile = () => window.innerHeight * 0.8;
  const imageRatio = image.height / image.width;
  const isTallImage = imageRatio > 1.5;

  const [imageSize, setImageSize] = useState<{ width?: number; height?: number }>({
    width: undefined,
    height: undefined,
  });
  const [cardWidth, setCardWidth] = useState(0);
  const updateImageSize = useCallback(() => {
    const w = document.querySelector('.post-card-body')?.clientWidth as number;
    const h = isMobile ? maxImageHeightMobile() : maxImageHeight;
    if (isTallImage) {
      setCardWidth(w);
      setImageSize({ width: w, height: h });
      return;
    }
    setCardWidth(w);
    setImageSize({ width: w, height: Math.round(w * imageRatio) });
  }, [imageRatio, isMobile, isTallImage]);
  useLayoutEffect(() => {
    updateImageSize();
  }, [updateImageSize]);

  const isImageFittingCard = imageSize.width !== Math.round(cardWidth);

  return (
    <div className={clsx('post-image', isImageFittingCard && 'is-no-fit', isTallImage && 'is-cropped')}>
      <ServerImage
        image={image}
        style={{
          width: imageSize.width ?? 0,
          height: imageSize.height ?? 0,
          objectFit: isTallImage ? 'cover' : 'contain',
        }}
        loading={loading}
      />
    </div>
  );
};

export default PostCardImage;

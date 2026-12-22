import { useEffect, useState, type ComponentPropsWithoutRef } from 'react';
import { isLocalPhoto, loadLocalPhoto } from '../local/database';

type Props = Omit<ComponentPropsWithoutRef<'img'>, 'src' | 'alt'> & {
  src: string;
  alt: string;
};

function StoredImage({ src, alt, ...props }: Props) {
  const [objectUrl, setObjectUrl] = useState<string>();
  useEffect(() => {
    let disposed = false;
    let url: string | undefined;
    void loadLocalPhoto(src)
      .then((blob) => {
        if (!blob || disposed) return;
        url = URL.createObjectURL(blob);
        setObjectUrl(url);
      })
      .catch(() => undefined);
    return () => {
      disposed = true;
      if (url) URL.revokeObjectURL(url);
    };
  }, [src]);
  return <img {...props} src={objectUrl} alt={alt} />;
}

export function CatalogImage({ src, alt, ...props }: Props) {
  return isLocalPhoto(src) ? (
    <StoredImage key={src} src={src} alt={alt} {...props} />
  ) : (
    <img src={src} alt={alt} {...props} />
  );
}

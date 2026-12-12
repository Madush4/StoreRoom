import { useEffect, useState } from 'react';
import { cx } from './ui';
import { CategoryTile } from './Category';

// Shows the photo with a shimmer while it loads. If it is missing or broken, shows a tile in the category's color and icon.
export function ProductImage({ src, name, categoryId, categoryName, className, imgClassName }: {
  src: string | null; name: string; categoryId: number; categoryName: string; className?: string; imgClassName?: string;
}) {
  const [failed, setFailed] = useState(false);
  const [loaded, setLoaded] = useState(false);
  useEffect(() => { setFailed(false); setLoaded(false); }, [src]);
  const showImg = Boolean(src) && !failed;
  return (
    <div className={cx('relative shrink-0 overflow-hidden bg-sunken', className)}>
      {!showImg && <CategoryTile id={categoryId} name={categoryName} className="absolute inset-0" />}
      {showImg && !loaded && <div aria-hidden className="skeleton absolute inset-0" />}
      {showImg && (
        <img src={src!} alt={name} loading="lazy" onLoad={() => setLoaded(true)} onError={() => setFailed(true)}
          className={cx('absolute inset-0 h-full w-full object-cover transition-all duration-500', loaded ? 'opacity-100' : 'opacity-0', imgClassName)} />
      )}
    </div>
  );
}

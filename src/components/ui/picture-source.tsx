'use client';

import { ImageLinkForm } from '@/components/common/image-link-form';
import { cn } from '@/lib/utils';

import { PictureUploadButton } from './picture-upload-button';

/** The two ways to add a picture: from the device, or with a link. */
export function PictureSource({
  className,
  multiple,
  onChoose,
  onLink,
}: {
  className?: string;
  multiple?: boolean;
  onChoose: (files: File[]) => void;
  onLink: (url: string) => void;
}) {
  return (
    <div className={cn('flex flex-col gap-2 sm:flex-row sm:items-start', className)}>
      <PictureUploadButton multiple={multiple} className="font-normal max-lg:h-11" onChoose={onChoose} />
      <div className="min-w-0 flex-1">
        <ImageLinkForm onChange={onLink} />
      </div>
    </div>
  );
}

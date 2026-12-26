'use client';

import * as React from 'react';

import { SpinnerIcon } from '@phosphor-icons/react';

import { Button } from '@/components/ui/button';
import { useR2UploadFile } from '@/hooks/use-r2-upload';
import { isImageType, uploadProblem } from '@/lib/images';

/** Uploads a picture and shows how far it is. Fills the place the picture will have. */
export function UploadingPicture({
  file,
  onRemove,
  onUploaded,
}: {
  file: File;
  onRemove: () => void;
  onUploaded: (url: string) => void;
}) {
  const { progress, uploadFile } = useR2UploadFile();
  const [hasFailed, setHasFailed] = React.useState(false);
  const [preview, setPreview] = React.useState<string>();

  const start = async () => {
    if (!isImageType(file)) return setHasFailed(true);
    setHasFailed(false);
    try {
      onUploaded((await uploadFile(file)).url);
    } catch {
      setHasFailed(true);
    }
  };

  // React runs effects twice in development, and it should only upload once.
  const hasStarted = React.useRef(false);
  React.useEffect(() => {
    if (!hasStarted.current) void start();
    hasStarted.current = true;
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (hasFailed) {
    return (
      <div role="alert" className="flex size-full flex-col items-center justify-center gap-2 p-3 text-center text-[13px] leading-snug">
        <p className="line-clamp-3 text-destructive">{uploadProblem(file)}</p>
        <div className="flex gap-1.5">
          {isImageType(file) && (
            <Button size="sm" onClick={() => void start()}>
              Try again
            </Button>
          )}
          <Button size="sm" variant="outline" onClick={onRemove}>
            Remove
          </Button>
        </div>
      </div>
    );
  }

  return (
    <>
      {preview && <img src={preview} alt="" className="size-full object-cover opacity-50" />}
      <p
        role="status"
        aria-label={`Uploading ${file.name}`}
        className="absolute right-1.5 bottom-1.5 flex items-center gap-1.5 rounded-md bg-background/85 px-2 py-1 text-[13px] tabular-nums"
      >
        <SpinnerIcon className="size-3.5 animate-spin" />
        {progress}%
      </p>
    </>
  );
}

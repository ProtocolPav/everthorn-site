'use client';

import * as React from 'react';

import type { PlateElementProps } from 'platejs/react';

import {
  CaretLeftIcon,
  CaretRightIcon,
  ImagesIcon,
  SpinnerIcon,
  XIcon,
} from '@phosphor-icons/react';
import {
  PlateElement,
  useEditorRef,
  useFocused,
  useReadOnly,
  useSelected,
} from 'platejs/react';

import {
  type GalleryElement as TGalleryElement,
  type TileSize,
  moveItem,
  tileSizes,
} from '@/components/editor/gallery';
import { ImageLinkForm } from '@/components/common/image-link-form';
import { PictureViewer } from '@/components/common/picture-viewer';
import { Button } from '@/components/ui/button';
import { useR2UploadFile } from '@/hooks/use-r2-upload';
import { isImageType, uploadProblem } from '@/lib/images';
import { cn } from '@/lib/utils';

import { AddBlockCard } from './add-block-card';
import { Caption, CaptionTextarea, captionText } from './caption';
import { MediaToolbar } from './media-toolbar';
import { PictureUploadButton } from './picture-upload-button';

type Upload = { id: number; file: File };

let lastUpload = 0;

/** Several pictures in one grid. Readers can open them large. */
export function GalleryElement(props: PlateElementProps<TGalleryElement>) {
  const { element } = props;
  const editor = useEditorRef();
  const readOnly = useReadOnly();
  const selected = useSelected();
  const focused = useFocused();
  const [uploads, setUploads] = React.useState<Upload[]>([]);
  const [opened, setOpened] = React.useState<number | null>(null);
  const pictures = element.pictures ?? [];
  const sizes = tileSizes(pictures.length + uploads.length);
  const caption = captionText(element);

  const setPictures = (change: (pictures: { url: string }[]) => { url: string }[]) => {
    const at = editor.api.findPath(element);
    // An upload can finish after others did, so this starts from what is there by then.
    const node = at && editor.api.node<TGalleryElement>(at)?.[0];
    if (node) editor.tf.setNodes<TGalleryElement>({ pictures: change(node.pictures ?? []) }, { at });
  };
  const upload = (files: File[]) =>
    setUploads((current) => [...current, ...files.map((file) => ({ id: ++lastUpload, file }))]);
  const finishUpload = (id: number) => setUploads((current) => current.filter((item) => item.id !== id));

  if (sizes.length === 0) {
    if (readOnly) return <PlateElement {...props} className="hidden" />;

    return (
      <PlateElement {...props} className="py-2.5">
        <div contentEditable={false} className="select-none">
          <AddBlockCard element={element} icon={<ImagesIcon />} title="Add pictures to the gallery">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-start">
              <PictureUploadButton className="font-normal max-lg:h-11" onChoose={upload} />
              <div className="min-w-0 flex-1">
                <ImageLinkForm onChange={(url) => setPictures((all) => [...all, { url }])} />
              </div>
            </div>
          </AddBlockCard>
        </div>
        {props.children}
      </PlateElement>
    );
  }

  return (
    <MediaToolbar
      actions={
        <PictureUploadButton size="sm" variant="ghost" onChoose={upload}>
          Add pictures
        </PictureUploadButton>
      }
    >
      <PlateElement {...props} className="py-2.5">
        <figure className="@container m-0" contentEditable={false}>
          <div
            className={cn(
              'grid grid-cols-2 gap-1.5 rounded-sm @md:grid-cols-6',
              selected && focused && !readOnly && 'ring-2 ring-ring ring-offset-2 ring-offset-background'
            )}
          >
            {pictures.map(({ url }, index) => (
              <Tile key={`${url}-${index}`} size={sizes[index]}>
                {readOnly ? (
                  <button
                    type="button"
                    aria-label={`Open picture ${index + 1} of ${pictures.length}`}
                    className="block size-full cursor-zoom-in outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset"
                    onClick={() => setOpened(index)}
                  >
                    <img src={url} alt="" loading="lazy" className="size-full object-cover" />
                  </button>
                ) : (
                  <>
                    <img src={url} alt="" draggable={false} className="size-full object-cover" />
                    <div
                      className={cn(
                        'absolute inset-x-1.5 top-1.5 flex justify-end gap-1 opacity-0 group-focus-within/tile:opacity-100 group-hover/tile:opacity-100',
                        // No hovering on a touch screen
                        selected && 'pointer-coarse:opacity-100'
                      )}
                    >
                      <TileButton
                        label="Move back"
                        disabled={index === 0}
                        onClick={() => setPictures((all) => moveItem(all, index, index - 1))}
                      >
                        <CaretLeftIcon />
                      </TileButton>
                      <TileButton
                        label="Move forward"
                        disabled={index === pictures.length - 1}
                        onClick={() => setPictures((all) => moveItem(all, index, index + 1))}
                      >
                        <CaretRightIcon />
                      </TileButton>
                      <TileButton
                        label="Remove picture"
                        onClick={() => setPictures((all) => all.filter((_, i) => i !== index))}
                      >
                        <XIcon />
                      </TileButton>
                    </div>
                  </>
                )}
              </Tile>
            ))}
            {uploads.map(({ id, file }, index) => (
              <Tile key={id} size={sizes[pictures.length + index]}>
                <UploadingPicture
                  file={file}
                  onRemove={() => finishUpload(id)}
                  onUploaded={(url) => {
                    finishUpload(id);
                    setPictures((all) => [...all, { url }]);
                  }}
                />
              </Tile>
            ))}
          </div>
          <Caption align="center">
            <CaptionTextarea readOnly={readOnly} placeholder="Write a caption..." />
          </Caption>
        </figure>
        {readOnly && (
          <PictureViewer
            pictures={pictures.map(({ url }) => url)}
            start={opened}
            caption={caption}
            onClose={() => setOpened(null)}
          />
        )}
        {props.children}
      </PlateElement>
    </MediaToolbar>
  );
}

function Tile({ children, size }: { children: React.ReactNode; size: TileSize }) {
  return (
    <div
      className={cn(
        'group/tile relative overflow-hidden rounded-sm bg-muted @md:col-span-2 @md:aspect-4/3',
        size.narrow === 2 ? 'col-span-2 aspect-video' : 'aspect-4/3',
        size.wide === 3 && '@md:col-span-3',
        size.wide === 6 && '@md:col-span-6 @md:aspect-video'
      )}
    >
      {children}
    </div>
  );
}

function TileButton({ label, ...props }: React.ComponentProps<typeof Button> & { label: string }) {
  return (
    <Button
      size="icon"
      aria-label={label}
      title={label}
      className="size-7 bg-black/60 text-white hover:bg-black/80 disabled:opacity-40 pointer-coarse:size-9"
      {...props}
    />
  );
}

function UploadingPicture({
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

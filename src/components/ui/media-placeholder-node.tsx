'use client';

import * as React from 'react';

import type { TPlaceholderElement } from 'platejs';
import type { PlateElementProps } from 'platejs/react';

import { PlaceholderPlugin, updateUploadHistory } from '@platejs/media/react';
import { ImageIcon, SpinnerIcon } from '@phosphor-icons/react';
import { KEYS } from 'platejs';
import { PlateElement, useEditorPlugin, useReadOnly } from 'platejs/react';

import { ImageLinkForm } from '@/components/common/image-link-form';
import { Button } from '@/components/ui/button';
import { useR2UploadFile } from '@/hooks/use-r2-upload';
import { isImageType, uploadProblem } from '@/lib/images';

import { AddBlockCard } from './add-block-card';
import { PictureUploadButton } from './picture-upload-button';

/** Where a picture goes: the ways to add one, and then how far the upload is. */
export function PlaceholderElement(props: PlateElementProps<TPlaceholderElement>) {
  const { editor, element } = props;
  const id = element.id as string;
  const { api } = useEditorPlugin(PlaceholderPlugin);
  const readOnly = useReadOnly();
  const { progress, uploadFile } = useR2UploadFile();
  const [file, setFile] = React.useState<File | null>(null);
  const [failed, setFailed] = React.useState<File | null>(null);

  const place = (url: string, isUpload = false) => {
    const path = editor.api.findPath(element);
    // Deleted while it uploaded
    if (!path) return;
    const node = {
      children: [{ text: '' }],
      type: KEYS.img,
      url,
      ...(isUpload && { isUpload, placeholderId: id }),
    };
    const swap = () => {
      editor.tf.removeNodes({ at: path });
      editor.tf.insertNodes(node, { at: path });
    };
    if (!isUpload) return editor.tf.withoutNormalizing(swap);
    editor.tf.withoutSaving(() => {
      swap();
      updateUploadHistory(editor, node);
    });
  };

  const upload = async (next: File) => {
    if (!isImageType(next)) {
      setFile(null);
      return setFailed(next);
    }
    setFailed(null);
    setFile(next);
    api.placeholder.addUploadingFile(id, next);
    try {
      const { url } = await uploadFile(next);
      api.placeholder.removeUploadingFile(id);
      place(url, true);
    } catch {
      setFile(null);
      setFailed(next);
    }
  };

  const choose = (files: File[]) => {
    const [first, ...rest] = files;
    void upload(first);
    if (rest.length === 0) return;
    const others = new DataTransfer();
    for (const other of rest) others.items.add(other);
    editor.getTransforms(PlaceholderPlugin).insert.media(others.files);
  };

  // A file that was pasted or dropped starts by itself. React runs effects twice in development.
  const hasStarted = React.useRef(false);
  React.useEffect(() => {
    if (hasStarted.current || readOnly) return;
    hasStarted.current = true;
    const waiting = api.placeholder.getUploadingFile(id);
    if (waiting) void upload(waiting);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Someone saved the page before choosing a picture. Readers don't need to know.
  if (readOnly) return <PlateElement {...props} className="hidden" />;

  return (
    <PlateElement {...props} className="py-2.5">
      <div contentEditable={false} className="select-none">
        {file ? (
          <UploadingImage file={file} progress={progress} />
        ) : (
          <AddBlockCard element={element} icon={<ImageIcon />} title="Add a picture">
            {failed && (
              <p role="alert" className="mb-3 text-[13px] leading-snug text-destructive">
                {uploadProblem(failed)}
              </p>
            )}
            <div className="flex flex-col gap-2 sm:flex-row sm:items-start">
              {failed && isImageType(failed) && (
                <Button className="font-normal max-lg:h-11" onClick={() => void upload(failed)}>
                  Try again
                </Button>
              )}
              <PictureUploadButton multiple className="font-normal max-lg:h-11" onChoose={choose}>
                {failed ? 'Choose another' : 'Upload'}
              </PictureUploadButton>
              <div className="min-w-0 flex-1">
                <ImageLinkForm onChange={(link) => place(link)} />
              </div>
            </div>
          </AddBlockCard>
        )}
      </div>
      {props.children}
    </PlateElement>
  );
}

function UploadingImage({ file, progress }: { file: File; progress: number }) {
  const [preview, setPreview] = React.useState<string>();

  React.useEffect(() => {
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  return (
    <div className="relative">
      <img src={preview} alt={file.name} className="w-full rounded-sm opacity-60" />
      <p
        role="status"
        className="absolute right-2 bottom-2 flex items-center gap-1.5 rounded-md bg-background/85 px-2 py-1 text-[13px]"
      >
        <SpinnerIcon className="size-3.5 animate-spin" />
        Uploading {progress}%
      </p>
    </div>
  );
}

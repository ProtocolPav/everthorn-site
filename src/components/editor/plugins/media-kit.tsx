'use client';

import { CaptionPlugin } from '@platejs/caption/react';
import {
  AudioPlugin,
  FilePlugin,
  ImagePlugin,
  MediaEmbedPlugin,
  PlaceholderPlugin,
  VideoPlugin,
} from '@platejs/media/react';
import { KEYS, PathApi } from 'platejs';
import { createPlatePlugin } from 'platejs/react';

import { GALLERY } from '@/components/editor/gallery';
import { insertBlock } from '@/components/editor/transforms';
import { AudioElement } from '@/components/ui/media-audio-node';
import { MediaEmbedElement } from '@/components/ui/media-embed-node';
import { FileElement } from '@/components/ui/media-file-node';
import { ImageElement } from '@/components/ui/media-image-node';
import { PlaceholderElement } from '@/components/ui/media-placeholder-node';
import { MediaUploadToast } from '@/components/ui/media-upload-toast';
import { VideoElement } from '@/components/ui/media-video-node';
import { youtubeLink, youtubeVideo } from '@/lib/youtube';

/** How many can be added at once. */
const MAX_PICTURES = 10;

/** Uploads pictures that are dropped on the text, and puts them where they landed. Plate doesn't do that by itself. */
const PictureDropPlugin = createPlatePlugin({
  key: 'picture-drop',
  handlers: {
    onDrop: ({ editor, event }) => {
      const { files } = event.dataTransfer;
      if (files.length === 0) return false;
      // Without this the browser opens the file in place of the page.
      event.preventDefault();
      event.stopPropagation();
      const range = editor.api.findEventRange(event);
      const block = range && editor.api.block({ at: range, highest: true });
      editor
        .getTransforms(PlaceholderPlugin)
        .insert.media(files, block ? { at: PathApi.next(block[1]), nextBlock: false } : undefined);
      return true;
    },
  },
});

/** A YouTube link pasted on an empty line becomes the video. Anywhere else it stays a link. */
const YouTubePastePlugin = createPlatePlugin({ key: 'youtube-paste' }).overrideEditor(
  ({ editor, tf: { insertData } }) => ({
    transforms: {
      insertData: (data) => {
        const video = youtubeVideo(data.getData('text/plain'));
        const block = editor.api.block();
        if (!video || !block || block[0].type !== KEYS.p || !editor.api.isEmpty(block[0])) return insertData(data);
        insertBlock(editor, KEYS.mediaEmbed);
        editor.tf.setNodes({ url: youtubeLink(video) }, { match: { type: KEYS.mediaEmbed } });
      },
    },
  })
);

export const MediaKit = [
  YouTubePastePlugin,
  PictureDropPlugin,
  ImagePlugin.configure({
    options: { disableUploadInsert: true },
    render: { node: ImageElement },
  }),
  MediaEmbedPlugin.withComponent(MediaEmbedElement),
  VideoPlugin.withComponent(VideoElement),
  AudioPlugin.withComponent(AudioElement),
  FilePlugin.withComponent(FileElement),
  PlaceholderPlugin.configure({
    options: {
      disableEmptyPlaceholder: true,
      maxFileCount: MAX_PICTURES,
      // Which image types the storage takes is up to `PlaceholderElement`: Plate only knows "image".
      uploadConfig: {
        image: { maxFileCount: MAX_PICTURES, maxFileSize: '1GB', mediaType: KEYS.img },
      },
    },
    render: { afterEditable: MediaUploadToast, node: PlaceholderElement },
  }),
  CaptionPlugin.configure({
    options: {
      query: {
        allow: [KEYS.img, GALLERY, KEYS.video, KEYS.audio, KEYS.file, KEYS.mediaEmbed],
      },
    },
  }),
];

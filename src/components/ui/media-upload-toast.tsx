'use client';

import * as React from 'react';

import { PlaceholderPlugin, UploadErrorCode } from '@platejs/media/react';
import { usePluginOption } from 'platejs/react';
import { toast } from 'sonner';

/** Says why files that were dropped or pasted aren't uploaded. */
export function MediaUploadToast() {
  const error = usePluginOption(PlaceholderPlugin, 'error');

  React.useEffect(() => {
    if (!error) return;
    if (error.code === UploadErrorCode.TOO_MANY_FILES) {
      toast.error('That is too many pictures at once', {
        description: `Add up to ${error.data.maxFileCount} at a time.`,
      });
    } else if (error.code === UploadErrorCode.TOO_LARGE) {
      toast.error('That picture is too big', {
        description: `It can be up to ${error.data.maxFileSize}.`,
      });
    } else {
      toast.error("That file can't be added", {
        description: 'Use a PNG, JPG, WebP or GIF image.',
      });
    }
  }, [error]);

  return null;
}

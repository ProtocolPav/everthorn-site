'use client';

import { createPlatePlugin } from 'platejs/react';

import { GALLERY } from '@/components/editor/gallery';
import { GalleryElement } from '@/components/ui/gallery-node';

export const GalleryKit = [
  createPlatePlugin({
    key: GALLERY,
    node: { isElement: true, isVoid: true },
  }).withComponent(GalleryElement),
];

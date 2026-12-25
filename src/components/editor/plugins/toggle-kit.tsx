'use client';

import { TogglePlugin } from '@platejs/toggle/react';

import { ToggleElement } from '@/components/ui/toggle-node';

/** Text that folds away. What's indented under it belongs to it. */
export const ToggleKit = [TogglePlugin.withComponent(ToggleElement)];

'use client';

import * as React from 'react';

import type { PlateEditor, PlateElementProps } from 'platejs/react';

import {
  CalendarIcon,
  ChevronRightIcon,
  Code2,
  Columns2Icon,
  Columns3Icon,
  Heading1Icon,
  Heading2Icon,
  Heading3Icon,
  ImageIcon,
  ImagesIcon,
  LightbulbIcon,
  ListIcon,
  ListOrdered,
  PilcrowIcon,
  Quote,
  Square,
  Table,
  TableOfContentsIcon,
  WorkflowIcon,
  YoutubeIcon,
} from 'lucide-react';
import { type TComboboxInputElement, KEYS } from 'platejs';
import { PlateElement } from 'platejs/react';

import { GALLERY } from '@/components/editor/gallery';
import {
  insertBlock,
  insertInlineElement,
  THREE_COLUMNS,
  TWO_COLUMNS,
} from '@/components/editor/transforms';

import {
  InlineCombobox,
  InlineComboboxContent,
  InlineComboboxEmpty,
  InlineComboboxGroup,
  InlineComboboxGroupLabel,
  InlineComboboxInput,
  InlineComboboxItem,
} from './inline-combobox';

/** Blocks that go together in the menu. A feature can add its own, see `slashKit`. */
export type SlashGroup = {
  group: string;
  items: {
    icon: React.ReactNode;
    value: string;
    onSelect: (editor: PlateEditor, value: string) => void;
    className?: string;
    focusEditor?: boolean;
    keywords?: string[];
    label?: string;
  }[];
};

/** Where a feature's own blocks go: after the text and pictures that most pages need. */
const OWN_GROUPS_AT = 2;

const groups: SlashGroup[] = [
  {
    group: 'Text',
    items: [
      {
        icon: <PilcrowIcon />,
        keywords: ['paragraph'],
        label: 'Text',
        value: KEYS.p,
      },
      {
        icon: <Heading1Icon />,
        keywords: ['title', 'h1'],
        label: 'Heading 1',
        value: KEYS.h1,
      },
      {
        icon: <Heading2Icon />,
        keywords: ['subtitle', 'h2'],
        label: 'Heading 2',
        value: KEYS.h2,
      },
      {
        icon: <Heading3Icon />,
        keywords: ['subtitle', 'h3'],
        label: 'Heading 3',
        value: KEYS.h3,
      },
      {
        icon: <ListIcon />,
        keywords: ['unordered', 'ul', '-'],
        label: 'Bulleted list',
        value: KEYS.ul,
      },
      {
        icon: <ListOrdered />,
        keywords: ['ordered', 'ol', '1'],
        label: 'Numbered list',
        value: KEYS.ol,
      },
      {
        icon: <Square />,
        keywords: ['checklist', 'task', 'checkbox', '[]'],
        label: 'To-do list',
        value: KEYS.listTodo,
      },
      {
        icon: <ChevronRightIcon />,
        keywords: ['collapsible', 'expandable', 'fold', 'spoiler'],
        label: 'Toggle',
        value: KEYS.toggle,
      },
      {
        icon: <Quote />,
        keywords: ['citation', 'blockquote', '>'],
        label: 'Quote',
        value: KEYS.blockquote,
      },
      {
        icon: <LightbulbIcon />,
        keywords: ['note', 'tip', 'warning'],
        label: 'Callout',
        value: KEYS.callout,
      },
    ].map((item) => ({
      ...item,
      onSelect: (editor, value) => {
        insertBlock(editor, value, { upsert: true });
      },
    })),
  },
  {
    group: 'Pictures and video',
    items: [
      {
        icon: <ImageIcon />,
        keywords: ['image', 'photo', 'screenshot', 'upload'],
        label: 'Picture',
        value: KEYS.img,
      },
      {
        icon: <ImagesIcon />,
        keywords: ['images', 'photos', 'pictures', 'screenshots', 'grid'],
        label: 'Gallery',
        value: GALLERY,
      },
      {
        icon: <YoutubeIcon />,
        keywords: ['embed', 'video', 'youtube'],
        label: 'YouTube video',
        value: KEYS.mediaEmbed,
      },
    ].map((item) => ({
      ...item,
      onSelect: (editor, value) => {
        insertBlock(editor, value, { upsert: true });
      },
    })),
  },
  {
    group: 'Layout',
    items: [
      {
        icon: <Columns2Icon />,
        keywords: ['columns', 'side by side'],
        label: '2 columns',
        value: TWO_COLUMNS,
      },
      {
        icon: <Columns3Icon />,
        keywords: ['columns', 'side by side'],
        label: '3 columns',
        value: THREE_COLUMNS,
      },
      {
        icon: <Table />,
        label: 'Table',
        value: KEYS.table,
      },
      {
        icon: <TableOfContentsIcon />,
        keywords: ['toc'],
        label: 'Table of contents',
        value: KEYS.toc,
      },
    ].map((item) => ({
      ...item,
      onSelect: (editor, value) => {
        insertBlock(editor, value, { upsert: true });
      },
    })),
  },
  {
    group: 'More',
    items: [
      {
        icon: <Code2 />,
        keywords: ['```'],
        label: 'Code block',
        value: KEYS.codeBlock,
      },
      {
        icon: <WorkflowIcon />,
        keywords: [
          'code-drawing',
          'diagram',
          'plantuml',
          'graphviz',
          'flowchart',
          'mermaid',
        ],
        label: 'Code drawing',
        value: KEYS.codeDrawing,
      },
    ].map((item) => ({
      ...item,
      onSelect: (editor, value) => {
        insertBlock(editor, value, { upsert: true });
      },
    })),
  },
  {
    group: 'Inline',
    items: [
      {
        focusEditor: true,
        icon: <CalendarIcon />,
        keywords: ['time'],
        label: 'Date',
        value: KEYS.date,
        onSelect: insertInlineElement,
      },
    ],
  },
];

export function SlashInputElement({
  ownGroups = [],
  ...props
}: PlateElementProps<TComboboxInputElement> & { ownGroups?: SlashGroup[] }) {
  const { editor, element } = props;

  return (
    <PlateElement {...props} as="span">
      <InlineCombobox element={element} trigger="/">
        <InlineComboboxInput />

        <InlineComboboxContent>
          <InlineComboboxEmpty>No results</InlineComboboxEmpty>

          {[...groups.slice(0, OWN_GROUPS_AT), ...ownGroups, ...groups.slice(OWN_GROUPS_AT)].map(({ group, items }) => (
            <InlineComboboxGroup key={group}>
              <InlineComboboxGroupLabel>{group}</InlineComboboxGroupLabel>

              {items.map(
                ({ focusEditor, icon, keywords, label, value, onSelect }) => (
                  <InlineComboboxItem
                    key={value}
                    value={value}
                    onClick={() => onSelect(editor, value)}
                    label={label}
                    focusEditor={focusEditor}
                    group={group}
                    keywords={keywords}
                  >
                    <div className="mr-2 text-muted-foreground">{icon}</div>
                    {label ?? value}
                  </InlineComboboxItem>
                )
              )}
            </InlineComboboxGroup>
          ))}
        </InlineComboboxContent>
      </InlineCombobox>

      {props.children}
    </PlateElement>
  );
}

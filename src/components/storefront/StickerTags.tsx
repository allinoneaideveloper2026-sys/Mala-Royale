import React from 'react';
import type { StickerTag } from '../../app/stickers';
import { DressIcon, SareeIcon, SparkleIcon, TasselIcon } from './Icons';

const ICONS = { saree: SareeIcon, kuchu: TasselIcon, fall: DressIcon, ready: SparkleIcon } as const;

/** Labels on a product photo, each with its own colour and icon. */
export default function StickerTags({ tags }: { tags: StickerTag[] }) {
  if (tags.length === 0) return null;
  return (
    <div className="mr-stickers">
      {tags.map(tag => {
        const Icon = ICONS[tag.kind];
        return (
          <span key={tag.kind} className={`mr-sticker mr-sticker--${tag.kind}`}>
            <Icon />
            <span>{tag.label}</span>
          </span>
        );
      })}
    </div>
  );
}

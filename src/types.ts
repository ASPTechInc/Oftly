// SPDX-FileCopyrightText: Copyright © 2026 ASPTechnologies Incorporation
//
// SPDX-License-Identifier: MIT

export type Category = {
  id: number;
  name: string;
  /** Shown when `icon` is null or not a known icon. */
  emoji: string;
  /** Lucide icon name (see CATEGORY_ICONS in src/icons.ts), or null for an emoji-only category. */
  icon: string | null;
  isDefault: number;
};

export type TrackEvent = {
  id: number;
  categoryId: number;
  categoryName: string;
  emoji: string;
  icon: string | null;
  occurredAt: number;
  note: string;
};

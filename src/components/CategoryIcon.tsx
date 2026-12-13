// SPDX-FileCopyrightText: Copyright © 2026 ASPTechnologies Incorporation
//
// SPDX-License-Identifier: MIT

import React from "react";
import { Text } from "react-native";
import { CATEGORY_ICONS, isCategoryIconName } from "../icons";

/**
 * A category's Lucide icon. Categories created before icons existed, or restored from a backup
 * with an icon this version doesn't know, have no usable icon and show their emoji instead.
 */
export function CategoryIcon({
  icon,
  emoji,
  size,
  color,
}: {
  icon: string | null;
  emoji: string;
  size: number;
  color: string;
}) {
  if (isCategoryIconName(icon)) {
    const Icon = CATEGORY_ICONS[icon];
    return <Icon size={size} color={color} strokeWidth={2} />;
  }
  return (
    <Text style={{ fontSize: size }} maxFontSizeMultiplier={1}>
      {emoji}
    </Text>
  );
}

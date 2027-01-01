// SPDX-FileCopyrightText: Copyright © 2026 ASPTechnologies Incorporation
//
// SPDX-License-Identifier: MIT

// Every Lucide icon the application uses, imported one file per icon.

import type { LucideIcon } from "lucide-react-native";
import Activity from "lucide-react-native/icons/activity";
import ArrowUpDown from "lucide-react-native/icons/arrow-up-down";
import AudioLines from "lucide-react-native/icons/audio-lines";
import Baby from "lucide-react-native/icons/baby";
import Bandage from "lucide-react-native/icons/bandage";
import Bed from "lucide-react-native/icons/bed";
import Bell from "lucide-react-native/icons/bell";
import Bone from "lucide-react-native/icons/bone";
import Brain from "lucide-react-native/icons/brain";
import Bug from "lucide-react-native/icons/bug";
import CircleDot from "lucide-react-native/icons/circle-dot";
import CloudRain from "lucide-react-native/icons/cloud-rain";
import Coffee from "lucide-react-native/icons/coffee";
import Download from "lucide-react-native/icons/download";
import Droplet from "lucide-react-native/icons/droplet";
import Droplets from "lucide-react-native/icons/droplets";
import Dumbbell from "lucide-react-native/icons/dumbbell";
import Ear from "lucide-react-native/icons/ear";
import ExternalLink from "lucide-react-native/icons/external-link";
import Eye from "lucide-react-native/icons/eye";
import Flame from "lucide-react-native/icons/flame";
import Footprints from "lucide-react-native/icons/footprints";
import Frown from "lucide-react-native/icons/frown";
import GlassWater from "lucide-react-native/icons/glass-water";
import Hand from "lucide-react-native/icons/hand";
import HeartPulse from "lucide-react-native/icons/heart-pulse";
import Info from "lucide-react-native/icons/info";
import Meh from "lucide-react-native/icons/meh";
import Moon from "lucide-react-native/icons/moon";
import Pill from "lucide-react-native/icons/pill";
import Plus from "lucide-react-native/icons/plus";
import Repeat from "lucide-react-native/icons/repeat";
import Smile from "lucide-react-native/icons/smile";
import Snowflake from "lucide-react-native/icons/snowflake";
import Star from "lucide-react-native/icons/star";
import Stethoscope from "lucide-react-native/icons/stethoscope";
import Sun from "lucide-react-native/icons/sun";
import Syringe from "lucide-react-native/icons/syringe";
import Tally5 from "lucide-react-native/icons/tally-5";
import Thermometer from "lucide-react-native/icons/thermometer";
import Trash2 from "lucide-react-native/icons/trash-2";
import Utensils from "lucide-react-native/icons/utensils";
import Wind from "lucide-react-native/icons/wind";
import Zap from "lucide-react-native/icons/zap";

// Icons for the application's controls.
export { ArrowUpDown, Download, ExternalLink, Info, Plus, Tally5, Trash2 };

/**
 * Icons a category can use, keyed by the Lucide name stored in the database and backups.
 * Names must never be removed or renamed or saved categories fall back to their emoji.
 * New ones can be added freely. The order here is the order shown in the picker.
 */
export const CATEGORY_ICONS = {
  wind: Wind,
  "audio-lines": AudioLines,
  droplets: Droplets,
  repeat: Repeat,
  thermometer: Thermometer,
  brain: Brain,
  "heart-pulse": HeartPulse,
  activity: Activity,
  pill: Pill,
  syringe: Syringe,
  stethoscope: Stethoscope,
  bandage: Bandage,
  eye: Eye,
  ear: Ear,
  bone: Bone,
  hand: Hand,
  frown: Frown,
  meh: Meh,
  smile: Smile,
  zap: Zap,
  flame: Flame,
  snowflake: Snowflake,
  bed: Bed,
  moon: Moon,
  sun: Sun,
  "cloud-rain": CloudRain,
  coffee: Coffee,
  "glass-water": GlassWater,
  droplet: Droplet,
  utensils: Utensils,
  footprints: Footprints,
  dumbbell: Dumbbell,
  bug: Bug,
  baby: Baby,
  bell: Bell,
  star: Star,
  "circle-dot": CircleDot,
} satisfies Record<string, LucideIcon>;

export type CategoryIconName = keyof typeof CATEGORY_ICONS;
export const CATEGORY_ICON_NAMES = Object.keys(CATEGORY_ICONS) as CategoryIconName[];
export const DEFAULT_CATEGORY_ICON: CategoryIconName = "circle-dot";

export function isCategoryIconName(name: unknown): name is CategoryIconName {
  return typeof name === "string" && Object.prototype.hasOwnProperty.call(CATEGORY_ICONS, name);
}

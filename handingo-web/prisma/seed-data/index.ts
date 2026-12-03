import { bodyChapter } from './body';
import { colorChapter } from './color';
import { commonChapter } from './common';
import { foodChapter } from './food';
import { lifeChapter } from './life';
import { numberChapter } from './number';
import { timeChapter } from './time';
import type { ChapterSpec } from './types';
import { vegetableFruitChapter } from './vegetableFruit';

export const CHAPTERS: ChapterSpec[] = [
  commonChapter,
  numberChapter,
  bodyChapter,
  colorChapter,
  timeChapter,
  lifeChapter,
  foodChapter,
  vegetableFruitChapter,
];

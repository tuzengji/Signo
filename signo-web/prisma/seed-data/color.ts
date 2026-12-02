import type { ChapterSpec } from './types';

/** 颜色：theme='颜色'，difficulty_rank=5。 */
export const colorChapter: ChapterSpec = {
  order: 4,
  title: '颜色',
  description: '从基础色到自然色的辨认',
  iconKey: 'color',
  lessons: [
    {
      order: 1,
      title: '基础色',
      signIds: [
        117, // 白
        2195, // 红
        2326, // 黄
        3115, // 蓝
        2177, // 黑
        2340, // 灰色
      ],
    },
    {
      order: 2,
      title: '暖色与亮色',
      signIds: [
        2195, // 红
        2326, // 黄
        1637, // 粉红色
        2752, // 金色
        117, // 白
        5779, // 颜色
      ],
    },
    {
      order: 3,
      title: '冷色与深色',
      signIds: [
        3115, // 蓝
        4135, // 青
        6577, // 紫
        2177, // 黑
        2340, // 灰色
        2911, // 咖啡色
      ],
    },
    {
      order: 4,
      title: '自然色',
      signIds: [
        4135, // 青
        3115, // 蓝
        2326, // 黄
        2195, // 红
        117, // 白
        2177, // 黑
      ],
    },
    {
      order: 5,
      title: '综合色盘',
      signIds: [
        5779, // 颜色
        1637, // 粉红色
        6577, // 紫
        2752, // 金色
        2911, // 咖啡色
        2340, // 灰色
      ],
    },
  ],
};

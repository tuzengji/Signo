/** 徽章的像素图标（public/art/badges/<slug>.svg，由 scripts/build-mascots.py 画）和印章的底色。
 * 新徽章还没画图标时不用写在这里，页面会退回显示它的表情符号。 */
export const BADGE_ART: Record<string, { seal: string }> = {
  'first-clear': { seal: '#ffc93c' },
  'first-perfect': { seal: '#b59cf4' },
  'streak-3': { seal: '#62b6f7' },
  'xp-100': { seal: '#ff9d5c' },
  'reviewer': { seal: '#4cc48a' },
}

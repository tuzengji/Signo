/* 词典里的动作说明，有些手形在原书里是印在引号中间的小图（比如「五指成“⊂”形」）。
 * 整理成文字时这些小图没有留下来，只剩一对空引号。显示之前把它换成读得通的说法。 */
export function tidyDescription(text: string): string
export function tidyDescription(text: string | null | undefined): string | null
export function tidyDescription(text: string | null | undefined): string | null {
  if (text == null) return null
  return text.replace(/“”形/g, '如图所示的形状').replace(/“”/g, '如图所示')
}

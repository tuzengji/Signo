/* 接口返回的错误有的是英文代号，有的已经是中文。统一成可以直接给人看的一句话。 */
const MESSAGES: Record<string, string> = {
  unauthorized: '请先登录',
  'bad input': '填写的内容不符合要求，请检查后再试',
  'server error': '服务器开小差了，请稍后再试',
  'team not found': '找不到这支队伍',
  'invite not found': '找不到这条邀请',
  'no one found with that code': '没有找到这个好友码，请检查后重试',
  'that is your own code': '这是你自己的好友码',
}

export function errorText(code: unknown, fallback: string): string {
  if (typeof code !== 'string' || !code) return fallback
  if (MESSAGES[code]) return MESSAGES[code]
  return /[一-鿿]/.test(code) ? code : fallback
}

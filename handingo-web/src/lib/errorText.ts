/* 接口返回的错误有的是英文代号，有的已经是中文。统一成可以直接给人看的一句话。 */
const MESSAGES: Record<string, string> = {
  unauthorized: '请先登录',
  'bad input': '填写的内容不符合要求，请检查后再试',
  'server error': '服务器开小差了，请稍后再试',
  'passport required': '请先用统一通行证登录',
  'passport unavailable': '通行证暂时连不上，请稍后再试',
  'invalid credentials': '用户名或密码对不上',
  'already linked': '这个旧账号已经接到别的通行证上了',
  'passport in use': '这个通行证已经有手语多邻国进度了，请直接登录',
  'too many attempts': '试的次数太多了，请十分钟后再来',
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

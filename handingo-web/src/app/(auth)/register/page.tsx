import { redirect } from 'next/navigation'

/* 注册和登录合成了一步：都用手语分社统一通行证，在登录页完成。旧链接照样能用。 */
export default function RegisterPage() {
  redirect('/login')
}

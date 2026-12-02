import { Riso } from '@/components/ui/Riso'

/** 页面数据还在路上时显示。等待很短时不出现，免得一闪而过。 */
export default function Loading() {
  return (
    <div className="page-loading" role="status" aria-label="正在打开">
      <span className="loader" aria-hidden><Riso name="leaf" size={44} /></span>
    </div>
  )
}

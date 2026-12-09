import { useParams } from 'react-router-dom'

export function useRequisitionPage() {
  const { reqId = '' } = useParams<{ reqId: string }>()
  return { reqId }
}

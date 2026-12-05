import { Elysia } from 'elysia'

type Role = 'buyer' | 'admin'

interface SessionUser {
  id: string
  role: Role
}

// Session จำลองสำหรับฝึกในเครื่องเท่านั้น ห้ามใช้จริง
const mockSessions = new Map<string, SessionUser>([
  ['week7-test-buyer', { id: 'buyer-01', role: 'buyer' }],
  ['week7-test-admin', { id: 'admin-01', role: 'admin' }],
])

const demoResources = [
  { id: 'res-201', code: 'ADP-USB-C-01', name: 'USB-C Adapter' },
  { id: 'res-202', code: 'KBD-WL-02', name: 'Wireless Keyboard' },
]

export const authDemoRoutes = new Elysia()
  .derive(({ cookie }) => {
    const sessionId = cookie.demo_session?.value
    const currentUser =
      typeof sessionId === 'string' ? (mockSessions.get(sessionId) ?? null) : null

    return { currentUser }
  })
  .get('/api/v1/week7/demo/resources', ({ currentUser, set }) => {
    if (!currentUser) {
      set.status = 401
      return { error: { code: 'UNAUTHENTICATED' } }
    }

    return { data: demoResources }
  })
  .get('/api/v1/week7/demo/admin/audit', ({ currentUser, set }) => {
    if (!currentUser) {
      set.status = 401
      return { error: { code: 'UNAUTHENTICATED' } }
    }

    if (currentUser.role !== 'admin') {
      set.status = 403
      return { error: { code: 'FORBIDDEN' } }
    }

    return { data: { allowed: true } }
  })
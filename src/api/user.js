import request from '@/utils/request'

// NOTE: these three keep the original mock URL shape
// ('/vue-admin-template/user/...') so the existing dev mock server keeps
// intercepting them unchanged in development. In production (and staging),
// `public/_redirects` rewrites '/prod-api/vue-admin-template/user/*' (and
// '/stage-api/...') to the real Cloudflare Pages Functions under '/api/*'.
export function login(data) {
  return request({
    url: '/vue-admin-template/user/login',
    method: 'post',
    data
  })
}

export function getInfo(token) {
  return request({
    url: '/vue-admin-template/user/info',
    method: 'get',
    params: { token }
  })
}

export function logout() {
  return request({
    url: '/vue-admin-template/user/logout',
    method: 'post'
  })
}

// --- Account management (real D1-backed endpoints, no mock) ---

export function getUserList(params) {
  return request({
    url: '/api/users',
    method: 'get',
    params
  })
}

export function getUserDetail(id) {
  return request({
    url: '/api/users',
    method: 'get',
    params: { id }
  })
}

export function createUser(data) {
  return request({
    url: '/api/users',
    method: 'post',
    data
  })
}

export function updateUser(data) {
  return request({
    url: '/api/users',
    method: 'put',
    data
  })
}

export function deleteUser(id) {
  return request({
    url: '/api/users',
    method: 'delete',
    params: { id }
  })
}

// Convenience helper: disable/enable is just a status update.
export function setUserStatus(id, status) {
  return updateUser({ id, status })
}

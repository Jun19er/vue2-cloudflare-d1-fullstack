import request from '@/utils/request'

export function getLedgerList(params) {
  return request({
    url: '/api/ledger',
    method: 'get',
    params
  })
}

export function getLedgerDetail(id) {
  return request({
    url: '/api/ledger',
    method: 'get',
    params: { id }
  })
}

export function createLedger(data) {
  return request({
    url: '/api/ledger',
    method: 'post',
    data
  })
}

export function updateLedger(data) {
  return request({
    url: '/api/ledger',
    method: 'put',
    data
  })
}

export function deleteLedger(id) {
  return request({
    url: '/api/ledger',
    method: 'delete',
    params: { id }
  })
}

import request from '@/utils/request'

export function getAwsAccountList(params) {
  return request({
    url: '/api/aws-accounts',
    method: 'get',
    params
  })
}

export function getAwsAccountDetail(id) {
  return request({
    url: '/api/aws-accounts',
    method: 'get',
    params: { id }
  })
}

export function createAwsAccount(data) {
  return request({
    url: '/api/aws-accounts',
    method: 'post',
    data
  })
}

export function updateAwsAccount(data) {
  return request({
    url: '/api/aws-accounts',
    method: 'put',
    data
  })
}

export function deleteAwsAccount(id) {
  return request({
    url: '/api/aws-accounts',
    method: 'delete',
    params: { id }
  })
}

// Convenience helper: toggling sold status is just a partial update.
// The backend requires remark/apply_time on every PUT, so callers must
// pass the full current row plus the new `sold` value.
export function setAwsAccountSold(row, sold) {
  return updateAwsAccount({ ...row, sold })
}

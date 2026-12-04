/**
 * Check whether the current user's roles satisfy a route's meta.roles.
 * A route with no meta.roles (or an empty array) is accessible to anyone
 * who is logged in - only routes that explicitly declare roles are gated.
 * @param {Array<string>} userRoles roles the current user has (e.g. ['admin'])
 * @param {Array<string>|undefined} routeRoles roles allowed to see/access the route
 */
export function hasPermission(userRoles, routeRoles) {
  if (!routeRoles || routeRoles.length === 0) {
    return true
  }
  if (!userRoles || userRoles.length === 0) {
    return false
  }
  return userRoles.some(role => routeRoles.includes(role))
}

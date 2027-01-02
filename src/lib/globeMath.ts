export interface UnitVec {
  x: number
  y: number
  z: number
}

export interface Projected {
  x: number
  y: number
  z: number
  visible: boolean
}

export function toUnitVector(lat: number, lon: number): UnitVec {
  const phi = (lat * Math.PI) / 180
  const lambda = (lon * Math.PI) / 180
  const c = Math.cos(phi)
  return {
    x: c * Math.sin(lambda),
    y: Math.sin(phi),
    z: c * Math.cos(lambda),
  }
}

export function projectUnit(
  vec: UnitVec,
  rotY: number,
  rotX: number,
  radius: number,
  cx: number,
  cy: number,
): Projected {
  const cosY = Math.cos(rotY)
  const sinY = Math.sin(rotY)
  const x = vec.x * cosY + vec.z * sinY
  const z = vec.z * cosY - vec.x * sinY
  const y = vec.y
  const cosX = Math.cos(rotX)
  const sinX = Math.sin(rotX)
  const y2 = y * cosX - z * sinX
  const z2 = y * sinX + z * cosX
  return {
    x: cx + x * radius,
    y: cy - y2 * radius,
    z: z2,
    visible: z2 > 0.02,
  }
}

export function projectLatLon(
  lat: number,
  lon: number,
  rotY: number,
  rotX: number,
  radius: number,
  cx: number,
  cy: number,
): Projected {
  return projectUnit(toUnitVector(lat, lon), rotY, rotX, radius, cx, cy)
}

export function unprojectScreen(
  sx: number,
  sy: number,
  rotY: number,
  rotX: number,
  radius: number,
  cx: number,
  cy: number,
) {
  const nx = (sx - cx) / radius
  const ny = -(sy - cy) / radius
  const rr = nx * nx + ny * ny
  if (rr > 1) return null
  const nz = Math.sqrt(Math.max(0, 1 - rr))
  const y = ny * Math.cos(rotX) + nz * Math.sin(rotX)
  const z = -ny * Math.sin(rotX) + nz * Math.cos(rotX)
  const lat = (Math.asin(Math.min(1, Math.max(-1, y))) * 180) / Math.PI
  let lon = (Math.atan2(nx, z) * 180) / Math.PI - (rotY * 180) / Math.PI
  while (lon > 180) lon -= 360
  while (lon < -180) lon += 360
  return { lat, lon }
}

// Reads a poster and returns the color of its light (tint) and of the quote (accent).
export const DEFAULT_COLORS = { tint: "#6e9db5", accent: "#9bd0e2" }

export async function posterColors(src) {
  try {
    const image = new Image()
    image.crossOrigin = "anonymous"
    image.src = src
    await image.decode()

    const canvas = document.createElement("canvas")
    canvas.width = 24
    canvas.height = 36
    const context = canvas.getContext("2d", { willReadFrequently: true })
    context.drawImage(image, 0, 0, 24, 36)
    const { data } = context.getImageData(0, 0, 24, 36)

    // Group pixels by hue. Vivid, mid-bright pixels count the most.
    const buckets = Array.from({ length: 12 }, () => ({ weight: 0, x: 0, y: 0, s: 0 }))
    for (let i = 0; i < data.length; i += 4) {
      const [h, s, l] = toHsl(data[i], data[i + 1], data[i + 2])
      const weight = s * (1 - Math.abs(2 * l - 1))
      const bucket = buckets[Math.floor(h / 30) % 12]
      const angle = (h * Math.PI) / 180
      bucket.weight += weight
      bucket.x += Math.cos(angle) * weight
      bucket.y += Math.sin(angle) * weight
      bucket.s += s * weight
    }

    const best = buckets.reduce((a, b) => (b.weight > a.weight ? b : a))
    if (best.weight < 12) return DEFAULT_COLORS // close to black and white

    const hue = Math.round((Math.atan2(best.y, best.x) * 180) / Math.PI + 360) % 360
    const saturation = Math.round((best.s / best.weight) * 100)
    return {
      tint: `hsl(${hue} ${Math.min(saturation, 55)}% 52%)`,
      accent: `hsl(${hue} ${Math.min(Math.max(saturation, 45), 70)}% 76%)`,
    }
  } catch {
    return DEFAULT_COLORS
  }
}

function toHsl(r, g, b) {
  r /= 255
  g /= 255
  b /= 255
  const max = Math.max(r, g, b)
  const min = Math.min(r, g, b)
  const l = (max + min) / 2
  const d = max - min
  if (d === 0) return [0, 0, l]
  const s = d / (1 - Math.abs(2 * l - 1))
  const h = max === r ? ((g - b) / d + 6) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4
  return [h * 60, s, l]
}

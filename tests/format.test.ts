import { expect, it } from 'vitest'
import { kiraWaktu } from '../src/lib/format'

it.each([
  [20_000, 'kurang dari 1 menit'],
  [61_000, 'sekitar 2 menit'],
  [59 * 60_000, 'sekitar 59 menit'],
  [60 * 60_000, 'sekitar 1 jam'],
  [83 * 60_000, 'sekitar 1 jam 20 menit'],
  [118 * 60_000, 'sekitar 2 jam'],
])('kiraWaktu %i', (ms, teks) => expect(kiraWaktu(ms)).toBe(teks))

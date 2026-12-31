import { expect, it } from 'vitest'
import { jenisSuara } from '../src/lib/suara'

it.each([
  ['e4', 'jalan'], ['Nf3', 'jalan'], ['exd5', 'makan'], ['O-O', 'rokade'], ['O-O-O', 'rokade'],
  ['Bb5+', 'skak'], ['Qxf7+', 'skak'], ['O-O-O+', 'skak'], ['e8=Q', 'promosi'], ['e8=Q+', 'skak'], ['Qxf7#', 'skakmat'],
])('%s -> %s', (san, jenis) => expect(jenisSuara(san)).toBe(jenis))

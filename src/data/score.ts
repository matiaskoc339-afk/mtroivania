// Original motifs. Degree values are semitone offsets from a region's tonic.
export interface Motif {
  tonic: number;
  beat: number;
  notes: number[];
  rhythm: number[];
  voice: OscillatorType;
  drone: number[];
}
type Line = [number, number, number[], number[], OscillatorType, number[]];
function motif([tonic, beat, notes, rhythm, voice, drone]: Line): Motif {
  return { tonic, beat, notes, rhythm, voice, drone };
}
export const limboMusic = (
  [
    [130.81, 1.35, [0, 7, 10, 7, 3, 2, 0, 5], [2, 1, 1, 2], 'sine', [0, -5]],
    [
      123.47,
      1.06,
      [7, 10, 12, 10, 5, 7, 3, 2],
      [1, 1.5, 0.5, 2],
      'triangle',
      [0, -2],
    ],
    [110, 1.38, [0, 3, 2, 7, 5, 3, 8, 7, 2], [1, 2, 1, 1.5], 'sine', [0, -4]],
    [146.83, 1.2, [7, 5, 3, 2, 0, 3, 5, 2], [1, 1, 2, 1], 'sine', [0, -5]],
    [
      130.81,
      0.98,
      [12, 7, 0, 7, 10, 5, 2, 7],
      [1, 1, 2, 1.5],
      'triangle',
      [0, -2],
    ],
    [98, 1.62, [3, 2, 0, 7, 6, 3, 2, 0], [2, 1, 1, 2], 'sine', [0, -5]],
    [
      138.59,
      1.14,
      [0, 5, 7, 12, 10, 7, 5, 2, 3, 0],
      [1, 1.5, 0.5, 1],
      'triangle',
      [0, -3],
    ],
    [92.5, 1.32, [0, 1, 7, 1, 0, 6, 3, 1], [2, 0.5, 1.5, 1], 'sine', [0, 1]],
    [
      103.83,
      1.04,
      [0, 7, 1, 0, 6, 5, 1, 3],
      [1, 1, 1.5, 0.5],
      'triangle',
      [0, -1],
    ],
    [
      116.54,
      1.54,
      [12, 10, 5, 3, 7, 5, 2, 0],
      [1.5, 0.5, 2, 1],
      'sine',
      [0, -5],
    ],
    [
      123.47,
      1.37,
      [0, 7, 12, 15, 14, 10, 7, 5],
      [1, 1, 1.5, 2],
      'triangle',
      [0, -5],
    ],
    [98, 2.36, [7, 2, 0, 7, 1, 0], [2, 2, 1, 2], 'sine', [0]],
    [110, 1.6, [0, 1, 7, 8, 5, 3, 1, 0], [2, 1, 1, 1.5], 'sine', [0, -1]],
    [146.83, 1.78, [0, 5, 7, 12, 10, 7, 5, 12], [1, 1, 1, 2], 'sine', [0, -5]],
  ] as Line[]
).map(motif);
export const bossMusic = (
  [
    [130.81, 0.43, [0, 7, 3, 0, 2, 7, 5, 0], [1, 1, 2, 1], 'triangle', [0, -5]],
    [
      103.83,
      0.44,
      [0, 1, 0, 6, 0, 3, 1, 0],
      [1.5, 0.5, 1, 1],
      'triangle',
      [0, 1],
    ],
    [
      110,
      0.42,
      [0, 7, 8, 7, 3, 1, 0, 12, 10, 7, 5, 1],
      [1, 1, 0.5, 1.5],
      'sine',
      [0, -1, -5, 0],
    ],
  ] as Line[]
).map(motif);

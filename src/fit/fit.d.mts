export type Learned = { closePoint: number; sd: number };
export type Line = { item?: string; size?: string; n?: number; shoes?: string; chart?: string; worn?: boolean; womensCut?: boolean };
export const RULE: { hardExtra: number; closePoint: number; sd: number; fitsAt: number; wontAt: number };
export function lines(l?: Learned): { fitsUpTo: number; wontCloseFrom: number };
export function pairLiters(data: unknown, type: string, chart: string, size: string): number;
export function need(data: unknown, list: Line[], opts?: { womensCut?: boolean }): number;
export function fit(data: unknown, list: Line[], bagLiters: number, o?: { learned?: Learned; womensCut?: boolean }): { liters: number; share: number; answer: string };
export function learn(seen: { share: number; how: 'room' | 'just' | 'no' }[], base?: Learned, noise?: number): Learned;

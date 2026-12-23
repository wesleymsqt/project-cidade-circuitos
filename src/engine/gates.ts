export type Bit = 0 | 1
export type Kind = 'NOT' | 'AND' | 'OR' | 'XOR' | 'MUX' | 'HALF' | 'FULL'

export interface Gate {
  label: string
  name: string
  rule: string
  ins: string[]
  outs: string[]
  fn: (...b: Bit[]) => Bit[]
}

const bit = (v: unknown): Bit => (v ? 1 : 0)

export const GATES: Record<Kind, Gate> = {
  NOT: { label: 'NÃO', name: 'NÃO (NOT)', rule: 'Inverte: liga quando a entrada está desligada.', ins: ['A'], outs: ['S'], fn: (a) => [bit(!a)] },
  AND: { label: 'E', name: 'E (AND)', rule: 'Liga só quando as duas entradas estão ligadas.', ins: ['A', 'B'], outs: ['S'], fn: (a, b) => [bit(a && b)] },
  OR: { label: 'OU', name: 'OU (OR)', rule: 'Liga quando pelo menos uma entrada está ligada.', ins: ['A', 'B'], outs: ['S'], fn: (a, b) => [bit(a || b)] },
  XOR: { label: 'XOU', name: 'OU exclusivo (XOR)', rule: 'Liga quando as entradas são diferentes.', ins: ['A', 'B'], outs: ['S'], fn: (a, b) => [bit(a !== b)] },
  MUX: { label: 'Seletor', name: 'Seletor (MUX)', rule: 'Com C desligado passa A. Com C ligado passa B.', ins: ['A', 'B', 'C'], outs: ['S'], fn: (a, b, c) => [c ? b : a] },
  HALF: { label: 'Meio somador', name: 'Meio somador', rule: 'Soma A e B. S é a soma, V é o vai-um.', ins: ['A', 'B'], outs: ['V', 'S'], fn: (a, b) => [bit(a && b), bit(a !== b)] },
  FULL: { label: 'Somador', name: 'Somador completo', rule: 'Soma A, B e o vai-um C. S é a soma, V é o novo vai-um.', ins: ['A', 'B', 'C'], outs: ['V', 'S'], fn: (a, b, c) => [bit(a + b + c > 1), bit((a + b + c) % 2)] },
}

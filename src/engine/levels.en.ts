import type { Kind } from './gates'

/** Textos em inglês. Os testes conferem que nenhuma fase, bairro ou peça ficou sem tradução. */
export interface LevelText { title: string; story: string; means: string[]; hints: string[]; learned: string; formula: string }

/** O vai-um é V em português. Em inglês vira Co (carry out), porque C já é uma entrada. */
export const PIN_EN: Record<string, string> = { V: 'Co' }

export const GATES_EN: Record<Kind, { label: string; name: string; rule: string }> = {
  NOT: { label: 'NOT', name: 'NOT', rule: 'Inverts: on when the input is off.' },
  AND: { label: 'AND', name: 'AND', rule: 'On only when both inputs are on.' },
  OR: { label: 'OR', name: 'OR', rule: 'On when at least one input is on.' },
  XOR: { label: 'XOR', name: 'Exclusive OR (XOR)', rule: 'On when the inputs are different.' },
  MUX: { label: 'Selector', name: 'Selector (MUX)', rule: 'With C off, A goes through. With C on, B goes through.' },
  HALF: { label: 'Half adder', name: 'Half adder', rule: 'Adds A and B. S is the sum, Co is the carry.' },
  FULL: { label: 'Adder', name: 'Full adder', rule: 'Adds A, B and the carry C. S is the sum, Co is the new carry.' },
}

export const DISTRICTS_EN: Record<string, { name: string; about: string }> = {
  'primeiras-luzes': { name: 'First lights', about: 'One wire, one switch and the three pieces everything else is made of.' },
  regras: { name: 'House rules', about: 'The same three pieces, now combined. Their order changes the result.' },
  escolhas: { name: 'Choice street', about: 'Circuits that compare, vote and pick a path.' },
  contas: { name: 'Counting house', about: 'Lights become numbers. Here the city learns to add and to decide.' },
}

export const LEVELS_EN: Record<string, LevelText> = {
  portaria: {
    title: 'Front desk', story: 'The doorman wants light when the switch is on. Run a wire from the switch to the building.',
    means: ['front desk switch'], hints: ['Drag from the dot above switch A to dot S, under the building.'],
    learned: 'A wire carries the signal without changing it: 0 stays 0, 1 stays 1.', formula: 'S = A',
  },
  poste: {
    title: 'Corner streetlight', story: 'The streetlight comes on when there is no sun. The sensor does the opposite of what you need.',
    means: ['sunlight sensor'], hints: ['The NOT piece inverts the signal.', 'Connect A to the bottom of the NOT, and its top to S.'],
    learned: 'NOT turns 0 into 1 and 1 into 0.', formula: 'S = not A',
  },
  cofre: {
    title: 'Bakery safe', story: 'The safe has two locks. The light only comes on when both keys are turned.',
    means: ["owner's key", "manager's key"], hints: ['Only combination 11 needs light: both keys turned.', 'One AND piece does it.'],
    learned: 'AND demands every condition at the same time.', formula: 'S = A and B',
  },
  campainha: {
    title: 'Two doors', story: 'The house has a doorbell at the front and another at the back. Either one alerts the resident.',
    means: ['front doorbell', 'back doorbell'], hints: ['Only combination 00 stays dark: nobody rang.', 'One OR piece does it.'],
    learned: 'OR accepts either condition, or both together.', formula: 'S = A or B',
  },
  elevador: {
    title: 'Elevator', story: 'The elevator goes up when someone calls it and it is not overloaded.',
    means: ['someone called', 'overloaded'], hints: ['Turn the sentence into pieces: called AND NOT overloaded.', 'Invert B before taking it to the AND.'],
    learned: 'Inverting an input changes which combination the piece accepts.', formula: 'S = A and (not B)',
  },
  chuveiros: {
    title: 'Two showers', story: 'The breaker can handle one electric shower, but not two. The building loses power only when both are on.',
    means: ['1st floor shower', '2nd floor shower'], hints: ['First detect the case where the power goes out.', 'Then invert the whole result.'],
    learned: 'You built a NAND. With it alone you can build any other circuit.', formula: 'S = not (A and B)',
  },
  vigia: {
    title: 'Night guard', story: 'The guard only rests, with the light on, if no sensor goes off.',
    means: ['gate sensor', 'wall sensor'], hints: ['Only combination 00 needs light.', 'Join the sensors with an OR and invert the result.'],
    learned: 'You built a NOR. Negating an OR is the same as demanding that everything is off.', formula: 'S = not (A or B)',
  },
  farmacia: {
    title: 'Pharmacy alarm', story: 'The alarm goes off if the door or the window opens, but only when it is armed.',
    means: ['door open', 'window open', 'alarm armed'], hints: ['Solve "door or window" first.', 'Take that result and C to an AND.'],
    learned: "One piece's output can be another piece's input. That is how circuits grow.", formula: 'S = (A or B) and C',
  },
  escada: {
    title: 'Townhouse stairs', story: 'There is one switch downstairs and another upstairs. The light is on when they are in different positions.',
    means: ['downstairs switch', 'upstairs switch'],
    hints: ['Think of two conditions: at least one is on, but not both.', 'You have already built both parts: an OR, and an AND followed by a NOT.', 'Join the two parts with another AND.'],
    learned: 'You built an exclusive OR. From now on it is a piece of its own: XOR.', formula: 'S = (A or B) and not (A and B)',
  },
  gemeos: {
    title: 'Twin buildings', story: 'Two brothers only turn on the light when they do the same thing: both at home or both out.',
    means: ['brother in block A', 'brother in block B'], hints: ['XOR is on when they are different. You want the opposite.'],
    learned: 'This circuit tests equality. Computers use the same principle to compare numbers.', formula: 'S = not (A xor B)',
  },
  votacao: {
    title: 'Residents’ vote', story: 'Three residents vote. The renovation is approved with two votes or more.',
    means: ['vote from 101', 'vote from 202', 'vote from 303'],
    hints: ['One way is to test every pair of votes.', 'You can save pieces: if A and B voted yes, it is settled. Otherwise, C needs A or B.'],
    learned: 'You built a majority circuit. It shows up again in the carry of a sum.', formula: 'S = (A and B) or (C and (A or B))',
  },
  radio: {
    title: 'Neighborhood radio', story: 'The loudspeaker plays station A or station B. Switch C chooses: off plays A, on plays B.',
    means: ['sound from station A', 'sound from station B', 'which station to play'],
    hints: ['An AND works like a gate: it only lets the signal through when the other input is on.', 'Open the gate for B with C, and the one for A with the opposite of C.', 'Join the two gates with an OR.'],
    learned: 'You built a selector. Processors use thousands of them to choose where each piece of data comes from.', formula: 'S = (A and not C) or (B and C)',
  },
  'meio-somador': {
    title: 'One plus one', story: 'Add two switches. Building S shows the sum and building Co shows the carry, because in binary 1 + 1 = 10.',
    means: ['first number', 'second number'], hints: ['Look at one building at a time.', 'Co is on only when both are on. S is on when they are different.'],
    learned: 'You built a half adder, with two pieces you already knew.', formula: 'Co = A and B;  S = A xor B',
  },
  somador: {
    title: 'Three to add', story: 'Now the carry from the previous sum comes in too. Add the three switches.',
    means: ['first number', 'second number', 'incoming carry'],
    hints: ['Add A and B first. Then add C to the result.', 'That takes two half adders, one after the other.', 'If either of them produces a carry, Co is on.'],
    learned: 'You built a full adder. Line up several and you can add numbers of any size.', formula: 'S = A xor B xor C;  Co = majority of A, B and C',
  },
  'dois-digitos': {
    title: 'Two-digit sum', story: 'Add two numbers from 0 to 3. A and B form the first, C and D form the second.',
    means: ['1st number, worth 2', '1st number, worth 1', '2nd number, worth 2', '2nd number, worth 1'],
    hints: ['As on paper, start with the digits worth 1: B and D.', 'The carry from that sum goes into the sum of A and C.', 'A half adder for B and D, an adder for A, C and the carry.'],
    learned: 'The carry moves from one adder to the next, just like on paper.', formula: 'S4 S2 S1 = (A B) + (C D)',
  },
  central: {
    title: 'Power station', story: 'The station gets an order on C and D and runs the right operation on A and B. It is the logic part of a processor, in miniature.',
    means: ['first value', 'second value', 'order: 0 joins (AND, OR), 1 compares (XOR, NOT)', 'order: 0 runs the first, 1 runs the second'],
    hints: ['The orders are: 00 does A and B, 01 does A or B, 10 does A xor B, 11 does not A.', 'Compute all four answers at the same time, and only then choose.', 'Two selectors driven by D cut four answers down to two. A third one, driven by C, gives the final answer.'],
    learned: 'You built a logic unit. A processor computes the options and a selector delivers the one that was asked for.', formula: 'CD: 00 → A and B, 01 → A or B, 10 → A xor B, 11 → not A',
  },
}

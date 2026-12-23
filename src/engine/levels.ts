import type { Bit, Kind } from './gates'
import { rowBits } from './circuit'

export interface Level {
  id: string
  title: string
  story: string
  inputs: { id: string; means: string }[]
  outputs: string[]
  pieces: Kind[]
  /** Quantidade de peças da solução de referência (conferida nos testes). */
  par: number
  hints: string[]
  learned: string
  formula: string
  target: Bit[][]
}
export interface District { id: string; name: string; time: string; about: string; levels: Level[] }

type Draft = Omit<Level, 'target'> & { fn: (...b: Bit[]) => unknown[] }
const make = ({ fn, ...l }: Draft): Level => {
  const rows = Array.from({ length: 2 ** l.inputs.length }, (_, r) => fn(...rowBits(r, l.inputs.length)))
  return { ...l, target: l.outputs.map((_, o) => rows.map((r) => (r[o] ? 1 : 0))) }
}

export const DISTRICTS: District[] = [
  {
    id: 'primeiras-luzes', name: 'Primeiras luzes', time: '17h40',
    about: 'Um cabo, uma chave e as três peças que formam todo o resto.',
    levels: [
      make({
        id: 'portaria', title: 'Portaria', story: 'O porteiro quer luz quando a chave estiver ligada. Leve um cabo da chave até o prédio.',
        inputs: [{ id: 'A', means: 'chave da portaria' }], outputs: ['S'], pieces: [], par: 0,
        hints: ['Arraste do ponto acima da chave A até o ponto S, embaixo do prédio.'],
        learned: 'Um cabo leva o sinal sem mudar nada: 0 continua 0, 1 continua 1.', formula: 'S = A', fn: (a) => [a],
      }),
      make({
        id: 'poste', title: 'Poste da esquina', story: 'O poste acende quando não há sol. O sensor faz o contrário do que você precisa.',
        inputs: [{ id: 'A', means: 'sensor de sol' }], outputs: ['S'], pieces: ['NOT'], par: 1,
        hints: ['A peça NÃO inverte o sinal.', 'Ligue A na parte de baixo do NÃO e a parte de cima dele em S.'],
        learned: 'O NÃO troca 0 por 1 e 1 por 0.', formula: 'S = não A', fn: (a) => [!a],
      }),
      make({
        id: 'cofre', title: 'Cofre da padaria', story: 'O cofre tem duas fechaduras. A luz só acende com as duas chaves giradas.',
        inputs: [{ id: 'A', means: 'chave da dona' }, { id: 'B', means: 'chave do gerente' }], outputs: ['S'], pieces: ['AND', 'OR', 'NOT'], par: 1,
        hints: ['Só a combinação 11 precisa de luz: as duas chaves ligadas.', 'Uma peça E resolve.'],
        learned: 'O E exige todas as condições ao mesmo tempo.', formula: 'S = A e B', fn: (a, b) => [a && b],
      }),
      make({
        id: 'campainha', title: 'Duas portas', story: 'A casa tem campainha na frente e nos fundos. Qualquer uma das duas avisa o morador.',
        inputs: [{ id: 'A', means: 'campainha da frente' }, { id: 'B', means: 'campainha dos fundos' }], outputs: ['S'], pieces: ['AND', 'OR', 'NOT'], par: 1,
        hints: ['Só a combinação 00 fica apagada: ninguém tocou.', 'Uma peça OU resolve.'],
        learned: 'O OU aceita qualquer uma das condições, ou as duas juntas.', formula: 'S = A ou B', fn: (a, b) => [a || b],
      }),
    ],
  },
  {
    id: 'regras', name: 'Regras de condomínio', time: '18h20',
    about: 'As mesmas três peças, agora combinadas. A ordem delas muda o resultado.',
    levels: [
      make({
        id: 'elevador', title: 'Elevador', story: 'O elevador sobe quando alguém chama e não há excesso de peso.',
        inputs: [{ id: 'A', means: 'alguém chamou' }, { id: 'B', means: 'excesso de peso' }], outputs: ['S'], pieces: ['AND', 'OR', 'NOT'], par: 2,
        hints: ['Troque a frase por peças: chamou E NÃO há excesso.', 'Inverta B antes de levar para o E.'],
        learned: 'Inverter uma entrada muda qual combinação a peça aceita.', formula: 'S = A e (não B)', fn: (a, b) => [a && !b],
      }),
      make({
        id: 'chuveiros', title: 'Dois chuveiros', story: 'O disjuntor aguenta um chuveiro, mas não dois. A luz do prédio cai só quando os dois estão ligados.',
        inputs: [{ id: 'A', means: 'chuveiro do 1º andar' }, { id: 'B', means: 'chuveiro do 2º andar' }], outputs: ['S'], pieces: ['AND', 'OR', 'NOT'], par: 2,
        hints: ['Primeiro detecte o caso em que a luz cai.', 'Depois inverta o resultado inteiro.'],
        learned: 'Você montou um NAND. Só com ele dá para construir qualquer outro circuito.', formula: 'S = não (A e B)', fn: (a, b) => [!(a && b)],
      }),
      make({
        id: 'vigia', title: 'Vigia noturno', story: 'O vigia só descansa, com a luz acesa, se nenhum sensor disparar.',
        inputs: [{ id: 'A', means: 'sensor do portão' }, { id: 'B', means: 'sensor do muro' }], outputs: ['S'], pieces: ['AND', 'OR', 'NOT'], par: 2,
        hints: ['Só a combinação 00 precisa de luz.', 'Junte os sensores com OU e inverta o resultado.'],
        learned: 'Você montou um NOR. Negar um OU é o mesmo que exigir que tudo esteja desligado.', formula: 'S = não (A ou B)', fn: (a, b) => [!(a || b)],
      }),
      make({
        id: 'farmacia', title: 'Alarme da farmácia', story: 'O alarme dispara se a porta ou a janela abrir, mas só quando estiver armado.',
        inputs: [{ id: 'A', means: 'porta aberta' }, { id: 'B', means: 'janela aberta' }, { id: 'C', means: 'alarme armado' }], outputs: ['S'], pieces: ['AND', 'OR', 'NOT'], par: 2,
        hints: ['Resolva primeiro "porta ou janela".', 'Leve esse resultado e C para um E.'],
        learned: 'A saída de uma peça pode ser a entrada de outra. É assim que circuitos crescem.', formula: 'S = (A ou B) e C', fn: (a, b, c) => [(a || b) && c],
      }),
    ],
  },
  {
    id: 'escolhas', name: 'Rua das escolhas', time: '20h05',
    about: 'Circuitos que comparam, votam e escolhem um caminho.',
    levels: [
      make({
        id: 'escada', title: 'Escada do sobrado', story: 'Há um interruptor embaixo e outro em cima. A luz acende quando eles estão em posições diferentes.',
        inputs: [{ id: 'A', means: 'interruptor de baixo' }, { id: 'B', means: 'interruptor de cima' }], outputs: ['S'], pieces: ['AND', 'OR', 'NOT'], par: 4,
        hints: ['Pense em duas condições: pelo menos um ligado, mas não os dois.', 'Você já fez as duas partes: um OU, e um E seguido de NÃO.', 'Junte as duas partes com outro E.'],
        learned: 'Você montou um OU exclusivo. A partir de agora ele é uma peça: XOU.', formula: 'S = (A ou B) e não (A e B)', fn: (a, b) => [a !== b],
      }),
      make({
        id: 'gemeos', title: 'Prédios gêmeos', story: 'Dois irmãos só acendem a luz quando fazem a mesma coisa: os dois em casa ou os dois fora.',
        inputs: [{ id: 'A', means: 'irmão do bloco A' }, { id: 'B', means: 'irmão do bloco B' }], outputs: ['S'], pieces: ['AND', 'OR', 'NOT', 'XOR'], par: 2,
        hints: ['O XOU acende quando são diferentes. Você quer o contrário.'],
        learned: 'Este circuito testa igualdade. Computadores usam o mesmo princípio para comparar números.', formula: 'S = não (A xou B)', fn: (a, b) => [a === b],
      }),
      make({
        id: 'votacao', title: 'Votação do síndico', story: 'Três moradores votam. A obra é aprovada com dois votos ou mais.',
        inputs: [{ id: 'A', means: 'voto do 101' }, { id: 'B', means: 'voto do 202' }, { id: 'C', means: 'voto do 303' }], outputs: ['S'], pieces: ['AND', 'OR', 'NOT'], par: 4,
        hints: ['Um jeito é testar cada par de votos.', 'Dá para economizar: se A e B votaram sim, acabou. Senão, C precisa de A ou B.'],
        learned: 'Você montou um circuito de maioria. Ele aparece de novo no vai-um da soma.', formula: 'S = (A e B) ou (C e (A ou B))', fn: (a, b, c) => [a + b + c >= 2],
      }),
      make({
        id: 'radio', title: 'Rádio do bairro', story: 'O alto-falante toca a rádio A ou a rádio B. A chave C escolhe: desligada toca A, ligada toca B.',
        inputs: [{ id: 'A', means: 'som da rádio A' }, { id: 'B', means: 'som da rádio B' }, { id: 'C', means: 'qual rádio escolher' }], outputs: ['S'], pieces: ['AND', 'OR', 'NOT'], par: 4,
        hints: ['Um E funciona como porteira: deixa passar só quando a outra entrada está ligada.', 'Abra a porteira de B com C, e a de A com o contrário de C.', 'Junte as duas porteiras com um OU.'],
        learned: 'Você montou um seletor. Processadores usam milhares deles para escolher de onde vem cada dado.', formula: 'S = (A e não C) ou (B e C)', fn: (a, b, c) => [c ? b : a],
      }),
    ],
  },
  {
    id: 'contas', name: 'Casa das contas', time: '23h50',
    about: 'Luzes viram números. Aqui a cidade aprende a somar e a decidir.',
    levels: [
      make({
        id: 'meio-somador', title: 'Um mais um', story: 'Some duas chaves. O prédio S mostra a soma e o prédio V mostra o vai-um, porque em binário 1 + 1 = 10.',
        inputs: [{ id: 'A', means: 'primeiro número' }, { id: 'B', means: 'segundo número' }], outputs: ['V', 'S'], pieces: ['AND', 'OR', 'NOT', 'XOR'], par: 2,
        hints: ['Olhe um prédio de cada vez.', 'V só acende com as duas ligadas. S acende quando são diferentes.'],
        learned: 'Você montou um meio somador, com duas peças que já conhecia.', formula: 'V = A e B;  S = A xou B', fn: (a, b) => [a && b, a !== b],
      }),
      make({
        id: 'somador', title: 'Três na conta', story: 'Agora chega também o vai-um da conta anterior. Some as três chaves.',
        inputs: [{ id: 'A', means: 'primeiro número' }, { id: 'B', means: 'segundo número' }, { id: 'C', means: 'vai-um que chegou' }], outputs: ['V', 'S'], pieces: ['AND', 'OR', 'XOR', 'HALF'], par: 3,
        hints: ['Some A e B primeiro. Depois some C ao resultado.', 'São dois meios somadores, um depois do outro.', 'Se qualquer um dos dois gerar vai-um, V acende.'],
        learned: 'Você montou um somador completo. Enfileirando vários, dá para somar números de qualquer tamanho.', formula: 'S = A xou B xou C;  V = maioria de A, B e C', fn: (a, b, c) => [a + b + c > 1, (a + b + c) % 2],
      }),
      make({
        id: 'dois-digitos', title: 'Conta de dois dígitos', story: 'Some dois números de 0 a 3. A e B formam o primeiro, C e D formam o segundo.',
        inputs: [{ id: 'A', means: '1º número, vale 2' }, { id: 'B', means: '1º número, vale 1' }, { id: 'C', means: '2º número, vale 2' }, { id: 'D', means: '2º número, vale 1' }],
        outputs: ['S4', 'S2', 'S1'], pieces: ['AND', 'OR', 'XOR', 'HALF', 'FULL'], par: 2,
        hints: ['Como na conta de papel, comece pelos dígitos que valem 1: B e D.', 'O vai-um dessa conta entra na soma de A, C.', 'Um meio somador para B e D, um somador para A, C e o vai-um.'],
        learned: 'O vai-um passa de um somador para o outro, como na conta de papel.', formula: 'S4 S2 S1 = (A B) + (C D)', fn: (a, b, c, d) => { const s = 2 * a + b + 2 * c + d; return [s & 4, s & 2, s & 1] },
      }),
      make({
        id: 'central', title: 'Central elétrica', story: 'A central recebe uma ordem em C e D e faz a operação certa com A e B. É a parte lógica de um processador, em miniatura.',
        inputs: [{ id: 'A', means: 'primeiro dado' }, { id: 'B', means: 'segundo dado' }, { id: 'C', means: 'ordem: 0 junta (E, OU), 1 compara (XOU, NÃO)' }, { id: 'D', means: 'ordem: 0 faz a primeira, 1 faz a segunda' }],
        outputs: ['S'], pieces: ['AND', 'OR', 'NOT', 'XOR', 'MUX'], par: 7,
        hints: ['As ordens são: 00 faz A e B, 01 faz A ou B, 10 faz A xou B, 11 faz não A.', 'Calcule as quatro respostas ao mesmo tempo e só depois escolha.', 'Dois seletores comandados por D reduzem quatro respostas a duas. Um terceiro, comandado por C, dá a final.'],
        learned: 'Você montou uma unidade lógica. Um processador calcula as opções e um seletor entrega a que foi pedida.', formula: 'CD: 00 → A e B, 01 → A ou B, 10 → A xou B, 11 → não A',
        fn: (a, b, c, d) => [c ? (d ? !a : a !== b) : (d ? a || b : a && b)],
      }),
    ],
  },
]

export const LEVELS = DISTRICTS.flatMap((d) => d.levels)

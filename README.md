# Cidade de Circuitos

Jogo de lógica digital no navegador. A cidade aparece em corte: em cima da rua ficam os prédios, embaixo dela você passa cabos e combina peças lógicas até acender cada um. São 16 fases, de um cabo simples até uma unidade lógica de 1 bit.

**[Jogar agora](https://wesleymsqt.github.io/project-cidade-circuitos/)**

Em português e inglês ([play in English](https://wesleymsqt.github.io/project-cidade-circuitos/?lang=en)).

**Cada janela é uma linha da tabela-verdade.** Janela com morador precisa de luz, janela vazia fica apagada. O prédio inteiro certo significa circuito correto.

## Rodar

```
npm install
npm run dev
```

| Comando | O que faz |
|---|---|
| `npm run celular` | Abre para outros aparelhos na mesma rede |
| `npm test` | Roda os testes |
| `npm run build` | Confere tipos, roda os testes e gera `dist/` |

## Decisões técnicas

- **Motor separado da interface.** `src/engine` não conhece React. Avalia o circuito e compara todas as combinações com o pedido da fase.
- **Fases com solução provada.** Cada fase tem uma solução de referência nos testes, feita só com as peças oferecidas. O número de peças dela é o que o jogo mostra ao jogador. Ele não foi provado como mínimo.
- **Três estados de sinal.** Ligado, desligado e "sem cabo". Sem isso, um NÃO solto acenderia o prédio e ensinaria algo errado.
- **Posições relativas.** O mesmo circuito salvo abre no celular e no computador.
- **Acessível.** Dá para jogar por mouse, toque ou teclado. Tab chega aos pontos, Enter liga, setas movem e Delete remove. Existe a visão em tabela-verdade, e as animações respeitam a preferência de movimento reduzido.
- **Dois idiomas.** O jogo segue o navegador, o seletor PT/EN ou `?lang=en`. Os testes falham se uma fase ficar sem tradução.
- **Sem servidor.** O progresso fica no navegador.

## Pesquisa

O modo estudo (`#/estudo`) registra as ações de participantes que consentiram e exporta CSV e JSON. Veja [docs/estudo.md](docs/estudo.md).

## Limites atuais

Só há circuitos combinacionais. Memória, registradores e o processador completo exigem realimentação e relógio, que o motor ainda recusa.

# Desenho do estudo (rascunho)

Este documento é um ponto de partida para o artigo. Hipóteses, instrumentos e tamanho da amostra ainda precisam ser validados com a orientação e com uma revisão da literatura.

## Pergunta

Representar a tabela-verdade como janelas de um prédio ajuda iniciantes a construir circuitos combinacionais, em comparação com a tabela tradicional?

| Hipótese | Medida |
|---|---|
| H1. O grupo janelas aprende mais | Diferença entre pré-teste e pós-teste, com questões em formato neutro |
| H2. O grupo janelas precisa de menos testes para resolver | `testes_ate_resolver` |
| H3. O grupo janelas persiste mais | Quantidade de fases resolvidas no tempo da sessão |

Escolha uma medida principal antes da coleta. As outras são secundárias.

## Desenho

Experimento entre participantes, com dois grupos. O jogo, as fases, as dicas e a ordem são iguais. Só muda a representação do objetivo.

| Grupo | O que vê |
|---|---|
| `janelas` | Prédios, em que cada janela é uma combinação |
| `tabela` | Tabela-verdade com colunas de pedido e obtido |

No modo estudo, a troca de visão fica bloqueada, as fases abrem em sequência e a página inicial não revela as janelas ao grupo da tabela.

**Cuidados**
- O grupo da tabela ainda vê o tema de cidade e prédios comuns na página inicial. Isso isola a representação, não o efeito de "ser um jogo".
- O sorteio do jogo é simples e pode gerar grupos desiguais em turmas pequenas. Prefira sortear em blocos fora do jogo e entregar o link do grupo.
- Quem já cursou circuitos digitais deve ser identificado no pré-teste.

## Aplicação

1. Obter a aprovação ética exigida pela instituição **antes** de coletar qualquer dado. Confirme o procedimento com o comitê de ética.
2. Aplicar o termo de consentimento aprovado. A caixa de aceite do jogo **não substitui** esse termo. Menores de idade exigem também a autorização dos responsáveis.
3. Aplicar o pré-teste.
4. Abrir `#/estudo?grupo=janelas` ou `#/estudo?grupo=tabela` e digitar o código do participante. Sem o parâmetro, o jogo sorteia. Para fixar o idioma, use `?lang=pt` ou `?lang=en` antes do `#`, por exemplo `?lang=pt#/estudo?grupo=janelas`.
5. Jogar por tempo fixo, por exemplo 40 minutos.
6. Encerrar a participação, baixar CSV e JSON e só então liberar o computador.
7. Aplicar o pós-teste e o questionário de experiência.

Guarde a ligação entre pessoa e código fora do repositório. O `.gitignore` já ignora a pasta `dados-estudo` e os arquivos exportados.

## Dados

O **CSV** tem uma linha por participante e fase aberta. As contagens param na primeira solução.

| Coluna | Significado |
|---|---|
| `grupo`, `atribuicao` | Representação vista e se veio do link ou de sorteio |
| `versao` | Versão do jogo. Não mude o jogo no meio da coleta |
| `idioma` | `pt` ou `en`, fixo durante a participação |
| `resolvida` | 1 se a fase foi resolvida |
| `testes_ate_resolver` | Cliques em "Ligar a cidade", incluindo o que acertou |
| `segundos_ativos` | Tempo na fase, sem contar a aba escondida. Inclui pausas com a aba aberta |
| `pecas_final` | Peças na primeira solução |
| `dicas`, `pecas_*`, `cabos_*`, `chaves_mudadas`, `desfazer` | Quantidade de cada ação |

O **JSON** guarda todos os eventos, com o circuito completo em cada teste. Serve para analisar estratégias e erros comuns.

Fases não abertas não aparecem no CSV. Trate isso como abandono, não como dado ausente.

## O que falta antes da coleta

- [ ] Revisão de literatura sobre jogos e múltiplas representações no ensino de lógica digital
- [ ] Pré-teste e pós-teste equivalentes, revisados por docentes
- [ ] Escolha de um questionário de experiência validado em português
- [ ] Cálculo do tamanho da amostra
- [ ] Aprovação ética
- [ ] Piloto com 5 a 8 pessoas, com dados descartados
- [ ] Registro prévio das hipóteses e do plano de análise

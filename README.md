# Escalas para guitarra

Visualize e ouça escalas no braço da guitarra.
Não precisa de instalação nem servidor: é só abrir o `index.html` no navegador.

## O que dá para fazer

- **Escolher o tom e a escala.** As tônicas aparecem em vermelho no braço inteiro.
- **Estudar por posições.** Pentatônicas e blues têm os 5 desenhos clássicos; as demais usam 3 notas por corda. Também dá para escolher um trecho livre do braço.
- **Ouvir.** "Ouvir" sobe e desce a posição ou o trecho escolhido (ou uma oitava), acendendo cada nota.
- **Ver os acordes da escala.** Tríades e tétrades do campo harmônico (escalas de 7 notas), destacadas no braço.
- **Comparar escalas.** Várias ao mesmo tempo, no mesmo braço ou em braços separados.
- **Alternar entre notas e graus.** Cada grau usa a sua letra (Sol menor mostra Bb e Eb, não A# e D#).
- **Ajustes:** afinação (inclusive 7 cordas), número de casas e modo canhoto.

As escolhas ficam salvas no navegador, e o endereço da página guarda escala,
tom, afinação e posição, para favoritar ou compartilhar.

## Escalas

Maior, Menor Natural, Menor Harmônica, Menor Melódica, os sete modos gregos,
Pentatônica Maior e Menor, Blues Maior e Menor, Alterada, Frígio Dominante,
Maior Harmônica, Menor Húngara, Tons Inteiros e Diminutas (T-S e S-T).

## Como usar

Abra o `index.html`. Ou, para servir localmente:

```bash
python3 -m http.server 8000
# depois acesse http://localhost:8000
```

## Estrutura

| Arquivo | Descrição |
|---------|-----------|
| `index.html` | Estrutura da página. |
| `style.css`  | Visual (claro e escuro, conforme o sistema). |
| `theory.js`  | Escalas, afinações, grafia das notas, posições e acordes. |
| `script.js`  | Desenho do braço, controles e áudio. |

## Adicionando novas escalas

Acrescente uma entrada em `SCALES` (em `theory.js`) e inclua a chave em algum
grupo de `SCALE_GROUPS`:

```js
minha_escala: {
  name: 'Minha Escala',
  intervals: [0, 2, 3, 5, 7, 9, 10],
  degrees:   ['1', '2', 'b3', '4', '5', '6', 'b7'],
},
```

O número de cada grau (o `3` de `b3`) define a letra usada para escrever a nota.

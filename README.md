# Mesa da Família

Jogos para brincar com a turma, no celular ou no computador, **sem login**: a pessoa abre o site, escreve o nome, escolhe uma sala (ou lê o QR code) e joga.

**Jogar:** https://kingsman-code.github.io/games-natal-anonovo/

## Os 30 jogos

- **Desenho e mímica:** Imagem e Ação, Mímica, Telefone sem Fio
- **Cartas:** Um! (estilo UNO), Dominó, Truco Paulista
- **Tabuleiro:** Xadrez, Damas, Lig 4, Reversi, Batalha Naval, Ludo, Cobras e Escadas
- **Palavras:** Stop (Adedonha), Forca, Palavra de 5 (Termo), Código Secreto, Impostor
- **Festa:** Quem Sou Eu?, Cara a Cara, Quiz, Eu Nunca, Quem É Mais Provável?, Verdade ou Desafio, Bingo
- **Rapidinhos:** Memória, Jogo da Velha, Pontinhos, General (Yam), Pedra, Papel e Tesoura

## Como funciona

1. Uma pessoa cria a sala. O aparelho dela é o anfitrião: a página precisa ficar aberta (de preferência no computador ou na TV). Se recarregar, a partida volta de onde parou.
2. Os outros entram pelo QR code, pelo link, pelo código ou pela lista de salas abertas.
3. Em **📷**, qualquer pessoa coloca fotos com nome. Elas viram cartas em Imagem e Ação, Mímica, Memória, Quem Sou Eu?, Impostor, Forca e Código Secreto.
4. Em **🏆** fica o ranking da noite. As partidas daqui somam sozinhas, e o anfitrião pode lançar os pontos dos jogos físicos.

## Técnica e privacidade

Site estático, sem servidor próprio e sem etapa de build. As mensagens passam por servidores MQTT públicos (EMQX, HiveMQ e Mosquitto) e são cifradas no aparelho com uma chave derivada do código da sala (PBKDF2 + AES-GCM). Quem tem o código consegue entrar e ver as fotos; salas mostradas na lista pública expõem o código a quem abrir o site. As fotos são reduzidas antes do envio e nunca vão para este repositório.

- `js/net.js`: transporte cifrado
- `js/room.js`: sala, anfitrião e convidados
- `js/games/`: um objeto por jogo (`setup`, `action`, `view`, `render`)
- `js/data/`: cartas, perguntas e frases. É só editar para acrescentar.

```
npm start      # abre em http://localhost:8123
npm test       # joga todos os jogos com robôs e confere as regras
```

Bibliotecas incluídas em `vendor/`: [chess.js](https://github.com/jhlywa/chess.js) (BSD-2-Clause) e [qrcode-generator](https://github.com/kazuhikoarase/qrcode-generator) (MIT).

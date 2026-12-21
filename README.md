# Foco

App de celular (Android e iPhone) para apoiar pessoas com TDAH no dia a dia. Funciona como um "cérebro externo": tira da memória o que precisa ser lembrado, transforma tarefas grandes em passos pequenos e deixa o tempo visível.

> Projeto pessoal e de estudo, construído aula a aula. O app apoia, mas não substitui diagnóstico, medicação nem acompanhamento profissional.

## Status

✅ Primeira versão pronta e instalada no meu Android. Agora eu mesmo uso e testo o Foco no dia a dia; depois desse período de testes e ajustes, o app será disponibilizado para outras pessoas com TDAH. A seção [Progresso](#progresso) abaixo registra cada avanço.

## O mascote

O rosto do app é o **Foco**, um cãozinho distraído e animado, com um curativo na orelha. Ele começa as tarefas junto com você, descansa quando não há nada pendente e comemora cada conquista, sem nunca dar bronca.

<p align="center"><img src="assets/images/mascote/mascote.jpg" width="220" alt="Foco, o cãozinho mascote"></p>

## Princípios

- Mostrar só o próximo passo, pequeno e concreto
- Captura em 1 toque; lembretes que voltam até serem resolvidos
- Tempo visível (timer que encolhe)
- Recompensa imediata, sem punição
- Uma coisa por tela; no máximo 3 prioridades por dia
- Os dados ficam só no aparelho

## Tecnologia

React Native · Expo · TypeScript · Expo Router · expo-sqlite · Zustand · expo-notifications · expo-haptics · expo-audio · EAS Build

## Rodar localmente

```bash
npm install
npx expo start
```

Depois, leia o QR code com o app Expo Go no celular.

## Progresso

- [x] Aula 00: Preparação do ambiente
- [x] Aula 01: Esqueleto e navegação (abas Agora, Tarefas e Eu)
- [x] Aula 02: Design calmo (paleta, tipografia e ícones)
- [x] Aula 03: Banco de dados (SQLite local: tarefas e passos)
- [x] Aula 04: Captura rápida (botão "+" em todas as telas, estado com Zustand)
- [x] Aula 05: Quebrar tarefas (passos pequenos, até 3 prioridades, aba Agora com o próximo passo)
- [x] Aula 06: Timer visual (25, 15 ou 5 min, barra que encolhe, aviso sem bronca)
- [x] Aula 07: Lembretes (notificações locais que repetem até resolver; timer avisa com o app fechado)
- [x] Aula 08: Rotinas (manhã e noite, zeram a cada dia, aviso diário)
- [x] Aula 09: Check-in de energia (3 toques, gráfico da semana, tarefas leves primeiro em dia de energia baixa)
- [x] Aula 10: Recompensa (vibração e som ao concluir, conquistas na aba Eu)
- [ ] Aula 11: Uso real e ajustes (vira o período de testes no dia a dia)
- [x] Aula 12: Instalar de verdade (APK gerado com EAS Build e instalado no Android)
- [x] Aula 13: Design com o mascote Foco (ícone, tela de abertura, cores e ilustrações)

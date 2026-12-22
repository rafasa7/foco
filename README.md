# Foco

> [!WARNING]
> ## ATENÇÃO: leia antes de instalar
>
> **📲 [BAIXAR O FOCO PARA ANDROID](https://github.com/rafasa7/foco/releases/latest)** (não funciona no iPhone)
>
> **Como instalar**
> 1. Abra o link acima no celular e baixe o arquivo que termina em `.apk`.
> 2. Toque no arquivo baixado.
> 3. Se o Android pedir, autorize a instalação de apps desconhecidos e toque em **Instalar**.
>
> **O Android vai mostrar um alerta de segurança.** Ele aparece porque o app ainda não está na Play Store. Baixe somente por esta página, nunca por arquivos enviados por outras pessoas.
>
> **Não desinstale para atualizar: isso apaga seus dados.** Instale a versão nova por cima. Tudo fica só no seu aparelho e ainda não há cópia de segurança.
>
> **Para os lembretes chegarem na hora certa,** abra **Eu › engrenagem** e, se aparecer "Avisos na hora certa", toque em **Permitir**.
>
> O app está em fase de testes e não substitui acompanhamento profissional.

App de celular para Android para apoiar pessoas com TDAH no dia a dia. Funciona como um "cérebro externo": tira da memória o que precisa ser lembrado, transforma tarefas grandes em passos pequenos e deixa o tempo visível.

> Projeto pessoal e de estudo, construído aula a aula. O app apoia, mas não substitui diagnóstico, medicação nem acompanhamento profissional.

## Status

🐾 **Foco 2.0** instalado no meu Android e, até aqui, funcionando bem. Segue em uso e testes no dia a dia antes de chegar a outras pessoas. O código é feito para também rodar no iPhone, mas ainda não foi testado nele. A seção [Progresso](#progresso) abaixo registra cada avanço.

## O mascote

O rosto do app é o **Foco**, um cãozinho distraído e animado, com um curativo na orelha. Ele começa as tarefas junto com você, descansa quando não há nada pendente e comemora cada conquista, sem nunca dar bronca.

<p align="center"><img src="assets/images/mascote/mascote.jpg" width="220" alt="Foco, o cãozinho mascote"></p>

## Telas

<p align="center">
  <img src="docs/telas/cadastro.jpg" width="220" alt="Cadastro: o Foco cumprimenta a pessoa pelo nome e pergunta quem vai usar o app">
  <img src="docs/telas/agora.jpg" width="220" alt="Aba Agora: uma tarefa só, com os botões Começar, Já fiz e Agora não">
  <img src="docs/telas/timer.jpg" width="220" alt="Timer: o Foco trabalha dentro de um anel que encolhe">
</p>

## Princípios

- Mostrar só o próximo passo, pequeno e concreto
- Captura em 1 toque; lembretes que voltam até serem resolvidos
- Tempo visível (timer que encolhe)
- Recompensa imediata, sem punição: conquista ganha não se perde
- Tudo que se apaga ou conclui pode ser desfeito
- Uma coisa por tela; no máximo 3 prioridades por dia
- Os dados ficam só no aparelho

## O que o Foco faz

- **Conhece você:** no primeiro uso, pergunta como quer ser chamado. Sem conta, e-mail ou senha
- **Agora:** um passo só. Travou? "Agora não" ajuda a cortar a tarefa, fazer só 5 minutos ou adiar
- **Tarefas:** passos pequenos, dia, repetição, lembrete e plano "quando isto acontecer, eu começo"
- **Timer:** anel que encolhe, e a comparação entre o tempo previsto e o real
- **Rotinas:** manhã, noite e, para crianças, mochila. O dia da rotina só vira às 4h
- **Combinado:** uma recompensa da vida real, em dias que somam e nunca zeram
- **Para adultos e crianças:** Foco grande ou discreto; animações, sons e vibração podem ser desligados

## Em que nos baseamos

O Foco usa estratégias estudadas para TDAH. Isso não quer dizer que o app em si foi testado como tratamento.

- Organização, planejamento e divisão de tarefas em adultos: [Solanto e colegas](https://pmc.ncbi.nlm.nih.gov/articles/PMC3633586/), [Safren e colegas](https://pmc.ncbi.nlm.nih.gov/articles/PMC3641654/)
- Participação dos responsáveis e organização escolar em crianças: [diretriz da Academia Americana de Pediatria](https://pmc.ncbi.nlm.nih.gov/articles/PMC7067282/)
- Recompensa próxima no tempo: [meta-análise sobre preferência por recompensas imediatas](https://pmc.ncbi.nlm.nih.gov/articles/PMC5049699/)

## Tecnologia

React Native · Expo · TypeScript · Expo Router · expo-sqlite · Zustand · expo-notifications · expo-haptics · expo-audio · EAS Build

## Rodar localmente

```bash
npm install
npx expo start
```

Depois, leia o QR code com o app Expo Go no Android. Para gerar um APK instalável: `npx eas-cli@latest build --platform android --profile preview`.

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
- [x] Aula 11: Uso real e ajustes (vira o período de testes no dia a dia)
- [x] Aula 12: Instalar de verdade (APK gerado com EAS Build e instalado no Android)
- [x] Aula 13: Design com o mascote Foco (ícone, tela de abertura, cores e ilustrações)
- [x] Aula 14, Foco 2.0: cadastro pelo nome, novo design em torno do mascote, repetição, "agora não", tempo previsto x real, combinado, desfazer e correção dos avisos no Android

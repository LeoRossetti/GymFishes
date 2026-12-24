<p align="center">
  <img src="docs/img/mascote.png" width="240" alt="Fih, o mascote: um peixe de pelúcia em cima de um All Star" />
</p>

<p align="center">
  <sub>Fih</sub>
</p>

<h1 align="center">GymFishes 🐟</h1>

<p align="center">
  Competição de beber água entre duas pessoas — registre, compare e vença o mês.
</p>

## 💧 O que é

Você e sua parceira registram a água que bebem durante o dia (garrafas, copos ou uma
quantidade exata). O app mostra em tempo real quem está na frente hoje, na semana, no mês
e desde o início — quem bebe mais, mergulha mais fundo com seu peixe. 🐠

- 📱 Feito para celular — instala direto na tela de início do iPhone
- 🇧🇷 Todo em português
- 🏆 Ranking semanal, mensal e total, e um calendário com cada dia
- 🌊 Um rio e um mar vivos: seus peixes nadam, reagem ao toque e comem quando você bebe água
- 🐡 Vinte e dois para colecionar: quatro para começar e o resto com conquistas. Alguns são segredo até você ganhar
- 🎨 Cinco temas escuros para escolher nos Ajustes
- ✈️ Funciona até sem internet — sincroniza quando a conexão voltar

## 📲 Como instalar no celular

- 🍎 iPhone (Safari): toque em Compartilhar e depois em Adicionar à Tela de Início
- 🤖 Android (Chrome): menu ⋮ e depois Instalar app — ou o botão "Instalar o app" nos Ajustes
- 💻 Computador: clique no ícone de instalar na barra de endereço do Chrome ou do Edge

## 🚀 Como rodar no computador

Você só precisa do [Node.js](https://nodejs.org) (versão 22 ou mais nova).

```bash
npm install                 # baixa as dependências
cp .env.example .env.local  # preencha com a URL e a chave do projeto no Supabase
npm run dev                 # abre o app em http://localhost:5173
```

As duas chaves ficam no painel do projeto em [supabase.com](https://supabase.com)
(Settings → API): a "Project URL" e a chave "anon public".

Para rodar o teste ponta a ponta (abre o app num iPhone simulado e registra 500 ml):
`npm run e2e`, com `E2E_EMAIL` e `E2E_PASSWORD` preenchidos no `.env.local`.

## 🗂️ Como o projeto é organizado

```
src/
  app/        casca do app: rotas, barra de abas, guarda de login
  screens/    as telas do app (Hoje, Ranking, Histórico, Aquário…)
  features/   cada funcionalidade (registros, garrafas, grupo, peixes, a água…)
  lib/        lógica pura: datas, períodos, formatação
  ui/         botões e componentes visuais básicos
  styles/     cores dos cinco temas e estilos globais
e2e/          teste ponta a ponta
scripts/      ferramentas de desenvolvimento: folha de peixes, GIFs das celebrações
public/       ícones e manifesto do PWA
supabase/     banco de dados (mudanças no banco)
docs/         especificação e planos do projeto
```

## 🧰 Comandos úteis

| Comando | O que faz |
|---|---|
| `npm run dev` | abre o app para desenvolver |
| `npm run test:run` | roda os testes |
| `npm run test` | roda os testes e fica de olho nas mudanças (modo watch) |
| `npm run typecheck` | confere se os tipos do código estão certos |
| `npm run build` | gera a versão final |
| `npm run preview` | abre a versão final gerada pelo build |
| `npm run e2e` | roda o teste ponta a ponta num iPhone simulado |
| `npm run fish:sheet` | desenha os peixes numa imagem para conferir |
| `npm run celebration:shots` | grava as celebrações em GIF para conferir |

Detalhes técnicos (banco de dados, decisões de design) estão na
[especificação](docs/superpowers/specs/2026-08-11-gymfishes-design.md).
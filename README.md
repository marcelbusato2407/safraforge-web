# SafraForge Web

Frontend do **SafraForge**, sistema de gestão para fazendas que produzem e vendem feno, pré-secado e outros produtos.

## Tecnologias

- React 19 com Vite e React Compiler
- React Router
- CSS Modules
- React Icons

## Funcionalidades

- Início com indicadores e ações rápidas
- Vendas (rascunho, confirmação, contrato em PDF, estatísticas)
- Entregas (programação, saída, conclusão com devolução)
- Recebimentos (parcelas, baixa, vendas sem parcelas)
- Clientes, Produtos e Estoque (movimentações e reposição)
- Relatórios em PDF com filtros, colunas e agrupamentos
- Configurações: minha conta, dados da fazenda e usuários com acesso por módulo

## Configuração

Copie `.env.example` para `.env` e informe o endereço da API em `VITE_API_URL`.

## Como rodar

Requer Node.js 22 ou mais novo.

```bash
npm install
npm run dev
```

O sistema abre em `http://localhost:5173`. A API ([safraforge-api](../safraforge-api)) precisa estar rodando.

## Build

```bash
npm run build
```

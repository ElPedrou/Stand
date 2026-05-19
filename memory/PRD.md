# StandAuto — PRD

## Problem statement
"Faz me uma app de stand de carro que permite visualizar carros, favoritar etc, uma pagina admin para adicionar carros remover, destacar, basicamente um standvirtual da vida, tenta fazer o mais parecido possivel"

## User Personas
- **Comprador**: visita o site, filtra/pesquisa carros, guarda favoritos, compara, contacta vendedor.
- **Administrador**: gere o inventário (CRUD), destaca carros, faz upload de imagens.

## Core Requirements
- Listagem pública de carros com filtros avançados (marca, modelo, preço, ano, km, combustível, caixa, carroçaria).
- Página de detalhe com galeria, especificações, contactar vendedor.
- Sistema de favoritos (localStorage) e comparador até 3 carros.
- Homepage com hero search, marcas populares, carros em destaque, secção de confiança.
- Login admin (JWT em cookies httpOnly), dashboard com CRUD, toggle destaque, upload imagens.

## Architecture
- Backend: FastAPI + MongoDB (motor). Auth JWT cookies + bcrypt. Object storage: Emergent Object Storage.
- Frontend: React 19 + React Router + Tailwind + shadcn/ui + sonner. Axios `withCredentials`.
- Tudo prefixado com `/api`. CORS com credenciais.

## What's been implemented (2026-02)
- Auth: `/api/auth/login`, `/auth/logout`, `/auth/me` com cookies httpOnly + brute force protection.
- Cars CRUD: GET/POST/PATCH/DELETE `/api/cars`, `/cars/{id}`, `/cars/brands`, `/cars/by-ids`, `/cars/{id}/feature`.
- Upload: `/api/upload` (admin) + `/api/files/{path}` (público).
- Seed: 12 carros de exemplo + admin user.
- Frontend pages: Home, Listings (filtros), Detail (galeria), Favoritos, Comparar, Admin Login, Admin Dashboard, Admin Car Form.
- 100% testes (backend + frontend) passados via testing_agent.

## Backlog
- **P1**: Página pública de inscrição "Vender carro" (formulário leads); email notifications a contacto.
- **P1**: Paginação na listagem (botões/infinite scroll).
- **P2**: Mensagens admin (caixa de mensagens dos compradores).
- **P2**: Page tracking analytics, favoritos sincronizados por user, contas para compradores.
- **P2**: Async storage client (httpx.AsyncClient) em vez de requests sync.

## Credentials
- Admin: `admin@standauto.pt` / `admin123` (ver `/app/memory/test_credentials.md`).

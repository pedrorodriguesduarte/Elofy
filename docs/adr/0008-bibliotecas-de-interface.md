# ADR 0008 — Bibliotecas de interface

## Status

Aceito (2026-11-13).

## Contexto

O visual estava feito à mão, com caracteres soltos no lugar de ícones (▾, ☰, ×, →), `title` do navegador como única ajuda e nenhuma busca rápida. Pedimos as 10 melhores bibliotecas de design do GitHub e escolhemos as que cabem no Elofy: Next 16, React 19, Tailwind 4 com tokens próprios, CSP com nonce (`style-src 'self' 'unsafe-inline'`), desktop-first e sem quebrar o funcionamento sem JavaScript dos filtros.

Números da API do GitHub em 2026-11-13 (estrelas e último push), e das versões no npm:

| #   | Projeto                 | ⭐      | Último push | O que é                                                      | Decisão                                       |
| --- | ----------------------- | ------- | ----------- | ------------------------------------------------------------ | --------------------------------------------- |
| 1   | shadcn-ui/ui            | 128.091 | 2026-11-13  | Componentes copiados para o projeto (Radix + Tailwind + cva) | Seguimos o **padrão** (cva, Radix), sem o CLI |
| 2   | saadeghi/daisyui        | 42.827  | 2026-11-12  | Classes de componente sobre o Tailwind                       | Fora: tema próprio briga com os tokens        |
| 3   | chakra-ui/chakra-ui     | 40.726  | 2026-11-13  | Kit completo com tema                                        | Fora: kit inteiro, outro sistema de estilo    |
| 4   | motiondivision/motion   | 35.112  | 2026-11-13  | Animação para React                                          | **Entra** (`motion` 14.9.1)                   |
| 5   | floating-ui/floating-ui | 32.805  | 2026-11-12  | Posicionamento de popovers                                   | Vem dentro do Radix                           |
| 6   | mantinedev/mantine      | 31.941  | 2026-11-12  | Kit completo                                                 | Fora: mesmo motivo do Chakra                  |
| 7   | heroui-inc/heroui       | 31.201  | 2026-11-12  | Kit completo (antigo NextUI)                                 | Fora: mesmo motivo                            |
| 8   | lucide-icons/lucide     | 25.740  | 2026-11-13  | Ícones                                                       | **Entra** (`lucide-react` 1.69.0)             |
| 9   | radix-ui/primitives     | 19.497  | 2026-10-14  | Primitivas acessíveis sem estilo                             | **Entra** (Dialog 1.3.1, Tooltip 1.4.1)       |
| 10  | emilkowalski/sonner     | 13.210  | 2026-08-10  | Avisos (toasts)                                              | **Entra** (`sonner` 2.0.8)                    |

Também avaliados: `dip/cmdk` (13.141 ⭐), busca estilo ⌘K, **entra** (1.1.1); `joe-bell/cva` (6.915 ⭐), variantes de componente, **entra** (0.7.1); Recharts (27.710 ⭐) já estava no projeto; Tremor (3.700 ⭐, sem push desde 2025-10) ficou de fora.

## Decisão

1. Primitivas acessíveis do **Radix** (Dialog, Tooltip), estilizadas com os tokens do Elofy. Nada de kit com tema próprio.
2. **lucide-react** para ícones de interface. Os ícones de função continuam os nossos (`RoleIcon`).
3. **cmdk** para a busca rápida (Ctrl+K / ⌘K): campeões, páginas e invocador (Nome#TAG).
4. **sonner** para avisos curtos; **motion** para entrada suave de seções, com `reducedMotion="user"`.
5. **cva** para variantes de botão (`buttonClass`), no padrão do shadcn/ui.
6. Versões exatas, publicadas há pelo menos uma semana (motion 14.9.1 e lucide-react 1.69.0, em vez das versões desta semana). Todas aceitam React 19 (`peerDependencies`).

## Consequências

- Os filtros continuam links (funcionam sem JS). Busca rápida, balões e avisos precisam de JS e são extras, não o único caminho: a busca de invocador por formulário e o menu ☰ continuam.
- O bundle cresce. Ficam no cliente só onde são usados (cabeçalho, selos, calendário, home).
- Atualizações dessas bibliotecas passam pelo Dependabot e pelo E2E.

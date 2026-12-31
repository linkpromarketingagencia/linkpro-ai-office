# LinkPro AI Office

Protótipo do escritório virtual pixel art com 12 especialistas.

## Estado atual

Versão 0.1.0: protótipo visual. Os estados dos agentes são ilustrativos; nenhum agente executa tarefas de IA ainda.

## Stack

- React + TypeScript + Vite
- Backend planejado: Supabase (Auth, Postgres, Realtime, Edge Functions)
- IA via APIs configuradas no backend
- Instalador futuro: desktop Windows, avaliando Tauri

## Agentes

1. Diretor — coordenação
2. Espião — pesquisa
3. Estrategista — planejamento
4. Copywriter — textos
5. Editor de vídeo — audiovisual
6. Motion designer — animações
7. Social media — redes sociais
8. Designer de carrossel — peças sociais
9. Designer de página — sites e UX
10. Gestor de tráfego — campanhas
11. Comercial — prospecção
12. Cara da TI — tecnologia

## Instalação local

Requer Node.js 20+.

```bash
npm install
npm run dev
npm run build
```

## Etapas seguintes

1. Validar interface, navegação e visual pixel art.
2. Autenticação, organizações e projetos isolados.
3. Persistência de tarefas e eventos Realtime.
4. Runtime de agentes, ferramentas e aprovações.
5. Estados visuais ligados a telemetria real.
6. Criar e testar o LinkPro AI Chip para Windows.

## Segurança

O chip será um cliente autenticado, não um pacote de chaves de IA. Segredos ficam no backend; operações externas sensíveis exigem aprovação humana; dados são isolados por organização.
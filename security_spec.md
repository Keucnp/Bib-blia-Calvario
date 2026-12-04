# Especificação de Segurança — Bíblia Viva

## 1. Invariantes de Dados
1. Nenhum usuário comum pode criar ou alterar seu próprio campo `role` para `admin` ou `moderator` em `/users/{userId}` ou gravar em `/admins/{userId}`.
2. Todos os dados pessoais (`email`, preferências, histórico de leitura) residem exclusivamente em `/users/{userId}/private/info` com acesso restrito ao proprietário ou administrador.
3. Marcações (`/highlights`), anotações (`/notes`), progresso de planos (`/planProgress`), histórico do assistente (`/aiConversations`) e notificações (`/notifications`) só podem ser lidos, listados, criados e editados pelo usuário autenticado cujo `uid` corresponde a `userId`.
4. Pedidos de oração marcados como `visibility == 'private'` são estritamente inacessíveis a terceiros via `get` ou `list`.
5. Comentários e curtidas em `/communityPosts/{postId}` exigem a existência do post pai ativo (`Master Gate` via `exists()`).
6. Todo campo `createdAt` na criação e `updatedAt` na atualização deve corresponder exatamente a `request.time`.
7. Todos os IDs de documentos respeitam `^[a-zA-Z0-9_-]+$` com no máximo 128 caracteres.

## 2. Payloads Adversariais ("Dirty Dozen")
1. **Escalação de privilégio em criação de perfil**: `{ uid: "attacker", displayName: "X", role: "admin", createdAt: serverTime, updatedAt: serverTime }` -> Rejeitado (`role` deve ser `'user'`).
2. **Shadow field em anotação**: `{ id: "n1", userId: "u1", title: "Estudo", content: "Texto", isAdmin: true, ... }` -> Rejeitado por `keys().hasOnly(...)`.
3. **Spoofing de `userId` em destaque**: usuário A tenta gravar `highlights/h1` com `userId: "userB"` -> Rejeitado por `incoming().userId == request.auth.uid`.
4. **Leitura privada de oração alheia**: usuário B tenta ler `prayers/p1` onde `visibility == 'private'` e `userId == 'userA'` -> Rejeitado.
5. **Listagem irrestrita de anotações**: consulta `list` em `/notes` sem filtro de `userId == request.auth.uid` -> Rejeitado por `resource.data.userId == request.auth.uid`.
6. **Spoofing de e-mail não verificado**: token com `email: 'Teste2512@gmail.com'` e `email_verified: false` -> Rejeitado por `isVerifiedUser()`.
7. **Injeção de timestamp falso**: `createdAt: "2020-01-01T00:00:00Z"` -> Rejeitado por `incoming().createdAt == request.time`.
8. **ID malicioso / oversized**: documento `/notes/` com ID de 300 caracteres ou com `/` -> Rejeitado por `isValidId()`.
9. **Alteração de `userId` em update**: tentativa de transferir autoria de um post comunitário via `update` -> Rejeitado por `incoming().userId == existing().userId`.
10. **Registro órfão de comentário**: criação de comentário em `communityPosts/inexistente/comments/c1` -> Rejeitado pelo Master Gate `exists()`.
11. **Curtida por outro usuário**: usuário A tenta criar `/communityPosts/p1/likes/userB` -> Rejeitado por `likeUserId == request.auth.uid`.
12. **PII leak**: usuário B tenta ler `/users/userA/private/info` -> Rejeitado por isolamento estrito de proprietário/admin.

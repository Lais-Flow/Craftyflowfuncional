# CraftyFlow

Bem-vindo ao CraftyFlow, seu assistente pessoal para gerenciamento de artesanato. Este projeto foi criado com o Firebase Studio para ser uma solução de baixo custo e alta eficiência para artesãos.

## Funcionalidades

*   **Autenticação**: Login e registro seguros com E-mail e Senha via Firebase Auth.
*   **Gestão de Materiais**: Interface CRUD para gerenciar seus materiais de artesanato, com cálculo automático de custo unitário.
*   **Gestão de Produtos**: Crie e gerencie seus produtos, com upload de múltiplas imagens, precificação simplificada e publicação para um catálogo público.
*   **Catálogo Público**: Exiba seus produtos publicados em uma página elegante e minimalista.
*   **Configurações**: Personalize as informações da sua loja, taxas e custos.

## Stack Tecnológica

*   **Framework**: Next.js 14 (App Router)
*   **Linguagem**: TypeScript
*   **Backend**: Firebase (Authentication, Firestore, Storage)
*   **Estilização**: Tailwind CSS com ShadCN/UI
*   **Ícones**: Font Awesome (via CDN)
*   **Formulários**: React Hook Form com Zod para validação

---

## Passo a Passo para Configuração

Siga estas instruções para configurar e rodar o projeto localmente.

### 1. Configure o Firebase

1.  Acesse o [Console do Firebase](https://console.firebase.google.com/).
2.  Crie um novo projeto ou selecione um existente.
3.  No seu projeto, vá para **Authentication** > **Sign-in method** e habilite o provedor **E-mail/senha**.
4.  Vá para **Firestore Database** e crie um banco de dados em modo de produção.
5.  Vá para **Storage** e configure o armazenamento.

### 2. Configure as Variáveis de Ambiente

1.  No seu projeto Firebase, vá para **Configurações do projeto** (ícone de engrenagem).
2.  Na aba **Geral**, encontre a seção "Seus apps".
3.  Clique no ícone `</>` para adicionar um app da Web.
4.  Dê um nome ao seu app e clique em "Registrar app".
5.  O Firebase fornecerá um objeto de configuração `firebaseConfig`.
6.  Renomeie o arquivo `.env.local.example` para `.env.local`.
7.  Copie os valores do objeto `firebaseConfig` para o arquivo `.env.local` correspondente.

O seu `.env.local` deve se parecer com isto:

```
NEXT_PUBLIC_FIREBASE_API_KEY=AIza...
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=your-project-id.firebaseapp.com
NEXT_PUBLIC_FIREBASE_PROJECT_ID=your-project-id
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=your-project-id.appspot.com
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=...
NEXT_PUBLIC_FIREBASE_APP_ID=1:...:web:...
```

### 3. Instale as Dependências

Abra seu terminal e execute:

```bash
npm install
```

### 4. Configure as Regras de Segurança

1.  Copie o conteúdo do arquivo `firestore.rules` na raiz do projeto.
2.  No Console do Firebase, vá para **Firestore Database** > **Regras**.
3.  Cole o conteúdo e clique em **Publicar**.
4.  Copie o conteúdo do arquivo `storage.rules` na raiz do projeto.
5.  No Console do Firebase, vá para **Storage** > **Regras**.
6.  Cole o conteúdo e clique em **Publicar**.

### 5. Execute o Projeto

Para iniciar o servidor de desenvolvimento, execute:

```bash
npm run dev
```

Acesse [http://localhost:9002](http://localhost:9002) no seu navegador.

### 6. Primeiro Acesso e Seed de Dados

1.  Ao acessar o app pela primeira vez, você será redirecionado para `/login`.
2.  Clique no link para se registrar.
3.  A página `/register` criará automaticamente os usuários iniciais (1 `owner` e 3 `testers`) e configurará o sistema.
4.  Após o primeiro registro, esta rota será desabilitada. Para reativá-la, você precisa alterar manualmente o campo `setupDone` para `false` no documento `config/main` no seu Firestore.

### 7. Fazendo o Deploy

Para fazer o deploy do seu projeto no Firebase Hosting, você precisará do Firebase CLI.

1.  Instale o Firebase CLI: `npm install -g firebase-tools`
2.  Faça login: `firebase login`
3.  Inicialize o hosting (se ainda não o fez): `firebase init hosting`
    *   Selecione seu projeto Firebase.
    *   Use `.` como diretório público.
    *   Configure como um "single-page app": **Não**.
    *   Configure builds e deploys automáticos com o GitHub: **Não**.
4.  Construa o projeto: `npm run build`
5.  Faça o deploy: `firebase deploy --only hosting`

---

## Como Trocar a Logo

A logo principal usada no projeto está localizada em `public/icon-192.png`. Para alterá-la, simplesmente substitua este arquivo pela sua nova imagem, mantendo o mesmo nome e dimensões se possível.

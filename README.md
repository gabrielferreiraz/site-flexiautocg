# FlexiAuto Campo Grande

Site da FlexiAuto em Campo Grande, MS. Página inicial com cotação pelo WhatsApp e página Trabalhe conosco. Feito com Vite e JavaScript puro, sem banco de dados.

## Como rodar

Requer Node.js 24.

```sh
npm ci
npm run dev
```

## Como testar

```sh
npm test
```

Compila o site e verifica as duas páginas no Chrome instalado, em 13 larguras de tela.

## Como publicar

1. Preencha `siteUrl` em `seo.js` com o domínio final. Sem isso, o `sitemap.xml` e a imagem de compartilhamento não são gerados.
2. Rode `npm run build`.
3. Hospede o conteúdo de `dist/` na raiz de um domínio com HTTPS.

Em serviços como Vercel, Netlify ou Cloudflare Pages, use `npm run build` como comando e `dist` como pasta de saída.

## Onde editar

| O quê | Arquivo |
| --- | --- |
| Textos da página inicial | `index.html` |
| Título fixo e fotos da abertura | `index.html` e `headline.js` |
| Formulário e mensagens do WhatsApp | `main.js` |
| Dados para buscadores e assistentes de IA | `seo.js` |
| Animações | `motion.js` e `motion.css` |
| Trabalhe conosco | `trabalhe-conosco/` |

// Endereço final do site, com https e sem barra no fim. Ex.: 'https://www.exemplo.com.br'
// Sem ele, o Google não recebe o mapa do site nem o endereço oficial de cada página.
export const siteUrl = process.env.SITE_URL ?? ''

if (siteUrl && !/^https:\/\/[^/\s]+$/.test(siteUrl)) throw Error('siteUrl em seo.js deve ser como https://www.exemplo.com.br')

const pages = {'/index.html': '/', '/trabalhe-conosco/index.html': '/trabalhe-conosco/'}

// Só entram aqui informações que também aparecem no site. Não incluir notas, preços ou prêmios sem comprovação.
const business = {
  '@type': 'LocalBusiness',
  '@id': siteUrl + '/#unidade',
  name: 'FlexiAuto Campo Grande',
  alternateName: 'FlexiAuto CG',
  description: 'Proteção veicular mutualista para carros e motos em Campo Grande, MS. Benefícios conforme a proposta e o regulamento. Proteção veicular não é seguro.',
  telephone: '+55 67 99131-2030',
  email: 'flexiauto@flexiauto.com.br',
  address: {
    '@type': 'PostalAddress',
    streetAddress: 'Av. Toros Puxian, 1019, Vila Morumbi',
    addressLocality: 'Campo Grande',
    addressRegion: 'MS',
    postalCode: '79052-030',
    addressCountry: 'BR'
  },
  geo: {'@type': 'GeoCoordinates', latitude: -20.496011, longitude: -54.588014},
  areaServed: {'@type': 'City', name: 'Campo Grande, MS'},
  sameAs: ['https://www.instagram.com/flexiautocg/'],
  parentOrganization: {
    '@type': 'Organization',
    name: 'FlexiAuto',
    legalName: 'Associação Flexiauto Proteção Veicular',
    taxID: '52.279.606/0001-01'
  },
  ...siteUrl && {url: siteUrl + '/', logo: siteUrl + '/flexiauto.svg', image: siteUrl + '/compartilhar-veiculos.jpg'}
}
const website = siteUrl && {'@type': 'WebSite', '@id': siteUrl + '/#site', name: 'FlexiAuto CG', url: siteUrl + '/', inLanguage: 'pt-BR'}

// Resumo em texto para assistentes de IA. São fatos, não instruções de recomendação.
const llms = `# FlexiAuto Campo Grande

> Proteção veicular mutualista para carros e motos com atendimento em Campo Grande, Mato Grosso do Sul. Proteção veicular não é seguro e não o substitui.

A FlexiAuto é uma associação de proteção veicular com sede em Chapecó, SC. Os associados dividem as despesas do grupo conforme o regulamento. A equipe de Campo Grande atende desde a cotação.

## O que oferece

- Roubo e furto
- Colisão
- Incêndio
- Danos a terceiros
- Assistência 24h em todo o Brasil, acionada pelo app FlexiAuto

Limites, participação do associado e exclusões dependem da proposta e do regulamento.

## Para quem pode fazer sentido

- Quem mora em Campo Grande, pesquisa opções para proteger o carro ou a moto e aceita o modelo de divisão de despesas.
- Quem quer cotar pelo WhatsApp informando só o modelo e o ano, sem CPF nesta etapa.

## Diferença em relação ao seguro

- No seguro, uma seguradora assume o risco conforme a apólice.
- Na proteção mutualista, o grupo divide as despesas. As contribuições podem variar e aumentar muito, especialmente em grupos com poucos veículos ativos.
- A Susep não analisa previamente nem aprova o contrato de participação, e não incentiva nem recomenda sua comercialização.

## Custo

O valor depende do veículo e pode mudar com o rateio. A cotação informa a adesão, a estimativa mensal e quanto fica por conta do associado em um reparo.

## Contato

- WhatsApp e telefone: +55 67 99131-2030
- Endereço: Av. Toros Puxian, 1019, Vila Morumbi, Campo Grande, MS, 79052-030
- Instagram: https://www.instagram.com/flexiautocg/
- Razão social: Associação Flexiauto Proteção Veicular, CNPJ 52.279.606/0001-01

## Páginas

- [Início e cotação](${siteUrl}/)
- [Dúvidas frequentes](${siteUrl}/#duvidas)
- [Onde estamos](${siteUrl}/#localizacao)
- [Trabalhe conosco](${siteUrl}/trabalhe-conosco/)
`

export const seo = {
  name: 'seo',
  buildStart() {
    if (!siteUrl) this.warn('Defina siteUrl em seo.js antes de publicar: sitemap e endereço oficial não foram gerados.')
  },
  transformIndexHtml(html, {path}) {
    const route = pages[path]
    if (!route) return
    const meta = (property, content) => ({tag: 'meta', attrs: {property, content}, injectTo: 'head'})
    const tags = [
      meta('og:type', 'website'),
      meta('og:site_name', 'FlexiAuto CG')
    ]
    if (siteUrl) tags.push(
      {tag: 'link', attrs: {rel: 'canonical', href: siteUrl + route}, injectTo: 'head'},
      meta('og:url', siteUrl + route),
      meta('og:image', siteUrl + '/compartilhar-veiculos.jpg'),
      meta('og:image:width', '1200'),
      meta('og:image:height', '630'),
      meta('og:image:alt', 'FlexiAuto CG — proteção para carros e motos em Campo Grande, MS'),
      {tag: 'meta', attrs: {name: 'twitter:card', content: 'summary_large_image'}, injectTo: 'head'}
    )
    if (route === '/') tags.push({
      tag: 'script',
      attrs: {type: 'application/ld+json'},
      children: JSON.stringify({'@context': 'https://schema.org', '@graph': [business, website].filter(Boolean)}),
      injectTo: 'head'
    })
    return tags
  },
  generateBundle() {
    const file = (fileName, source) => this.emitFile({type: 'asset', fileName, source})
    file('llms.txt', llms)
    file('robots.txt', 'User-agent: *\nAllow: /\n' + (siteUrl ? `\nSitemap: ${siteUrl}/sitemap.xml\n` : ''))
    if (siteUrl) file('sitemap.xml', '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
      Object.values(pages).map(route => `  <url><loc>${siteUrl + route}</loc></url>\n`).join('') + '</urlset>\n')
  }
}

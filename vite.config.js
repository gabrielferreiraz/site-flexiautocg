import {defineConfig} from 'vite'
import {seo} from './seo.js'

export default defineConfig({
  plugins: [seo],
  build: {
    rolldownOptions: {
      input: ['index.html', 'trabalhe-conosco/index.html']
    }
  }
})

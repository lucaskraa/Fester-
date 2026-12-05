import { defineConfig } from 'vite';

export default defineConfig({
  base:'./',
  plugins:[{
    name:'fester-static-entry',
    transformIndexHtml:{
      order:'pre',
      handler(html){
        return html.replace(/<!-- LEGACY_PAGES_ENTRY -->[\s\S]*?<!-- \/LEGACY_PAGES_ENTRY -->/,'')
          .replace('<!-- VITE_GAME_ENTRY -->','<script type="module" src="/src/main.ts"></script>');
      },
    },
  }],
});

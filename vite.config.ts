import {defineConfig} from 'vite';
export default defineConfig({
  base:'./',server:{watch:{ignored:['**/screenshots/**','**/public/views/**']}},
  build:{target:"es2022",rollupOptions:{output:{manualChunks:{three:['three']}}}}
});

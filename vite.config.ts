import { defineConfig } from 'vite';

export default defineConfig(({ mode }) => {
  const isClassroom = mode === 'classroom';
  return {
    base: './',
    define: {
      __APP_EDITION__: JSON.stringify(isClassroom ? 'classroom' : 'web'),
    },
    build: {
      outDir: isClassroom ? 'dist-classroom' : 'dist',
      emptyOutDir: true,
      target: ['es2020', 'chrome87', 'safari14', 'edge88'],
      minify: 'esbuild',
      rollupOptions: {
        output: {
          manualChunks: {
            three: ['three'],
            mediapipe: ['@mediapipe/tasks-vision'],
          },
        },
      },
    },
    server: {
      port: 5173,
      open: false,
    },
  };
});

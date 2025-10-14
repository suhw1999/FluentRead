declare module 'entrypoints/utils/declare';
declare module 'js-beautify';

declare module '*.vue' {
  import type { DefineComponent } from 'vue'
  const component: DefineComponent<{}, {}, any>
  export default component
}

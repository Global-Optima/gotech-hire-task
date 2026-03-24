/// <reference types="vite/client" />

// Типизация переменных окружения, доступных через import.meta.env.
interface ImportMetaEnv {
  readonly VITE_API_URL?: string;
}

// Расширяем стандартный интерфейс ImportMeta для Vite env.
interface ImportMeta {
  readonly env: ImportMetaEnv;
}

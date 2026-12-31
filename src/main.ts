import '@/styles/dasar.css'

import { createApp } from 'vue'
import { createPinia } from 'pinia'

import App from './App.vue'
import router from './router'
import { usePengaturan } from './stores/pengaturan'

const app = createApp(App)

app.use(createPinia())
app.use(router)

usePengaturan()
  .muat()
  .finally(() => app.mount('#app'))

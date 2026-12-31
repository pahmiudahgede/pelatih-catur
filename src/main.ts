import '@/styles/dasar.css'

import { createApp } from 'vue'
import { createPinia } from 'pinia'

import App from './App.vue'
import router from './router'
import { usePengaturan } from './stores/pengaturan'

const app = createApp(App)

app.use(createPinia())
app.use(router)

// Database bisa tertahan tab lain. Jangan sampai halamannya ikut kosong menunggu.
const batasTunggu = new Promise((r) => setTimeout(r, 1500))
Promise.race([usePengaturan().muat(), batasTunggu]).finally(() => app.mount('#app'))
